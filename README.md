# WaterBuddy 💧

A tiny pixel-art droplet buddy that walks into the bottom-right corner of your
screen once an hour to remind you to drink water. Snooze it and it gets sad
and walks off with a tear; tell it you drank water and it cheers, gives you a
thumbs up, and walks off happy.

It's a small always-on-top Electron desktop app — no browser tab required,
works no matter what app you're using.

## What it does

- Every hour (configurable), the buddy slides in from the right edge of the
  screen with a little walk cycle, then settles into an idle bob with a
  speech bubble offering two buttons: **"I drank water"** and **"Snooze"**.
- **Snooze** → the buddy droops, tears up, and walks back off screen. It
  reappears in 10 minutes (configurable).
- **I drank water** → the buddy cheers, throws its arms up, gives a pixel
  thumbs-up, and walks off happy. The hourly timer resets.
- If you ignore it for 5 minutes, it assumes you're busy, walks off on its
  own, and comes back at the snooze interval instead of nagging forever.
- Lives in the system tray: pause/resume reminders, trigger one on demand
  ("Remind me now"), or quit.

By default the character is drawn live on a small (40×48) canvas using
vector paths, then scaled up without smoothing (`image-rendering: pixelated`)
so every stroke lands on a crisp pixel grid — no binary assets to track in
git. Drop a `buddy.png` into `assets/` (see `assets/README.md`) to use your
own photo/character instead; the renderer prefers it automatically and only
falls back to the procedural droplet if that file is missing. With a custom
photo, mood is conveyed with CSS filters + emoji badges (tears on snooze,
sparkles and a thumbs-up on drinking water) layered on top instead of
redrawn poses.

## Project layout

```
main.js               Electron main process: window, tray, scheduler, IPC
preload.js             contextBridge API exposed to the renderer
lib/store.js            Tiny JSON-file-backed persistent state (userData dir)
renderer/
  index.html            The overlay window's markup
  style.css              Layout, walk-in/out transitions, pixel-notched speech bubble
  sprite.js               Procedural pixel-art droplet renderer (walk/idle/sad/happy/thumbs-up)
  app.js                   Renderer-side animation state machine
icon-forge/
  index.html, preload.js  Hidden one-shot page that rasterizes a mini tray icon
                           on a canvas and hands it back to the main process
```

## Running it

Requires **Node.js 18+** (Electron 32's installer needs a real `require()`-able
Node; anything from Node 18 up works — you don't need the very latest).

This needs the real Electron binary, which is downloaded from GitHub
Releases during `npm install`. That download is blocked by this sandbox's
network policy, so the app has been written and syntax-checked here but
**not run or screenshotted in this environment**. On your own machine:

```bash
npm install
npm start
```

The buddy will schedule its first reminder for one hour from launch. To see
it immediately without waiting, right-click the tray icon and choose
**"Remind me now."**

### Tweaking timing

Open `lib/store.js` and change the defaults, or just edit the persisted
state file directly (each OS's Electron `userData` path, file
`waterbuddy-state.json`):

- `intervalMinutes` — how often it reminds you (default 60)
- `snoozeMinutes` — how long a snooze lasts (default 10)

### Debug screenshot mode

To sanity-check the animation without waiting on the real hourly timer, run
with these env vars — it force-renders a state, screenshots the window, and
quits:

```bash
WATERBUDDY_DEBUG_SCREENSHOT=/tmp/waterbuddy.png WATERBUDDY_DEBUG_STATE=idle npm start
# WATERBUDDY_DEBUG_STATE can be: idle | sad | happy
```

## Packaging as a standalone app

For a double-clickable app (auto-launch at login, no terminal), add
[`electron-builder`](https://www.electron.build/) as a dev dependency and a
`build` config to `package.json`. Not included here to keep the dependency
footprint minimal — happy to wire it up if you want a packaged build.
