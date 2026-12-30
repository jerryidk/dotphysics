import glossary from './glossary.js';
import flux from './sims/flux.js';
import divbox from './sims/divbox.js';
import sheet from './sims/sheet.js';
import strip from './sims/strip.js';
import whirl from './sims/whirl.js';
import gauge from './sims/gauge.js';
import pipe from './sims/pipe.js';
import pass from './sims/pass.js';
import ripple from './sims/ripple.js';
import match from './sims/match.js';
import kink from './sims/kink.js';
import lobes from './sims/lobes.js';
import ride from './sims/ride.js';
import boost from './sims/boost.js';
import meter from './sims/meter.js';
import plate from './sims/plate.js';
import slab from './sims/slab.js';
import guide from './sims/guide.js';
import spiral from './sims/spiral.js';
import probe from './sims/probe.js';
import challenges from './challenges/index.js';
import fieldLines from './lessons/field-lines.js';
import rubberSheet from './lessons/rubber-sheet.js';
import whirls from './lessons/whirls.js';
import slowMagnet from './lessons/slow-magnet.js';
import light from './lessons/light.js';
import shake from './lessons/shake.js';
import twoViews from './lessons/two-views.js';

export default {
  id: 'electro',
  title: 'Electrodynamics',
  glossary,
  sims: { flux, divbox, sheet, strip, whirl, gauge, pipe, pass, ripple, match, kink, lobes, ride, boost, meter, plate, slab, guide, spiral, probe },
  lessons: [fieldLines, rubberSheet, whirls, slowMagnet, light, shake, twoViews],
  challenges,
};
