import { ask, guess, read } from './choice.js';
import { bridge, idea, word } from './idea.js';
import { play } from './play.js';
import { build } from './build.js';
import { derive } from './derive.js';
import { solve } from './solve.js';

/**
 * A step type has:
 *   label   the small line above the title
 *   marked  true if it can be right or wrong. Such steps need an `id` and return in reviews
 *   roomy   true if it needs more space than the simulation on a phone
 *   Any marked step may have `after`: settings for the simulation once it is answered
 *   check(step, problems, subject, Sim)   push a sentence for each mistake an author made
 *   open(ctx, step, work)                 draw into `work`, then call ctx.done() or ctx.mark()
 */
export const STEPS = { guess, play, idea, ask, bridge, word, build, derive, solve, read };
