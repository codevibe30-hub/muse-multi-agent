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
        return START_STICKY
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
            } catch (_: Throwable) {
                // Android menolak start dari latar: service akan dicoba lagi
                // saat aplikasi dibuka berikutnya.
            }
        }
    }
}
