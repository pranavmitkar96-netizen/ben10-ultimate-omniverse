# Ben 10: Ultimate Omniverse

A complete, playable 3D open-world Ben 10 action game. Built with **Three.js + React + TypeScript + Vite**, packaged for the web and as an **Android app with Capacitor**. Every model, texture, effect and sound is generated procedurally in code — there are no downloaded assets, so the game runs fully offline.

**Play on the web:** https://pranavmitkar96-netizen.github.io/ben10-ultimate-omniverse/
**Download the Android APK:** https://github.com/pranavmitkar96-netizen/ben10-ultimate-omniverse/releases/latest
**Source:** https://github.com/pranavmitkar96-netizen/ben10-ultimate-omniverse

> The APK is a debug-signed build produced by the included GitHub Actions workflow. It installs on Android 5.1+ (API 22) and updates over itself without losing saves.

The website opens on a landing page with two primary actions — **Play Online** (boots the 3D game in the browser) and **Download APK** — plus a dedicated *Download for Android* section showing the latest version, APK size, minimum Android version, release date and installation steps. Version and size are read live from the GitHub Releases API, and every download button points at `https://github.com/pranavmitkar96-netizen/ben10-ultimate-omniverse/releases/latest/download/app-debug.apk`, so a newly published release is picked up automatically without redeploying the site.

Every push to `main` builds the web bundle, runs a headless Chromium smoke test (landing → real APK download on desktop and a 390 px phone → Play Online → boot → new game → move → Omnitrix → transform → map → pause → save), deploys the exact same bundle to GitHub Pages and assembles the APK. Pushing a `v*` tag additionally publishes that APK as a GitHub Release. Release `v1.0.0` was built from this pipeline.

---

## What's in the game

- **Open world** — Bellwood City, Whispering Forest, Iron Ridge mountains, Rust Desert, Alien Badlands, Mirror Lake, Forge of Creation, Plumber HQ, caves, labs and a Null Void gate. Day/night cycle, weather (clear, rain, thunder, fog, snow), traffic, wildlife, NPCs and patrols.
- **Full Omnitrix** — animated 41-alien wheel with stats, bios, passives, weaknesses and lock hints. Transformation cutscene flash, energy cost, recharge and per-alien ability sets.
- **41 playable aliens** — Original Series (15), Alien Force / Ultimate Alien (15) and Omniverse (11). Five starters, the rest unlocked through chapters, so every alien is reachable and playable — no placeholder entries.
- **8-chapter campaign** — 24 story missions plus side contracts, dialogue scenes, cutscene camera, bosses with phases, rewards, checkpoints and autosave.
- **Combat** — melee combos, ranged attacks, two alien abilities each, dodge, block, jump, sprint, flying aliens, knockback, breakable crates/barrels/crystals, chain explosions and loot drops.
- **Progression** — XP and levels, credits, 16 achievements, 30 hidden cores, 8 fast-travel regions, world map and minimap.
- **Mobile-first controls** — floating joystick, swipe camera, attack/jump/dodge/block/abilities, Omnitrix, map, missions, pause, fullscreen, left/right joystick option.
- **Quality presets** — Low / Medium / High / Ultra (shadows, pixel ratio, draw distance, foliage, particles). Medium targets 30 FPS on 6 GB Android phones.
- **Persistence** — autosave every 60 seconds + manual save, settings stored separately, continue/new game from the main menu.

## Controls

### Desktop
| Action | Key |
| --- | --- |
| Move | `W A S D` / arrow keys |
| Camera | Mouse drag (pointer lock on click) |
| Attack | Left click / `J` |
| Jump | `Space` |
| Ability 1 / 2 | `K` / `L` |
| Dodge | `C` |
| Sprint | `Shift` |
| Block | Right click / `R` |
| Interact | `F` |
| Omnitrix | `Q` / `Tab` |
| World map | `M` |
| Missions | `N` |
| Camera mode | `V` |
| Pause | `Esc` |

In dialogue, click or press `Space` / `Enter` / `F` to advance.

### Android / touch
Left thumb joystick to move, right side to look, then the on-screen buttons for attack, jump, dodge, block, two abilities, Omnitrix, map, missions and pause. The joystick can be moved to the right side in **Settings → Controls**.

## Run locally

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # production build in dist/
pnpm preview      # serve the production build
pnpm verify       # data integrity check (41 aliens, 24 missions, etc.)
pnpm smoke        # end-to-end browser test (run `pnpm exec playwright install chromium` once)
```

`smoke` screenshots are written to `smoke-artifacts/` (git-ignored).

Requires Node 20+ and a WebGL2 browser.

## Android APK

### Download & install
1. Open the [Releases page](https://github.com/pranavmitkar96-netizen/ben10-ultimate-omniverse/releases/latest) on your phone.
2. Download `app-debug.apk`.
3. Allow **Install unknown apps** for your browser/file manager when prompted.
4. Install and launch **Ben 10: Ultimate Omniverse**. The game is landscape-only and runs fullscreen.
5. To update, install a newer APK over the old one — saves are kept. Uninstalling removes local save data.

### Build it yourself
```bash
pnpm install
pnpm build
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```
Requires JDK 17 and the Android SDK (compile SDK 34). GitHub Actions does this automatically on every push to `main` and uploads the APK artifact. Push a version tag (for example `git tag v1.1.0 && git push origin v1.1.0`) to build the APK and publish it as a GitHub Release automatically — the website's download buttons always follow the newest release.

## Deploy the web build

The production build is a static site in `dist/`. It is deployed automatically to **GitHub Pages** by `.github/workflows/build.yml`. `vercel.json` and `netlify.toml` are included for one-click deploys on Vercel or Netlify (`pnpm build` → `dist`).

## Project structure

```
src/
  data/        aliens (41), chapters (8 × 3 missions), cast, achievements
  game/
    Game.ts    engine orchestrator: loop, world, missions, UI actions
    core/      store (zustand), input, save, audio, materials, noise
    entities/  player, enemies + bosses, NPCs, projectiles, pickups, props
    world/     terrain, sky/weather, city + landmarks + traffic
    systems/   Omnitrix progression, achievements
  ui/          HUD, touch controls, Omnitrix wheel, menus, map, panel sheets
android/       Capacitor Android project (landscape, fullscreen)
.github/       CI: web build, Pages deploy, debug APK
```

## Notes

- All visuals are procedural Three.js geometry and canvas textures; audio is synthesised with the Web Audio API. No copyrighted assets or series music are bundled.
- Saves live in `localStorage` on web and in the WebView's local storage on Android.
- The APK is debug-signed for easy sideloading. A Play Store release would need your own signing keystore configured in `android/app/build.gradle`.
