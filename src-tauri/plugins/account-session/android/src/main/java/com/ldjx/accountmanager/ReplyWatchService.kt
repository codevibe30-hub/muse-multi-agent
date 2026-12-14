package com.ldjx.accountmanager

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

/**
 * Foreground service penjaga proses: tanpa ini Android membekukan/membunuh
 * proses saat aplikasi di latar atau layar mati, sehingga pemantau balasan
 * agent (Rust) dan polling grup (JS) berhenti dan notifikasi tidak pernah
 * terpicu. Service ini sendiri tidak membaca pesan apa pun; deteksi tetap
 * di lapisan Rust. Notifikasi persistennya kecil dan jujur.
 */
class ReplyWatchService : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            val notification = buildNotification()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
                )
            } else {
                startForeground(NOTIFICATION_ID, notification)
            }
            running = true
            recordStatus(this, true, "")
        } catch (e: Throwable) {
            running = false
            recordStatus(this, false, e.javaClass.simpleName + ": " + (e.message ?: ""))
        }
        return START_STICKY
    }

    override fun onDestroy() {
        running = false
        recordStatus(this, false, "service berhenti")
        super.onDestroy()
    }

    private fun buildNotification(): Notification {
        val manager = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Pemantau balasan agent",
                NotificationManager.IMPORTANCE_LOW
            )
            channel.description = "Menjaga aplikasi tetap bisa menerima balasan agent di latar"
            channel.setShowBadge(false)
            manager?.createNotificationChannel(channel)
        }
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        val pending = launchIntent?.let {
            PendingIntent.getActivity(
                this,
                0,
                it,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(applicationInfo.icon)
            .setContentTitle("Menunggu pesan agent")
            .setContentText("Notifikasi balasan agent aktif. Ketuk untuk membuka aplikasi.")
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .setShowWhen(false)
            .setContentIntent(pending)
            .build()
    }

    companion object {
        private const val CHANNEL_ID = "mma-reply-watch"
        private const val NOTIFICATION_ID = 990001
        private const val PREFS_NAME = "mma_watch_prefs"
        private const val PREF_ENABLED_KEY = "watch_enabled"

        @Volatile
        var running: Boolean = false

        private const val PREF_RUNNING_KEY = "watch_running"
        private const val PREF_ERROR_KEY = "watch_last_error"
        private const val PREF_STARTED_KEY = "watch_started_ms"

        fun recordStatus(context: Context, isRunning: Boolean, error: String) {
            context.applicationContext
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(PREF_RUNNING_KEY, isRunning)
                .putString(PREF_ERROR_KEY, error)
                .putLong(PREF_STARTED_KEY, System.currentTimeMillis())
                .apply()
        }

        fun status(context: Context): Triple<Boolean, Boolean, String> {
            val prefs = context.applicationContext
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val perm = if (Build.VERSION.SDK_INT >= 33) {
                context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) ==
                    android.content.pm.PackageManager.PERMISSION_GRANTED
            } else true
            return Triple(
                running || prefs.getBoolean(PREF_RUNNING_KEY, false),
                perm,
                prefs.getString(PREF_ERROR_KEY, "") ?: ""
            )
        }

        fun isEnabled(context: Context): Boolean =
            context.applicationContext
                .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getBoolean(PREF_ENABLED_KEY, true)

        fun setEnabled(context: Context, enabled: Boolean) {
            val appContext = context.applicationContext
            appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putBoolean(PREF_ENABLED_KEY, enabled)
                .apply()
            val intent = Intent(appContext, ReplyWatchService::class.java)
            try {
                if (enabled) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        appContext.startForegroundService(intent)
                    } else {
                        appContext.startService(intent)
                    }
                } else {
                    appContext.stopService(intent)
                }
            } catch (e: Throwable) {
                // Jangan diam: catat alasan gagal start supaya status di
                // Pengaturan bisa menampilkannya ke pengguna.
                recordStatus(appContext, false, e.javaClass.simpleName + ": " + (e.message ?: ""))
            }
        }
    }
}
