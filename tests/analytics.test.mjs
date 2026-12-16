import test from 'node:test';
import assert from 'node:assert/strict';
import {container,measurement,createAnalytics,params,readChoice,remember} from '../lib/analytics.mjs';
function fixture(pathname='/') {
  const win = Object.assign(new EventTarget(), {
    location:{origin:'https://lighttakestime.com',pathname},scrollY:0,innerHeight:500
  });
  const scripts = [],writes = [];
  let cookies = '';
  const doc = Object.assign(new EventTarget(), {
    referrer:'https://example.com/private/?name=secret',
    documentElement:{scrollHeight:1500},createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}
  });
  Object.defineProperty(doc,'cookie',{get:()=>cookies,set:v=>{writes.push(v);cookies=v.split(';')[0];}});
  const emit = detail=>win.dispatchEvent(new CustomEvent('lighttakestime:event',{detail}));
  return {win,doc,writes,scripts,emit,...createAnalytics(win,doc)};
}

test('no script, event queue or hit before permission or on decline',()=>{
  const f=fixture();
  f.emit({name:'journey_started'});
  assert.equal(readChoice(f.doc),null);
  remember(f.doc,'decline');
  f.stop();
  assert.equal(readChoice(f.doc),'decline');
  assert.match(f.writes[0],/Max-Age=15552000; Secure; SameSite=Lax/);
  assert.equal(f.scripts.length,0);
  assert.equal(f.win.dataLayer,undefined);
});

test('one tag on opt-in, no replay, no ad consent, no raw URL or arbitrary parameters',()=>{
  const f=fixture();
  f.emit({name:'journey_started'});
  f.start(); f.start();
  assert.equal(f.scripts.length,1);
  assert.ok(f.scripts[0].src.endsWith('id='+container));
  const q=f.win.dataLayer;
  assert.equal(q.length,3);
  assert.equal(q[0][2].ad_storage,'denied');
  assert.equal(q[0][2].analytics_storage,'granted');
  assert.equal(q[1][1].page_referrer,'https://example.com');
  assert.equal(q[2][0],'js');
  f.emit({name:'route_changed',route:'sun-mars',url:'secret',speed:10,user:'secret'});
  assert.deepEqual([...q[3]],['event','route_changed',{send_to:measurement,journey_route:'sun-mars',playback_speed:'10x'}]);
  assert.equal(params({name:'unknown'}),null);
  assert.deepEqual(params({name:'arrival_reached',route:'email',method:'skip'}),{send_to:measurement,arrival_method:'skip'});
  assert.ok(!JSON.stringify(q).includes('secret'));
});

test('withdrawal disables measurement and removes GA cookies, including after a late load',()=>{
  const f=fixture();f.start();
  f.doc.cookie='_ga=123';
  f.stop();f.emit({name:'journey_begin'});
  assert.equal(f.win['ga-disable-'+measurement],true);
  assert.equal(f.win.dataLayer.length,3);
  assert.ok(f.writes.some(w=>w.startsWith('_ga=; Path=/; Max-Age=0')));
  f.doc.cookie='_ga_ABCD=456';
  f.scripts[0].onload();
  assert.ok(f.writes.some(w=>w.startsWith('_ga_ABCD=; Path=/; Max-Age=0')));
});

test('scroll percentages fire once and only after consent for unseen depths',()=>{
  const f=fixture();f.win.scrollY=310;f.start();
  for(const y of [500,600,0,1000,1000]){f.win.scrollY=y;f.win.dispatchEvent(new Event('scroll'));}
  assert.deepEqual(f.win.dataLayer.slice(3).map(e=>e[2].percent_scrolled_or_played),[50,75,90]);
});

test('privacy page and preview builds never load analytics',()=>{
  const f=fixture('/privacy');f.start();
  assert.equal(f.scripts.length,0);
  const g=fixture();g.win.location.origin='https://preview.vercel.app';g.start();
  assert.equal(g.scripts.length,0);
});

test('coffee links count one click per activation with placement and consent',()=>{
  const f=fixture();
  const hit = (where,type='click',button=0)=>{
    const event = new Event(type);
    const anchor = {href:'https://buymeacoffee.com/lighttakestime',closest:s=>s===where};
    Object.defineProperties(event,{target:{value:{closest:()=>anchor}},button:{value:button}});
    f.doc.dispatchEvent(event);
  };
  hit('.support-card');
  f.start();
  f.emit({name:'support_shown',placement:'prompt'});
  hit('.support-card'); hit('.guide'); hit('footer','auxclick',1); hit('footer','auxclick',2);
  f.stop(); hit('footer');
  assert.deepEqual(f.win.dataLayer.slice(3).map(e=>[e[1],e[2].support_placement]),[
    ['support_shown','prompt'],['support_clicked','prompt'],['support_clicked','guide'],['support_clicked','footer']
  ]);
});

test('the time dilation controls only send approved events after consent',()=>{
  const f=fixture('/time-dilation');
  f.emit({name:'relativity_play'});
  assert.equal(f.win.dataLayer,undefined);
  f.start();
  f.emit({name:'relativity_speed_changed',beta:.9});
  assert.deepEqual([...f.win.dataLayer.at(-1)],['event','relativity_speed_changed',{send_to:measurement}]);
  f.stop();
  const length=f.win.dataLayer.length;
  f.emit({name:'relativity_play'});
  assert.equal(f.win.dataLayer.length,length);
});

test('the first-person camera is a recognised view', () => {
  assert.equal(params({name:'view_changed',view:'ride'}).view_mode,'ride');
});
