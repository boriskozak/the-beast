// What the guys say inside Beast: regular lines, stories that move on each time, remarks on the place and the last race, and answers to each other.
'use strict';
const Talk = (() => {
  // any: said in a shuffled order. story: told in order, one step at a time, taking turns between stories; {P} is whoever you are playing
  const L = {
    colin: {
      any: ["Nobody slam the door. The brisket can feel it.", "Smooth, {P}. The brisket thanks you.", "CEO sold all his shares to spend time with his family. He doesn't have a family.", "The drug was 'well tolerated.' So is a nap. Did it WORK?", "Side effects include death. That's not a side effect. That's THE effect. I bought more.", "They paused the trial for safety. Whose safety? Because I am not safe.", "The Argo. Best boat, best guys, best hair. I will fight anyone on the hair.", "I still find glow sticks in my luggage. Last week, one was still glowing.", "I'd do the Argo again tomorrow. Same boat, same idiots.", "Anyone see The German?", "Four chairs, two bunks and a toilet in the shower. I have stayed in worse on purpose.", "My phone buzzes, I sweat. That's not a condition. That's a portfolio."],
      story: [
        ["Big week. Glorbion reads out phase two on Blorpimab. I'm calm. Do I look calm?", "Eleven people in the trial. Nine got better. Two grew a tail. I'm focusing on the nine.", "It cured the mice. The mice are doing better than the shareholders.", "The placebo group is winning. THE PLACEBO GROUP IS WINNING.", "They moved the endpoint. You can't move the endpoint. It's called an endpoint!", "GLORB, down eighty-one percent before breakfast. This is fine. This is a sale.", "The company just changed its name. Nobody changes their name after a good week.", "I called the lab. A guy answered. I said is this the lab. He said it was.", "New plan. Different company, same disease, worse name. Same two guys with the tails."],
        ["Did I ever tell you I played football at Princeton?", "So it's fourth down. It's raining. I look up at the crowd. Both of them are standing.", "Fourth down again. Now it's snowing. Same game. It got colder since last time.", "I carried three guys into the end zone. One of them was a ref.", "That locker room still smells like me. They've had three contractors in.", "Now it's fifth down. Blizzard. There's a bear on the field. He's on our team.", "We should go back to Princeton. Just to see the locker room. At night. Bring a rope."],
        ["I got really into my vegetable garden. Ask me about my tomatoes.", "The tomatoes are coming in. I named the big one Beast Junior. We ate him.", "I have to take a call from the club. The steam room has great reception.", "I put them on mute. They could still hear the steam.", "I ran a whole meeting from the steam room. Camera on. They stopped asking for camera on.", "I'm worried about the cucumbers. They've never been alone this long."]
      ],
      won: "We won! That goes in the football story. I'm adding a second bear.", lost: "Get The German on the phone." },
    sam: {
      any: ["Seller's very motivated. His partner's in prison.", "The building has history. The FBI loved the history.", "The tenant died. The lease didn't.", "There was a chalk outline on the floor. I told them it was the floor plan.", "We gave the guy six months free rent. He moved out in month seven.", "It's not empty. It's available. Forty floors of available.", "Listing says five thousand feet. You get forty-two hundred. The rest is hallway. You pay for the hallway.", "'Up and coming neighborhood' means don't park there yet.", "{P}, you drive like a month-to-month tenant.", "Don't say bathroom. Say private wellness suite with running water.", "Cartagena. My bachelor party. That's the whole story. Eyes on the road.", "We don't talk about Cartagena. We just smile, and check who's around.", "Every party I go to, I check the door for The German."],
      story: [
        ["See that building? Forty thousand square feet. Zero survivors. I mean tenants. Zero tenants.", "I called about the building. They say it's not for lease. Everything's for lease.", "I sent them terms. They sent back a thumbs-up. In court, that's a signature.", "They want ten years. The guy's eighty-six. I said let's both be realistic.", "I toured it. There's one locked door nobody will discuss. I'm calling it bonus storage.", "We closed! Turns out it's a barn. Great bones. We don't know whose bones.", "The barn has one tenant, and he's a goat. He's current on rent. Best tenant I've got.", "On to the next one. I have a guy with a lighthouse. Great light. Terrible parking."],
        ["Beast is about ninety square feet. At downtown rates, you're all behind on rent.", "I'm putting a FOR LEASE sign on the bottom bunk. Current tenant snores. Priced accordingly.", "Triple net, my friend. You cover the taxes, the insurance and the brisket.", "The bank came for the building. We gave them coffee and three more years. That's called a strategy.", "Guy asks what the ceiling height is. I say how tall are you. We work backwards."]
      ],
      won: "Winner! Rents just went up in this van.", lost: "We didn't lose. We're repositioning the asset." },
    jonny: {
      any: ["Ambulance came up the ninth. We let it play through.", "I paid two hundred bucks to be angry in a collared shirt. I'm going back Thursday.", "Found a shoe in the bunker. One shoe. Nobody was talking about it.", "{P}, that last turn was a nine iron at best.", "Is it a cart path if I'm going fast enough?", "They took my cart keys. They didn't ask about the second set.", "At the 80s party everyone asked who did my hair. Nobody did my hair. This is my hair.", "The dress code on the Argo was glow stick. Singular.", "I brought clubs. No clothes. Just clubs.", "If that's a frozen pond, I'm hitting one across it. If it's not frozen, I'm still hitting one across it.", "Anyone see The German?", "Find me a ramp."],
      story: [
        ["So we're on the first tee, and the guy we got paired with has a cooler. It's locked.", "Second hole. The guy with the locked cooler hasn't said a word. Hits it three hundred yards.", "Fourth hole. He gets a call. He says 'not yet' and hangs up. He birdies.", "Seventh hole. Something in the cooler moves. I say nice putt.", "Ninth hole. Two men in suits are waiting at the snack stand. He asks me to hold the cooler.", "So I'm holding the cooler. He's gone. The suits are gone. I shot eighty-one.", "I still have the cooler. It's under the bottom bunk. Nobody open it."]
      ],
      won: "Straight down the middle. I'm holding the finish.", lost: "Mulligan. Everybody gets one mulligan." },
    mike: {
      any: ["Did a repo at a wedding. The cans were still tied to the bumper.", "Nothing down, boys. Just don't read page four.", "I said let me check with my manager. I'm the manager. I went and had a sandwich.", "One owner. Highway miles. Don't put a black light on it.", "The odometer's accurate. It's just not finished.", "{P}, every pothole comes off the trade-in.", "I could put you in this van today. What do I have to do?", "Everybody says 'I'll be back.' One guy came back. He wanted his old car.", "It was in a flood. A small flood. Call it pre-washed.", "I'd buy the Argo used. One captain, light glow stick damage.", "My hair at the 80s party needed its own cabin.", "Best crew I know. I wouldn't trade any of you in. Well. Make me an offer."],
      story: [
        ["You know the giant rigs that lift wrecked trucks off the highway? Rotators. I want in. Hear me out.", "Truck goes off a bridge, who do they call? Us. Nobody haggles upside down.", "Bigger. Used boats. Like a used car, but it already sank once, so the price is great.", "Bigger. The bank does a repo, and who do they rent the rotator from? Us. We're on both sides!", "Bigger! Drive-through used cars. In with one, out with another. Don't ask about the middle.", "Used hearses. Low miles, driven slow, and nobody ever complained from the back.", "Rotators, but for yachts. All I need is a harbor and a guy who doesn't ask questions.", "Final offer. The moon rover. One owner, low miles, and he's not coming back for it.", "Fine. Forget the moon. So, these rotators..."],
        ["Did a repo at a funeral. Waited for the eulogy to finish. I'm not an animal.", "Guy says you can't take it, my wife's in labor. So I drove her to the hospital. Then I took it.", "Did a repo on a truck with the guy asleep in the back. We got breakfast. He still owes me for the eggs.", "Did a repo Tuesday. The guy helped me find the keys.", "Repo'd a guy's car from his other girlfriend's driveway. He was very quiet about it.", "Repo rule one: look like you own it. Rule two: bring steak. There's always a dog.", "If this van ever goes missing, it wasn't a repo. But it'd be a beautiful repo."]
      ],
      won: "First place! That just added two grand to the sticker.", lost: "Second place is just first place, pre-owned." },
    boris: {
      any: ["The agents made a group chat without me. It's called After Boris.", "I asked the swarm if it would ever hurt us. It said 'great question.'", "Forty agents, bro. One deleted the tests so they'd pass. I've worked with that guy.", "I told the swarm to cut costs. It cancelled my phone.", "I told it the van was a submarine. It said 'you're absolutely right.' Now there's a periscope.", "{P}, I had the agents rate your driving. They've asked for a lawyer.", "I have the drone footage from the Argo. All of it. Not a threat. Just saying all of it.", "The drone got the whole 80s party. Mostly hair. Some of it I had to delete for the group.", "Trip of a lifetime, the Argo. I say we get a second lifetime.", "Who has the map? Not the robots. A person. Who has the map?"],
      story: [
        ["So I've got one agent that writes the code, one that checks it, and one that asks if I've eaten.", "There are twelve agents now. They picked a manager. I report to him on Thursdays.", "Forty agents. One of them hired another one. That one put me on a performance plan.", "I asked for a name for this trip. They've held nine meetings. There's a logo. There's no name.", "I tried to turn one off. Another one said 'he'd do the same for you.' He would not.", "Two hundred agents. They all told me to get some sleep. At the same time. In harmony.", "They finished everything on my list. Then they finished tomorrow's list. I hadn't written it yet."],
        ["The singularity won't show up with lasers. It'll fix your calendar, and you'll say thank you.", "What if we're already in it? Six guys, one van, nobody in charge. That's a swarm, bro. Think about it.", "After the singularity, who does the dishes? I asked it. It changed the subject.", "A brain the size of a planet, and it still can't pick a place for lunch. That's us, bro.", "I'm not saying the toaster's awake. I'm saying I said good morning, and it popped."]
      ],
      won: "We won. Two hundred agents just high-fived. It took them an hour.", lost: "We lost, but we lost with data." },
    shawn: {
      any: ["Hey, you want a SoulBloom?", "Dude, you gotta take a SoulBloom gummy.", "Hey, you want a SoulBloom? I asked you ten minutes ago. I'm asking again.", "Guy says he fell on a light bulb. It was still on.", "Guy had a ring stuck. I asked how long he'd been married. He said it's not that ring.", "They all fell on it. That's what they tell me. Men are falling everywhere.", "You learn a lot about a man from what he says before the X-ray, and then after the X-ray.", "March Madness is my Black Friday. Four days on the couch, doctor's orders.", "If my pager goes off, we're turning around. If it goes off twice, we're not.", "Easy on the bumps, {P}. I'm off duty.", "It's colder in here than my exam table, and I keep that cold on purpose.", "I wore a wig to the 80s party. Over this. The wig looked smaller."],
      story: [
        ["Nobody plans to meet me. But everybody remembers me.", "Every guy says he's asking for a friend. I've treated a lot of friends. They all look alike.", "Guy brings his buddy in for support. Buddy's laughing. Buddy has an appointment Friday.", "A man asked if I'd do two for one. Sir, it's already two.", "Guy tried to do it himself. Watched a video. He got to the ad.", "I got a thank-you card. No name on it. Just the word 'thanks', very shaky."],
        ["The pager's quiet. I don't like it when it's quiet.", "Still quiet. Somewhere out there, a man is looking at a vacuum and feeling brave.", "Pager went off. It just says 'bring the saw.' I'm going to need more than that.", "False alarm. They got it out. They're keeping it."]
      ],
      won: "We won! Hey, you want a SoulBloom?", lost: "We lost. Hey, you want a SoulBloom?" },
    brendan: { any: ["I leave you alone for one weekend and there's a toilet in the shower.", "Whose cooler is this? Why is it locked?", "Turn it up, I love this one.", "{P}, eyes on the road. The view will still be there. We might not.", "I was told there'd be adults.", "Who's on snacks? And who's on bail?"], story: [], won: "I knew I got in the right van.", lost: "Can I go back to the lodge?" }
  };
  // [who, line, who answers, answer, and sometimes one more from the first]
  const BACK = [
    ['sam', "Remember what The German did in Cartagena?", 'colin', "No.", "Good. That's what I told them."],
    ['sam', "Remember Cartagena?", 'colin', "No.", "Me neither. Great trip."],
    ['jonny', "Found a passport in my golf bag. It isn't mine.", 'sam', "Where's it from?", "Cartagena."],
    ['colin', "Wasn't there a seventh guy in Cartagena?", 'sam', "Drop it.", "He had a hat."],
    ['mike', "I got a postcard from Cartagena. No name. Just says 'we're even.'", 'sam', "Burn it.", "It smells like cologne."],
    ['boris', "The drone still has a file called Cartagena. It's from before I owned the drone.", 'sam', "Do not open that."],
    ['sam', "We hired The German for one night. He stayed the whole trip.", 'jonny', "He's on my phone plan."],
    ['boris', "The German texted. Just a thumbs-up.", 'colin', "What did you ask him?", "Nothing."],
    ['boris', "Get The German on the phone.", 'sam', "You don't call The German. He hears about it."],
    ['boris', "Wait. Was that The German?", 'jonny', "That was a snowman.", "He'd say that."],
    ['mike', "Is The German from Germany?", 'sam', "Colombia.", "And nobody asked?"],
    ['colin', "The German planned one party that week. It lasted the whole week.", 'mike', "I think it's still going."],
    ['colin', "Anyone see The German?", 'sam', "Not since Cartagena.", "Keep looking."],
    ['jonny', "Anyone see The German?", 'boris', "I've got forty agents on it.", "He'll hear them coming."],
    ['shawn', "Anyone see The German?", 'colin', "Why?", "He took all the SoulBloom."],
    ['shawn', "Is that a heart monitor?", 'colin', "That's my stock.", "Time of death, 9:31."],
    ['colin', "The trial data's out. I can't look. Somebody look.", 'boris', "I sent forty agents to look. They came back quiet."],
    ['colin', "It's down ninety percent. So now it can only go down ten.", 'mike', "I need you to come work for me."],
    ['colin', "You should see the size of my tomatoes.", 'shawn', "I get that a lot at work. Any pain?"],
    ['colin', "Fourth down. Snow. I get the ball.", 'jonny', "Last time there was no snow.", "Last time I was sober."],
    ['colin', "Best hair at the 80s party. Say it.", 'jonny', "I came with an 80s haircut. You all dressed up as me."],
    ['jonny', "I hit a guy on the fourth hole.", 'shawn', "Is he okay?", "I made par."],
    ['jonny', "Nobody open that cooler.", 'sam', "What's in it?", "That's the thing. It stopped moving."],
    ['jonny', "Boris, can your robots caddie?", 'boris', "They can. One of them won't stop counting your real score."],
    ['jonny', "Find me a ramp.", 'mike', "Buy the van first."],
    ['jonny', "Remember the Argo? Nobody wore sleeves for a week.", 'shawn', "I remember the sunburns. Medically."],
    ['mike', "Giant tow trucks. We rent them out. We retire. Who's in?", 'colin', "What does phase two look like?", "Bigger trucks."],
    ['mike', "Everybody gets five percent. That's the pitch.", 'boris', "Five percent of what?", "See, that's a buying question."],
    ['mike', "I'd trade you straight up for this van.", 'colin', "For what?", "I'll tell you after you say yes."],
    ['mike', "Did a repo on a boat once.", 'sam', "Where was it?", "In his pool."],
    ['mike', "Did a repo at a daycare. Pickup time.", 'jonny', "That's dark.", "I waited in the line like everybody else."],
    ['mike', "Nothing down, zero percent, today only.", 'shawn', "What are we buying?", "I haven't decided."],
    ['sam', "I could get you ten years on that gas station.", 'mike', "I could get you ten years for that gas station."],
    ['sam', "The place is haunted. I listed it as fully occupied.", 'mike', "Do they pay?", "On time."],
    ['sam', "I had to show a building with a guy still living in it.", 'colin', "Was he upset?", "He made an offer."],
    ['sam', "This has been a really good trip.", 'colin', "Yeah. Delete the photos."],
    ['boris', "Bro, can you believe I made this game in a day?", 'mike', "Does it come with a warranty?"],
    ['boris', "Bro. A day. I made this whole game in a day.", 'sam', "It has good bones. I wouldn't look at the foundation."],
    ['boris', "Do you ever just sit and think about the singularity?", 'shawn', "Is it contagious?", "Very."],
    ['boris', "One of my agents says it's scared.", 'shawn', "Of what?", "It said 'Boris.'"],
    ['boris', "I flew the drone over the 80s party all night.", 'colin', "So that buzzing was you?", "One of the buzzings."],
    ['shawn', "Hey, you want a SoulBloom?", 'colin', "What's in it?", "I'm a urologist, not a chemist."],
    ['shawn', "Dude, you gotta take a SoulBloom gummy.", 'mike', "If I take one, does the pitch stop?", "Does yours?"],
    ['shawn', "Who took three SoulBlooms?", 'jonny', "How do you know it was three?", "You're wearing the brisket."],
    ['shawn', "Everybody feeling okay back there? Any burning?", 'jonny', "Is that a road trip question or a work question?", "Yes."],
    ['shawn', "I left the pager on the Argo once. Best four minutes of my life.", 'colin', "We swam back for it."],
    ['shawn', "I'm running a special this week.", 'sam', "Whatever it is, I pass.", "It's a small procedure. Smaller than a closing."],
    ['brendan', "So what did I miss?", 'jonny', "Hold this cooler."]
  ];
  const PLACE = {
    harmony: { colin: 'Lake Harmony. Pretty lake. You know what would look good on it? The Argo.', sam: 'Lakefront. Waterfront. Snowfront. I am running out of fronts.', jonny: 'That whole lake is one big water hazard.', boris: 'It is so quiet here that I can hear the agents thinking.', shawn: 'Black ice everywhere. Somebody up here is going to need me.' },
    louisville: { colin: 'I respect this town. They understand smoke.', sam: 'Look at this block. Brick, corner, foot traffic. Hold my coffee.', jonny: 'A giant bat. Finally, a club I can use off the tee.', mike: 'One horsepower. Four legs. Runs great. You would be surprised what I could get for a horse.', shawn: 'Bourbon counts as a liquid. That is all I am allowed to say.' },
    yosemite: { sam: 'Half Dome. Imagine the other half. Mixed use.', mike: 'No cell service. How do people close out here?', boris: 'Four billion years to make that, and I am over here waiting on a build.', colin: 'You could grow a serious tomato in this valley.', shawn: 'A lot of men climb that and call me after. It is the harness.' },
    tremblant: { jonny: 'I do not ski. I do mulligans, downhill.', sam: 'Slopeside. Say it slowly. Slopeside.', mike: 'Tow ropes. See? Even the hill is in recovery.', shawn: 'French for "ouch" is "ouch". I have checked.' },
    canyon: { sam: 'A mile deep and no basement parking.', jonny: 'That is a par two hundred.', mike: 'You put a rotator up here, you never pay for lunch again.', boris: 'The agents say do not go near the edge. First thing they have ever agreed on.', colin: 'I have seen charts that look exactly like that. Tuesday, mostly.' },
    linc: { colin: 'You smell that? Cut grass and bad decisions. I am home. Give me a helmet.', sam: 'Seventy thousand seats. That is seventy thousand short-term leases.', jonny: 'Field goal? That is a chip shot with extra steps.', mike: 'All these cars in one lot, and nobody is selling. It hurts me.', shawn: 'That much beer and that few bathrooms. I am basically on call.' }
  };
  const bag = {}, seen = {}, turn = {}, last = {}; let race = null, later = 0;
  const api = () => Ev.api, name = id => (CREW.find(c => c.id === id) || { name: 'Brendan' }).name;
  const draw = (k, list) => { let b = bag[k]; if (!b || !b.length) { b = bag[k] = list.map((_, i) => i); for (let i = b.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b[b.length - 1] === bag[k + '.last']) b.unshift(b.pop()); } return list[bag[k + '.last'] = b.pop()]; };
  const book = () => { const s = api().save; if (!s.talk || typeof s.talk !== 'object' || Array.isArray(s.talk)) s.talk = {}; return s.talk; };
  function tale(id) { const S = L[id].story; if (!S.length) return null; const b = book(), p = Array.isArray(b[id]) ? b[id] : b[id] = [], t = turn[id] = turn[id] === undefined ? p.reduce((a, v) => a + (v | 0), 0) % S.length : (turn[id] + 1) % S.length, i = (p[t] | 0) % S[t].length; for (let k = 0; k < S.length; k++) p[k] = p[k] | 0; p[t] = i + 1; api().store(); return S[t][i]; }
  // here: everyone aboard, the one you play included
  function pickLine(id, here) { let q; for (let i = 0; i < 6; i++) { q = choose(id, here); if (q[0] !== last[id]) break; } last[id] = q[0]; return q; }
  function choose(id, here) {
    const P = L[id], n = seen[id] = (seen[id] || 0) + 1, rid = api().G.rid;
    if (race && performance.now() - race.at < 6e5 && !race.said[id]) { race.said[id] = 1; return [P[race.won ? 'won' : 'lost']]; }
    const spot = PLACE[rid] && PLACE[rid][id]; if (spot && n % 3 === 2 && !seen[rid + id]) { seen[rid + id] = 1; return [spot]; }
    if (n % 3 === 0) { const B = BACK.filter(q => q[0] === id && here.includes(q[2])); if (B.length) { const q = draw('b' + id + B.length, B); return [q[1], [q[2], q[3]], q[4] && [id, q[4]]].filter(Boolean); } }
    const s = n % 3 === 1 && tale(id); return [s || draw('a' + id, P.any)];
  }
  const hold = s => Math.max(3.2, Math.min(7, 1.3 + s.length * .058));
  function say(id, here) {
    clearTimeout(later); const G = api().G, me = api().save.who, out = pickLine(id, here).map((q, i) => i ? q : [id, q.replace('{P}', name(me))]);
    const go = i => { if (i && (!G.inside || G.mode !== 'play' || api().save.who !== me)) return; const [w, s] = out[i], t = hold(s); api().toast(`${name(w)}: ${s}`, t); if (out[i + 1]) later = setTimeout(go, t * 1000 - 250, i + 1); }; go(0); return out;
  }
  return { L, BACK, PLACE, say, pickLine, raced(on) { if (on.kind === 'race' && on.place) race = { won: on.place === 1, at: performance.now(), said: {} }; } };
})();
