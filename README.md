# Beast: the road trip

Six friends in a Sprinter van. A snowy 3D driving game for phones, tablets and desktop: drive around the country, race other vans, take side trips, and race your friends online.

**[Play it here](https://boriskozak.github.io/the-beast/)**

<img src="media/race-mountain.gif" alt="Racing down a snowy mountain road and off a jump" width="100%">

<img src="media/race-city.gif" alt="Racing through a city in the rain at dusk" width="49%"> <img src="media/race-beach.gif" alt="Racing along the beach at sunset" width="49%">

![Inside the van](media/inside.jpg)

![Racing under tall cliffs](media/canyon.jpg)

## Online racing

Open an online room from the title screen and share the link. Everyone who opens it can join, pick a driver and vote on the next place. No account needed. Phones find each other through free public message relays (messages are encrypted with a key that is only in the link), then connect directly where they can. Players in a room can see each other's IP address. Everyone can talk to each other too: all start muted, and the microphone is only asked for when you tap the button. Bets use the game's own play money.

Under the hood it is a peer-to-peer mesh with host migration, and the project runs no server. [How the multiplayer works](docs/multiplayer.md) is the full design, with diagrams, tradeoffs and known limits.

## Controls

- **Touch:** left thumb steers, buttons on the right drive. Drag to look around.
- **Keyboard:** W A S D drive, Space drift, Shift boost, F get in or out, E cook, M map, V camera, number keys switch driver.
- **Controller (PS5 or Xbox style):** right trigger gas, left trigger brake, left stick steers. The other buttons are listed on screen and under Controller help in the map menu.

## Run it yourself

It is plain HTML, CSS and JavaScript with no build step. Serve this folder with any static web server and open `index.html`. All paths are relative, so it also runs from a subfolder such as GitHub Pages.

Third-party parts and their licenses are listed in [THIRD-PARTY.md](THIRD-PARTY.md).
