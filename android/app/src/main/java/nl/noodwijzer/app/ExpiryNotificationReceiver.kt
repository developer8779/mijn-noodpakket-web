package nl.noodwijzer.app

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import org.json.JSONArray
import java.time.LocalDate
import java.time.temporal.ChronoUnit

class ExpiryNotificationReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        // Keep the next daily check scheduled even if notification permission is currently off.
        ExpiryAlarmScheduler.scheduleNext(context)

        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return

        val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channelId = "expiry_reminders"
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(
                NotificationChannel(channelId, "Houdbaarheidsmeldingen", NotificationManager.IMPORTANCE_DEFAULT).apply {
                    description = "Waarschuwingen wanneer producten bijna verlopen"
                }
            )
        }

        try {
            val prefs = context.getSharedPreferences("noodwijzer_notifications", Context.MODE_PRIVATE)
            val json = prefs.getString("expiry_products", "[]") ?: "[]"
            val products = JSONArray(json)
            val today = LocalDate.now()
            val reminderDays = prefs.getInt("expiry_reminder_days", 30).coerceIn(1, 365)
            val sentJson = runCatching { org.json.JSONObject(prefs.getString("expiry_sent_milestones", "{}") ?: "{}") }
                .getOrDefault(org.json.JSONObject())
            val dueNow = mutableListOf<String>()
            val activeKeys = mutableSetOf<String>()

            for (i in 0 until products.length()) {
                val product = products.optJSONObject(i) ?: continue
                val expiryText = product.optString("expiry")
                val expiry = runCatching { LocalDate.parse(expiryText) }.getOrNull() ?: continue
                val days = ChronoUnit.DAYS.between(today, expiry)
                if (days < 0L) continue

                val name = product.optString("name", "Product").ifBlank { "Product" }
                val id = product.optString("id").takeIf { it.isNotBlank() && it != "null" }
                val key = id ?: "$name|$expiryText"
                activeKeys.add(key)
                val sent = sentJson.optJSONArray(key) ?: JSONArray()
                val sentSet = (0 until sent.length()).map { sent.optString(it) }.toMutableSet()
                val milestones = listOf("period:$reminderDays" to reminderDays, "14" to 14, "7" to 7, "1" to 1)
                    .distinctBy { it.first }
                val newlyReached = milestones.filter { (milestone, threshold) ->
                    days <= threshold.toLong() && milestone !in sentSet
                }
                if (newlyReached.isNotEmpty()) {
                    newlyReached.forEach { sentSet.add(it.first) }
                    val updated = JSONArray()
                    sentSet.forEach { updated.put(it) }
                    sentJson.put(key, updated)
                    val whenText = if (days == 0L) "vandaag" else "over $days dagen"
                    dueNow.add("$name ($whenText)")
                }
            }

            // Remove reminder history for products that are no longer in the inventory.
            val iterator = sentJson.keys()
            val staleKeys = mutableListOf<String>()
            while (iterator.hasNext()) {
                val key = iterator.next()
                if (key !in activeKeys) staleKeys.add(key)
            }
            staleKeys.forEach { sentJson.remove(it) }
            prefs.edit().putString("expiry_sent_milestones", sentJson.toString()).apply()

            if (dueNow.isEmpty()) {
                manager.cancel(3001)
                return
            }

            val openApp = PendingIntent.getActivity(
                context, 3001, Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val body = dueNow.take(3).joinToString(", ") + if (dueNow.size > 3) " en " + (dueNow.size - 3) + " andere" else ""
            val notification = if (Build.VERSION.SDK_INT >= 26) {
                Notification.Builder(context, channelId)
            } else {
                @Suppress("DEPRECATION")
                Notification.Builder(context)
            }.setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(if (dueNow.size == 1) "Product verloopt bijna" else dueNow.size.toString() + " producten verlopen bijna")
                .setContentText(body)
                .setStyle(Notification.BigTextStyle().bigText(body))
                .setContentIntent(openApp)
                .setAutoCancel(true)
                .build()
            manager.notify(3001, notification)
        } catch (_: Exception) {
            // Invalid or unavailable reminder data should not crash the app.
        }
    }
}
