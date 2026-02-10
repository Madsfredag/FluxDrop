# Flux Drop

One-finger mobile arcade shooter. The board is alive: blobs breathe, the playfield rotates and drifts. Shoot colored orbs into color blobs to build pressure — when it blows, chain reactions follow.

- **Aim** by dragging left/right, **release** to shoot  
- **Same color** → more pressure; **different color** → less pressure, more mass  
- **Explosions** push nearby blobs and transfer pressure (chains)  
- Game ends when blobs reach the shooter line  

Built with **Vite**, **TypeScript**, **PixiJS**, and **Capacitor** — one codebase for **web**, **iOS**, and **Android**.

---

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173 and play in the browser.

---

## Push to GitHub

1. Create a new repo on GitHub (e.g. `flux-drop`).
2. From the project root:

```bash
git init
git add .
git commit -m "Initial commit: Flux Drop arcade shooter"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

---

## Mobile builds (iOS & Android)

### Prerequisites

- **iOS**: macOS with Xcode and CocoaPods  
- **Android**: Android Studio and Android SDK  
- **Node**: 18+

### Build web assets and add native projects (first time)

If you cloned the repo and the `ios/` or `android/` folders are missing, run:

```bash
npm install
npm run build
npx cap add ios
npx cap add android
```

**iOS**: Requires CocoaPods (`sudo gem install cocoapods`). After `cap add ios`, run `cd ios/App && pod install` if needed.

### Run on device or simulator

```bash
# Sync and run iOS
npm run ios

# Or sync and run Android
npm run android
```

### Open in IDE

```bash
npm run open:ios    # Xcode
npm run open:android # Android Studio
```

After changing the game code, run `npm run cap:sync` (or `npm run ios` / `npm run android`) to copy the latest `dist/` into the native apps.

---

## Project layout

- `src/main.ts` — entry, UI wiring, game start/over  
- `src/game/Game.ts` — main loop, Pixi stage, input, collision, modifiers  
- `src/game/Blob.ts` — blob state, pressure, explosion, chain  
- `src/game/Orb.ts` — orb state, launch, bounce  
- `src/game/Board.ts` — living board (rotation, pulse, drift, jiggle)  
- `src/game/Shooter.ts` — aim, current/next orb  
- `src/game/types.ts` — colors, constants  
- `capacitor.config.ts` — Capacitor app id and web dir  

---

## License

MIT
