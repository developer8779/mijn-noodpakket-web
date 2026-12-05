package nl.noodwijzer.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONArray

/**
 * Checks shortly after inventory sync, then repeats every 24 hours.
 * Inexact, idle-friendly alarms avoid requiring exact-alarm permission.
 */
object ExpiryAlarmScheduler {
    private const val REQUEST_CODE = 2001
    private const val FIRST_CHECK_DELAY_MS = 5 * 60 * 1000L
    private const val REPEAT_DELAY_MS = 24 * 60 * 60 * 1000L

    fun schedule(context: Context) {
        scheduleAt(context, FIRST_CHECK_DELAY_MS)
    }

    fun scheduleNext(context: Context) {
        scheduleAt(context, REPEAT_DELAY_MS)
    }

    private fun scheduleAt(context: Context, delayMs: Long) {
        val prefs = context.getSharedPreferences("noodwijzer_notifications", Context.MODE_PRIVATE)
        val productsJson = prefs.getString("expiry_products", "[]") ?: "[]"
        val hasProducts = runCatching { JSONArray(productsJson).length() > 0 }.getOrDefault(false)

        val pending = PendingIntent.getBroadcast(
            context,
            REQUEST_CODE,
            Intent(context, ExpiryNotificationReceiver::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val alarm = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        if (!hasProducts) {
            alarm.cancel(pending)
            return
        }

        val triggerAt = System.currentTimeMillis() + delayMs
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
            alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pending)
        } else {
            alarm.set(AlarmManager.RTC_WAKEUP, triggerAt, pending)
        }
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
