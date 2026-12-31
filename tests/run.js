// run.js [quick|all|NAME,NAME] [FOLDER] : runs the pass/fail checks one at a time and prints a line for each. The full output goes in out/logs
const { spawn } = require('child_process'),
  fs = require('fs'),
  path = require('path');
const [, , pick = 'quick', folder = path.join(__dirname, '..')] = process.argv;
const root = path.resolve(folder),
  out = path.join(__dirname, 'out', 'logs');
fs.mkdirSync(out, { recursive: true });

// label, script and arguments. ROOT is the game's folder, OUT/ the picture folder
const quick = [
  ['starts, new graphics', 'ready.js ROOT gpu phone'],
  ['starts, older graphics', 'ready.js ROOT gl ipad'],
  ['every button with a thumb down', 'taps.js ROOT gl phone'],
  ['how-to and steering tip', 'howto.js ROOT gl phone'],
  ['reload button and updates', 'update.js ROOT gl phone'],
  ['votes, light rooms', 'votelogic.js ROOT'],
  ['dead and lost lines, nine phones', 'badline.js ROOT'],
  ['two phones in a room', 'rooms.js ROOT gl phone'],
  ['rain comes and goes', 'rainlogic.js ROOT'],
];
const more = [
  ['every button, new graphics', 'taps.js ROOT gpu phone'],
  ['Home Screen steps', 'homescreen.js ROOT steps'],
  ['Home Screen card, game ready', 'homescreen.js ROOT ready'],
  ['full screen with safe areas', 'homescreen.js ROOT app'],
  ['save comes along to the icon', 'homescreen.js ROOT carry'],
  ['sound', 'sound.js ROOT gl phone'],
  ['big room', 'bigroom.js ROOT 6'],
  ['voice, lobby', 'voice.js ROOT gl phone lobby'],
  ['voice, race', 'voice.js ROOT gl phone race'],
  ['voice, talk room', 'voice.js ROOT gl phone lobby talk'],
  ['full room, all talking', 'fullvoice.js ROOT'],
  ['every place, new graphics', 'tour.js ROOT gpu phone'],
  ['every place, older graphics', 'tour.js ROOT gl ipad'],
  ['borrowed car, one trip', 'steal.js ROOT gl a'],
  ['borrowed car, every place', 'steal.js ROOT gl b'],
  ['borrowed car, water and rim', 'steal.js ROOT gl c'],
  ['borrowed car, errands', 'steal.js ROOT gl d'],
  ['things to carry', 'gear.js ROOT gl phone'],
  ['pager and jobs', 'crew.js ROOT gl er'],
  ['pager, too late', 'crew.js ROOT gl miss'],
  ['phone call during a job', 'crew.js ROOT gl errand'],
  ['calls, missed and in a race', 'crew.js ROOT gl edge'],
  ['cards fit every screen', 'crew.js ROOT gl fit'],
  ['Princeton', 'princeton.js ROOT gl phone OUT/princeton'],
  ['Princeton, leaving early', 'quitprinceton.js ROOT'],
  ['Venice', 'venice.js ROOT gl phone OUT/venice'],
  ['Venice, leaving early', 'quitvenice.js ROOT'],
  ['Rockville', 'rockville.js ROOT gl phone OUT/rockville'],
  ['Rockville, leaving early', 'quitrockville.js ROOT'],
  ['Cartagena', 'cartagena.js ROOT gl phone OUT/cartagena'],
  ['Cartagena, leaving early', 'quitcartagena.js ROOT'],
];
const all = [...quick, ...more];
const names = pick.split(',').map(n => n.replace(/\.js$/, ''));
const list = pick === 'quick' ? quick : pick === 'all' ? all : all.filter(([, c]) => names.includes(c.split('.')[0]));
if (!list.length) {
  console.log('nothing called ' + pick + '. Try quick, all, or: ' + [...new Set(all.map(([, c]) => c.split('.')[0]))].join(', '));
  process.exit(1);
}

const one = ([label, cmd]) =>
  new Promise(done => {
    const [file, ...args] = cmd.split(' ').map(a => (a === 'ROOT' ? root : a.replace(/^OUT(?=\/)/, path.join(__dirname, 'out')))),
      t = Date.now();
    const c = spawn(process.execPath, [path.join(__dirname, file), ...args], { cwd: __dirname });
    let text = '',
      late = false;
    const stop = setTimeout(() => {
      late = true;
      c.kill('SIGKILL');
    }, 600000);
    for (const s of [c.stdout, c.stderr]) s.on('data', d => (text += d));
    c.on('close', code => {
      clearTimeout(stop);
      const bad = text.split('\n').filter(l => /\b(BAD|FAIL|FAILED|PROBLEMS|DIED|PAGE ERR|NOT READY)\b/.test(l));
      const good = !late && !code && !bad.length;
      fs.writeFileSync(path.join(out, cmd.replace(/ROOT|OUT\//g, '').replace(/[^a-z0-9]+/gi, '_') + '.txt'), text);
      console.log((good ? 'ok    ' : 'FAIL  ') + label + '  ' + Math.round((Date.now() - t) / 1000) + ' s');
      if (!good) console.log('      ' + (late ? 'stopped after 10 minutes' : (bad[0] || 'exit code ' + code).slice(0, 200)));
      done(good);
    });
  });
(async () => {
  let failed = 0;
  for (const t of list) if (!(await one(t))) failed++;
  console.log(failed ? failed + ' of ' + list.length + ' failed, see tests/out/logs' : 'all ' + list.length + ' passed');
  process.exit(failed ? 1 : 0);
})();
