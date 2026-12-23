# Grip Angle Sensor Report

- **Phone model:** Vivo iQOO Neo 9 Pro
- **OS version:** Android 16
- **Browser version:** Chrome 159.0.8154.107 (mobile)
- **Landscape orientation:** camera on the left, charging port on the right (auto-rotate on)
- **Certificate / permission steps:** installed the mkcert root CA on the phone as a CA certificate (Settings, Encryption and credentials, "Install anyway"), opened the page over HTTPS from the laptop on the phone's hotspot, tapped the enable button and allowed motion access. `Secure context` was `true` and both orientation and motion showed `granted`.

## How the readings were taken

- Left, right, up and down are tilts of roughly 40 to 45 degrees from the grip's neutral pose. They are not exact angles.
- **Grip 1 (flat)** comes from an export of the current `motion-test.html` recorder. I used the peak of each slow movement and the median of `neutral_hold`.
- **Grips 2 and 3** were read by hand from screenshots of an older copy of `motion-test.html` that printed only `beta` and `gamma`. **`alpha` was not captured for these two grips**, so those cells say "n/a" instead of a made-up number.
- `absolute` was `false` for every orientation event, so `alpha` is relative and not a compass heading.

## Grip 1: screen flat (facing up)

| Position | alpha | beta | gamma | Notes |
|---|---|---|---|---|
| Neutral | 358.5 | 1.9 | 2.6 | Steady, `alpha` sits right at the 0/360 boundary |
| Left | 0.6 | -38.7 | 3.8 | `beta` goes negative |
| Right | 0.7 | 39.2 | 0.7 | `beta` goes positive |
| Up | 6.6 | 4.0 | -48.0 | `gamma` goes negative |
| Down | 0.0 | 1.5 | 42.0 | `gamma` goes positive |

## Grip 2: tilted about 45 degrees

| Position | alpha | beta | gamma | Notes |
|---|---|---|---|---|
| Neutral | n/a | 0.9 | -45.4 | `gamma` shows the 45 degree tilt |
| Left | n/a | -45.1 | 3.2 | `beta` goes negative |
| Right | n/a | 45.2 | -0.6 | `beta` goes positive, mirror of left |
| Up | n/a | 0.4 | -88.1 | Lifting the far edge another 45 degrees takes `gamma` near -90 |
| Down | n/a | 1.8 | -12.2 | Lowering the far edge brings `gamma` back toward flat |

## Grip 3: upright (facing me)

| Position | alpha | beta | gamma | Notes |
|---|---|---|---|---|
| Neutral | n/a | 0.3 | -89.9 | `gamma` sits at about -90 when upright |
| Left | n/a | -92.8 | 81.7 | `gamma` flips from -89.9 to +81.7 and `beta` passes -90 |
| Right | n/a | 85.4 | 82.0 | `gamma` stays near +82, so it does not mirror the left side |
| Up | n/a | 174.2 | 32.1 | Leaning back past vertical makes `beta` jump to about 174 |
| Down | n/a | 3.2 | -31.1 | `beta` drops back near 0 |

## Observations

- On the flat grip, left and right move `beta` and up and down move `gamma`. The sign flips with direction (left negative, right positive; up negative, down positive).
- Near upright, the axes swap. `gamma` sits near -90, and tilting left or right makes both `beta` and `gamma` jump by large amounts, with a sign flip in `gamma`.
- Leaning the upright grip back past vertical makes `beta` jump to about 174 degrees in one step.
- `alpha` wrapped across 0/360 degrees 35 times in the flat-grip recording. It never jumped by other amounts, so any code using `alpha` needs to handle the wrap.
- No `null` or missing values appeared in the flat-grip recording (5,582 orientation events checked).
- `alpha` is not recorded for grips 2 and 3 (see above). I can add it later if a maintainer wants it.
