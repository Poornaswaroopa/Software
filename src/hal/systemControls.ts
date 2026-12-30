/**
 * Honest abstraction over host hardware controls.
 * Web browsers cannot toggle OS Wi-Fi radios, Bluetooth adapters, or screen backlight hardware.
 * When embedded inside CURVEOS native shell (Tauri / Android XR / Wayland daemon),
 * these methods bind to system D-Bus / Binder services.
 */
export interface ControlBindingStatus {
  control: 'wifi' | 'bluetooth' | 'brightness' | 'sound';
  binding: 'simulated' | 'native-ipc';
  note: string;
}

export const SYSTEM_CONTROL_BINDINGS: Record<ControlBindingStatus['control'], ControlBindingStatus> = {
  wifi: {
    control: 'wifi',
    binding: 'simulated',
    note: 'Simulated state in browser runtime. Native build binds to NetworkManager / Android WifiManager.',
  },
  bluetooth: {
    control: 'bluetooth',
    binding: 'simulated',
    note: 'Simulated toggle & pairing list. Native build binds to BlueZ / Android BluetoothAdapter.',
  },
  brightness: {
    control: 'brightness',
    binding: 'simulated',
    note: 'Live optical CSS luminance trim applied to WindAR. Native build drives micro-OLED panel duty cycle.',
  },
  sound: {
    control: 'sound',
    binding: 'simulated',
    note: 'Controls CURVEOS Web Audio synth gain directly; host OS master volume requires native daemon.',
  },
};
