export const SUPPORT_DELAY_MS = 120_001;
export const SUPPORT_SESSION_KEY = 'ltt:support-prompt:v1';

// Dependency injection keeps the production visibility behaviour testable without
// changing the actual two-minute delay or adding a public test-mode query string.
export function scheduleSupportPrompt({ doc, storage, onShow, now = () => performance.now(), delay = setTimeout, cancel = clearTimeout }) {
  let stopped = false, timer, visibleSince = null, elapsed = 0;
  try { if (storage?.getItem(SUPPORT_SESSION_KEY)) return () => {}; } catch {}
  const cleanup = () => { stopped = true; cancel(timer); doc.removeEventListener('visibilitychange', update); };
  const show = () => {
    if (stopped || doc.hidden) return;
    try { storage?.setItem(SUPPORT_SESSION_KEY, 'shown'); } catch {}
    cleanup(); onShow();
  };
  function update() {
    cancel(timer);
    if (visibleSince !== null) elapsed += Math.max(0, now() - visibleSince);
    visibleSince = doc.hidden ? null : now();
    if (!doc.hidden) timer = delay(show, Math.max(0, Math.ceil(SUPPORT_DELAY_MS - elapsed)));
  }
  doc.addEventListener('visibilitychange', update);
  update();
  return cleanup;
}
