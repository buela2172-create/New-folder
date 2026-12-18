# Emergency Drone (G0985)

**Category:** Emergency | **Difficulty:** Easy  

Pilot an emergency rescue drone across 5 disaster zones to locate and airlift missing survivors before time runs out.

---

## Features

- **Smooth Drone Flight:** Responsive `WASD` / `Arrow Key` movement with easing, directional banking/tilt, hover bobbing, and ground shadow.
- **Survivor Detection System:** Hidden survivors appear as faint signals until detected within proximity or via **Radar Ping** (`Space`), triggering a highlight ring, detection burst animation, and immediate points.
- **Battery Management:** Battery drains while moving, recharges at the **⚡ CHARGE** station or `+` Battery Pads, shows a **Low Battery** warning at `≤25%`, and stops movement at `0%` until recharged.
- **Timer & Scoring:** Live `MM:SS` remaining-time countdown, immediate points for detections (`+25`), rescues (`+100`), battery pads (`+50`), and remaining-battery bonuses.
- **Audio & Mute Toggle:** Synthesized Web Audio API background music, rotor hum, detection/rescue chimes, and level-complete fanfare with a `🔊 / 🔇` mute button.
- **Responsive & Touch-Friendly:** Works on desktop, tablet, and mobile screens with an on-screen D-pad and `RADAR` button.

---

## Controls

| Action | Desktop | Mobile / Tablet |
| --- | --- | --- |
| **Fly Drone** | `W` `A` `S` `D` or `Arrow Keys` | On-screen D-Pad (`▲` `▼` `◀` `▶`) |
| **Radar Ping** | `Space` | `RADAR` button |
| **Rescue Survivor** | Hover over `SOS` beacon | Hover over `SOS` beacon |
| **Mute / Unmute** | Click `🔊` | Tap `🔊` |
| **Restart Level** | Click `↻` | Tap `↻` |

---

## Five Levels

1. **Forest Search** — Locate and rescue **3** hidden hikers under the dense forest canopy.
2. **Flood Rescue** — Airlift **4** stranded residents from a flooded town while avoiding floating debris.
3. **Mountain Rescue** — Navigate snowy mountain ridges, trees, and crosswinds to save **5** climbers.
4. **City Emergency** — Search damaged city blocks and avoid smoking rubble to rescue **6** survivors.
5. **Final Rescue Mission** *(Unlocked after Level 4)* — Brave a nighttime storm across a combined disaster zone to rescue **8** survivors and complete the game.

---

## How to Run

1. Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox, Safari).
2. *(Optional)* Serve locally with any static server, for example:
   ```bash
   npx serve .
   ```
   and open the displayed `localhost` URL.
