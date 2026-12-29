import glossary from './glossary.js';
import mixing from './sims/mixing.js';
import arrange from './sims/arrange.js';
import trade from './sims/trade.js';
import slopes from './sims/slopes.js';
import spins from './sims/spins.js';
import ladder from './sims/ladder.js';
import weights from './sims/weights.js';
import piston from './sims/piston.js';
import carnot from './sims/carnot.js';
import paths from './sims/paths.js';
import chain from './sims/chain.js';
import tilt from './sims/tilt.js';
import ising from './sims/ising.js';
import meanfield from './sims/meanfield.js';
import boxes from './sims/boxes.js';
import crowd from './sims/crowd.js';
import occupation from './sims/occupation.js';
import boiler from './sims/boiler.js';
import hiss from './sims/hiss.js';
import bump from './sims/bump.js';
import demon from './sims/demon.js';
import critical from './sims/critical.js';
import cloud from './sims/cloud.js';
import challenges from './challenges/index.js';
import mixingLesson from './lessons/mixing.js';
import tradeLesson from './lessons/trade.js';
import priceLesson from './lessons/price.js';
import engineLesson from './lessons/engine.js';
import bargainLesson from './lessons/bargain.js';
import magnetLesson from './lessons/magnet.js';
import crowdsLesson from './lessons/crowds.js';

export default {
  id: 'thermo',
  title: 'Thermodynamics',
  glossary,
  sims: { mixing, arrange, trade, slopes, spins, ladder, weights, piston, carnot, paths, chain, tilt, ising, meanfield, boxes, crowd, occupation, boiler, hiss, bump, demon, critical, cloud },
  lessons: [mixingLesson, tradeLesson, priceLesson, engineLesson, bargainLesson, magnetLesson, crowdsLesson],
  challenges,
};
