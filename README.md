# Athena — Ancient Athens

[Play in your browser](https://wikimcodes.github.io/athena-ancient-athens/)

Walk from the Parthenon to the Agora in an imagined Athens of 432 BCE. Watch a potter at his wheel, follow a market conversation or see the city from above. Built for Codex Shipmas London with Blender, Three.js and Codex.

## Play

Use WASD or the on-screen arrows to walk, drag to look, and click people or objects to inspect them. Explore jumps to a location. H hides the controls. A modern WebGL 2 browser is required.

Find 31 discoveries, follow three conversations and solve five challenges for up to 520 points. Progress stays in your browser.

The route compresses real distances. Building details, voices, characters and colours are illustrative. Historical references include the [Acropolis Museum](https://www.theacropolismuseum.gr/en/parthenon-gallery/sculptural-decoration) and [Agora excavations](https://www.agathe.gr/).

## Development

Run `python3 -m http.server 8080 -d docs` and open http://localhost:8080. GitHub Pages serves the prebuilt docs directory from main.

The src directory contains the game, textures, exported Blender meshes, skeletal poses and baked visibility data. To rebuild, run `npm ci` followed by `npm run build`. Three.js is distributed under the MIT license in THREE-LICENSE.txt.
