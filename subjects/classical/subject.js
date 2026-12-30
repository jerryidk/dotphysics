import glossary from './glossary.js';
import paths from './sims/paths.js';
import nudge from './sims/nudge.js';
import hoop from './sims/hoop.js';
import valley from './sims/valley.js';
import ground from './sims/ground.js';
import string from './sims/string.js';
import chase from './sims/chase.js';
import radial from './sims/radial.js';
import pair from './sims/pair.js';
import align from './sims/align.js';
import flow from './sims/flow.js';
import slope from './sims/slope.js';
import double from './sims/double.js';
import strobe from './sims/strobe.js';
import star from './sims/star.js';
import slide from './sims/slide.js';
import partner from './sims/partner.js';
import turning from './sims/turning.js';
import sealed from './sims/sealed.js';
import twinlog from './sims/twinlog.js';
import priceLesson from './lessons/price.js';
import hoopLesson from './lessons/hoop.js';
import symmetryLesson from './lessons/symmetry.js';
import orbitLesson from './lessons/orbit.js';
import beatsLesson from './lessons/beats.js';
import mapLesson from './lessons/map.js';
import chaosLesson from './lessons/chaos.js';
import challenges from './challenges/index.js';

export default {
  id: 'classical',
  title: 'Classical physics',
  glossary,
  sims: { paths, nudge, hoop, valley, ground, string, chase, radial, pair, align, flow, slope, double, strobe, star, slide, partner, turning, sealed, twinlog },
  lessons: [priceLesson, hoopLesson, symmetryLesson, orbitLesson, beatsLesson, mapLesson, chaosLesson],
  challenges,
};
