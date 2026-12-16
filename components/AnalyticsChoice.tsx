'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createAnalytics, readChoice, remember } from '../lib/analytics.mjs';

type Choice = 'allow' | 'decline' | null;
export default function AnalyticsChoice() {
  const [choice, setChoice] = useState<Choice>(null);
  const [inline, setInline] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const analytics = useRef<ReturnType<typeof createAnalytics> | null>(null);
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const client = analytics.current ??= createAnalytics(window,document);
    function sync() {
      const current = readChoice(document);
      setInline(current ? null : document.getElementById('analytics-slot'));
      setChoice(current);
      if (current === 'allow') client.start();
      else client.stop();
      setOpen(!current && location.pathname !== '/privacy');
    }
    function settings(e: MouseEvent) {
      if (!(e.target instanceof Element)) return;
      const button = e.target.closest<HTMLElement>('[data-cookie-settings]');
      if (!button) return;
      setInline(null);
      opener.current = button;
      setOpen(true);
      requestAnimationFrame(() => panel.current?.focus({preventScroll:true}));
    }
    sync();
    try {
      channel.current = new BroadcastChannel('ltt-privacy');
      channel.current.onmessage = sync;
    } catch {}
    window.addEventListener('pageshow',sync);
    document.addEventListener('click',settings);
    return () => {
      channel.current?.close();
      channel.current = null;
      window.removeEventListener('pageshow',sync);
      document.removeEventListener('click',settings);
    };
  }, []);

  function choose(value: Exclude<Choice,null>) {
    remember(document,value);
    if (value === 'allow') analytics.current?.start();
    else analytics.current?.stop();
    setChoice(value);
    setOpen(false);
    channel.current?.postMessage('changed');
    opener.current?.focus({preventScroll:true});
    opener.current = null;
  }

  const prompt = <aside className="analytics-choice" role="dialog" aria-modal="false" aria-labelledby="analytics-title" aria-describedby="analytics-copy" ref={panel} tabIndex={-1}
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); if (choice) setOpen(false); else choose('decline'); } }}>
      <h2 id="analytics-title">{choice ? 'Analytics cookies are ' + (choice === 'allow' ? 'on' : 'off') : 'Help improve the journey?'}</h2>
      <p id="analytics-copy">May I use Google Analytics cookies to see which journeys people try and where they stop? Your choice won’t affect the experience. <a href="/privacy" target="_blank" rel="noopener">Privacy &amp; cookies</a></p>
      <div>
        <button type="button" onClick={() => choose('decline')}>{choice === 'allow' ? 'Turn off' : 'Decline'}</button>
        <button type="button" onClick={() => choose('allow')}>{choice === 'allow' ? 'Keep on' : 'Accept'}</button>
      </div>
    </aside>;
  return <>
    <span className="sr-only" role="status">{choice && !open ? 'Analytics ' + (choice === 'allow' ? 'enabled' : 'disabled') : ''}</span>
    {open && (inline ? createPortal(prompt, inline) : prompt)}
  </>;
}
