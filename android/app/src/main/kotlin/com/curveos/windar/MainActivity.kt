package com.curveos.windar

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.TextureView
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.util.Locale

/**
 * Full-screen immersive native Activity hosting the WindAR transparent interface
 * layered above Camera2 rear/front passthrough, offline MediaPipe HandLandmarker,
 * and 3-DoF rotation-vector spatial tracking (Android XR-style passthrough VR).
 */
class MainActivity : ComponentActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var cameraTextureView: TextureView
    private lateinit var webView: WebView
    private lateinit var cameraController: Camera2Controller
    private lateinit var handTracker: HandTrackerEngine
    private lateinit var spatialSensor: SpatialSensorController

    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var cameraWantedAfterPermission = false
    private var handTrackingWantedAfterPermission = false
    private var handTrackingActive = false
    private var cameraActive = false
    private var pendingFacing = "back"

    private val cameraPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        val wantHand = handTrackingWantedAfterPermission
        val wantCam = cameraWantedAfterPermission
        cameraWantedAfterPermission = false
        handTrackingWantedAfterPermission = false

        if (granted && (wantCam || wantHand)) {
            startCameraInternal(pendingFacing)
            if (wantHand) startHandTrackingInternal()
        } else {
            notifyCameraStateToJs(false, cameraController.currentFacing, "Camera permission denied; using simulated feed.")
            if (wantHand) notifyHandStatusToJs(false, "Camera permission required for hand tracking.")
        }
    }

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = fileChooserCallback
        fileChooserCallback = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data!!
        val uris = mutableListOf<Uri>()
        val clip = data.clipData
        if (clip != null) {
            for (i in 0 until clip.itemCount) {
                uris.add(clip.getItemAt(i).uri)
            }
        } else if (data.data != null) {
            uris.add(data.data!!)
        }
        cb.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        applyImmersiveFullscreen()

        rootContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("#0D131A"))
        }

        cameraTextureView = TextureView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
                Gravity.CENTER
            )
            visibility = View.GONE
        }

        cameraController = Camera2Controller(this, cameraTextureView) { active, facing, message ->
            cameraActive = active
            runOnUiThread {
                cameraTextureView.visibility = if (active) View.VISIBLE else View.GONE
                notifyCameraStateToJs(active, facing, message)
            }
        }

        handTracker = HandTrackerEngine(
            context = this,
            textureView = cameraTextureView,
            onHandFrame = { frame ->
                runOnUiThread {
                    val js = String.format(
                        Locale.US,
                        "window.__onCurveOSHandFrame && window.__onCurveOSHandFrame(%b, %.4f, %.4f, %b, %.3f, %.4f, %.4f);",
                        frame.detected,
                        frame.x,
                        frame.y,
                        frame.pinching,
                        frame.confidence,
                        frame.thumbX,
                        frame.thumbY
                    )
                    webView.evaluateJavascript(js, null)
                }
            },
            onStatusChanged = { active, message ->
                handTrackingActive = active
                runOnUiThread { notifyHandStatusToJs(active, message) }
            }
        )

        spatialSensor = SpatialSensorController(this) { yawDeg, pitchDeg ->
            runOnUiThread {
                val js = String.format(
                    Locale.US,
                    "window.__onCurveOSSensorPose && window.__onCurveOSSensorPose(%.2f, %.2f);",
                    yawDeg,
                    pitchDeg
                )
                webView.evaluateJavascript(js, null)
            }
        }

        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.TRANSPARENT)
            overScrollMode = View.OVER_SCROLL_NEVER
            isLongClickable = false
            setOnLongClickListener { true }
        }

        rootContainer.addView(cameraTextureView)
        rootContainer.addView(webView)
        setContentView(rootContainer)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            @Suppress("DEPRECATION")
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
        }

        webView.addJavascriptInterface(
            CurveOSBridge(
                activity = this,
                requestCameraStart = { facing -> handleCameraStartRequest(facing, alsoStartHand = false) },
                requestCameraStop = {
                    handTracker.stop()
                    cameraController.stop()
                    cameraActive = false
                    cameraTextureView.visibility = View.GONE
                    notifyCameraStateToJs(false, cameraController.currentFacing, "Simulated camera feed active")
                },
                requestCameraSwitch = {
                    val (ok, msg) = cameraController.switchFacing()
                    JSONObject()
                        .put("ok", ok)
                        .put("facing", cameraController.currentFacing)
                        .put("message", msg)
                        .toString()
                },
                requestHandTrackingStart = { handleCameraStartRequest(cameraController.currentFacing, alsoStartHand = true) },
                requestHandTrackingStop = {
                    handTracker.stop()
                    handTrackingActive = false
                },
                requestRecenter = { spatialSensor.recenter() },
                getExtraStatus = { Triple(cameraController.currentFacing, handTrackingActive, spatialSensor.hasSensor()) }
            ),
            "CurveOSAndroid"
        )

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                if (!request.isForMainFrame) return false
                val uri = request.url
                return if (uri.host == "appassets.androidplatform.net") {
                    false
                } else {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        })
                    } catch (_: Exception) {
                    }
                    true
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest?) {
                request?.deny()
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    fileChooserCallback = null
                    false
                }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    moveTaskToBack(true)
                }
            }
        })

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")
    }

    private fun handleCameraStartRequest(facing: String, alsoStartHand: Boolean): String {
        pendingFacing = if (facing == "front") "front" else "back"
        val hasPerm = checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
        if (!hasPerm) {
            cameraWantedAfterPermission = true
            if (alsoStartHand) handTrackingWantedAfterPermission = true
            runOnUiThread { cameraPermissionLauncher.launch(Manifest.permission.CAMERA) }
            return JSONObject()
                .put("ok", false)
                .put("permissionRequested", true)
                .put("reason", "Requesting CAMERA permission…")
                .toString()
        }
        val camResult = if (!cameraActive || cameraController.currentFacing != pendingFacing) {
            startCameraInternal(pendingFacing)
        } else {
            JSONObject().put("ok", true).put("reason", "Camera already active.").put("permissionRequested", false)
        }
        if (alsoStartHand) {
            val (handOk, handMsg) = startHandTrackingInternal()
            return JSONObject()
                .put("ok", handOk)
                .put("permissionRequested", false)
                .put("reason", handMsg)
                .toString()
        }
        return camResult.toString()
    }

    private fun startCameraInternal(facing: String): JSONObject {
        runOnUiThread { cameraTextureView.visibility = View.VISIBLE }
        val (ok, msg) = cameraController.start(facing)
        if (!ok) {
            runOnUiThread { cameraTextureView.visibility = View.GONE }
        }
        return JSONObject().put("ok", ok).put("reason", msg).put("permissionRequested", false)
    }

    private fun startHandTrackingInternal(): Pair<Boolean, String> {
        val result = handTracker.start()
        handTrackingActive = result.first
        return result
    }

    private fun notifyCameraStateToJs(active: Boolean, facing: String, message: String) {
        val safeMsg = JSONObject.quote(message)
        val safeFacing = JSONObject.quote(facing)
        webView.evaluateJavascript(
            "window.__onCurveOSCameraState && window.__onCurveOSCameraState($active, $safeMsg, $safeFacing);",
            null
        )
    }

    private fun notifyHandStatusToJs(active: Boolean, message: String) {
        val safeMsg = JSONObject.quote(message)
        webView.evaluateJavascript(
            "window.__onCurveOSHandStatus && window.__onCurveOSHandStatus($active, $safeMsg);",
            null
        )
    }

    private fun applyImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) applyImmersiveFullscreen()
    }

    override fun onResume() {
        super.onResume()
        cameraController.onResume()
        spatialSensor.start()
        webView.onResume()
        webView.evaluateJavascript(
            "window.__onCurveOSDeviceStateChanged && window.__onCurveOSDeviceStateChanged();",
            null
        )
    }

    override fun onPause() {
        handTracker.stop()
        spatialSensor.stop()
        cameraController.onPause()
        webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        handTracker.release()
        spatialSensor.stop()
        cameraController.stop()
        webView.destroy()
        super.onDestroy()
    }
}
