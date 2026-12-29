import glossary from './glossary.js';
import stack from './sims/stack.js';
import bragg from './sims/bragg.js';
import recip from './sims/recip.js';
import chain from './sims/chain.js';
import branches from './sims/branches.js';
import sea from './sims/sea.js';
import dos from './sims/dos.js';
import walls from './sims/walls.js';
import kronig from './sims/kronig.js';
import silicon from './sims/silicon.js';
import carriers from './sims/carriers.js';
import hall from './sims/hall.js';
import plateaus from './sims/plateaus.js';
import hallbench from './sims/hallbench.js';
import powder from './sims/powder.js';
import oven from './sims/oven.js';
import neutron from './sims/neutron.js';
import tip from './sims/tip.js';
import oscillate from './sims/oscillate.js';
import challenges from './challenges/index.js';
import cell from './sims/cell.js';
import diffraction from './lessons/diffraction.js';
import phonons from './lessons/phonons.js';
import fermi from './lessons/fermi.js';
import bandsLesson from './lessons/bands.js';
import doping from './lessons/doping.js';
import hallLesson from './lessons/hall.js';
import stacking from './lessons/stacking.js';

export default {
  id: 'solidstate',
  title: 'Solid state physics',
  glossary,
  sims: { stack, cell, bragg, recip, chain, branches, sea, dos, walls, kronig, silicon, carriers, hall, plateaus, hallbench, powder, oven, neutron, tip, oscillate },
  lessons: [stacking, diffraction, phonons, fermi, bandsLesson, doping, hallLesson],
  challenges,
};
