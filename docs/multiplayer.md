# Beast multiplayer: how it works

Up to eight phones race each other in a browser game, and the project runs no server. Free public message relays introduce the phones, WebRTC connects them directly, and one phone acts as referee. This describes release 202612310311.

The name for this is a **peer-to-peer mesh with host migration**. Mesh means every phone has its own line to every other phone, with nothing in the middle wherever the network allows it. Host migration means that if the phone in charge leaves, another one takes over. Game people would also call it **client-authoritative**, meaning each phone gets the final word on its own van.

## The short version

- **A link is a room.** The random code after `#race=` names the room and makes its encryption key. Browsers never send that part of a link to a server.
- **Phones meet on public relays.** Three free MQTT brokers pass encrypted messages between everyone holding the same link. MQTT is a small publish and subscribe protocol: join a topic, hear whatever is posted there.
- **Then they connect directly.** WebRTC, the browser's built-in video call plumbing, gives each pair of phones its own line. If a pair can't connect, the relays carry its race traffic too.
- **Each phone drives its own van.** It sends its position 12.5 times a second, and the other phones smooth out what they receive.
- **One phone is the referee.** It counts votes, starts the race and writes down the results. It is whichever phone has been in the room longest.
- **The referee is replaceable.** Everyone keeps a copy of the race state. After 7 seconds of silence, the next phone in line picks up its copy and carries on.
- **The price is trust.** It costs nothing to run, but players can cheat, and the relays belong to strangers who owe us nothing.

## The big picture

There are servers involved. None of them are ours, and none of them know anything about racing.

```mermaid
flowchart TB
  R["3 public message relays (MQTT)<br/>introductions, referee news, backup path"]
  subgraph room["one room"]
    direction LR
    A["Phone A<br/>racer, referee"]
    B["Phone B<br/>racer"]
    C["Phone C<br/>racer"]
    A <==> B
    B <==> C
    A <==> C
  end
  P["GitHub Pages<br/>hands out the game files"]
  S["2 STUN servers<br/>tell a phone its public address"]
  R <-->|"encrypted"| room
  P -.->|"at page load"| room
  room <-.->|"when dialing"| S
```

Bold lines are direct WebRTC connections and carry van positions, 12.5 a second.

| Piece | Its job | Who runs it |
| --- | --- | --- |
| Static site | Hands out the game files. No game logic runs there. | GitHub Pages |
| Message relays | Pass encrypted notes between phones in a room | EMQX, HiveMQ and Mosquitto, for free |
| STUN servers | Tell a phone what its address looks like from the internet | Google and Cloudflare |
| Referee | Runs the vote, the countdown and the results | One of the players' phones |
| Everything else | Driving, drawing, timing your own finish | Each player's phone |

The room is the only part that matters once a race is on. If the relays went down mid-race, phones with direct lines would finish the race without noticing.

## One race, start to finish

1. **Open the link.** The phone hashes the room code twice: once for a topic name, once for a key. It connects to all three relays and joins that topic.
2. **Say hello.** Every phone posts a hello about once a second: who is here, their driver, vote, bet and finish time, plus any direct line they have stopped hearing. Someone new gets an answer within half a second or so.
3. **Dial everyone.** Each pair of phones trades connection details over the relays, then tries to open a direct line.
4. **Vote.** The referee offers three places. Once everyone has voted there are 3 seconds left. If somebody taps Start first, the others get 15.
5. **Load.** The winner is picked, with ties broken at random. All phones travel there and report ready. The referee waits for everyone, up to 30 seconds.
6. **Count down.** The referee announces a start time 5.2 seconds ahead on a shared clock. Every phone turns green at that moment by itself, so a slow message doesn't mean a slow start.
7. **Drive.** Positions flow phone to phone. The referee isn't involved in the driving at all.
8. **Cross the line.** Each phone times itself to a hundredth of a second and tells everyone. The first finisher starts a 60 second limit for the rest.
9. **Pay out.** The referee sorts the times, settles the play money bets and publishes one result. Every phone applies its own line of it, and the next vote opens for 25 seconds.

## Rooms and relays

A room exists only because several phones know the same code. No database lists rooms, and an empty room leaves nothing behind.

The code is 14 random characters from a set of 31, which is about 69 bits. That is far too many to guess. From it the phone derives two things with SHA-256:

- **The topic:** `beastrace1/` plus 32 hex digits. The relays see this.
- **The key:** a 256 bit AES-GCM key, hashed from a different starting string. It never leaves the phone.

The relays are an ordinary public chat system being used as a meeting point. The game's MQTT client is about 30 lines over a WebSocket, and it does only four things: connect, subscribe, publish and ping. Messages are fire and forget ([QoS 0](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/csd01/mqtt-v3.1.1-csd01.html) in MQTT terms).

Each phone connects to all three relays at once and posts anything important to every one that is up. Receivers drop repeats using the sender's id and a sequence number. So one working relay is enough, as long as everyone can reach the same one.

All three are offered for testing, and their owners say so:

| Relay | In its owner's words |
| --- | --- |
| [EMQX](https://www.emqx.com/en/mqtt/public-mqtt5-broker) | "All messages are visible to other users. Do not send sensitive data." |
| [HiveMQ](https://www.hivemq.com/public-mqtt-broker/) | "not intended for private or production data" |
| [Mosquitto](https://test.mosquitto.org/) | "please do not abuse or rely upon it for anything of importance" |

That is why everything is encrypted, and why there are three.

## Getting a direct line

A phone usually doesn't know its own public address. The router or carrier in front of it shares one address between many devices, which is called NAT. So two phones can't simply call each other, and they need an introduction.

```mermaid
sequenceDiagram
  participant A as Phone A
  participant S as STUN servers
  participant R as Relays
  participant B as Phone B
  A->>S: What is my public address?
  S-->>A: This one
  A->>R: Offer: my addresses and keys
  R->>B: Offer
  B->>S: What is my public address?
  S-->>B: This one
  B->>R: Answer: here are mine
  R->>A: Answer
  A-->>B: Knock on every pair of addresses
  B-->>A: Knock on every pair of addresses
  alt a pair works
    A->>B: Direct line open, positions go phone to phone
  else no pair works
    A->>R: Relays carry the race at half the update rate
    Note over A,B: Dial again after 1.5, 6, then every 15 seconds
  end
```

- **STUN** is a tiny service that replies with the address your request came from. The race data never passes through it.
- **The offer and answer** are text blobs in a format called SDP. They list each phone's addresses and the fingerprint of its encryption key.
- **ICE** is the part of WebRTC that tries every pair of addresses until one gets through ([MDN has a good primer](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Connectivity)).
- **A data channel** is the line that results. The game sets it to unordered with no retries, which the spec calls [a UDP-like service](https://datatracker.ietf.org/doc/html/rfc8831). A late van position is worthless, so resending one would only delay the next.

The phone with the lower random id always dials, so two phones never call each other at once. The game collects addresses for up to 1.8 seconds and sends them all in one message. Browsers can also send them one at a time, which connects faster but means more messages to lose.

The usual fix for a pair that can't connect is a TURN server, which relays the whole connection. Beast has none, because someone would have to run it or pay for it. In [callstats.io's data from 2015 and 2016](https://webrtchacks.com/usage-stats/), 22% of calls needed one. That is old and about video calls, so take it as a hint that this case is common.

Every phone connects to every other one. With eight players that is 7 lines per phone and 28 in the room.

A direct line can die long before the browser says so. So each phone keeps its own watch: 0.7 seconds of silence while the other van is moving, or 1.5 when it is parked, and a few quick checks later the line counts as dead. It tells the other phone in its next hello, and both use the relays for that pair until the line is back.

The list of names in the room shows which path each player is on: direct, relay, or connecting while the first tries are still going.

## The referee

Somebody has to decide when the vote is over and who won. With no server, that job goes to one of the phones: the one that has been in the room longest.

```mermaid
stateDiagram-v2
  [*] --> Lobby
  Lobby --> Vote: everyone here has voted, or somebody taps Start
  Vote --> Load: time is up, place picked
  Vote --> Lobby: no votes, or one player left
  Load --> Race: all ready, or 30 s passed
  Load --> Lobby: no racers left
  Race --> Vote: all done, or time up
  Race --> Lobby: no racers left
```

Votes last 15 seconds, or 3 once everyone has voted. The green light comes 5.2 seconds after the race state starts. Only the referee's phone makes these moves.

After a race with two or more people still around, the room goes straight to the next vote, for 25 seconds this time.

The referee checks these rules five times a second. After any change it sends out the whole race state: which phase, which place, who is racing, who sat out last, start time, finish times, bets and results. It repeats that about once a second even when nothing changed.

Sending the whole state sounds wasteful, but it was about 250 bytes with three phones in the room. In return, a lost message fixes itself a second later, and a newcomer is up to date after one message. Nobody ever has to ask "what did I miss".

Three fields decide which copy a phone believes:

1. **Term:** goes up by one each time somebody new takes over. The higher term wins.
2. **Referee id:** if two phones claim the same term, the lower id wins.
3. **Revision:** goes up with every change. From the same referee, the newer one wins.

## When the referee disappears

Phones lock, batteries die, people take calls. So the referee has to be replaceable at any moment, including mid-race.

```mermaid
sequenceDiagram
  participant A as Phone A (referee, term 3)
  participant B as Phone B (next in line)
  participant C as Phone C (came in last)
  A->>B: full state, once a second
  A->>C: full state, once a second
  Note over A: 0 s: A goes silent
  Note over B,C: 6 s: B and C stop counting A as here
  Note over B: 7 s: B takes over, same race, now term 4
  B->>C: state, term 4
  Note over A: later: A wakes up
  B->>A: state, term 4
  Note over A: 4 beats 3, so A is just a racer again
```

There is no election message and no vote. Every phone already knows who is here and since when, so they all work out the same next in line. That phone waits its 7 seconds, copies the last state it heard, adds one to the term and carries on.

The drivers barely notice. Positions, bumps and finish times go directly between phones. Each phone keeps repeating its own finish time in its hello, so the new referee collects any that the old one missed.

If you know [Raft](https://raft.github.io/), terms will look familiar. The missing part is the majority vote, and that is on purpose. With two players, losing one would leave no majority, and the race would freeze.

The cost is that a room can split. If two groups of phones can't hear each other, each gets its own referee and both carry on. When they meet again the higher term wins, and the other group's version is thrown away. For a play money van race, that beats stopping.

Two guards keep handoffs calm. A phone that has just joined or woken up listens for 5 seconds before it may take over. An old referee that wakes up waits 2.5 seconds before it acts again.

## Clocks, vans, finishes and bets

The referee owns the race. Each phone owns its van, its finish time and its wallet. Most of the smoothness comes from keeping those two jobs apart.

**One shared clock.** Every phone works out how far its clock is from the referee's, then does its race math in referee time. It has to, because phone clocks can disagree by seconds. "Green light at 8:00:10" would go off at a different moment on each phone. Here's how yours finds the gap:

1. **Ask:** at 8:00:00.000 by your clock, it asks the referee for the time.
2. **Answer:** the referee says 8:00:02.050. That lands at 8:00:00.100 on your clock, so the round trip took 100 ms.
3. **Guess the middle:** it assumes the referee answered halfway through, at 8:00:00.050 your time.
4. **Subtract:** the referee is 2 seconds ahead. Green at 8:00:10 referee time is 8:00:08 on yours.

It never touches your phone's real clock. It just keeps that 2 second offset. It asks again every 2 seconds and trusts the fastest of the last 12 round trips, since a quick one leaves the least room for error. The guess can't be off by more than half the round trip, so 50 ms here.

This is called [Cristian's algorithm](https://en.wikipedia.org/wiki/Cristian%27s_algorithm), after Flaviu Cristian, who published it in 1989. Trusting the fastest of several round trips is what NTP, the internet's standard clock sync, does too. It calls that the [clock filter](https://www.eecis.udel.edu/~mills/ntp/html/filter.html), and it picks from the last 8 where Beast uses 12.

Finish times use the same clock, so a slow connection can't cost you seconds. After a handoff the new referee keeps its old offset, so the race clock doesn't jump.

**Other people's vans.** An update holds position, heading, speed and a timestamp. The receiving phone moves the van along its last known speed for up to 0.7 seconds. It then blends toward the new position, closing about two thirds of the gap every 90 milliseconds. More than 14 meters off, it just snaps.

**Bumping.** Each phone moves only its own van when two overlap. It backs off by 40% of the overlap and loses half the closing speed, and the other phone does the same on its side. The two phones never agree on the details, and at these speeds nobody notices.

**Finishing.** Results are sorted by the times phones report, not by which message arrived first. A bad connection can't cost anyone a place.

**Bets.** Play money only. The winner is the best finisher among those who bet, and takes up to their own stake from each of the others. Someone who quits loses the bet. Someone who loses their connection gets it back.

Traffic is switched off during races, so there is no other moving scenery to keep in sync.

## Voice

Voice chat works in every online room. It uses a second WebRTC connection per pair, so an audio problem can't take the race down with it. Those connections are only dialed once somebody turns a microphone on.

Everyone starts muted. The phone asks for the microphone only after a tap, and lets go of it on mute, on leaving, or when the page is hidden. Audio is capped at about 20 kbit/s and nothing is recorded.

Unlike race data, voice has no backup path. If two phones can't connect directly, those two can't hear each other.

It works on real phones: two of them on the same Wi-Fi, the same two on 5G, and a real race between two people. A full room of eight, all talking, has only been tried in simulation.

## Messages and traffic

Everything is small JSON. These sizes come from three pretend phones running the real game against a private test relay.

| Message | How often | Size |
| --- | --- | --- |
| Van position | 12.5 a second while moving, 1.5 parked | 111 to 121 bytes |
| Hello | about 1 a second, plus on any change | 257 bytes |
| Race state (referee only) | about 1 a second, plus on any change | about 250 bytes |
| Clock ping and reply | every 2 seconds | 74 and 92 bytes |
| Offer or answer | when dialing | about 600 bytes, more with more addresses |

Positions go out once per direct line. With eight players that works out to about 12 KB a second out of each phone, and the same coming in. That is my arithmetic, before network overhead. A five minute race would be about 4 MB each way.

Hellos and race state always go over the relays too, so that everyone stays in touch if a direct line dies. When some pair has no line, or has one that has gone quiet, every second position also goes through a relay that everyone shares. In the test, a referee with no direct lines at all sent 9.4 messages a second, about 2 KB.

## Choices and what they cost

- **Borrowed relays instead of our own server.** No bill, no account, nothing to patch at 2 AM. The cost is no guarantee: any of the three can slow down, change its rules or vanish.
- **Three relays at once instead of one with failover.** Nobody has to notice a dead relay or agree on a new one. The cost is sending each hello three times.
- **Direct lines instead of relaying everything.** Lower delay, and far less traffic on somebody else's free service. The cost is that players' phones see each other's IP addresses.
- **No TURN server.** Nothing to pay for. Pairs that can't connect get half the update rate over the relays, and no voice.
- **A phone as referee, without a majority vote.** Works with two players and survives losing any phone. The cost is that a split room runs two races until it heals.
- **Each phone reports its own position and finish.** Your own van responds instantly, whatever the network does. The cost is that a modified page can claim any finish time it likes.
- **Whole state every time instead of changes only.** No replay, no ordering, no gaps to repair. It works because the state is about 250 bytes and would stop working if it grew a lot.
- **No libraries.** Rooms, relays, direct lines and the referee fit in one 53 KB file. The cost is that every odd network case is ours to find. [Trystero](https://github.com/dmotz/trystero) is a library built on the same idea of public relays for introductions and WebRTC for data.

## What breaks, and what happens then

| What fails | What happens |
| --- | --- |
| One or two relays | Nothing visible. The phone keeps retrying, waiting up to 15 seconds or so between tries. |
| All three relays | Phones with direct lines keep racing. Nobody can join, redial or take over as referee. |
| One pair can't connect directly | Those two see each other through the relays at 6 updates a second instead of 12.5. |
| A direct line dies mid-race | After about a second of silence the relays take over, at half the update rate. That van coasts through most of the gap. If the line is still quiet 6 seconds later, the phones hang up and dial again. |
| A racer's phone locks | After 6 seconds they no longer count as here, and the race stops waiting for them. Back within 2 minutes, they keep their place in the room. |
| The referee's phone locks | The next phone takes over after 7 seconds. In two tests it took 7.1 and 7.3. |
| Somebody reloads mid-race | They come back as a new player and wait for the next vote. The race carries on without them. If they pick the same driver, they show up with a 2 after the name until the old copy has been silent for 20 seconds. |
| Somebody never finishes loading | The race starts without waiting for them after 30 seconds. |
| The room splits in two | Each half gets a referee. The higher term wins when they meet again. |
| STUN is unreachable | Phones on the same Wi-Fi can still connect. Others most likely fall back to the relays. |

## Security and privacy

The security model is one sentence: **anyone with the link is trusted completely, and nobody else can read the messages.** That fits friends. It does not fit strangers.

| Who | What they can see |
| --- | --- |
| Other players in the room | Everything in the game, plus your IP address |
| Relay operators | Your IP address, the hashed topic, message sizes and timing. Not the contents. |
| Other users of the relays | The hashed topic and encrypted messages, if they go looking |
| STUN operators (Google, Cloudflare) | Your IP address and when you dialed |
| GitHub | Your IP address when the page loads. Not the room code. |

The IP address part comes with any direct connection. It gives away your provider and a rough location, not a street address. Browsers can [hide addresses on your home network](https://datatracker.ietf.org/doc/html/draft-ietf-mmusic-mdns-ice-candidates), but not your public one.

How you would cheat, from easy to easier:

- **Fake a finish.** Send a hello with a time of 3 seconds. The referee checks only that it is a sensible number.
- **Be someone else.** Relay messages prove that the sender has the room key, which everyone has. They don't prove which player sent them. Direct lines do check this.
- **Become the referee.** Announce a state with a huge term and every phone obeys.

What the code does protect against: every field is checked for type, range and length. No free text from another player reaches the screen. A bad message is dropped, so a cheater can ruin the race but shouldn't be able to run code on your phone.

The key never changes and there is no way to remove someone. If a link leaks, make a new room.

## Known bugs and limits

Writing this turned up five problems. The first three are fixed in this release, and the last two are still there. The before and after numbers come from tests with pretend phones.

1. **Fixed: a ninth player never raced.** The screen said "You are in the next one", but the referee always picked the eight who had been there longest. In a nine player test the same one sat out three races in a row. Now whoever sat out most recently goes first, and the same test benched a different player each time.
2. **Fixed: a dead direct line froze a van for about 15 seconds.** The game waited for the browser to declare the line failed. Now it calls a line dead after about a second of silence and switches to the relays by itself. With the network cut in a test, the longest wait between updates went from 15.8 seconds to 0.9.
3. **Fixed: a vanished phone made everyone chatty.** Until it was forgotten after 2 minutes, the others sent every position to a relay as well, 12.5 a second. Harmless with friends, rude to a free relay. Now a phone that has been silent for 6 seconds no longer counts when choosing the path, and the same test shows none.
4. **Referee order trusts phone clocks.** "Longest in the room" uses each phone's own time of arrival. A phone with a slow clock can jump the line. All phones still agree on who it is, so nothing breaks.
5. **Short codes are weak.** Generated codes are strong, but a hand-typed link works with as few as 3 characters. Both the room name and the key come from that code, so somebody could guess it.

Limits that aren't bugs:

- Eight racers at a time. More would mean a different network shape.
- No accounts, so no lasting scores between rooms.
- No logs or metrics. The monitoring system is a friend texting that it was glitchy.
- The numbers here come from Chrome on a computer. Safari on real iPhones may differ.

## What would change to serve strangers at scale

This section is opinion. The design is right for eight friends with a link, and most of it is wrong for the public. In the order I would do it:

1. **Our own relay.** The public ones say not to rely on them. One small WebSocket service could replace all three, and the message format could stay the same.
2. **Matchmaking.** Strangers don't have a link. Something has to list open rooms and fill them.
3. **A server as referee.** This is the big one. Phones would send what the driver presses, and the server would decide where the van is. It ends fake finishes, hijacked referees and split rooms together. It also means running and paying for a process per room.
4. **No direct lines between strangers.** Once a server runs the race, phones only need to talk to it. That hides players' IP addresses from each other and replaces seven lines per phone with one.
5. **Accounts, reporting and blocking.** Needed before any stranger gets a microphone.
6. **Metrics.** Connection success, delay, races finished. Today nobody would know if half of them failed.

There is one cheap step before all that: add TURN and keep everything else. Cloudflare charges [$0.05 per GB after the first 1,000 GB](https://developers.cloudflare.com/realtime/turn/faq/). My rough estimate is 28 MB for a full eight player, three minute race if every line needed it. By that math the free part covers about 36,000 races.

## Where to look in the code

| File | What is in it |
| --- | --- |
| [js/online.js](../js/online.js) | Rooms, relays, encryption, direct lines, referee, bets, lobby screen |
| [js/voice.js](../js/voice.js) | Voice chat |
| [js/events.js](../js/events.js) | The race itself: course, countdown, finish line |
| [js/update.js](../js/update.js) | New version checks, which hold off while you are in a room |

In online.js, good places to start are `say` and `take` (sending and receiving), `lead` (the referee's rules), `host` (which state to believe) and `beat` (runs every 80 milliseconds).

**How this was checked.** The behavior comes from reading release 202612310311. The timings and sizes come from running it in Chrome with up to three pretend phones and a private relay. The nine player test used one real copy of the game and eight fake players. The public relays and real iPhones were not part of those tests. What is known from real phones is in the Voice section.
