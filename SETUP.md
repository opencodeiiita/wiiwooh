# Setup

## Requirements

- Node.js 22+ (`nvm use` reads `.nvmrc`)
- Git
- For phones: a motion-capable phone on the **same Wi-Fi** as your computer (not a guest or isolated network) and [mkcert](https://github.com/FiloSottile/mkcert)

## 1. Get the code

Fork the repo, then clone **your fork**:
```bash
git clone https://github.com/<your-username>/wiiwooh.git
cd wiiwooh
npm ci
```

The commands in this guide work in Windows CMD and PowerShell as well as in macOS/Linux terminals (bash/zsh), unless a step gives separate Windows and macOS/Linux variants.

## 2. Run

```bash
npm run dev
```
This starts the room server (port 3001) and the web app (port 5173).

| Page | URL | What it is |
|---|---|---|
| Host screen | `https://localhost:5173/host` | Big screen that creates a room and shows the code/QR phones join with |
| Phone controller | `https://localhost:5173/play` | Basic phone controller for joining a room with its code and sending motion input (the full game loop is not connected yet) |
| Dev controller preview | `https://localhost:5173/dev/controller` | Preview of the controller screens for development, without needing a phone |
| Mock controller (no phone) | `https://localhost:5173/dev/mock` | Game view fed by your mouse and keyboard instead of a phone |
| Host with fake players | `https://localhost:5173/host?mock=1` | Host screen with fake players, for testing without phones |

Without certificates the app falls back to plain `http://`. That is fine for `/host` and `/dev/mock`, but **phones will not give motion data over HTTP**.

## No phone? Use the mock

`/dev/mock` runs the game view locally and feeds it from your mouse and keyboard:

| Input | Mock |
|---|---|
| Pointer | Move the mouse |
| Fire | Click |
| Swing | Space (direction from your last mouse movement) |
| Switch player | Keys 1 to 4 |
| Select game | Keys P (Placeholder), F (Fruit Slash), T (Target Rush) |

Most game and UI issues can be finished without ever touching a phone.

## Testing on a real phone (HTTPS)

Phone motion sensors only work on HTTPS. We use mkcert to make a certificate your phone trusts.

1. **Install mkcert** and create your local CA (once):
   - Windows: `winget install FiloSottile.mkcert`
   - macOS: `brew install mkcert`
   - Linux: install `mkcert` and `libnss3-tools` from your package manager
   ```bash
   mkcert -install
   ```
2. **Find your computer's LAN IP:** Windows (CMD or PowerShell) `ipconfig` and use the IPv4 address of your Wi-Fi adapter; macOS `ipconfig getifaddr en0`; Linux `hostname -I` or `ip a`. Use the Wi-Fi adapter, not WSL, Docker or VPN.
3. **Create the certificate** in the repo root (replace the IP):
   ```bash
   mkdir certs
   mkcert -key-file certs/dev-key.pem -cert-file certs/dev.pem localhost 127.0.0.1 192.168.1.23
   ```
   `certs/` is git-ignored. **Never commit certificates or keys.**
4. **Trust the CA on your phone.** Run `mkcert -CAROOT` and take `rootCA.pem` from that folder to your phone (email or cloud drive). **Never share `rootCA-key.pem`.**
   - **iPhone:** open the file in Mail or Safari, install the profile in Settings, then turn on full trust in *Settings → General → About → Certificate Trust Settings*. (Tested.)
   - **Android:** *Settings → Security and Privacy → More Security and Privacy → Encryption and credentials → Install a certificate → CA certificate*. (Tested)
5. Restart `npm run dev` and check that the terminal shows an `https://` address.
6. **Test motion:** on your phone, open `https://<your-LAN-IP>:5173/motion-test.html`, tap **Enable Motion**, and tilt the phone. `Secure context` should be `true` and the values should change.

> The phone controller (`/play`) is a basic controller, and the full game loop is not connected yet.
If the QR shows the wrong IP, start with an override: `HOST_IP=192.168.1.23 npm run dev` (PowerShell: `$env:HOST_IP="192.168.1.23"; npm run dev`; Windows CMD: `set HOST_IP=192.168.1.23` then `npm run dev`).

Your IP changes when you switch networks. Re-run step 3 with the new IP.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Server and web app in watch mode |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check across workspaces |
| `npm run lint` | Lint |
| `npm test` | Unit tests |

## Troubleshooting

| Problem | Fix |
|---|---|
| Phone cannot reach the page | Same Wi-Fi? Allow Node.js through the firewall (Private networks). Campus Wi-Fi often isolates devices: try a phone hotspot |
| Page loads but motion values stay frozen | Not HTTPS, or the CA is not trusted, or permission was not granted from a tap |
| iPhone does not list the certificate in Trust Settings | You installed a leaf certificate. Install mkcert's `rootCA.pem` |
| Port already in use (`EADDRINUSE`) | An old `npm run dev` is still running on port 5173 or 3001. Stop it with Ctrl+C in its terminal. To find it: Windows (CMD/PowerShell) `netstat -ano \| findstr :5173`, macOS/Linux `lsof -i :5173` (repeat with `3001` for the server) |
| TypeScript error about `erasableSyntaxOnly` | No constructor parameter properties, `enum` or `namespace`. Declare fields normally |
| `node`/`npm` not recognised (Windows) or `command not found` (macOS/Linux) | Close and reopen the terminal after installing Node.js 22, then check `node -v` and `npm -v`. If PowerShell blocks `npm` with an execution-policy error, use `npm.cmd` instead or run the commands in CMD |
| `npm ci` fails with a Node version or lockfile error | Check `node -v` shows 22 or newer (macOS/Linux: `nvm use`; Windows with nvm-windows: `nvm install 22` then `nvm use 22` in CMD or PowerShell), pull the latest `main`, and retry `npm ci`. Do not delete `package-lock.json` |
| Page loads but the room does not connect | Make sure `npm run dev` is still running, since it starts both the web app (5173) and the room server (3001), and check its terminal output for errors before reloading |
