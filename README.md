# Athena — Ancient Athens

## [Play Athena in your browser ↗](https://wikimcodes.github.io/athena-ancient-athens/)

It’s 432 BCE. You’re in the Agora and you need to fetch water. Which of the potter’s jars should you take? Two shoppers nearby have a clue.

[![Play Athena — the view between a fruit seller and a potter in the Agora, with the Acropolis above the market](media/agora.jpg)](https://wikimcodes.github.io/athena-ancient-athens/)

Explore an imagined Athens on foot, from the Parthenon to the stalls of the Agora. Built for Codex Shipmas London with Blender, Three.js and Codex. Open the game in a browser with WebGL 2 support. No install or sign-in required.

## Try the market challenge in one minute

1. Select **Enter the Agora**. Open **Explore** and choose **At the market**.
2. Click the speech bubble above the shoppers. Follow all three lines to learn how they recognise the right jar and earn **20 points**.
3. Return to the square. Choose **Explore → Pottery stall** and click the painted body of a large vase. You earn **10 points** for the discovery and **30 more** if you solve the challenge.
4. Choose **Continue exploring**, then **Explore → Parthenon**. Switch to **Aerial view** and drag to orbit the temple.

## Explore at your own pace

Use **WASD** or the on-screen arrows to walk. Drag to look around. Hover to identify an object, then click or tap to inspect it. **Explore** jumps to a location and **H** toggles the controls on desktop.

Find 31 discoveries, follow three conversations and solve five challenges for up to 520 points. Each reward counts once. Progress stays in your browser.

The route compresses real distances. Building details, dialogue, characters and colours are illustrative. Historical references include the [Acropolis Museum](https://www.theacropolismuseum.gr/en/parthenon-gallery/sculptural-decoration) and [Agora excavations](https://www.agathe.gr/).

## Development

Run `python3 -m http.server 8080 -d docs` and open http://localhost:8080. GitHub Pages serves the prebuilt `docs` directory from `main`.

The `src` directory contains the game, textures, exported Blender meshes, skeletal poses and baked visibility data. To rebuild, run `npm ci` followed by `npm run build`. Three.js is distributed under the MIT license in THREE-LICENSE.txt.
