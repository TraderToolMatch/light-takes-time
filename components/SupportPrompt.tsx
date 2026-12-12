'use client';
import { useEffect, useRef, useState } from 'react';
import { scheduleSupportPrompt, observePrompt } from '../lib/support-timer.mjs';

function report(name: string) {
  window.dispatchEvent(new CustomEvent('lighttakestime:event', {detail:{name, placement:'prompt'}}));
}

export default function SupportPrompt() {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  useEffect(() => {
    let storage: Storage | undefined;
    try { storage = window.sessionStorage; } catch {}
    return scheduleSupportPrompt({ doc: document, storage, onShow: () => setOpen(true) });
  }, []);
  useEffect(() => {
    if (!open || !panel.current) return;
    const unobserve = observePrompt(panel.current, () => report('support_shown'));
    previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => { unobserve(); window.removeEventListener('keydown', onKey, true); };
  }, [open]);
  function dismiss() {
    report('support_dismissed');
    close();
  }
  function close() {
    if (panel.current?.contains(document.activeElement)) {
      if (previous.current?.isConnected && previous.current !== document.body) {
        previous.current.focus({ preventScroll: true });
      } else {
        document.querySelector<HTMLElement>('.journey nav button')?.focus({ preventScroll: true });
      }
    }
    setOpen(false);
  }
  return <>
    <span className="sr-only" role="status">{open ? 'Enjoying the journey? You can support this free educational project through the support card.' : ''}</span>
    {open && <aside ref={panel} className="support-card" role="dialog" aria-modal="false" aria-labelledby="support-title" aria-describedby="support-description">
      <button className="support-close" aria-label="Dismiss support message" onClick={dismiss}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      <svg className="support-cup" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M4 8h13v6a6.5 6.5 0 0 1-13 0V8Zm13 1h2a3 3 0 1 1-2 5M3 22h16M8 2v3M13 1v4" /></svg>
      <h2 id="support-title">Enjoying the journey?</h2>
      <p id="support-description">I built Light Takes Time as a free, ad-free way to learn about space. If you learned something new today, would you buy me a coffee to help keep it running?</p>
      <a className="support-donate" href="https://buymeacoffee.com/lighttakestime" target="_blank" rel="noopener noreferrer" onClick={close}>Buy me a coffee <span aria-hidden="true">↗</span></a>
      <button className="support-later" onClick={dismiss}>Keep exploring</button>
    </aside>}
  </>;
}
