export const SUPPORT_DELAY_MS = 60_001;
export const SUPPORT_SESSION_KEY = 'ltt:support-prompt:v1';

// Count visible time across guides and the simulator in the same tab.
// Keep just the elapsed milliseconds or "shown", never an identifier.
export function scheduleSupportPrompt({ doc, storage, onShow, now = () => performance.now(), delay = setTimeout, cancel = clearTimeout }) {
  let stopped = false, timer, since = null, elapsed = 0;
  const read = () => { try { return storage?.getItem(SUPPORT_SESSION_KEY); } catch {} };
  const write = value => { try { storage?.setItem(SUPPORT_SESSION_KEY, value); } catch {} };
  const page = doc.defaultView;
  function pause() {
    cancel(timer);
    if (since !== null) {
      elapsed += Math.max(0, now() - since);
      since = null;
      if (elapsed > 0 && read() !== 'shown') write(String(Math.floor(elapsed)));
    }
  }
  function cleanup() {
    if (stopped) return;
    stopped = true;
    pause();
    doc.removeEventListener('visibilitychange', update);
    page?.removeEventListener('pagehide', pause);
    page?.removeEventListener('pageshow', update);
  }
  function show() {
    if (stopped || doc.hidden || since === null) return;
    if (read() === 'shown') return cleanup();
    if (elapsed + now() - since < SUPPORT_DELAY_MS) return update();
    write('shown');
    cleanup();
    onShow();
  }
  function update() {
    if (stopped) return;
    pause();
    const saved = read();
    if (saved === 'shown') return cleanup();
    if (doc.hidden) return;
    elapsed = Math.max(elapsed, Number(saved) || 0);
    since = now();
    timer = delay(show, Math.max(0, Math.ceil(SUPPORT_DELAY_MS - elapsed)));
  }
  doc.addEventListener('visibilitychange', update);
  page?.addEventListener('pagehide', pause);
  page?.addEventListener('pageshow', update);
  update();
  return cleanup;
}

// An elapsed timer isn't an impression. Wait for the rendered panel to enter
// the visible viewport, and never count the same appearance twice.
export function observePrompt(panel, onSeen) {
  const doc = panel.ownerDocument;
  const Observer = doc.defaultView?.IntersectionObserver;
  let visible = !Observer, done = false;
  function check() {
    if (!done && visible && !doc.hidden && panel.isConnected) {
      cleanup();
      onSeen();
    }
  }
  const observer = Observer && new Observer(entries => {
    visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5);
    check();
  }, { threshold: 0.5 });
  function cleanup() {
    done = true;
    observer?.disconnect();
    doc.removeEventListener('visibilitychange', check);
  }
  doc.addEventListener('visibilitychange', check);
  observer?.observe(panel);
  check();
  return cleanup;
}
