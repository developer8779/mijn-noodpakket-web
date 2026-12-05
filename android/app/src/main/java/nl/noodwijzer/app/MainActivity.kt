package nl.noodwijzer.app

import android.Manifest
import android.app.Activity
import android.app.AlarmManager
import android.app.PendingIntent
import android.os.Build
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Environment
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.PermissionRequest
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebSettings
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import android.provider.MediaStore
import java.util.Calendar

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var pendingCameraRequest: PermissionRequest? = null
    private val websiteUrl = "https://developer8779.github.io/mijn-noodpakket-web/"

    @Suppress("DEPRECATION")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.statusBarColor = Color.rgb(9, 40, 79)
        window.navigationBarColor = Color.rgb(244, 248, 252)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR

        webView = WebView(this)
        webView.setBackgroundColor(Color.rgb(244, 248, 252))
        webView.layoutParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        )

        webView.settings.cacheMode = WebSettings.LOAD_NO_CACHE
        webView.clearCache(true)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.databaseEnabled = true
        webView.settings.allowFileAccess = true
        webView.settings.javaScriptCanOpenWindowsAutomatically = true
        webView.settings.setSupportMultipleWindows(false)
        webView.settings.loadWithOverviewMode = true
        webView.settings.useWideViewPort = true

        webView.addJavascriptInterface(AndroidBackupBridge(), "AndroidBackup")
        webView.addJavascriptInterface(AndroidNotificationsBridge(), "AndroidNotifications")

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url ?: return false
                return if (url.host == "developer8779.github.io") {
                    false
                } else {
                    startActivity(Intent(Intent.ACTION_VIEW, url))
                    true
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val cameraResources = request.resources.filter {
                        it == PermissionRequest.RESOURCE_VIDEO_CAPTURE
                    }.toTypedArray()
                    if (request.origin.host == "developer8779.github.io" && cameraResources.isNotEmpty()) {
                        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(cameraResources)
                        } else {
                            pendingCameraRequest?.deny()
                            pendingCameraRequest = request
                            requestPermissions(arrayOf(Manifest.permission.CAMERA), CAMERA_PERMISSION_REQUEST)
                        }
                    } else {
                        request.deny()
                    }
                }
            }

            override fun onShowFileChooser(
                view: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                this@MainActivity.fileChooserCallback?.onReceiveValue(null)
                this@MainActivity.fileChooserCallback = filePathCallback

                val intent = fileChooserParams?.createIntent()
                    ?: Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }

                return try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST)
                    true
                } catch (_: Exception) {
                    this@MainActivity.fileChooserCallback?.onReceiveValue(null)
                    this@MainActivity.fileChooserCallback = null
                    false
                }
            }
        }

        setContentView(webView)
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), NOTIFICATION_PERMISSION_REQUEST)
        }
        if (savedInstanceState == null) {
            webView.loadUrl(websiteUrl)
        } else {
            webView.restoreState(savedInstanceState)
        }
    }

    @Deprecated("Deprecated in Android API; retained for WebView camera permission compatibility")
    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == CAMERA_PERMISSION_REQUEST) {
            val request = pendingCameraRequest
            pendingCameraRequest = null
            if (request != null) {
                if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                } else {
                    request.deny()
                }
            }
        }
    }



    private inner class AndroidNotificationsBridge {
        @JavascriptInterface
        fun syncExpiryNotifications(json: String, reminderDays: Int) {
            try {
                getSharedPreferences("noodwijzer_notifications", MODE_PRIVATE)
                    .edit().putString("expiry_products", json).putInt("expiry_reminder_days", reminderDays.coerceIn(1, 365)).apply()
                ExpiryAlarmScheduler.schedule(this@MainActivity)
            } catch (_: Exception) {
                // Notifications are optional; inventory saving must continue to work.
            }
        }

        @JavascriptInterface
        fun testExpiryNotification(): String {
            return try {
                val manager = getSystemService(NOTIFICATION_SERVICE) as android.app.NotificationManager
                val channelId = "expiry_reminders"
                if (Build.VERSION.SDK_INT >= 26) {
                    manager.createNotificationChannel(
                        android.app.NotificationChannel(channelId, "Houdbaarheidsmeldingen", android.app.NotificationManager.IMPORTANCE_DEFAULT).apply {
                            description = "Waarschuwingen wanneer producten bijna verlopen"
                        }
                    )
                }
                if (!manager.areNotificationsEnabled()) return """{"ok":false,"reason":"disabled"}"""
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    return """{"ok":false,"reason":"permission"}"""
                }
                if (Build.VERSION.SDK_INT >= 26 && manager.getNotificationChannel(channelId)?.importance == android.app.NotificationManager.IMPORTANCE_NONE) {
                    return """{"ok":false,"reason":"channel"}"""
                }
                val openApp = PendingIntent.getActivity(
                    this@MainActivity, 3002, Intent(this@MainActivity, MainActivity::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                val notification = if (Build.VERSION.SDK_INT >= 26) {
                    android.app.Notification.Builder(this@MainActivity, channelId)
                } else {
                    @Suppress("DEPRECATION")
                    android.app.Notification.Builder(this@MainActivity)
                }.setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle("Testmelding NoodWijzer")
                    .setContentText("Meldingen werken op dit toestel.")
                    .setContentIntent(openApp)
                    .setAutoCancel(true)
                    .build()
                manager.notify(3002, notification)
                """{"ok":true}"""
            } catch (error: Exception) {
                """{"ok":false,"reason":"error","detail":${org.json.JSONObject.quote(error.message ?: "onbekende fout")}}"""
            }
        }

        @JavascriptInterface
        fun getExpiryNotificationDiagnostics(): String {
            return try {
                val manager = getSystemService(NOTIFICATION_SERVICE) as android.app.NotificationManager
                val channel = if (Build.VERSION.SDK_INT >= 26) manager.getNotificationChannel("expiry_reminders") else null
                val pending = PendingIntent.getBroadcast(
                    this@MainActivity, 2001,
                    Intent(this@MainActivity, ExpiryNotificationReceiver::class.java),
                    PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
                )
                val prefs = getSharedPreferences("noodwijzer_notifications", MODE_PRIVATE)
                val products = runCatching { org.json.JSONArray(prefs.getString("expiry_products", "[]") ?: "[]").length() }.getOrDefault(0)
                org.json.JSONObject().put("notificationsEnabled", manager.areNotificationsEnabled())
                    .put("permissionGranted", Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)
                    .put("channelEnabled", channel == null || channel.importance != android.app.NotificationManager.IMPORTANCE_NONE)
                    .put("alarmScheduled", pending != null)
                    .put("productsSynced", products)
                    .put("reminderDays", prefs.getInt("expiry_reminder_days", 30))
                    .toString()
            } catch (error: Exception) {
                org.json.JSONObject().put("error", error.message ?: "onbekende fout").toString()
            }
        }
    }

    private inner class AndroidBackupBridge {
        @JavascriptInterface
        fun saveBackup(json: String): Boolean {
            var backupUri: Uri? = null
            return try {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                    throw IllegalStateException("Back-ups naar Downloads vereisen Android 10 of hoger")
                }
                if (json.isBlank()) {
                    throw IllegalArgumentException("Er zijn geen gegevens om op te slaan")
                }

                val filename = "noodwijzer-backup-${System.currentTimeMillis()}.json"
                val bytes = json.toByteArray(Charsets.UTF_8)
                val values = ContentValues().apply {
                    put(MediaStore.MediaColumns.DISPLAY_NAME, filename)
                    put(MediaStore.MediaColumns.MIME_TYPE, "application/json")
                    put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    put(MediaStore.MediaColumns.IS_PENDING, 1)
                }
                backupUri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: throw IllegalStateException("Android kon geen bestand in Downloads aanmaken")

                contentResolver.openOutputStream(backupUri!!, "w")?.use { output ->
                    output.write(bytes)
                    output.flush()
                } ?: throw IllegalStateException("Android kon het back-upbestand niet openen")

                val published = ContentValues().apply {
                    put(MediaStore.MediaColumns.IS_PENDING, 0)
                }
                if (contentResolver.update(backupUri!!, published, null, null) != 1) {
                    throw IllegalStateException("Het back-upbestand kon niet worden afgerond")
                }

                runOnUiThread {
                    Toast.makeText(this@MainActivity, "Back-up opgeslagen in Downloads: $filename", Toast.LENGTH_LONG).show()
                }
                true
            } catch (error: Exception) {
                backupUri?.let { uri ->
                    try { contentResolver.delete(uri, null, null) } catch (_: Exception) {}
                }
                runOnUiThread {
                    Toast.makeText(this@MainActivity, "Back-up opslaan mislukt: ${error.message ?: "onbekende fout"}", Toast.LENGTH_LONG).show()
                }
                false
            }
        }
    }

    @Deprecated("Deprecated in Android API; retained for WebView file chooser compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == FILE_CHOOSER_REQUEST) {
            val result = if (resultCode == RESULT_OK && data?.data != null) {
                arrayOf(data.data!!)
            } else null
            fileChooserCallback?.onReceiveValue(result)
            fileChooserCallback = null
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        webView.evaluateJavascript(
            "if (document.querySelector('.screen.active')?.id !== 'overzicht' && typeof show === 'function') { show('overzicht'); 'handled'; } else { 'exit'; }"
        ) { result ->
            if (result == "\"exit\"") {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        }
    }

    override fun onDestroy() {
        fileChooserCallback?.onReceiveValue(null)
        pendingCameraRequest?.deny()
        pendingCameraRequest = null
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val FILE_CHOOSER_REQUEST = 1001
        private const val CAMERA_PERMISSION_REQUEST = 1002
        private const val NOTIFICATION_PERMISSION_REQUEST = 1003
    }
}
