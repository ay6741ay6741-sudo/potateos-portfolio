# Potateos_kingdom portfolio: handoff

One-page portfolio for Potateos_kingdom (manager, Throw an Egg Into Space). The whole site is `index.html`, with CSS and JS
inline. Libraries live in `vendor/`, so nothing is loaded from a CDN.

## Run it locally

```
python -I -m http.server 5173
```

Then open http://localhost:5173/. Use a server rather than opening the file directly: the 3D mesh is loaded with `fetch`.

## What is in it

- **Hero**: name, role, "500,000+ CCU", a 72px hairline grid that follows the mouse (mouse only), and the live 3D Roblox
  avatar of KingdomPotateo (id 7173367269). It uses three.js 0.170, renders monochrome, rotates when idle, tilts with the
  mouse, loads lazily and pauses off screen. If WebGL fails, `img/avatar.png` is shown instead.
- **About**: text that lights up as you scroll. **Stats**: a 500,000+ counter. **Work**: Throw an Egg Into Space plus his
  management role. **Loadout**: the avatar's real Roblox items.
- **Throw the egg**: a mini-game. Hold the mouse, touch or Space to charge, release to throw. The best score is saved in
  localStorage under `pk-egg-best`.
- **Hire / contact**: Legacy Games Discord (https://discord.gg/pm3twtA78w), the game Discord, the appeal link and his
  Discord name with a copy button.
- **Music ("In Another Life")**: Katy Perry, "The One That Got Away". A plain `<audio>` element plays Spotify's official
  30-second preview (the chorus: "I would be your girl ... in another life ... the one that got away"), streamed from
  Spotify's CDN and looped. There is no YouTube, no ads and no video, and one tap on the nav button plays it on any
  device. If that file fails, Apple's preview (verse 2) loads instead. Add `?mute` to the URL to test silently.
  - A full-length track would need a licensed player or a self-hosted copy of a commercial recording, so neither is used.
  - Every official preview was transcribed with Whisper. Only Spotify's contains the chorus line; Apple's and Deezer's
    do not.
  - Autoplay: the song starts as the page opens wherever the browser allows sound. Browsers that block sound until the
    visitor interacts start it on the first click, tap or key anywhere; scrolling alone cannot start sound in any browser.
  - Visualizer: React Bits "Threads" (MIT + Commons Clause), ported to plain WebGL2 behind the hero title. A Web Audio
    analyser (`window.songFx`) drives its amplitude, speed and brightness from the bass, and the nav bars follow the
    same analyser. It pauses off screen and shows one still frame under reduced motion.

## Motion stack

- GSAP 3.15 with ScrollTrigger, SplitText (masked line reveals) and ScrambleText.
- Lenis smooth scroll, driven by the GSAP ticker.
- Only transforms and opacity are animated, and anything off screen is paused.
- Under `prefers-reduced-motion` there is no Lenis and the reveals are static.

## Verified (2026-12-19, built-in browser)

- **Desktop at 1024x768 and mobile at 375x812**: every section was screenshotted, with no console errors and no
  horizontal overflow. Page width equals viewport width on mobile.
- **3D avatar**: renders at both sizes.
- **Egg game**: was stuck at 0 km because the charge value was stale when you released before the next frame. Fixed. A
  1-second hold now reaches about 178,000 km and the best score saves.
- **Screenshots**: in the parent session's notes folder, `potateos-screens/`.

## 3D mesh

- `models/avatar.bin` and `avatar.json` are made from Roblox's avatar-3d OBJ by `tools/avatar.mjs`.
- `models/raw/` keeps the source OBJ/MTL and is not tracked by git.
- Run `node tools/avatar.mjs --selftest` to check the converter.

## OWNER TODO

1. **Music**: done (Spotify preview, see above). Nothing to do.
2. **Placeholders**: fill in the bracketed text in `index.html` (search for `[`): what he handles day to day, the
   Roblox game link, rates or availability.
3. **Real 3D avatar**: the old mesh showed an older outfit, so it was removed; the hero shows his current avatar
   (`img/avatar.png`) as a floating, mouse-tilted 2D render. Roblox serves the 3D model only to signed-in users.
   - Sign in to Roblox in a browser.
   - Open https://thumbnails.roblox.com/v1/users/avatar-3d?userId=7173367269 and copy `imageUrl`. For any other
     player, run `node tools/avatar.mjs <RobloxUsername>` and it prints their link.
   - Run `node tools/avatar.mjs <imageUrl>`; the page switches to live 3D on its own once `models/` has a mesh.
   - If the item names change, update the loadout list as well.

## Fonts

Geist and Geist Mono (OFL-1.1, from npm `geist` 1.10.0) are self-hosted in `fonts/`. The loader waits for them
(1.2 s cap) before showing its text, so it never flashes a fallback font.

## Live

- **Site**: https://ay6741ay6741-sudo.github.io/potateos-portfolio/ (GitHub Pages from `master`, `/`), published
  2026-12-19 with the owner's OK.
- **Repo**: https://github.com/ay6741ay6741-sudo/potateos-portfolio
- **To update the site**: commit and push to `master`. Pages rebuilds in about a minute.
