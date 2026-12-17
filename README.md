# Hot latitude

Guess the hidden country on a spinning globe. Each guess lights up redder the nearer its border is to the answer, with the distance shown.

- Daily country with a streak, plus unlimited practice by continent
- Search that accepts short names and typos
- Hints, give up, miles, a borders toggle and tap-to-guess
- A result you can copy and share

## Run it

There is no build step. The page loads `countries.json`, so it needs a local server:

```
npm start
```

Then open http://localhost:8000. Any static host works for deployment.

## Files

- `index.html`: the whole game (styles, canvas globe, game logic)
- `countries.json`: country names, shapes and border-to-border distances
- `tools/build.js`: regenerates `countries.json`

To rebuild the data:

```
npm install
npm run build:data
```

## Known limits

- The map draws disputed borders by who controls the land. In particular, Kashmir does not match the official Survey of India boundary. Replace it before launching in India.
- The daily answer can be read from the browser code, so don't use it for a leaderboard with prizes.
- Distances are measured between border points and are approximate.

## Data

- Shapes: [Natural Earth](https://www.naturalearthdata.com/) through [world-atlas](https://github.com/topojson/world-atlas)
- Names and capitals: [mledoze/countries](https://github.com/mledoze/countries), under the Open Database License (ODbL)
