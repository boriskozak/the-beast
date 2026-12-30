# Beast on WebGPU: how it is built
Adds WebGPU graphics to the unchanged game in the folder above.
- start.js picks the engine: WebGPU, or the regular WebGL game when WebGPU is missing or fails.
- src/port.js runs the game's drawing on three.js r188 WebGPURenderer; src/wgsl.js holds the shaders; src/storm.js the snowfall, deep snow, powder.
- Bundle: put port, storm, wgsl next to three r188 (npm three@0.188.0), import three/build/three.webgpu.js, `npx esbuild port.js --bundle --minify --format=iife --global-name=BeastGPU --outfile=beast-gpu.js`.
- Page: `python3 gpu/src/mk.py index.html ../ gpu/index.html` for a page inside gpu/, or `... "" index.html` for a page at the top.
- New shaders in the game's js/ need a matching entry in port.js nodesFor(); the console says "port: plain material for ..." when one is missing.
