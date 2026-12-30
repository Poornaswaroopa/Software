package com.curveos.windar

import android.Manifest
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.os.StatFs
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.webkit.JavascriptInterface
import org.json.JSONObject

/**
 * Native Android API bridge injected into the WindAR WebView as `window.CurveOSAndroid`.
 * Respects Android runtime permissions and platform restrictions honestly.
 */
class CurveOSBridge(
    private val activity: MainActivity,
    private val requestCameraStart: (facing: String) -> String,
    private val requestCameraStop: () -> Unit,
    private val requestCameraSwitch: () -> String,
    private val requestHandTrackingStart: () -> String,
    private val requestHandTrackingStop: () -> Unit,
    private val requestRecenter: () -> Unit,
    private val getExtraStatus: () -> Triple<String, Boolean, Boolean> // (facing, handTrackingActive, hasGyro)
) {
    private var currentOrientationLabel: String = "landscape"

    @JavascriptInterface
    fun getDeviceInfoJson(): String {
        val dm = activity.resources.displayMetrics
        val pm = activity.packageManager
        val cm = activity.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val wm = activity.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
        val am = activity.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val btManager = activity.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val btAdapter = btManager?.adapter

        val activeNet = cm.activeNetwork
        val caps = activeNet?.let { cm.getNetworkCapabilities(it) }
        val wifiConnected = caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
        val transport = when {
            caps == null -> "Offline"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "Cellular"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Ethernet"
            else -> "Connected"
        }

        val maxVol = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
        val curVol = am.getStreamVolume(AudioManager.STREAM_MUSIC)
        val volPct = ((curVol.toFloat() / maxVol.toFloat()) * 100f).toInt().coerceIn(0, 100)
        val muted = am.isStreamMute(AudioManager.STREAM_MUSIC)

        val stat = StatFs(activity.filesDir.absolutePath)
        val totalBytes = stat.totalBytes
        val freeBytes = stat.availableBytes
        val usedBytes = (totalBytes - freeBytes).coerceAtLeast(0L)

        val btPermGranted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            activity.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED
        } else {
            true
        }

        val btEnabled = try {
            btAdapter?.isEnabled == true
        } catch (_: SecurityException) {
            false
        }

        val camPermGranted =
            activity.checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED

        val (facing, handActive, hasGyro) = getExtraStatus()

        return JSONObject().apply {
            put("manufacturer", Build.MANUFACTURER)
            put("model", Build.MODEL)
            put("androidVersion", Build.VERSION.RELEASE)
            put("sdkInt", Build.VERSION.SDK_INT)
            put("screenWidthPx", dm.widthPixels)
            put("screenHeightPx", dm.heightPixels)
            put("densityDpi", dm.densityDpi)
            put("hasCameraHardware", pm.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY))
            put("cameraPermissionGranted", camPermGranted)
            put("cameraFacing", facing)
            put("handTrackingSupported", true)
            put("handTrackingActive", handActive)
            put("hasSpatialGyro", hasGyro)
            put("wifiConnected", wifiConnected)
            put("wifiEnabled", wm?.isWifiEnabled == true)
            put("networkTransport", transport)
            put("bluetoothSupported", btAdapter != null)
            put("bluetoothEnabled", btEnabled)
            put("bluetoothPermissionGranted", btPermGranted)
            put("musicVolumePercent", volPct)
            put("musicMuted", muted)
            put("storageTotalBytes", totalBytes)
            put("storageFreeBytes", freeBytes)
            put("storageUsedBytes", usedBytes)
            put("orientation", currentOrientationLabel)
        }.toString()
    }

    @JavascriptInterface
    fun startNativeCamera(): String {
        return requestCameraStart(getExtraStatus().first)
    }

    @JavascriptInterface
    fun startNativeCameraFacing(facing: String): String {
        return requestCameraStart(facing)
    }

    @JavascriptInterface
    fun switchCameraFacing(): String {
        return requestCameraSwitch()
    }

    @JavascriptInterface
    fun startHandTracking(): String {
        return requestHandTrackingStart()
    }

    @JavascriptInterface
    fun stopHandTracking() {
        activity.runOnUiThread { requestHandTrackingStop() }
    }

    @JavascriptInterface
    fun recenterSpatial() {
        activity.runOnUiThread { requestRecenter() }
    }

    @JavascriptInterface
    fun stopNativeCamera() {
        activity.runOnUiThread { requestCameraStop() }
    }

    @JavascriptInterface
    fun launchApp(packageName: String, fallbackUrl: String): String {
        return try {
            val launchIntent = activity.packageManager.getLaunchIntentForPackage(packageName)
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                activity.startActivity(launchIntent)
                JSONObject()
                    .put("status", "launched-native")
                    .put("message", "Launched native app: $packageName")
                    .toString()
            } else {
                launchBrowserFallback(fallbackUrl, "$packageName not installed; opened web entry.")
            }
        } catch (e: Exception) {
            launchBrowserFallback(fallbackUrl, "App launch unavailable (${e.message}); opened web entry.")
        }
    }

    @JavascriptInterface
    fun launchUri(uriString: String, fallbackUrl: String): String {
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uriString)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(intent)
            JSONObject()
                .put("status", "launched-native")
                .put("message", "Opened URI handler: $uriString")
                .toString()
        } catch (_: Exception) {
            launchBrowserFallback(fallbackUrl, "No handler for $uriString; opened web fallback.")
        }
    }

    private fun launchBrowserFallback(url: String, message: String): String {
        return try {
            val webIntent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(webIntent)
            JSONObject()
                .put("status", "launched-browser")
                .put("message", message)
                .toString()
        } catch (e: Exception) {
            JSONObject()
                .put("status", "failed")
                .put("message", "Unable to open URL: ${e.message}")
                .toString()
        }
    }

    @JavascriptInterface
    fun openSystemSettings(panel: String): Boolean {
        return try {
            val intent = when (panel) {
                "wifi" -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        Intent(Settings.Panel.ACTION_WIFI)
                    } else {
                        Intent(Settings.ACTION_WIFI_SETTINGS)
                    }
                }
                "bluetooth" -> Intent(Settings.ACTION_BLUETOOTH_SETTINGS)
                "sound" -> Intent(Settings.ACTION_SOUND_SETTINGS)
                "display" -> Intent(Settings.ACTION_DISPLAY_SETTINGS)
                else -> Intent(Settings.ACTION_SETTINGS)
            }.apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun setBrightness(percent: Int) {
        val clamped = (percent / 100f).coerceIn(0.15f, 1.0f)
        activity.runOnUiThread {
            val lp = activity.window.attributes
            lp.screenBrightness = clamped
            activity.window.attributes = lp
        }
    }

    @JavascriptInterface
    fun setMusicVolume(percent: Int) {
        try {
            val am = activity.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
            val target = ((percent.coerceIn(0, 100) / 100f) * max).toInt()
            am.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0)
        } catch (_: SecurityException) {
            // Do Not Disturb policies on some Android versions restrict mute/volume changes
        }
    }

    @JavascriptInterface
    fun setMusicMuted(muted: Boolean) {
        try {
            val am = activity.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val flag = if (muted) AudioManager.ADJUST_MUTE else AudioManager.ADJUST_UNMUTE
            am.adjustStreamVolume(AudioManager.STREAM_MUSIC, flag, 0)
        } catch (_: SecurityException) {
        }
    }

    @JavascriptInterface
    fun setOrientation(mode: String) {
        currentOrientationLabel = mode
        activity.runOnUiThread {
            activity.requestedOrientation = when (mode) {
                "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                "sensor" -> ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR
                else -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            }
        }
    }

    @JavascriptInterface
    fun haptic(kind: String) {
        try {
            val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = activity.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                vm?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                activity.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            }
            if (vibrator?.hasVibrator() != true) return

            val effect = when (kind) {
                "activate" -> VibrationEffect.createOneShot(45, 210)
                "cancel" -> VibrationEffect.createOneShot(20, 90)
                else -> VibrationEffect.createOneShot(12, 80)
            }
            vibrator.vibrate(effect)
        } catch (_: Exception) {
        }
    }
}
