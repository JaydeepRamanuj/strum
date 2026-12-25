# Design preview

`../studio-prototype.html` is the interactive prototype the owner approved for phase 14. Open it in a
browser; its top bar jumps to any page, dialog or state and switches palettes. It is the reference for
how every page should look.

This folder runs the **real app** with invented sample data in place of Firebase, so pages can be
compared with the prototype without signing in. Nothing here is part of the build.

```
npx vite --config docs/design/preview/vite.config.mjs      # http://localhost:5199
node docs/design/preview/smoke.mjs <output folder> [song.mp3]
```

`smoke.mjs` opens every page at 1440, 375 and 320 px, saves screenshots, and reports errors and sideways
scrolling. It needs Playwright with Chromium. Give it an MP3 to have songs really play (and draw their
waveform). In the browser, add `?empty` for an empty library, or `?auth=signedOut` / `?auth=notAllowed`.
