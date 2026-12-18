# Android Chrome Motion Sensor Report

## Device & Environment
- **Phone Model:** Motorola Edge 60 Pro
- **Android Version:** `Android 17`
- **Chrome Version:** `159.0.8154.58`
- **Test URL:** `https://<local-ip>:5173/motion-test.html`
- **Secure Context:** `true`
- **Permission Status:** `orientation: granted, motion: granted`
- **Phone Orientation:** Started in portrait, then changed to landscape, then tilted left, right, forward and backward, then back to landscape and then back to portrait.

---

## Sensor Readings by Movement

| Movement | `beta` (°) | `gamma` (°) |
| :--- | :--- | :--- | :--- |
| **Neutral** | `-2.1` to `0.1` | `-70.5` to `-70.1` | 
| **Tilt Left** | `-23.3` → `-41.8` | `-69.0` to `-70.1` |
| **Tilt Right** | `41.3` → `56.9` | `-64.4` to `-58.2` |
| **Tilt Forward** | `-1.0` to `-0.3` | `-55.1` → `-24.2` |
| **Tilt Back** | `172.3` to `178.3` | `89.8` → `28.3` |

---

## Peak Rotation Rates (Swing)

| Axis | Peak Value Observed (°/s) |
| :--- | :--- |
| **`rotA`** | `37` / `-39` |
| **`rotB`** | `70` / `-49` |
| **`rotG`** | `115` / `-90` |



---

## Permissions & Certificate Setup Notes
- **Permission Prompt:** `No permission prompt, clicking enable motion starts the test`
- **Certificate Steps:** `Updated SETUP.md for Android certificate installation steps Settings > Security & privacy > More security & privacy > Encryption & credentials > Install a certificate > CA certificate`
- **Errors:** None observed; `Secure context: true` and both sensors reported `granted`.
