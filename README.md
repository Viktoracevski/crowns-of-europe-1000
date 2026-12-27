# Crowns of Europe 1000

A medieval strategy game that runs in the browser: rule a realm on a 3D campaign map of Europe in the year 1000, then fight the battles in real time.

## Play

It is a static site with no build step. Serve the folder and open it:

```
python3 -m http.server 8000
```

Then go to http://localhost:8000. It needs an internet connection the first time, to load three.js and the fonts.

To host it on GitHub Pages: Settings > Pages > Deploy from a branch > `main` / root.

## Controls

- **Select:** click, or drag a box
- **Group:** select units and press G
- **Turn the view:** Q / E, Ctrl+drag, the round buttons, or a two-finger twist on a phone
- **Regiment size and graphics quality:** in Settings

## Credits

- Human motion: CMU Graphics Lab Motion Capture Database, [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu), funded by NSF grant EIA-0196217
- Skies: Poly Haven
- Coastlines: Natural Earth
- 3D library: three.js
