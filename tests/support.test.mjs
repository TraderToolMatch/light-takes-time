import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleSupportPrompt, SUPPORT_SESSION_KEY } from '../lib/support-timer.mjs';

function fixture(storage = new Map()) {
  let time = 0, sequence = 0, shown = 0;
  const pending = new Map(), listeners = new Set();
  const doc = { hidden: false, addEventListener: (_, f) => listeners.add(f), removeEventListener: (_, f) => listeners.delete(f) };
  const store = { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) };
  const cleanup = scheduleSupportPrompt({ doc, storage: store, onShow: () => shown++, now: () => time, delay: (fn, ms) => { pending.set(++sequence, { fn, at: time + ms }); return sequence; }, cancel: id => pending.delete(id) });
  return { storage, cleanup, shown: () => shown, advance(ms) { time += ms; for (const [id, job] of pending) if (job.at <= time) { pending.delete(id); job.fn(); } }, visibility(hidden) { doc.hidden = hidden; listeners.forEach(f => f()); }, pending };
}
test('shows only after more than two minutes, exactly once', () => {
  const f = fixture(); f.advance(120000); assert.equal(f.shown(), 0); f.advance(1); assert.equal(f.shown(), 1); f.advance(500000); assert.equal(f.shown(), 1);
  assert.equal(f.storage.get(SUPPORT_SESSION_KEY), 'shown');
});
test('hidden-tab time does not count', () => {
  const f = fixture(); f.advance(60000); f.visibility(true); f.advance(600000); assert.equal(f.shown(), 0); f.visibility(false); f.advance(60000); assert.equal(f.shown(), 0); f.advance(1); assert.equal(f.shown(), 1);
});
test('refresh and dismissal do not repeat it within the session', () => {
  const storage = new Map([[SUPPORT_SESSION_KEY, 'shown']]); const f = fixture(storage); f.advance(900000); assert.equal(f.shown(), 0);
});
test('cleanup cancels pending prompt, including Strict Mode effect cleanup', () => {
  const f = fixture(); f.advance(110000); f.cleanup(); f.advance(20000); assert.equal(f.shown(), 0); assert.equal(f.pending.size, 0);
});
test('blocked storage does not prevent display', () => {
  let job, shown = 0;
  const cleanup = scheduleSupportPrompt({ doc: { hidden: false, addEventListener() {}, removeEventListener() {} }, storage: { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } }, onShow: () => shown++, delay: fn => { job = fn; }, cancel() {} });
  job(); assert.equal(shown, 1); cleanup();
});
