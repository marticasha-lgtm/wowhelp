import * as E from './engine.js';
onmessage = ({ data: m }) => {
  try {
    let target = m.target;
    if (!target) target = E.optimise(m.d, m.st, m.goal, { capstone: m.capstone, onProgress: p => postMessage({ id: m.id, p }) }).ranks;
    const order = E.orderFor(m.d, m.st, m.goal, target, m.rogue && !m.published, {}, m.prio || []);
    postMessage({ id: m.id, done: true, target, order });
  } catch (e) { postMessage({ id: m.id, done: true, error: String(e.message || e) }); }
};
