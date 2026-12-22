# Jinglianshan 3D

## Windows gallery · Unreal Engine 5.9

Extract the entire Windows ZIP and open Jinglianshan.exe. Press 4 to switch between the Sun Loom traveller and the Winter Bell Keeper. Space repeats their gesture once it finishes. Use 1 for the gate, 2 for a portrait and 3 for the courtyard. Left-drag to turn and tilt, scroll to zoom, and right-drag or middle-drag to pan. The courtyard clears for inspection. Hold the left or right arrow to orbit. R restores the current view and scenery. W toggles petals. Esc returns to the gate or exits from there.

[Watch the eight-second Windows gallery tour](studies/Native-Journey.mp4)

[Portrait after the bow](studies/Native-Portrait.png) · The gallery drives the Blink and Welcome facial shapes during the greeting. The imported animation supplies the body movement.

The traveller greets you on arrival. Press Space after the gesture settles to repeat it. Repeated presses during the bow leave the current gesture intact. For a frame comparison, run the packaged executable with both -GalleryTour and -GalleryFilm. The automated tour writes 240 frames at a fixed simulation rate of 30 Hz under the Windows user screenshot folder for Jinglianshan. Save prior Journey images elsewhere first. This silent clip cannot measure real-time performance.

![The traveller at the gate](studies/Native-Gallery.png)
![Moon courtyard](studies/Native-Court.png)

[Watch both visitors in the same Windows gallery](studies/Winter-Bell.mp4). The Keeper uses a 25-bone FBX, four facial controls, a directional hair texture, vertex colors and an original five-second chime. Esc returns from portrait to the gate, from the Keeper to the traveller and from there exits. Add -KeeperTour to the two tour arguments above to record 360 BellJourney frames, including an early replay request, portrait, second gesture and return. Save prior frames first. The capture is silent. Device audio and manual input need separate checks. The other legacy exhibits are still pending. The automated Shipping tour captured the greeting, portrait, court and return. Manual controls, performance and artistic acceptance remain open.

### Rebuild on Windows x64

Use a clean checkout, Unreal 5.9, Visual Studio 2026 with a supported MSVC toolset (tested with 14.50), Windows SDK and Python 3.11+. Close the project. Set UE_SDKS_ROOT if using [AutoSDK](https://dev.epicgames.com/documentation/unreal-engine/using-the-autosdk-system-in-unreal-engine?lang=en-US). Use a new archive path.

~~~powershell
./pipeline/windows.ps1 -Engine "D:/Epic/UE_5.9/Engine" -Archive "D:/Exports/Jinglianshan3D-Windows.zip"
~~~

Add -CheckOnly to inspect existing Windows firewall decisions without starting the engine. This local workflow checks exact executable paths for both protocols on private and public profiles. It accepts explicit blocks. It stops on missing decisions and never edits firewall rules. Keep build acceleration on loopback and automatic trace server startup off. Engine trace control can still listen independently.

The script builds the editor, imports both original painted FBXs and Chimes.wav, reloads them in a second process, then runs [BuildCookRun](https://dev.epicgames.com/documentation/unreal-engine/build-operations-cooking-packaging-deploying-and-running-projects-in-unreal-engine?lang=en-US) with local file cooking. Keep generated assets and the seven-day local DDC outside Git. A stale digest requires clean regeneration. Unreal rebuilt the FBX bind pose on first import.

## Previous gallery for recovery

From an empty folder run `python -B path/to/package.py`. Open **Jinglianshan3D.html** and select **Character study → Begin study**. Use Portrait for a close view. Return to gallery closes the study. Gate, Browse, Lake, Lotus tide and Character study all run inside this file. This is a local gallery build. The release below can be older.

![Character study at the Sun Loom](studies/Gallery.png)

[Seven-second motion sample](studies/Gallery-motion.mp4) · Silent canvas capture, fixed 24 fps. The running gallery has sound. To reproduce the sequence after installing the locked Playwright dependency, run `node path/to/motion.cjs path/to/Jinglianshan3D.html` from an empty output folder. Encode the numbered JPEGs at 24 fps and pad the bottom to an even height for 4:2:0.

[Editable motion study](studies/Traveller.glb) · The twelve sampled poses use morph targets. The gallery shader is approximated with vertex paint. Run `node sample-figure.cjs path/to/new.json` to extract the original triangle stream for editing. This is an in-place cycle without an armature.

Walk with WASD. Drag to look, scroll to zoom, Shift to step, Space to strike, E to interact, T to talk and share supply news (repeat for the next nearby resident) and Escape to rest or restart. Walk up to a supply, workshop or resident. Follow the straw hat north or head east to the potters. Try leaving everyone alone, carrying a load, or interrupting a surge. Bring insight to a workshop with a finished product. The village starts fresh when you reopen it.

This is an original small district. Materials, local knowledge, cooperation and shortages influence residents. Danger currently comes from the spring. Time, supplies and memories last one session. There is no open-world campaign or save yet. Local procedural meshes and synthesized tones require no downloads.

## Development gallery

[Download the standalone gallery](https://github.com/fengie/jinglianshan_3d/releases/latest/download/Jinglianshan3D.html) and open it in a desktop browser with WebGL. No installer, accounts, remote assets or network connection are needed to play.

Change the entrance with E. Browse the river market, select a piece and rotate it. Press T once for dusk, then visit for a closer view. Travel to the lake and press K to return to the gate. Browse again to recover your selection, angle and light. Drag to look around. Reload restores the original entrance if graphics fail.

In a visited exhibit, drag Hold frame to study the wheel spokes, a curl of steam or the rising scoops. Use the arrow keys to step by 0.01 seconds. Rotate or change the light while the pose stays fixed. Home on the slider restores the starting pose. Switching exhibits clears the hold.

In this source build, visit Steam Tower and choose Vent steam. Listen for the hiss to soften as the last curls rise. Try the same burst with Mute on. The market and Lotus tide share that setting. Holding a frame, clearing the plume or leaving the exhibit cuts the sound. Reduced motion shows a silent still.

In this source build, choose Soft light on a visited piece to bring in a low light from the west. Choose West light for the east and East light to restore the original. This setting stays with you between exhibits. It needs WebGL standard derivatives. Browsing always shows the original lighting.

The time of day button names the next setting. The scene label shows the current one. T cycles through dusk, night, dawn and noon. The gallery-v2 comparison uses dusk. The older gallery-v1 download used night.

This is a small second interpretation of the Kunlun gallery. It tests whether the same choices survive different engines. It deliberately omits free movement, multiplayer, persistence and the rest of the catalogue. The scenery is original procedural geometry. The display redraws on input and resize, with a 1.6 million pixel ceiling.

## Listen to Reed dance

In this source build choose Lotus tide, Cranes, then Dance. Turn Melody off to hear the wings and water alone. Replay with Together to match the landings. Turn Melody back on to hear both musical lines. Drag halfway around the birds to exchange their places in the stereo field.

For a listening comparison, run `node PATH/listen.cjs answer` and `node PATH/listen.cjs together` from an empty folder, replacing PATH with the checkout directory. Play `answer.wav` and `together.wav` at the same volume. The second bird enters 0.83 seconds earlier in the second take. Both use the opening camera, full duet and same gain. These 48 kHz stereo files render the score directly. Check device startup, live switching and synchronization separately in the gallery. Existing files are preserved.

## Reproduce

From a clean checkout use Node 22 and Python 3.11 or later. Run `python -B verify.py`, `node test.cjs`, then `npm ci --ignore-scripts` and `npx --no-install playwright install chromium`. From an empty output directory run `python -B PATH/package.py` and `node PATH/playtest.cjs Jinglianshan3D.html REVISION` with the checkout path and exact Git revision. The release workflow verifies the downloaded bytes. Browser checks cover input, image changes, detour recovery, narrow layout and a simulated graphics loss. They cannot establish artistic quality or performance on a player device.

The old runner was retired when the project changed purpose. Use [the archived version](https://github.com/fengie/jinglianshan_3d/tree/7fca19e6b387c4c6cfe5a04c49b26eebfc79b421) only to recover its source or reproduce historical receipts. Never score a gallery run with the old jump test.

### Native camera design

At 80e25bb the arrow keys reach only a narrow arc. Extending it alone would put the courtyard walls and pillars between the lens and the visitor. Follow the [OrbitControls](https://threejs.org/docs/pages/OrbitControls.html) upright orbit and screen pan convention using [Unreal mouse deltas](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/Engine/APlayerController/GetInputMouseDelta) in the existing camera tick. No imported code, assets or added camera actors. Keep both visitors in frame through a full turn, isolate them from the set during manual inspection, then restore the authored camera and set. Check tours separately from manual input and performance.
