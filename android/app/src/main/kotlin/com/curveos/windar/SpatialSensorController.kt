package com.curveos.windar

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import kotlin.math.PI

/**
 * Android XR-style 3-DoF head/device orientation tracker using GAME_ROTATION_VECTOR
 * (fallback: ROTATION_VECTOR). Streams smooth relative yaw/pitch degrees so floating
 * curved spatial panels stay anchored in the room as the user turns or tilts their phone.
 */
class SpatialSensorController(
    context: Context,
    private val onPose: (yawDeg: Float, pitchDeg: Float) -> Unit
) : SensorEventListener {
    private val sensorManager = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
    private val rotationSensor: Sensor? =
        sensorManager.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR)
            ?: sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)

    private val rotMatrix = FloatArray(9)
    private val orientation = FloatArray(3)
    private var baseYaw = 0f
    private var basePitch = 0f
    private var calibrated = false
    private var smoothYaw = 0f
    private var smoothPitch = 0f
    private var lastEmitMs = 0L
    private var running = false

    fun hasSensor(): Boolean = rotationSensor != null

    fun start() {
        if (running || rotationSensor == null) return
        calibrated = false
        running = sensorManager.registerListener(
            this,
            rotationSensor,
            SensorManager.SENSOR_DELAY_GAME
        )
    }

    fun stop() {
        if (!running) return
        sensorManager.unregisterListener(this)
        running = false
    }

    fun recenter() {
        calibrated = false
        smoothYaw = 0f
        smoothPitch = 0f
        onPose(0f, 0f)
    }

    override fun onSensorChanged(event: SensorEvent?) {
        event ?: return
        val now = System.currentTimeMillis()
        if (now - lastEmitMs < 28L) return // ~35 Hz calm silky motion
        lastEmitMs = now

        SensorManager.getRotationMatrixFromVector(rotMatrix, event.values)
        SensorManager.getOrientation(rotMatrix, orientation)

        val yaw = (orientation[0] * 180.0 / PI).toFloat()
        val pitch = (orientation[1] * 180.0 / PI).toFloat()

        if (!calibrated) {
            baseYaw = yaw
            basePitch = pitch
            calibrated = true
        }

        // Normalize wrap-around across ±180°
        var dYaw = yaw - baseYaw
        while (dYaw > 180f) dYaw -= 360f
        while (dYaw < -180f) dYaw += 360f
        val dPitch = (pitch - basePitch).coerceIn(-35f, 35f)
        dYaw = dYaw.coerceIn(-40f, 40f)

        smoothYaw += (dYaw - smoothYaw) * 0.22f
        smoothPitch += (dPitch - smoothPitch) * 0.22f
        onPose(smoothYaw, smoothPitch)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit
}
