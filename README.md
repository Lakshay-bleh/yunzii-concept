# Press

**Unofficial concept by Lakshay Jain.** Not affiliated with or endorsed by Yunzii. Design proposal only: no checkout, no forms, no tracking. Official site: https://www.yunzii.com/

A keyboard with a temper, in one scroll. One colossal key says "Press" and then "Ow". The O gets stuck. Caps Lock shouts. A puller turns "Don't touch" into "Do touch". A spring the size of a building holds up the word HEAVY. You can hit the keyboard until it loses its temper. A cat walks across it for a very long time. Backspace eats the page, Space launches it, Ctrl Z takes it all back.

- Three.js. Every word is built from one instanced keycap; legends are a distance field. All geometry is original and procedural, all sounds are made in code, and nothing plays before a click, tap or key press.
- `src/` is the source. `npm install && npm run build` writes `index.html` and `assets/` to the repo root, which is what GitHub Pages serves.
- `tools/bake.py` bakes the key legends, `tools/sheet.py` makes contact sheets, `tools/check.py` plays the page and measures frame rate.
- Add `?still` to see the version shown for reduced motion or no WebGL.
- Lettering: Bagel Fat One by JAMO and M PLUS Rounded 1c by the M+ project (SIL Open Font License 1.1).
- Product and switch names are from yunzii.com. How each switch feels and sounds here is a guess.

Contact: jlakshay05@gmail.com
