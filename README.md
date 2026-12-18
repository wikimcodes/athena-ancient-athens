# Athena — Ancient Athens

## [Play Athena in your browser ↗](https://wikimcodes.github.io/athena-ancient-athens/)

[**Launch the guided demo ↗**](https://wikimcodes.github.io/athena-ancient-athens/?demo=1) · Reload to restart the demo. Your regular game keeps its own progress.

It’s 432 BCE. You’re in the Agora and you need to fetch water. Which of the potter’s jars should you take? Two shoppers nearby have a clue.

[![Play Athena — the view between a fruit seller and a potter in the Agora, with the Acropolis above the market](media/agora.jpg)](https://wikimcodes.github.io/athena-ancient-athens/)

Explore an imagined Athens on foot, from the Parthenon to the stalls of the Agora. Built for Codex Shipmas London with Blender, Three.js and Codex. Open the game in a browser with WebGL 2 support. No install or sign-in required.

## Try Water for the potter

1. [Open the guided demo](https://wikimcodes.github.io/athena-ancient-athens/?demo=1). Walk towards the two shoppers or select **Listen to the shoppers → Go to the conversation**.
2. Select the speech bubble and follow the conversation. The shoppers give you a clue about the handles. Follow the gold button to the pottery stall.
3. Inspect the jars and choose one to carry water. Go to the fountain, select the water and fill your jar.
4. Return to Damon. Select him at his wheel and give him the water. Completing this route from a fresh start earns **120 points**, including a **40-point quest bonus**.
5. Close the story. Choose **Explore → Parthenon → Aerial view** and drag to orbit the temple.

## Explore at your own pace

Use **WASD** or the on-screen arrows to walk. Drag to look around. Hover to identify an object, then click or tap to inspect it. **Explore** jumps to a location and **H** toggles the controls on desktop.

Choose **Quests** to help the potter, trace a festival robe from the loom to the procession, or learn how a potsherd could become a ballot. The quest compass shows the direction and approximate distance to your next stop. Hide directions at any time for a free walk.

Find 31 discoveries, follow three conversations, solve five challenges and finish three quests for up to **640 points**. Each reward counts once. The regular game saves in your browser when storage is available.

The route compresses real distances. Building details, dialogue, characters and colours are illustrative. Historical references include the [Acropolis Museum](https://www.theacropolismuseum.gr/en/parthenon-gallery/sculptural-decoration) and [Agora excavations](https://www.agathe.gr/).

## Listening to Athens

In the guided demo, click, tap or use the movement keys to start sound. Open the speaker beside the score to adjust **World & effects** and **Music** separately. Press **M** to mute or unmute. The regular game remembers sound settings locally. The guided demo starts fresh.

Turn beside the fountain to hear the water move between your headphones. At the workshop, listen for the potter’s wheel. Music and ambience pause when you leave the walk or hide the tab. See [sound design and credits](SOUND-CREDITS.md).

## Development

Run `python3 -m http.server 8080 -d docs` and open http://localhost:8080. GitHub Pages serves the prebuilt `docs` directory from `main`.

Run `npm run build -- --offline` for two standalone copies. Open `Athena.html` for the regular game or `Athena-Demo.html` for the guided demo. Both include the meshes, textures, audio and JavaScript.

The `src` directory contains the game, textures, exported Blender meshes, skeletal poses and baked visibility data. To rebuild, run `npm ci` followed by `npm run build`. Three.js is distributed under the MIT license in THREE-LICENSE.txt.

The 62 residents share eight stylised Blender models. Their facial features, hair and beards are modelled in 3D and follow the head bone. The neck blends into the chest. The game animates eyelids and speech in the character’s local coordinates before applying the skeletal pose.

To regenerate the characters, run `python tools/citizens.py` with Blender’s `bpy` Python module installed. It uses `tools/portraits.py` and writes `src/cast.bin`, `src/rig.json` and a Blender scene in the parent directory. Run `npm test` to check facial alignment through the animation clips and verify quest progression. The ceramic textures are original AI-generated artwork for the reconstruction.
