# City Drive Prototype

Lightweight web driving prototype (Three.js) inspired by modern open-world racers. Now includes start menu with multiple car types, analog dial speedometer, expanded colorful city, ramps, collision bounce, and selectable transmission.

## Features
- Multiple car configurations (Sprint / Muscle / Hyper) each with unique mass, torque curve, aero drag, wheel radius, top speed.
- Start Menu: select car + transmission (Automatic / Manual) before spawning.
- Analog dial speedometer (0–360 km/h) with ticks and dynamic needle.
- Simplified RWD physics: torque curve, gear ratios, drag, rolling resistance, lateral damping (reduced glide) + vertical bounce.
- Manual / Automatic transmission toggle (M) with shifting (Q/E in manual).
- Basic chase and hood camera (C) with menu pre-spawn idle state.
- Expanded colorful procedural city (bigger grid) with building colliders.
- Ramps and collision bounce (car gains upward impulse when hitting buildings/ramps edges).
- Ambient traffic following loop waypoints with avoidance.
- HUD: text stats + analog dial, RPM, gear, mode, FPS, transient messages.
- Pause (P) overlay and reset car (R).
- Fixed-step physics (120Hz) + variable render.

## Controls
W / Up    Throttle
S / Down  Brake / Reverse
A / D     Steer
Space     Handbrake
Q / E     Shift Down / Up (Manual)
M         Toggle Auto/Manual
P         Pause
R         Reset Car
C         Camera Mode

## Running
1. Serve folder via a local static server (ES module import requires HTTP):

For quick Python (if installed): `python -m http.server 8000`
Then open: http://localhost:8000/

On Windows PowerShell (Node): `npx serve .`

2. Drive.

## Structure
- `index.html` – Canvas + HUD + start menu + analog dial canvas.
- `src/main.js` – Bootstraps engine loop, handles menu -> game transition.
- `src/config/Cars.js` – Car configuration catalog.
- `src/physics/Car.js` – Vehicle dynamics (configs, wheels, vertical physics, bounce).
- `src/physics/Transmission.js` – Gear logic.
- `src/controls/InputController.js` – Keyboard input mapping.
- `src/ui/HUD.js` – Text UI overlay.
- `src/ui/AnalogSpeedometer.js` – Dial speedometer.
- `src/environment/City.js` – Procedural city + colliders + ramps.
- `src/traffic/TrafficManager.js` – Simple AI traffic.

## Tuning Points
- Adjust torque curve in `Car.js` for different engine feel.
- Gear ratios & redline in `Transmission.js`.
- Traffic count in `main.js` TrafficManager instantiation.
- City density: `size` and `blockSize` in `City` constructor.

## Roadmap Ideas
- Suspension / wheel raycast + proper contact forces.
- Tire slip model & lateral forces (Pacejka-lite).
- Braking distribution + ABS simulation.
- Mini-map & waypoint routing.
- Time-of-day cycle + HDR sky + weather.
- Audio (engine pitch vs rpm, tire scrub, collision thuds).
- Gamepad support & control remapping.
- GLTF vehicle & building assets with PBR materials & environment map.
- UI customization & photo mode.

## Disclaimer
Not a full Forza-level simulator—this is a scaffold to extend. Physics are deliberately simplified for clarity and performance in a single file.

Enjoy hacking on it!
