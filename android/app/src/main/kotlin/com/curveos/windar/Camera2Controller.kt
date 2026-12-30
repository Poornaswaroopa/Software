package com.curveos.windar

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Matrix
import android.graphics.RectF
import android.graphics.SurfaceTexture
import android.hardware.camera2.CameraAccessException
import android.hardware.camera2.CameraCaptureSession
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraDevice
import android.hardware.camera2.CameraManager
import android.hardware.camera2.CaptureRequest
import android.os.Handler
import android.os.HandlerThread
import android.util.Size
import android.view.Surface
import android.view.TextureView
import android.view.WindowManager

/**
 * Lightweight native Camera2 passthrough preview rendered behind the transparent WindAR WebView.
 * Uses rear-facing camera when present (fallback to any camera) and reports errors honestly.
 */
class Camera2Controller(
    private val context: Context,
    private val textureView: TextureView,
    private val onStateChanged: (active: Boolean, message: String) -> Unit
) {
    private val manager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
    private var backgroundThread: HandlerThread? = null
    private var backgroundHandler: Handler? = null
    private var cameraDevice: CameraDevice? = null
    private var captureSession: CameraCaptureSession? = null
    private var previewSize: Size = Size(1280, 720)
    private var desiredActive = false

    private val surfaceListener = object : TextureView.SurfaceTextureListener {
        override fun onSurfaceTextureAvailable(surface: SurfaceTexture, width: Int, height: Int) {
            if (desiredActive) openCamera(width, height)
        }

        override fun onSurfaceTextureSizeChanged(surface: SurfaceTexture, width: Int, height: Int) {
            configureTransform(width, height)
        }

        override fun onSurfaceTextureDestroyed(surface: SurfaceTexture): Boolean {
            closeCameraInternal()
            return true
        }

        override fun onSurfaceTextureUpdated(surface: SurfaceTexture) = Unit
    }

    init {
        textureView.surfaceTextureListener = surfaceListener
    }

    fun start(): Pair<Boolean, String> {
        desiredActive = true
        if (findCameraId() == null) {
            desiredActive = false
            return Pair(false, "No compatible camera hardware detected on this device.")
        }
        startBackgroundThread()
        if (textureView.isAvailable) {
            openCamera(textureView.width, textureView.height)
            return Pair(true, "Opening Android Camera2 passthrough…")
        }
        return Pair(true, "Initializing Camera2 surface…")
    }

    fun stop() {
        desiredActive = false
        closeCameraInternal()
        stopBackgroundThread()
    }

    fun onPause() {
        closeCameraInternal()
        stopBackgroundThread()
    }

    fun onResume() {
        if (desiredActive) {
            startBackgroundThread()
            if (textureView.isAvailable) {
                openCamera(textureView.width, textureView.height)
            }
        }
    }

    private fun findCameraId(): String? {
        return try {
            var fallback: String? = null
            for (id in manager.cameraIdList) {
                val chars = manager.getCameraCharacteristics(id)
                val facing = chars.get(CameraCharacteristics.LENS_FACING)
                if (facing == CameraCharacteristics.LENS_FACING_BACK) {
                    return id
                }
                if (fallback == null) fallback = id
            }
            fallback
        } catch (_: CameraAccessException) {
            null
        }
    }

    private fun pickPreviewSize(cameraId: String): Size {
        return try {
            val chars = manager.getCameraCharacteristics(cameraId)
            val map = chars.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP)
            val choices = map?.getOutputSizes(SurfaceTexture::class.java) ?: return Size(1280, 720)
            choices
                .filter { it.width <= 1920 && it.height <= 1080 }
                .maxByOrNull { it.width * it.height }
                ?: choices.firstOrNull()
                ?: Size(1280, 720)
        } catch (_: Exception) {
            Size(1280, 720)
        }
    }

    @SuppressLint("MissingPermission")
    private fun openCamera(viewWidth: Int, viewHeight: Int) {
        val camId = findCameraId()
        if (camId == null) {
            onStateChanged(false, "No camera device available.")
            return
        }
        previewSize = pickPreviewSize(camId)
        configureTransform(viewWidth, viewHeight)

        try {
            closeCameraInternal()
            manager.openCamera(
                camId,
                object : CameraDevice.StateCallback() {
                    override fun onOpened(camera: CameraDevice) {
                        cameraDevice = camera
                        createPreviewSession(camera)
                    }

                    override fun onDisconnected(camera: CameraDevice) {
                        camera.close()
                        cameraDevice = null
                        onStateChanged(false, "Camera disconnected.")
                    }

                    override fun onError(camera: CameraDevice, error: Int) {
                        camera.close()
                        cameraDevice = null
                        onStateChanged(false, "Camera2 error code: $error")
                    }
                },
                backgroundHandler
            )
        } catch (e: Exception) {
            onStateChanged(false, e.message ?: "Failed to open Android Camera2.")
        }
    }

    private fun createPreviewSession(camera: CameraDevice) {
        try {
            val texture = textureView.surfaceTexture ?: return
            texture.setDefaultBufferSize(previewSize.width, previewSize.height)
            val surface = Surface(texture)

            val requestBuilder = camera.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW).apply {
                addTarget(surface)
                set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_PICTURE)
            }

            @Suppress("DEPRECATION")
            camera.createCaptureSession(
                listOf(surface),
                object : CameraCaptureSession.StateCallback() {
                    override fun onConfigured(session: CameraCaptureSession) {
                        if (cameraDevice == null) return
                        captureSession = session
                        try {
                            session.setRepeatingRequest(requestBuilder.build(), null, backgroundHandler)
                            onStateChanged(true, "Live Android Camera2 passthrough active (no SLAM)")
                        } catch (e: Exception) {
                            onStateChanged(false, e.message ?: "Camera preview request failed.")
                        }
                    }

                    override fun onConfigureFailed(session: CameraCaptureSession) {
                        onStateChanged(false, "Camera2 preview session configuration failed.")
                    }
                },
                backgroundHandler
            )
        } catch (e: Exception) {
            onStateChanged(false, e.message ?: "Unable to start Camera2 session.")
        }
    }

    private fun configureTransform(viewWidth: Int, viewHeight: Int) {
        if (viewWidth == 0 || viewHeight == 0) return
        val wm = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager
        @Suppress("DEPRECATION")
        val rotation = wm.defaultDisplay.rotation
        val matrix = Matrix()
        val viewRect = RectF(0f, 0f, viewWidth.toFloat(), viewHeight.toFloat())
        val bufferRect = RectF(0f, 0f, previewSize.height.toFloat(), previewSize.width.toFloat())
        val centerX = viewRect.centerX()
        val centerY = viewRect.centerY()

        if (rotation == Surface.ROTATION_90 || rotation == Surface.ROTATION_270) {
            bufferRect.offset(centerX - bufferRect.centerX(), centerY - bufferRect.centerY())
            matrix.setRectToRect(viewRect, bufferRect, Matrix.ScaleToFit.FILL)
            val scale = maxOf(
                viewHeight.toFloat() / previewSize.height,
                viewWidth.toFloat() / previewSize.width
            )
            matrix.postScale(scale, scale, centerX, centerY)
            matrix.postRotate((90 * (rotation - 2)).toFloat(), centerX, centerY)
        } else if (rotation == Surface.ROTATION_180) {
            matrix.postRotate(180f, centerX, centerY)
        }
        textureView.post { textureView.setTransform(matrix) }
    }

    private fun closeCameraInternal() {
        try {
            captureSession?.close()
            captureSession = null
        } catch (_: Exception) {
        }
        try {
            cameraDevice?.close()
            cameraDevice = null
        } catch (_: Exception) {
        }
    }

    private fun startBackgroundThread() {
        if (backgroundThread != null) return
        val t = HandlerThread("CurveOSCamera").apply { start() }
        backgroundThread = t
        backgroundHandler = Handler(t.looper)
    }

    private fun stopBackgroundThread() {
        backgroundThread?.quitSafely()
        try {
            backgroundThread?.join(500)
        } catch (_: InterruptedException) {
        }
        backgroundThread = null
        backgroundHandler = null
    }
}
