# Motion Grip Test Report

Phone Model- Poco M6 Pro 
Android Version- Android 15
Chrome Version- 143.0.7499.146
Landscape Rotation- Camera on the left


## Grip 1: Screen Flat (facing up)

| Position | alpha | beta | gamma | Notes |
| --- | --- | --- | --- | --- |
| Neutral | 6.6 | -0.3 | -2.7 | `orientEvents`: 18435; `rotA/B/G`: -4, 3, 5 |
| Left | 37.3 | -2.6 | -5.3 | `orientEvents`: 19695; `alpha` shifted to 37.3 |
| Right | 310.0 | 2.8 | 0.1 | `orientEvents`: 21213; `alpha` wrapped to 310.0 |
| Up | 4.7 | -3.8 | -39.2 | `orientEvents`: 25755; large `gamma` jump to -39.2 |
| Down | 8.3 | 24.1 | -4.0 | `orientEvents`: 29421; `beta` rose to 24.1 |

## Grip 2: Tilted ~45°

| Position | alpha | beta | gamma | Notes |
| --- | --- | --- | --- | --- |
| Neutral | 4.4 | -30.8 | -2.3 | `orientEvents`: 30441; `beta` at -30.8 |
| Left | 40.7 | -2.9 | -45.3 | `orientEvents`: 32703; `gamma` dropped to -45.3 |
| Right | 340.0 | -8.4 | -43.9 | `orientEvents`: 35223; `alpha` wrapped to 340.0; `rotA/B/G`: 2, 12, -5 |
| Up | 355.0 | -19.9 | -45.1 | `orientEvents`: 40467; `beta` at -19.9 |
| Down | 331.9 | 28.1 | -42.8 | `orientEvents`: 41919; `beta` flipped positive to 28.1 |

## Grip 3: Upright (facing you)

| Position | alpha | beta | gamma | Notes |
| --- | --- | --- | --- | --- |
| Neutral | 338.5 | -5.3 | -86.9 | `orientEvents`: 45363; `gamma` near -90° |
| Left | 294.1 | -7.6 | -80.4 | `orientEvents`: 46941; `rotA/B/G`: 7, 5, -3 |
| Right | 17.2 | -6.2 | -81.0 | `orientEvents`: 48111; `alpha` wrapped across 360°/0° to 17.2 |
| Up | 167.4 | -133.4 | 88.1 | `orientEvents`: 50181; sign flip on `gamma` (-86.9 → +88.1) and large jump on `beta` (-133.4) and `alpha` (167.4) |
| Down | 334.9 | 43.8 | -89.1 | `orientEvents`: 52173; `gamma` flipped back to -89.1; `beta` jumped to 43.8 |

-No extra permissions or certificate steps were needed
