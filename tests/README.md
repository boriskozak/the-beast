# Tests

Scripts that load the real game in a headless browser, press its buttons and check what happens. The game doesn't need any of this to run.

## Run them

You need Node 22 or newer, on Linux (the browser that comes with the install is a Linux one).

```
cd tests
npm install
npm test
```

`npm test` runs the quick set, about 10 minutes. `npm run all` runs every pass/fail check, one at a time, and takes a good while longer. To run some of them, name them: `node run.js sound,rooms`. Pictures and full logs go in `tests/out`.

Each script also runs by itself. The first argument is the folder that holds `index.html`:

```
node ready.js .. gpu phone
node tour.js .. gl ipad
```

- **gpu or gl:** the new graphics (WebGPU) or the older ones (WebGL).
- **Size:** `tiny`, `phone`, `wide`, `ipad` or `ipadtall`.
- **Region:** `harmony`, `louisville`, `yosemite`, `tremblant`, `canyon`, `montclair`, `linc`, `princeton`, `venice`, `rockville`, `cartagena`, `jungle` or `lagoon`.

The top line of every script lists its arguments.

## Read this before trusting a speed number

There is no graphics chip here. The browser draws in software, so its frame rate says nothing about a real phone. Use the speed scripts to compare two versions of the game on the same computer, one script at a time. For the real number, open the game on a phone with `?stats` at the end of the address.

Online tests use a small relay on your own computer, never the public ones. Voice tests use a pretend microphone.

## What each one checks

**Starting and controls**
- `ready.js`: the game loads and the Drive button works, with no errors.
- `playtap.js`: pressing Drive the instant it can be pressed starts the game, several times over.
- `taps.js`: with one thumb down, every other button does its job once.
- `howto.js`: the how-to card, and the steering tip that shows when nobody steers.
- `homescreen.js`: the Add to Home Screen steps per phone and browser, safe areas, and the save coming along.
- `update.js`: the reload button and automatic updates.
- `sound.js`: sound plays, and comes back after something stops it.

**Online**
- `votelogic.js`: rooms of 2 to 8 players through every way a vote can go, without the 3D game. Give it an older copy as a second folder to test mixed versions.
- `rooms.js`: two phones share a room, vote, race and come back.
- `bigroom.js`: many phones open one link at different times, and some drop out.
- `badline.js`: a direct line that dies, a phone that vanishes, the names' direct or relay labels, and nine or ten players taking turns.
- `fullvoice.js`: a full room with everybody talking while they race. Give it an older copy as a second folder to mix versions.
- `voice.js`, `voiceline.js`: voice in ordinary rooms and in talk rooms, a refused microphone, lost messages, and networks that block the direct line.

**Places and play**
- `tour.js`: every place in turn, in the rain, and that nothing breaks.
- `streets.js`: what other drivers and people on foot do around the van.
- `rain.js`, `rainlogic.js`, `light.js`: rain, wet roads, water and sky.
- `steal.js`, `gear.js`, `crew.js`: borrowed cars, things to carry, calls and jobs.
- `princeton.js`, `venice.js`, `rockville.js`, `cartagena.js`: each side trip from start to finish, with pictures.
- `river.js`, `drop.js`: drive up the jungle river and over the falls, with pictures on the way.
- `falls.js`: going over the falls slowly, backwards or off centre, and getting unstuck at the bottom.
- `fly.js`: one whole flight over Louisville, from the street and back onto it, with pictures on the way.
- `flyfuzz.js`: hard flying, 80 landings from anywhere, and everything that must not happen in the air. `QUICK=1` skips the long parts.
- `flycost.js`: what a picture costs on the street and in the air.
- `rivals.js`: a race from start to finish, and where the other vans are.
- `inout.js`: in and out of the jungle, the lagoon and Cartagena, with the map, weather and sound checked in each.
- `onfoot.js`: walking, running and stopping, and that no arm or leg jumps.
- `pictures.js`: a picture of any spot from behind the van.
- `quit*.js`: leaving each side trip halfway, and retrying a failed download.
- `racecheck.js`: an autopilot drives a race course and lists the slow spots.

**Speed, for comparing versions**
- `load.js`: loading time, step by step, on a slowed-down phone.
- `coldstart.js`: how long the picture stands still in the first minute. It needs a file made by `shaders.js`.
- `perf.js`: how play feels on a slowed-down phone, with real touches.
- `freeze.js`: what the graphics still have to build after arriving somewhere, which should be nothing.
- `arrive.js`, `hitch.js`: long stops after travelling, and single slow frames.
- `fps.js`, `thinkcost.js`, `drawcost.js`: time per frame, in total, for the game's own work, and for drawing.
- `split.js`, `parts.js`, `block.js`, `onscreen.js`: what a frame's time and triangles go to.

`film.js` makes the README's pictures and clips. `lib.js` (server and browser), `lite.js` (light phones for the room tests), `gpushim.js` (lets a headless browser take pictures of the new graphics) and `broker.js` (the local relay) are shared by the others.

## Releasing

After changing the game, run `python3 tools/stamp.py .` from the repo's main folder before you push. It gives the release a new number, which is how phones learn there is an update. Changes in `tests` and `tools` don't count. To go back to an older version, restore its files and stamp again, because phones only move to a higher number.
