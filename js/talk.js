// What the guys say inside Beast: regular lines, stories that move on each time, remarks on the place and the last race, and answers to each other.
'use strict';
const Talk = (() => {
  // any: said in a shuffled order. story: told in order, one step at a time, taking turns between stories; {P} is whoever you are playing
  const L = {
    colin: {
      any: ['Four chairs, two bunks and a toilet in the shower. Perfection.', 'Nobody slam the door. The brisket can feel it.', 'Where are we taking it next?', 'Smooth, {P}. The brisket thanks you.', 'The Argo. Best boat, best guys, best hair. I will fight anyone on the hair.', 'Every lake we pass, I think: nice. But it is no Argo.', 'I still find glow sticks in my luggage.', 'I would do the Argo again tomorrow. Same boat, same idiots.', 'Anyone see The German?', 'The best part of Beast is the guys in it. Do not tell Beast.'],
      story: [
        ['Big week. Glorbion reads out phase two on Blorpimab. I am calm. Do I look calm?', 'The press release says "encouraging". That is not a number. Where is the number?', 'The mice did great. The mice always do great. I have been hurt by mice before.', 'The placebo group is winning. THE PLACEBO GROUP IS WINNING.', 'They moved the endpoint. You cannot move the endpoint. It is called an endpoint!', 'Ticker GLORB, down eighty-one percent before breakfast. This is fine. This is a sale.', 'It is fine. I bought more.', 'New plan. Different company, same disease, worse name. Phase two reads out Thursday.'],
        ['Did I ever tell you I played football at Princeton?', 'So it is fourth down. It is raining. I look up at the crowd. Both of them are standing.', 'Fourth down again. Now it is snowing. Same game. It got colder since last time.', 'I carried three guys into the end zone. Last time I said two. I undersold it.', 'I bet that locker room still smells like me. That is called a legacy.', 'Now it is fifth down. Blizzard. There is a bear on the field. We scored anyway.', 'We should go back to Princeton. Just to look at the locker room. From the inside.'],
        ['I have got really into my vegetable garden. Ask me about my tomatoes.', 'The tomatoes are coming in. I named the big one Beast Junior.', 'I have to take a call from the club. The steam room has great reception.', 'You have not taken a call until you have taken it in eucalyptus.', 'I put them on mute. They could still hear the steam.', 'I am worried about the cucumbers. They have not been away from me this long.']
      ],
      won: 'We won! That goes in the football story. I am adding a second bear.', lost: 'Get The German on the phone.' },
    sam: {
      any: ['Play as me in here. I have deals to close.', 'So the toilet is in the shower, and we are all fine with that.', 'This is bigger than my first place.', '{P}, you drive like a month-to-month tenant.', 'Do not say bathroom. Say private wellness suite with running water.', 'I would lease the Argo tomorrow. Class A yacht. Incredible water views.', 'Cartagena. My bachelor party. That is the whole story. Eyes on the road.', 'We do not talk about Cartagena. We just smile about it.', 'Long time since Cartagena. Same guys. That is the part I like.', 'Every party I go to, I check the door for The German.'],
      story: [
        ['See that building? Forty thousand square feet, and nobody loves it like I could.', 'I called about the building. They say it is not for lease. Everything is for lease.', 'I sent them terms. They sent back a thumbs-up. That is basically a signature.', 'They want ten years. I want five with options. We are practically married.', 'I put my FOR LEASE sign up already. It is not a commitment. It is a conversation.', 'We closed! Turns out it is a barn. Great bones. No windows. One tenant, and he is a goat.', 'On to the next one. I have a guy with a lighthouse. Great height. Terrible parking.'],
        ['In DC they call me the big dawg of commercial real estate. I asked them to, but they do it.', 'Beast is about ninety square feet. At downtown rates you are all behind on rent.', 'I am putting a FOR LEASE sign on the bottom bunk. Lake views, sometimes.', 'Triple net, my friend. You cover the taxes, the insurance and the brisket.', 'I walked by a mailbox today and thought: retail, ground floor, corner lot.', 'Big dawg update: somebody barked back.']
      ],
      won: 'Winner! Rents just went up in this van.', lost: 'We did not lose. We are repositioning the asset.' },
    jonny: {
      any: ['How fast does it go with the range on?', 'I could live in here.', 'Find me a ramp.', '{P}, that last turn was a nine iron at best.', 'At the 80s party everyone asked who did my hair. Nobody did my hair. This is my hair.', 'Is it a cart path if I am going fast enough?', 'Anyone see The German?', 'I miss you guys when I am staying at home. Do not make it weird.', 'The Argo was the only boat I have ever seen with a dress code of glow stick.'],
      story: [
        ['I am a stay-at-home dad. I stay at home. Home is near a golf course.', 'Shot a seventy-two yesterday. While staying at home.', 'Practice? When would I practice? I am at home all day. From tee time to about three.', 'I put a green in the living room. So now golf is housework.', 'You all have jobs. That is why you are in the bunker.', 'I will give you two strokes a side. And a juice box.', 'Loser buys lunch. I have not bought lunch since I started staying at home.', 'I got a hole in one on laundry day. The laundry is still out there.']
      ],
      won: 'First place. I did that while staying at home.', lost: 'Mulligan. Everybody gets one mulligan.' },
    mike: {
      any: ['Next stop, wherever has the best view.', 'Best seat in the house, and it swivels.', 'I call the front next time.', '{P}, every pothole comes off the trade-in.', 'I could put you in this van today. What do I have to do?', 'That is not a dent. That is character, and character costs extra.', 'One owner. Highway miles. Never mind the smell.', 'I would buy the Argo used. One captain, light glow stick damage.', 'My hair at the 80s party needed its own cabin.', 'Best crew I know. I would not trade any of you in. Well. Make me an offer.'],
      story: [
        ['You know the giant rigs that lift wrecked trucks off the highway? Rotators. I want in. Hear me out.', 'Heavy-duty recovery. Truck goes down a bank, who do they call? Us. Nobody haggles upside down.', 'Okay, bigger. Used boats. Like a used car, but it already sank once, so the price is great.', 'Bigger. A car wash you drive through at sixty. No dryers. That is pure profit.', 'Bigger! Drive-through used cars. You go in with one, you come out with another. Do not ask about the middle.', 'Rotators, but for yachts. All I need is a harbor and a yes.', 'Final offer. The moon rover. One owner, low miles, free parking.', 'Fine. Forget the moon. So, these rotators...'],
        ['A guy misses a payment, I do not get mad. I get a truck. Repo.', 'I did a repo so smooth the guy waved. I think he thought I was valet.', 'Repo rule one: look like you own it. Rule two: bring snacks.', 'I almost did a repo on my own car once. Good car. Terrible paperwork.', 'Tube man goes up, sales go up. That is not marketing. That is science.', 'If this van ever goes missing, it was not a repo. But it would be a great repo.']
      ],
      won: 'First place! That just added two grand to the sticker.', lost: 'Second place is just first place, pre-owned.' },
    boris: {
      any: ['We should do this way more often.', 'Who has the map?', 'This beats the group chat.', '{P}, I had the agents rate your driving. They are still in the meeting.', 'I have the drone footage from the Argo. Nobody has asked. I am just saying that I have it.', 'The drone got the whole 80s party. Mostly hair. You could see the glow from space.', 'I could teach a swarm to drive this. But then what would we argue about?', 'Trip of a lifetime, the Argo. I say we get a second lifetime.'],
      story: [
        ['So I have one agent that writes the code, one that checks the code, and one that asks if I have eaten.', 'There are twelve agents now. They picked a manager. I report to him on Thursdays.', 'Forty agents. I asked them for one thing, a name for this trip. They have held nine meetings.', 'The agents have their own group chat. I am not in it. I can see them typing.', 'Two hundred agents. They all told me to get some sleep. At the same time. In harmony.', 'The swarm finished everything on my list. Then it finished the list I was going to write tomorrow.'],
        ['Here is the thing about the singularity. It will not show up with lasers. It fixes your calendar, and you say thank you.', 'What if we are already in it? What if the van is the swarm? Six guys, one goal, nobody in charge. Think about it.', 'After the singularity, who does the dishes? Nobody can answer this. I have asked everybody. I have asked it.', 'Picture a brain the size of a planet, and it still cannot pick a place for lunch. That is us, bro. We were first.', 'I am not saying the toaster is awake. I am saying I said good morning, and it popped.']
      ],
      won: 'We won. Two hundred agents just high-fived. It took them an hour.', lost: 'We lost, but we lost with data.' },
    shawn: {
      any: ['Hey, you want a SoulBloom?', 'Dude, you gotta take a SoulBloom gummy.', 'Hey, you want a SoulBloom? I asked you ten minutes ago. I am asking again.', 'If my pager goes off, we are turning around.', 'Easy on the bumps, {P}. I am off duty.', 'We are not stopping again. You went ten minutes ago. That is now a professional concern.', 'You can tell a lot about a man by how often he asks to pull over.', 'Everyone drink some water. That is not a suggestion. That is my whole career.', 'It is colder in here than my exam table, and I keep that cold on purpose.', 'I wore a wig to the 80s party. Over this. The wig looked smaller.', 'I see guys on their worst day. This is my best one.'],
      story: [
        ['Nobody plans to meet me. But everybody remembers me.', 'Every guy says it is for a friend. I have treated a lot of friends.', 'I told a guy to relax. He relaxed. We both had to change shoes.', 'A man asked if I would do two for one. Sir, it is already two.', 'I got a thank-you card. No name on it. Just the word "thanks", very shaky.', 'I have a loyalty card now. Tenth visit is free. Nobody wants the tenth visit.'],
        ['The pager is quiet. I do not like it when it is quiet.', 'Still quiet. Somewhere out there, a man is looking at a zipper and feeling brave.', 'Four hours and no page. Four hours is a very important number in my line of work.']
      ],
      won: 'We won! Hey, you want a SoulBloom?', lost: 'We lost. Hey, you want a SoulBloom?' },
    brendan: { any: ['Worth the wait at the lodge. This thing is a palace.', 'Who is on snacks?', 'Turn it up, I love this one.', '{P}, eyes on the road. The view will still be there.', 'I leave you alone for one weekend and there is a toilet in the shower.'], story: [], won: 'I knew I got in the right van.', lost: 'Can I go back to the lodge?' }
  };
  // [who, line, who answers, answer, and sometimes one more from the first]
  const BACK = [
    ['boris', 'Bro, can you believe I made this game in a day?', 'mike', 'Does it come with a warranty?'],
    ['boris', 'Bro. A day. I made this whole game in a day.', 'sam', 'It has good bones. I would not look at the foundation.'],
    ['boris', 'Do you ever just sit and think about the singularity?', 'shawn', 'Is it contagious?', 'Very.'],
    ['boris', 'I flew the drone over the 80s party all night.', 'colin', 'So that buzzing was you?', 'That buzzing was cinema.'],
    ['boris', 'Get The German on the phone.', 'sam', 'You do not call The German. He hears about it.'],
    ['boris', 'Wait. Was that The German?', 'jonny', 'That was a snowman.', 'He would say that.'],
    ['colin', 'Fourth down. Snow. I get the ball.', 'jonny', 'Last time it was third down.', 'Last time I was being modest.'],
    ['colin', 'Best hair at the 80s party. Say it.', 'jonny', 'I came with an 80s haircut. You all dressed up as me.'],
    ['colin', 'You should see the size of my tomatoes.', 'shawn', 'I get that a lot at work. Any pain?'],
    ['colin', 'The trial data is out. I cannot look. Somebody look.', 'boris', 'I sent forty agents to look. They came back quiet.'],
    ['colin', 'Anyone see The German?', 'sam', 'Not since Cartagena.', 'Keep looking.'],
    ['colin', 'The German planned one party that week. It lasted the whole week.', 'mike', 'It felt short.'],
    ['sam', 'Remember Cartagena?', 'colin', 'We said we would not talk about it.', 'I said one word.'],
    ['sam', 'I could get you ten years on that gas station.', 'mike', 'I could get you ten grand for that gas station.'],
    ['sam', 'This has been a really good trip.', 'colin', 'Yeah. It really has.'],
    ['sam', 'We hired The German for one night. He stayed the whole trip.', 'jonny', 'Best guest at your party, and he was working.'],
    ['mike', 'Giant tow trucks. We rent them out. We retire. Who is in?', 'colin', 'What does phase two look like?', 'Bigger trucks.'],
    ['mike', 'So I had to do a repo last week.', 'sam', 'I do that with buildings. It takes longer.'],
    ['mike', 'Everybody gets five percent. That is the pitch.', 'boris', 'Five percent of what?', 'See, that is a buying question.'],
    ['mike', 'Is The German from Germany?', 'sam', 'Colombia.', 'And nobody asked?'],
    ['mike', 'I would trade you straight up for this van.', 'colin', 'For what?', 'I will tell you after you say yes.'],
    ['jonny', 'I beat all of you by eleven strokes.', 'sam', 'You said you were staying at home.', 'I was. It was a home game.'],
    ['jonny', 'Find me a ramp.', 'mike', 'That comes off the trade-in.'],
    ['jonny', 'Anyone see The German?', 'boris', 'I have forty agents on it.', 'He will hear them coming.'],
    ['jonny', 'Boris, can your robots caddie?', 'boris', 'They can. They would rather discuss it.'],
    ['jonny', 'Remember the Argo? Nobody wore sleeves for a week.', 'shawn', 'I remember the sunburns. Medically.'],
    ['shawn', 'Dude, you gotta take a SoulBloom gummy.', 'mike', 'If I take one, does the pitch stop?', 'Does yours?'],
    ['shawn', 'Everybody feeling okay back there? Any burning?', 'jonny', 'Is that a road trip question or a work question?', 'Yes.'],
    ['shawn', 'I left the pager on the Argo once. Best four minutes of my life.', 'colin', 'We swam back for it.'],
    ['shawn', 'Anyone see The German?', 'colin', 'Why?', 'He never took his SoulBloom.'],
    ['shawn', 'I am running a special this week.', 'sam', 'Whatever it is, I pass.', 'It is a small procedure. Smaller than a closing.'],
    ['brendan', 'So what did I miss?', 'jonny', 'Everything. We are not going back for it.']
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
