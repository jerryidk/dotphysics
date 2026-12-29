import glossary from './glossary.js';
import decay from './sims/decay.js';
import halfLife from './lessons/half-life.js';

export default {
  id: 'template',
  title: 'Template',
  glossary,
  sims: { decay },
  lessons: [halfLife],
};
