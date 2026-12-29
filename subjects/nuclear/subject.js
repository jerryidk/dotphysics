import glossary from './glossary.js';
import gold from './sims/gold.js';
import aim from './sims/aim.js';
import balance from './sims/balance.js';
import curve from './sims/curve.js';
import drop from './sims/drop.js';
import chart from './sims/chart.js';
import isobar from './sims/isobar.js';
import field from './sims/field.js';
import tanks from './sims/tanks.js';
import alpha from './sims/alpha.js';
import calcium from './sims/calcium.js';
import shells from './sims/shells.js';
import bounce from './sims/bounce.js';
import slab from './sims/slab.js';
import resonance from './sims/resonance.js';
import hill from './sims/hill.js';
import window from './sims/window.js';
import rock from './sims/rock.js';
import counter from './sims/counter.js';
import probe from './sims/probe.js';
import kick from './sims/kick.js';
import dip from './sims/dip.js';
import starlab from './sims/starlab.js';
import challenges from './challenges/index.js';
import bouncedBack from './lessons/bounced-back.js';
import missingMass from './lessons/missing-mass.js';
import valley from './lessons/valley.js';
import noHands from './lessons/no-hands.js';
import magic from './lessons/magic.js';
import slow from './lessons/slow.js';
import stars from './lessons/stars.js';

export default {
  id: 'nuclear',
  title: 'Nuclear physics',
  glossary,
  sims: { gold, aim, balance, curve, drop, chart, isobar, field, tanks, alpha, calcium, shells, bounce, slab, resonance, hill, window, rock, counter, probe, kick, dip, starlab },
  lessons: [bouncedBack, missingMass, valley, noHands, magic, slow, stars],
  challenges,
};
