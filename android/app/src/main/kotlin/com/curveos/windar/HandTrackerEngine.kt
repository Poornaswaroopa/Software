package com.curveos.windar

import android.content.Context
import android.graphics.Bitmap
import android.os.SystemClock
import android.view.TextureView
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.core.Delegate
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.handlandmarker.HandLandmarker
import com.google.mediapipe.tasks.vision.handlandmarker.HandLandmarkerResult
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.hypot

data class HandFrame(
    val detected: Boolean,
    val x: Float,          // Normalized [0..1] viewport coordinate (Index Tip #8)
    val y: Float,
    val pinching: Boolean, // Thumb Tip (#4) near Index Tip (#8)
    val confidence: Float,
    val thumbX: Float,
    val thumbY: Float,
    val wristX: Float,
    val wristY: Float
)

/**
 * Offline on-device MediaPipe HandLandmarker tracker running directly on Android.
 * Samples frames from the live Camera2 TextureView (so coordinates already match
 * screen rotation & aspect ratio across OEM devices) and streams Index Tip (#8)
 * plus Thumb-Index Pinch gestures into the WindAR HoldEngine.
 */
class HandTrackerEngine(
    private val context: Context,
    private val textureView: TextureView,
    private val onHandFrame: (HandFrame) -> Unit,
    private val onStatusChanged: (active: Boolean, message: String) -> Unit
) {
    private var handLandmarker: HandLandmarker? = null
    private var scheduler: ScheduledExecutorService? = null
    private var sampleTask: ScheduledFuture<*>? = null
    private val isProcessing = AtomicBoolean(false)
    private val active = AtomicBoolean(false)

    // Smoothing (EMA) + pinch hysteresis for calm Vision-grade stability
    private var smoothX = 0.5f
    private var smoothY = 0.5f
    private var hasSeeded = false
    private var lastPinch = false
    private var lastFrameMs = 0L

    private val modelAssetPath = "hand_landmarker.task"

    fun start(): Pair<Boolean, String> {
        if (active.get()) return Pair(true, "On-device hand tracking already active.")
        return try {
            ensureLandmarker()
            active.set(true)
            hasSeeded = false
            lastPinch = false
            startSamplingLoop()
            onStatusChanged(true, "MediaPipe hand tracking active (show your index finger).")
            Pair(true, "MediaPipe hand tracking active.")
        } catch (e: Exception) {
            active.set(false)
            val msg = "Hand tracking init failed: ${e.message ?: "unknown error"}"
            onStatusChanged(false, msg)
            Pair(false, msg)
        }
    }

    fun stop() {
        active.set(false)
        sampleTask?.cancel(true)
        sampleTask = null
        scheduler?.shutdownNow()
        scheduler = null
        isProcessing.set(false)
        onStatusChanged(false, "Hand tracking stopped.")
    }

    fun release() {
        stop()
        try {
            handLandmarker?.close()
        } catch (_: Exception) {
        }
        handLandmarker = null
    }

    private fun ensureLandmarker() {
        if (handLandmarker != null) return
        // Try CPU first for universal stability across Android phones/emulators; GPU can fail on some drivers
        handLandmarker = try {
            buildLandmarker(Delegate.CPU)
        } catch (_: Exception) {
            buildLandmarker(Delegate.GPU)
        }
    }

    private fun buildLandmarker(delegate: Delegate): HandLandmarker {
        val baseOptions = BaseOptions.builder()
            .setDelegate(delegate)
            .setModelAssetPath(modelAssetPath)
            .build()

        val options = HandLandmarker.HandLandmarkerOptions.builder()
            .setBaseOptions(baseOptions)
            .setRunningMode(RunningMode.LIVE_STREAM)
            .setNumHands(1)
            .setMinHandDetectionConfidence(0.45f)
            .setMinHandPresenceConfidence(0.45f)
            .setMinTrackingConfidence(0.45f)
            .setResultListener { result: HandLandmarkerResult, _ ->
                isProcessing.set(false)
                handleResult(result)
            }
            .setErrorListener { error ->
                isProcessing.set(false)
                onStatusChanged(false, "Hand tracker error: ${error.message}")
            }
            .build()

        return HandLandmarker.createFromOptions(context, options)
    }

    private val mainHandler = android.os.Handler(android.os.Looper.getMainLooper())

    private fun startSamplingLoop() {
        val exec = Executors.newSingleThreadScheduledExecutor { r ->
            Thread(r, "CurveOSHandSampler").apply { isDaemon = true }
        }
        scheduler = exec
        // ~15 fps balanced inference rate: responsive tracking without overheating
        sampleTask = exec.scheduleAtFixedRate({
            if (!active.get() || !textureView.isAvailable) return@scheduleAtFixedRate
            val lm = handLandmarker ?: return@scheduleAtFixedRate
            if (!isProcessing.compareAndSet(false, true)) return@scheduleAtFixedRate

            mainHandler.post {
                if (!active.get() || !textureView.isAvailable) {
                    isProcessing.set(false)
                    return@post
                }
                val bmp: Bitmap? = try {
                    val targetW = 320
                    val targetH = ((textureView.height.toFloat() / textureView.width.coerceAtLeast(1)) * targetW)
                        .toInt()
                        .coerceIn(160, 320)
                    textureView.getBitmap(targetW, targetH)
                } catch (_: Exception) {
                    null
                }
                if (bmp == null) {
                    isProcessing.set(false)
                    return@post
                }
                exec.execute {
                    try {
                        val now = SystemClock.uptimeMillis()
                        val safeTs = if (now <= lastFrameMs) lastFrameMs + 1L else now
                        lastFrameMs = safeTs
                        val mpImage = BitmapImageBuilder(bmp).build()
                        lm.detectAsync(mpImage, safeTs)
                    } catch (_: Exception) {
                        isProcessing.set(false)
                    }
                }
            }
        }, 160L, 70L, TimeUnit.MILLISECONDS)
    }

    private fun handleResult(result: HandLandmarkerResult) {
        if (!active.get()) return
        val landmarksList = result.landmarks()
        if (landmarksList.isEmpty() || landmarksList[0].size < 9) {
            hasSeeded = false
            lastPinch = false
            onHandFrame(
                HandFrame(
                    detected = false,
                    x = smoothX,
                    y = smoothY,
                    pinching = false,
                    confidence = 0f,
                    thumbX = smoothX,
                    thumbY = smoothY,
                    wristX = smoothX,
                    wristY = smoothY
                )
            )
            return
        }

        val lm = landmarksList[0]
        val indexTip = lm[8]
        val thumbTip = lm[4]
        val wrist = lm[0]

        val rawX = indexTip.x().coerceIn(0f, 1f)
        val rawY = indexTip.y().coerceIn(0f, 1f)

        val alpha = 0.42f
        if (!hasSeeded) {
            smoothX = rawX
            smoothY = rawY
            hasSeeded = true
        } else {
            smoothX += (rawX - smoothX) * alpha
            smoothY += (rawY - smoothY) * alpha
        }

        // Thumb-to-index pinch with hysteresis so natural tremor doesn't spam click events
        val pinchDist = hypot((indexTip.x() - thumbTip.x()).toDouble(), (indexTip.y() - thumbTip.y()).toDouble()).toFloat()
        val pinching = if (lastPinch) pinchDist < 0.072f else pinchDist < 0.052f
        lastPinch = pinching

        val conf = result.handednesses().firstOrNull()?.firstOrNull()?.score() ?: 0.85f

        onHandFrame(
            HandFrame(
                detected = true,
                x = smoothX,
                y = smoothY,
                pinching = pinching,
                confidence = conf,
                thumbX = thumbTip.x().coerceIn(0f, 1f),
                thumbY = thumbTip.y().coerceIn(0f, 1f),
                wristX = wrist.x().coerceIn(0f, 1f),
                wristY = wrist.y().coerceIn(0f, 1f)
            )
        )
    }
}
