package nl.noodwijzer.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONArray
import java.util.Calendar

/**
 * Keeps the daily expiry check scheduled. Inexact alarms are appropriate here:
 * the reminder is useful daily, but does not need alarm-clock precision.
 */
object ExpiryAlarmScheduler {
    fun schedule(context: Context) {
        val prefs = context.getSharedPreferences("noodwijzer_notifications", Context.MODE_PRIVATE)
        val productsJson = prefs.getString("expiry_products", "[]") ?: "[]"
        val hasProducts = runCatching { JSONArray(productsJson).length() > 0 }.getOrDefault(false)

        val intent = Intent(context, ExpiryNotificationReceiver::class.java)
        val pending = PendingIntent.getBroadcast(
            context,
            2001,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val alarm = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        if (!hasProducts) {
            alarm.cancel(pending)
            return
        }

        val firstNotification = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 9)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (timeInMillis <= System.currentTimeMillis()) {
                add(Calendar.DAY_OF_YEAR, 1)
            }
        }.timeInMillis

        alarm.setInexactRepeating(
            AlarmManager.RTC_WAKEUP,
            firstNotification,
            AlarmManager.INTERVAL_DAY,
            pending
        )
    }
}

class ExpiryAlarmRescheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        when (intent?.action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED -> ExpiryAlarmScheduler.schedule(context)
        }
    }
}
