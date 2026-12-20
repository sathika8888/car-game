# car-game

Race Night 3D · South Coast is an offline WebGL racing game with four cars, coastal and hill routes, Sinhala and English menus, a garage, replay and local best times.

Open **index.html** in a WebGL browser with the project folder intact. For the PWA, run `node tools/serve-game.mjs` from this directory and open http://127.0.0.1:8799/ . Bump the cache name in sw.js when shipping changed assets.

Use the arrow keys or WASD to drive, Space to drift, C for cameras, P to pause and R to restart. On touchscreens hold GAS and use the steering buttons. Q and E shift gears in manual mode.

## Development

- Run `node tests/check-drive.cjs` to check the driving simulation.
- Run `node tools/offline.cjs` to bundle the game into Race-Night-Offline.html.
- The Windows x64 wrapper needs .NET Framework, WebView2 Runtime and Python. Put Microsoft.Web.WebView2 1.0.2903.40 from NuGet in work/webview.zip and run `python tools/windows.py` after bundling.
- Android preparation is experimental. After bundling, enter platform/android and run `npm install`, then `npm run initialize` once, `npm run sync` and `npm run studio`. Requires the Android toolchain. No signed mobile build is included.

## Assets

car-model-data.js holds the complete GLB and HDR files as base64 for offline use. The four CC0 vehicle models are [Sports](https://mint.gg/free-3d-models/black-sports-car), [Sedan](https://mint.gg/free-3d-models/realistic-modern-car), [SUV](https://mint.gg/free-3d-models/black-suv) and [Pickup](https://mint.gg/free-3d-models/1980s-square-body-pickup) from Mint. The CC0 [Tree Lined Driveway](https://polyhaven.com/a/tree_lined_driveway) HDRI is from Poly Haven. Three.js and its loaders are included under the [MIT license](vendor/THREE-LICENSE.txt).
