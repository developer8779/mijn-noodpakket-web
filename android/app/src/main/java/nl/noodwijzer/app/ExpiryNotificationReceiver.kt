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
            val json = context.getSharedPreferences("noodwijzer_notifications", Context.MODE_PRIVATE)
                .getString("expiry_products", "[]") ?: "[]"
            val products = JSONArray(json)
            val today = LocalDate.now()
            val soon = mutableListOf<String>()
            for (i in 0 until products.length()) {
                val product = products.optJSONObject(i) ?: continue
                val expiry = runCatching { LocalDate.parse(product.optString("expiry")) }.getOrNull() ?: continue
                val days = ChronoUnit.DAYS.between(today, expiry)
                if (days in 0L..reminderDays.toLong()) {
                    val name = product.optString("name", "Product")
                    val whenText = if (days == 0L) "vandaag" else "over " + days + " dagen"
                    soon.add(name + " (" + whenText + ")")
                }
            }
            if (soon.isEmpty()) {
                manager.cancel(3001)
                return
            }

            val openApp = PendingIntent.getActivity(
                context, 3001, Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val body = soon.take(3).joinToString(", ") + if (soon.size > 3) " en " + (soon.size - 3) + " andere" else ""
            val notification = if (Build.VERSION.SDK_INT >= 26) {
                Notification.Builder(context, channelId)
            } else {
                @Suppress("DEPRECATION")
                Notification.Builder(context)
            }.setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(if (soon.size == 1) "Product verloopt bijna" else soon.size.toString() + " producten verlopen bijna")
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
