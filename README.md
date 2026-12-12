# Claw gantry controller

One-page React + TypeScript + Tailwind app that controls the ESP32 over its own Wi-Fi.

## 1. Flash the ESP32
Open `esp32/claw_controller.ino` in Arduino IDE (ESP32 board package 3.x).
- Check your Wi-Fi details at the top (`WIFI_SSID` and `WIFI_PASSWORD`).
- Set `enabled` to `true` in `axes[]` for the axis your motor is wired to.
- Upload to the ESP32.

## 2. Access the Website

### Option A: Open directly from the ESP32 (No Node.js needed!)
The ESP32 now hosts the full web controller directly from its flash memory:
1. Connect your phone or laptop to your Wi-Fi (or to the **XYZ-Hoist** fallback hotspot, password `Hoist1234`).
2. Open your browser and go to:
   - **`http://claw.local`** (mDNS works on any phone or laptop, even if the IP is random!)
   - Or open the IP address printed in the Arduino Serial Monitor (e.g., `http://192.168.1.xxx`).

### Option B: Run locally with Vite (For development)
1. Run `npm run dev`.
2. Open `http://localhost:5173`.
3. The website will automatically connect via `claw.local` or you can click **Auto-detect** in the header to find the ESP32's random IP!
