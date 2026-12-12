'use client';
import { useEffect, useRef, useState } from 'react';
import { scheduleSupportPrompt } from '../lib/support-timer.mjs';

export default function SupportPrompt() {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    let storage: Storage | undefined;
    try { storage = window.sessionStorage; } catch {}
    return scheduleSupportPrompt({ doc: document, storage, onShow: () => setOpen(true) });
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);
  function dismiss() {
    if (panel.current?.contains(document.activeElement)) {
      (document.querySelector('.support-footer') as HTMLElement | null)?.focus({ preventScroll: true });
    }
    setOpen(false);
  }
  return <>
    <span className="sr-only" role="status">{open ? 'Enjoying the journey? You can support this free educational project through the support card.' : ''}</span>
    {open && <aside ref={panel} className="support-card" role="dialog" aria-modal="false" aria-labelledby="support-title" aria-describedby="support-description">
      <button className="support-close" aria-label="Dismiss support message" onClick={dismiss}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
      <svg className="support-cup" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M4 8h13v6a6.5 6.5 0 0 1-13 0V8Zm13 1h2a3 3 0 1 1-2 5M3 22h16M8 2v3M13 1v4" /></svg>
      <h2 id="support-title">Keep curiosity ad-free.</h2>
      <p id="support-description">Light Takes Time is a free, ad-free educational project. If you’ve enjoyed exploring, buying me a coffee helps keep it available for everyone.</p>
      <a className="support-donate" href="https://buymeacoffee.com/lighttakestime" target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>Buy me a coffee <span aria-hidden="true">↗</span></a>
      <button className="support-later" onClick={dismiss}>Keep exploring</button>
    </aside>}
  </>;
}
