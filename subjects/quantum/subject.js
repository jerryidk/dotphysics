import glossary from './glossary.js';
import slits from './sims/slits.js';
import filters from './sims/filters.js';
import uncertain from './sims/uncertain.js';
import box from './sims/box.js';
import tunnel from './sims/tunnel.js';
import twins from './sims/twins.js';
import phasor from './sims/phasor.js';
import project from './sims/project.js';
import packet from './sims/packet.js';
import shoot from './sims/shoot.js';
import ruler from './sims/ruler.js';
import tomo from './sims/tomo.js';
import bomb from './sims/bomb.js';
import zeno from './sims/zeno.js';
import spectrum from './sims/spectrum.js';
import rabi from './sims/rabi.js';
import link from './sims/link.js';
import quartic from './sims/quartic.js';
import challenges from './challenges/index.js';
import oneDot from './lessons/one-dot.js';
import watching from './lessons/watching.js';
import thirdFilter from './lessons/third-filter.js';
import blur from './lessons/blur.js';
import boxedLight from './lessons/boxed-light.js';
import wall from './lessons/wall.js';
import twinsLesson from './lessons/twins.js';

export default {
  id: 'quantum',
  title: 'Quantum physics',
  glossary,
  sims: { slits, filters, uncertain, box, tunnel, twins, phasor, project, packet, shoot, ruler, tomo, bomb, zeno, spectrum, rabi, link, quartic },
  lessons: [oneDot, watching, thirdFilter, blur, boxedLight, wall, twinsLesson],
  challenges,
};
