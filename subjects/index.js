/**
 * Every subject in the app. Subjects load only when opened.
 * `node tools/new-subject.js <id> "<Title>"` adds a line here.
 */
export const SUBJECTS = [
  { id: 'quantum', title: 'Quantum physics', color: '#ffc83d', load: () => import('./quantum/subject.js') },
  { id: 'classical', title: 'Classical physics', color: '#ff9f45', load: () => import('./classical/subject.js') },
  { id: 'electro', title: 'Electrodynamics', color: '#7cc4ff', load: () => import('./electro/subject.js') },
  { id: 'thermo', title: 'Thermodynamics', color: '#ff7350', load: () => import('./thermo/subject.js') },
  { id: 'solidstate', title: 'Solid state physics', color: '#c5b5ff', load: () => import('./solidstate/subject.js') },
  { id: 'nuclear', title: 'Nuclear physics', color: '#69d391', load: () => import('./nuclear/subject.js') },
];

const cache = {};
/** Loads a subject and stamps each lesson with its global id, `subject/lesson`. */
export async function loadSubject(id) {
  const entry = SUBJECTS.find(s => s.id === id) ?? SUBJECTS[0];
  return cache[entry.id] ??= prepare((await entry.load()).default);
}

export const PARTS = ['play', 'math'];

export function prepare(subject) {
  for (const l of subject.lessons) {
    l.subject = subject; l.key = `${subject.id}/${l.id}`;
    for (const p of PARTS) l[p].steps.forEach(s => { s.lesson = l; s.part = p; if (s.id) s.key = `${l.key}${p === 'math' ? ':math' : ''}.${s.id}`; });
  }
  subject.questions = Object.fromEntries(subject.lessons.flatMap(l => PARTS.flatMap(p => l[p].steps)).filter(s => s.key).map(s => [s.key, s]));
  for (const c of subject.challenges ??= []) { c.subject = subject; c.key = `${subject.id}/${c.id}`; }
  return subject;
}
