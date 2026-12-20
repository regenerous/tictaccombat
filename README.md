<div align="center">

# ⚔️ TIC TAC COMBAT ⚔️

### Four cells. Two fighters. One champion.

A fast, flashy 4 × 4 strategy game made for two players sharing an iPhone, iPad, or browser.

<table>
  <tr>
    <td><img src="docs/assets/v1-neon-arena.png" alt="Tic Tac Combat Neon Arena on an iPhone-sized screen" width="300"></td>
    <td><img src="docs/assets/v1-victory.png" alt="Tic Tac Combat animated champion card showing Maya as the winner" width="300"></td>
  </tr>
</table>

![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-f7df1e?style=for-the-badge&logo=javascript&logoColor=111)
![Node](https://img.shields.io/badge/Node.js-18%2B-5fa04e?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Release](https://img.shields.io/badge/Release-v1.2.1-23e5ff?style=for-the-badge)
![Tests](https://img.shields.io/badge/Automated_Tests-51_Passing-25c2a0?style=for-the-badge)
![Devices](https://img.shields.io/badge/Designed_for-iPhone_%26_iPad-8b5cf6?style=for-the-badge&logo=apple&logoColor=white)

</div>

## ✨ What makes it Combat?

- **4 × 4 arena** — connect four horizontally, vertically, or diagonally to win.
- **Emoji fighters** — choose from dragons, foxes, rockets, aliens, pizza, crowns, and more.
- **Neon Arena** — one focused visual identity built around cyan, magenta, holographic effects, and a touch-first combat layout.
- **Champion-card finale** — every win triggers lasers, impact shards, fireworks, confetti, a crowned fighter portrait, and the winner's full name.
- **Long-name support** — maximum-length fighter names automatically resize to remain readable on the victory screen.
- **Combat sound design** — synth impacts, pickups, launches, explosions, shuffles, and victory chords with a persistent mute control beside the title.
- **Big finishing moves** — winning fighters are joined by an animated glowing connection before the victory card arrives.
- **Impact effects** — every move lands with a ring, particle burst, animation, and sound.
- **Clear draw flow** — a themed bottom sheet celebrates a tied round and offers an immediate rematch.
- **Random Bullet power-ups** — discover hidden ammunition, then launch it at a completely unpredictable square.
- **Jumble power-up** — unleash a full-arena vortex that sends every fighter to a new random square.
- **Tornado power-up** — choose a column and send every fighter in it spinning off the board in a roaring windstorm.
- **Roomy power-up trays** — each player gets a full-width inventory beneath their fighter, name, and win count.
- **Persistent battles** — names, fighters, scores, and sound preference survive page reloads.
- **Made for touch** — responsive controls, safe-area support, full-height iPhone 16 spacing, and tested iPhone/iPad target sizes.
- **No runtime dependencies** — the included server uses only Node.js.

## ⚡ Neon Arena

Tic Tac Combat 1.2 uses a single Neon Arena presentation so the game, power-ups, sounds, and victory celebration feel like one cohesive experience. The responsive layout fills modern iPhone screens without scrolling while keeping every board cell and control touch friendly.

## 🌐 Play online

The game is published as a static web app on GitHub Pages:

**[https://regenerous.github.io/tictaccombat/](https://regenerous.github.io/tictaccombat/)**

Open that address in Safari on iPhone or iPad. No App Store install is required. For a full-screen launcher, tap **Share → Add to Home Screen**.

GitHub Pages must be enabled first: **Settings → Pages → Source: GitHub Actions**. After that, every push to `main` rebuilds and deploys the site. The first deploy cannot succeed until that source is selected.

## 🚀 Quick start

You need [Node.js 18 or newer](https://nodejs.org/) and a terminal. No package installation is required to play.

```sh
git clone https://github.com/regenerous/tictaccombat.git
cd tictaccombat
npm start
```

Open [http://localhost:8080](http://localhost:8080) on the computer running the game. To play on an iPhone or iPad, follow the local-network steps below.

## 🪟 Windows

### 1. Install the requirements

Install [Node.js 18 or newer](https://nodejs.org/) and [Git for Windows](https://git-scm.com/download/win) if they are not already installed.

### 2. Download and run

Open **PowerShell** and run:

```powershell
git clone https://github.com/regenerous/tictaccombat.git
cd tictaccombat
npm start
```

That command runs the server in the foreground. Keep PowerShell open while playing, or use the background instructions below. If Windows Firewall asks, allow Node.js on **Private networks**.

### 3. Run in the background and stop it later

From the `tictaccombat` folder, start Node in a hidden background process, write its output to log files, and save its process ID:

```powershell
$server = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $PWD -WindowStyle Hidden -RedirectStandardOutput "tictaccombat.log" -RedirectStandardError "tictaccombat-error.log" -PassThru
$server.Id | Set-Content "tictaccombat.pid"
```

PowerShell can now be closed. To confirm that the saved process is still running later, return to the same folder and run:

```powershell
$serverPid = Get-Content ".\tictaccombat.pid"
Get-Process -Id $serverPid
```

If the PID file is missing, find the process listening on port `8080`:

```powershell
Get-NetTCPConnection -LocalPort 8080 -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess
```

Stop the saved server and remove its PID file:

```powershell
$serverPid = Get-Content ".\tictaccombat.pid"
Stop-Process -Id $serverPid
Remove-Item ".\tictaccombat.pid"
```

If it does not stop normally, rerun `Stop-Process` with `-Force`. When using the port lookup instead, pass its `OwningProcess` value to `Stop-Process -Id` after confirming it is the Node server you intend to stop.

### 4. Find the Windows computer's address

```powershell
ipconfig
```

Find **IPv4 Address** under the active Wi-Fi adapter. It will usually resemble `192.168.1.25` or `10.0.0.25`.

## 🍎 macOS

### 1. Install the requirements

Install [Node.js 18 or newer](https://nodejs.org/) and Git. Git is included with Xcode Command Line Tools and can be installed by running `xcode-select --install` if necessary.

### 2. Download and run

Open **Terminal** and run:

```sh
git clone https://github.com/regenerous/tictaccombat.git
cd tictaccombat
npm start
```

That command runs the server in the foreground. Keep Terminal open while playing, or use the background instructions below. If macOS asks whether Node may accept incoming connections, choose **Allow**.

### 3. Run in the background and stop it later

From the `tictaccombat` folder, use `nohup` to keep Node running after Terminal closes. This also saves the process ID and writes server output to `tictaccombat.log`:

```sh
nohup node server.js > tictaccombat.log 2>&1 & echo $! > tictaccombat.pid
```

To confirm that the saved process is still running later, return to the same folder and run:

```sh
ps -p "$(cat tictaccombat.pid)" -o pid=,command=
```

If the PID file is missing, find the process listening on port `8080`:

```sh
lsof -nP -iTCP:8080 -sTCP:LISTEN
```

Stop the saved server and remove its PID file:

```sh
kill "$(cat tictaccombat.pid)" && rm tictaccombat.pid
```

If it does not stop normally, use `kill -9 "$(cat tictaccombat.pid)"` only as a last resort, then remove the PID file.

### 4. Find the Mac's Wi-Fi address

```sh
ipconfig getifaddr en0
```

If that prints nothing, open **System Settings → Wi-Fi → Details → TCP/IP** and find **IP address**.

## 🐧 Linux

### 1. Install the requirements

Install Node.js 18 or newer and Git using your distribution's package manager or the official [Node.js downloads](https://nodejs.org/). Confirm the versions:

```sh
node --version
git --version
```

### 2. Download and run

```sh
git clone https://github.com/regenerous/tictaccombat.git
cd tictaccombat
npm start
```

That command runs the server in the foreground. Keep the terminal open while playing, or use the background instructions below. If a firewall is enabled, allow TCP port `8080`. For systems using UFW:

```sh
sudo ufw allow 8080/tcp
```

### 3. Run in the background and stop it later

From the `tictaccombat` folder, use `nohup` to keep Node running after the terminal closes. This also saves the process ID and writes server output to `tictaccombat.log`:

```sh
nohup node server.js > tictaccombat.log 2>&1 & echo $! > tictaccombat.pid
```

To confirm that the saved process is still running later, return to the same folder and run:

```sh
ps -p "$(cat tictaccombat.pid)" -o pid=,cmd=
```

If the PID file is missing, find the process listening on port `8080`:

```sh
ss -ltnp 'sport = :8080'
```

Some distributions require `sudo` before `ss` to show the owning process. Stop the saved server and remove its PID file with:

```sh
kill "$(cat tictaccombat.pid)" && rm tictaccombat.pid
```

If it does not stop normally, use `kill -9 "$(cat tictaccombat.pid)"` only as a last resort, then remove the PID file.

### 4. Find the Linux computer's address

```sh
hostname -I
```

Use the first private-network address shown, normally beginning with `192.168.` or `10.`.

## 📱 Play on iPhone or iPad

1. Connect the iPhone/iPad and host computer to the **same Wi-Fi network**.
2. Start the game on the computer with `npm start`.
3. Open Safari on the iPhone/iPad.
4. Visit `http://COMPUTER-IP:8080`, replacing `COMPUTER-IP` with the address found above—for example, `http://192.168.1.25:8080`.
5. Optional: tap **Share → Add to Home Screen** for an app-like launcher.

You can skip the local server and open the hosted game instead: [https://regenerous.github.io/tictaccombat/](https://regenerous.github.io/tictaccombat/).

> [!TIP]
> Guest Wi-Fi networks often prevent devices from seeing one another. Use the main Wi-Fi network and temporarily disconnect VPNs if the page cannot be reached.

## 🎮 How to play

1. Tap **Fighters** to name both players and choose two different emoji.
2. Take turns claiming empty squares.
3. If a power-up appears in the full-width tray beneath your fighter and Wins count, tap it during your turn to activate it.
4. Connect four fighters across, down, or diagonally.
5. Celebrate the champion, then tap **New Game** on the victory card for a rematch.

Numeric win scores remain across rounds and browser reloads. Use **Fighters → Reset scores** to start a fresh tournament. The speaker button beside the Tic Tac Combat title turns all effects on or off and remembers that preference.

### 💥 Random Bullet rules

- Every new round secretly places **three** Random Bullets in three unique grid cells.
- Claiming one of those cells reveals the power-up beside that player's name with a bright pickup animation.
- Collected bullets stack, and the inventory badge shows how many are available.
- Tap the bullet during your turn to launch it at one of all 16 cells, selected completely at random.
- The target may be empty, belong to the opponent, or contain your own fighter.
- The impact removes whichever fighter occupies the target; hidden power-ups are not destroyed.
- Each launch consumes one bullet but **does not end the player's turn**, so they may still claim a square afterward.

### 🔀 Jumble rules

- Every new round secretly places exactly **one** Jumble in a grid cell that does not contain a Random Bullet.
- Claiming that cell sends the Jumble icon through the center of the arena and into the player's power-up tray.
- Activating Jumble lifts every fighter off the board, flies them around the arena, and lands them in random grid cells.
- Jumble preserves the number of fighters belonging to each player and **does not end the activating player's turn**.
- If the new layout connects four for one player, that player wins immediately.
- If the new layout connects four for both players, the player who **did not** activate Jumble wins.

### 🌪️ Tornado rules

- Every new round secretly places exactly **one** Tornado in a cell that does not contain another power-up.
- Claiming that cell reveals the Tornado with the same full-screen pickup flight as the other power-ups.
- On the owner's turn, tap the Tornado and then tap any square in the column you want to clear.
- The Tornado removes every fighter in that column, whether it belongs to the activating player or their opponent.
- Tornado is consumed after one use and **does not end the activating player's turn**.

## 🔧 Configuration

The server listens on every network interface at port `8080`. Set `PORT` before starting to use a different port.

| Platform | Example |
| --- | --- |
| Windows PowerShell | `$env:PORT=3000; npm start` |
| Windows Command Prompt | `set PORT=3000` then `npm start` |
| macOS / Linux | `PORT=3000 npm start` |

Use the selected port in the browser address, such as `http://192.168.1.25:3000`.

## 🧪 Development and tests

Install the development-only packages:

```sh
npm install
```

Run the game-rule and DOM interaction tests:

```sh
npm test
```

Run the Safari-compatible WebKit suite using emulated iPhone and iPad profiles:

```sh
npx playwright install webkit
npm run test:e2e
```

The automated checks cover every winning line, alternating turns, invalid moves, draws and the draw-to-rematch sheet, hidden power-up placement, pickup inventory, Random Bullet targets, Jumble shuffles from one through sixteen fighters across mixed power-up inventories, Tornado column selection and mixed-player clearing, one-time consumption, tie-breaking, reduced-motion cues and animation recovery, player editing, numeric scores, move effects, the champion-card victory flow, maximum-length winner names, Neon-only settings migration, full-width power-up trays, responsive screen use, sound preferences, touch-target sizing, and GitHub Pages / iOS home-screen metadata.

Build the static GitHub Pages output and preview it under the `/tictaccombat/` subpath:

```sh
npm run preview
```

## 🧱 Project map

```text
tictaccombat/
├── .github/workflows/    GitHub Pages build and deploy
├── docs/assets/          README screenshots, jumble icon, and demo
├── icons/                Home-screen, favicon, and manifest icons
├── scripts/              Static Pages build and subpath preview server
├── tests/
│   ├── e2e/              iPhone and iPad WebKit tests
│   ├── app-dom.test.js   Browser-DOM interaction tests
│   ├── game-logic.test.js
│   └── pages.test.js     GitHub Pages paths and iOS metadata
├── index.html            Accessible application structure
├── manifest.webmanifest  Installable web app manifest
├── styles.css            Responsive Neon Arena layout and effects
├── game.js               UI, players, scoring, effects, and persistence
├── game-logic.js         Game rules, hidden pickups, and random targeting
├── theme-sounds.js       Web Audio combat sound design
└── server.js             Dependency-free local-network server
```

The original design mockups live in the local `screenshots/` folder and are intentionally excluded from Git. The images above are captures of the finished application.

## 🛟 Troubleshooting

| Problem | What to try |
| --- | --- |
| `node` or `npm` is not recognized | Install Node.js 18+ and reopen the terminal. |
| Port 8080 is already in use | Choose another port using the examples above. |
| The game works on the computer but not the phone | Confirm both devices use the same non-guest Wi-Fi, allow Node through the firewall, and disconnect VPNs. |
| Sounds do not play immediately | Tap any board square; mobile browsers require a user interaction before starting audio. Check the speaker button too. |
| Scores or settings should be cleared | Use **Fighters → Reset scores**, or clear the site's browser data for a complete reset. |

---

<div align="center">

**Pick a fighter. Enter the Neon Arena. Connect four.**

</div>
