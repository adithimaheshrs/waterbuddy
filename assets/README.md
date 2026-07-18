Put your character cutout here as `buddy.png` (a transparent-background PNG).

The renderer loads `../assets/buddy.png` relative to `renderer/index.html`, so
the final path must be exactly `assets/buddy.png` at the project root — same
level as `main.js` and `package.json`.

If this file is missing or fails to load, WaterBuddy falls back to the
built-in procedural pixel droplet automatically, so a missing image won't
crash the app — it just won't look like your character yet.
