import { CRUISE_SPEEDS } from './relativity.mjs';

// The Google tag container assigned to the Light Takes Time GA4 web stream.
export const container = 'GTM-KZP3L9D5';
export const measurement = 'G-DNLSP2T39Z';
export const preference = '__Host-ltt-analytics-v1';
export const lifetime = 180 * 86400;
const events = new Set([
  'journey_begin','journey_started','journey_progress','journey_paused','journey_resumed',
  'journey_restarted','timeline_scrubbed','arrival_reached','playback_speed_changed',
  'route_changed','view_changed','sound_on','sound_off','details_opened','home_clicked',
  'share_clicked','portfolio_credit_clicked','support_shown','support_dismissed',
  'ride_entered','ride_exited','ride_speed_changed','ride_clock_changed','ride_replay',
  'time_dilation_opened','ride_launch','relativity_zoom_in','relativity_zoom_out','relativity_formula_opened',
  'relativity_pause','relativity_resume','relativity_complete','relativity_skip',
  'relativity_play','relativity_speed_changed','support_clicked','guide_opened','guide_launch','scroll_depth'
]);
const routes = new Set(['earth-moon','sun-earth','sun-mars','sun-jupiter']);
const guideIds = { 'earth-to-moon':'earth-moon','sun-to-earth':'sun-earth','sun-to-mars':'sun-mars','sun-to-jupiter':'sun-jupiter' };
const guide = path => path.startsWith('/light-travel-time/') ? guideIds[path.split('/')[2]] : undefined;

const sources = new Set(['camera_button','details','arrival','ride_link','home','guide','time_dilation','preset','slider','clock_panel','keyboard','timeline']);
const stages = new Set(['ready','playing','paused','arrived']);
const speedLabel = beta => Math.round(beta * 10000) / 100 + '%';

// Keep the continuous experiment slider out of high-cardinality reports.
function labSpeed(beta) {
  if (!Number.isFinite(beta) || beta < 0 || beta > .9999) return;
  if ([0,.5,.8,.9,.95,.99,.9999].includes(beta)) return speedLabel(beta);
  return beta < .5 ? 'below 50%' : beta < .9 ? '50–<90%' : beta < .99 ? '90–<99%' : 'over 99%';
}

export function params(detail) {
  if (!detail || !events.has(detail.name)) return null;
  const data = {send_to:measurement};
  if (routes.has(detail.route)) data.journey_route = detail.route;
  if (['cine','overview','ride'].includes(detail.view)) data.view_mode = detail.view;
  if (sources.has(detail.source)) data.interaction_source = detail.source;
  if (stages.has(detail.stage)) data.journey_stage = detail.stage;
  if (detail.view === 'ride') {
    if (CRUISE_SPEEDS.includes(detail.beta)) data.ship_speed = speedLabel(detail.beta);
    if (detail.name === 'ride_speed_changed' && CRUISE_SPEEDS.includes(detail.previousBeta))
      data.previous_ship_speed = speedLabel(detail.previousBeta);
    if (['earth','ship'].includes(detail.clock)) data.ride_clock = detail.clock;
  } else if (detail.name.startsWith('relativity_')) {
    const speed = labSpeed(detail.beta);
    if (speed) data.ship_speed = speed;
  } else if ([1,10,100].includes(detail.speed)) data.playback_speed = detail.speed + 'x';
  if ([25,50,75,90].includes(detail.percent)) data.percent_scrolled_or_played = detail.percent;
  if (['natural','skip','scrub'].includes(detail.method)) data.arrival_method = detail.method;
  if (['prompt','footer','guide'].includes(detail.placement)) data.support_placement = detail.placement;
  return data;
}

export function readChoice(doc) {
  try {
    const value = doc.cookie.split('; ').find(s => s.startsWith(preference + '='))?.split('=')[1];
    if (value === 'allow' || value === 'decline') return value;
  } catch {}
  return null;
}
export function remember(doc, value) {
  try { doc.cookie = preference + '=' + value + '; Path=/; Max-Age=' + lifetime + '; Secure; SameSite=Lax'; } catch {}
}
function clearAnalytics(doc) {
  try {
    for (const key of doc.cookie.split('; ').map(v => v.split('=')[0])) {
      if (!/^_ga(?:_[A-Za-z0-9_]+)?$/.test(key)) continue;
      for (const domain of ['', '; Domain=lighttakestime.com']) {
        doc.cookie = key + '=; Path=/; Max-Age=0; Secure; SameSite=Lax' + domain;
      }
    }
  } catch {}
}

export function createAnalytics(win, doc) {
  const disable = 'ga-disable-' + measurement;
  let active = false, loaded = false, depth = 0;
  function tag() { win.dataLayer.push(arguments); }
  function send(detail) {
    if (!active || !events.has(detail?.name)) return;
    // Read only the current, visible simulator settings for support and guide actions.
    if (detail.name.startsWith('support_') || detail.name === 'time_dilation_opened') {
      const current = doc.querySelector?.('.journey[data-route]')?.dataset;
      if (current) detail = {...detail, route:current.route, view:current.view, stage:current.stage,
        beta:Number(current.beta), clock:current.clock, speed:Number(current.speed)};
    }
    const data = params(detail);
    if (data) tag('event',detail.name,data);
  }
  function onEvent(e) { send(e.detail); }
  function onLink(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const a = e.target?.closest?.('a[href]');
    if (!a) return;
    const url = new URL(a.href, win.location.origin);
    if (url.origin === 'https://buymeacoffee.com' && url.pathname === '/lighttakestime') {
      send({name:'support_clicked', placement:a.closest('.support-card') ? 'prompt' : a.closest('.guide') ? 'guide' : 'footer'});
    } else if (url.origin === win.location.origin && url.pathname === '/time-dilation') {
      const route = guide(win.location.pathname);
      send({name:'time_dilation_opened',route,source:route ? 'guide' : a.closest('.arrival') ? 'arrival' : 'details'});
    } else if (url.origin === win.location.origin && url.pathname === '/' && url.searchParams.get('view') === 'ride') {
      send({name:'ride_launch',source:'time_dilation'});
    } else if (url.origin === win.location.origin && routes.has(guide(url.pathname))) {
      send({name:'guide_opened',route:guide(url.pathname)});
    } else if (url.origin === win.location.origin && a.matches('.launch')) {
      send({name:'guide_launch',route:url.searchParams.get('route')});
    }
  }
  // The native change event commits a range adjustment, unlike each input frame.
  function onChange(e) {
    if (win.location.pathname === '/time-dilation' && e.target?.id === 'td-velocity') {
      send({name:'relativity_speed_changed', source:'slider', beta:e.target.valueAsNumber / 100});
    }
  }
  function percent() {
    return 100 * win.scrollY / Math.max(1,doc.documentElement.scrollHeight - win.innerHeight);
  }
  function onScroll() {
    const now = percent();
    if (now <= depth) return;
    for (const p of [25,50,75,90]) {
      if (p > depth && now >= p) send({name:'scroll_depth',percent:p});
    }
    depth = now;
  }
  function stop() {
    active = false;
    win.removeEventListener('lighttakestime:event',onEvent);
    win.removeEventListener('scroll',onScroll);
    doc.removeEventListener('click',onLink,true);
    doc.removeEventListener('change',onChange,true);
    doc.removeEventListener('auxclick',onLink,true);
    win[disable] = true;
    clearAnalytics(doc);
  }
  function start() {
    if (active || win.location.origin !== 'https://lighttakestime.com' ||
        !(win.location.pathname === '/' || win.location.pathname === '/time-dilation' || routes.has(guide(win.location.pathname)))) return;
    active = true;
    win[disable] = false;
    if (!loaded) {
      loaded = true;
      win.dataLayer = win.dataLayer || [];
      win.gtag = tag;
      tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      let referrer = '';
      try { referrer = new URL(doc.referrer).origin; } catch {}
      tag('set',{allow_google_signals:false,allow_ad_personalization_signals:false,
        cookie_expires:lifetime,cookie_update:false,cookie_flags:'SameSite=Lax;Secure',
        page_location:win.location.origin + win.location.pathname,page_referrer:referrer});
      // This unified container initializes the stream. A second config would duplicate page views.
      tag('js',new Date());
      const script = doc.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=' + container;
      script.referrerPolicy = 'no-referrer';
      script.onload = () => { if (!active) clearAnalytics(doc); };
      doc.head.appendChild(script);
    }
    depth = Math.max(0,percent());
    win.addEventListener('lighttakestime:event',onEvent);
    win.addEventListener('scroll',onScroll,{passive:true});
    doc.addEventListener('click',onLink,true);
    doc.addEventListener('change',onChange,true);
    doc.addEventListener('auxclick',onLink,true);
  }
  return {start, stop};
}
