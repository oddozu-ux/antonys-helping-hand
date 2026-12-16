# Your video clip

Drop your shoveling clip in this folder as either:

- `shovel.mp4` (recommended — H.264, plays everywhere), or
- `shovel.webm`

The page picks it up automatically, hides the built-in placeholder scene and the
"Video placeholder" badge, and plays the clip once on tap — freezing on the last
frame (the snowball). The next tap replays it from the start.

Tips

- Keep it short (3–8 seconds) and small (under ~3 MB) so the page stays fast.
- 4:3 or 16:9 works best; the clip is cropped with `object-fit: cover` to fit the
  rounded stage, so keep the snowball near the center of the final frame.
- The page picks up whichever file loads (`index.html` lists webm first, then
  mp4; the browser uses the first one it can play). If neither loads, the
  built-in placeholder stays.
- The video is `muted` in `index.html` so mobile browsers always allow playback.
  Remove the `muted` attribute if your clip has sound you want heard — note
  that some mobile browsers block unmuted playback; the page then falls back
  to the built-in placeholder clip.
- No clip yet? The built-in placeholder plays a little shovel-and-snow animation
  instead, so the tap interaction works today.
