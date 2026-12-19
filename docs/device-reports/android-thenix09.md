# Android Motion Sensor Test Report

# # Device Details

Tested by: thenix09

Device: OnePlus Nord

Android version: Android 16

Browser: Google Chrome 159.0.8154.112 (64-bit)

Test date: 19 December 2026

Orientation: Landscape, with the original top of the phone pointing left

# # HTTPS and Certificate Setup

1. Installed mkcert v1.4.4 on Windows.

2. Created a local CA using `mkcert -install`.

3. Generated HTTPS certificates using the laptop's Wi-Fi IP.

4. Transferred `rootCA.pem` to the phone using USB.

5. Installed the CA certificate through Android settings.

6. Connected both devices to the same Wi-Fi network.

7. Started the development server and opened the motion test page in Chrome.

# # Motion Sensor Readings

| Movement | Beta | Gamma | rotA | rotB | rotG |

|---|---:|---:|---:|---:|---:|

| Neutral | 1.3 | -87.4 | 0 | -5 | 4 |

| Left tilt | -20.7 | -86.9 | 6 | 4 | 5 |

| Right tilt | 27.7 | -74.7 | 1 | 2 | 1 |

| Forward tilt | -0.4 | -39.6 | -1 | 1 | 2 |

| Backward tilt | -178.7 | 62.4 | -19 | -7 | -2 |

| Swing | -4.9 | -84.7 | 16 | 0 | 9 |


## Peak Swing Rotation

Highest absolute values observed in sampled video frames:

- rotA: 249 degrees/sec
- rotB: 83 degrees/sec
- rotG: 146 degrees/sec

These values were obtained from the recorded swing test by sampling five frames per second.

# # Observations

- Both orientation and motion permissions were granted.

- Beta became negative during left tilt and positive during right tilt.

- Gamma changed significantly during forward and backward movements.

- Rotation readings changed when the phone was moved.

- The event counters reached 8,034 orientation events and 32,789 motion events.

- The HTTPS certificate setup worked successfully on Android.

# # Result

PASS: Android Chrome successfully reported orientation and motion sensor data over HTTPS.

A screen recording demonstrating the sensor response will be attached to the pull request.


