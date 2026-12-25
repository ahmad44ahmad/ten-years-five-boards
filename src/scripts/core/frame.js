/* the phone view: the band between the tabs, which stick to the top, and the dock at the bottom. A chart is brought into it before
   its years play, and the first visit's opening waits until the chart stands in it. The same file in both dashboards */
import { $ } from './dom.js';

const GAP = 8, NEAR = 24;
/* the band as it is on arrival: the logo has scrolled away and the tabs stick (on a phone on its side they do not) */
const band = () => { const top = (getComputedStyle($('.top')).position === 'sticky' ? $('nav').offsetHeight : 0) + GAP; return { top, height: innerHeight - $('.dock').offsetHeight - GAP - top }; };
/* where the page must stand. A card that fits is centred in the band; of a taller one, its drawing, if it has one of its own. What
   is taller than the band leans: 0 its top under the tabs, .5 its middle in the middle, 1 its foot on the dock */
const target = ({ card, draw, lean }) => {
  const b = band(), box = q => { const r = $(q).getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; };
  let c = box(card); if (c.h > b.height && draw) c = box(draw);
  const free = b.height - c.h, y = Math.round(c.y - b.top - free * (free < 0 ? lean : .5));
  return Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
};
/* bring it into the band, then start. Returns what calls the start off, or null when it stood there and has started */
export const frame = (what, start) => {
  const y = target(what);
  if (Math.abs(scrollY - y) <= NEAR) { start(); return null; }
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { scrollTo(0, y); start(); return null; }
  let t = 0, was = scrollY, looks = 0, stood = 0, held = false, over = false;
  const touch = () => { held = true; }, there = () => Math.abs(scrollY - y) <= 2, go = () => { off(); start(); };
  const off = () => { over = true; clearTimeout(t); removeEventListener('scrollend', end); removeEventListener('touchstart', touch); };
  const end = () => { if (there()) go(); }; // the end of an earlier glide is not this one's
  // look in a drawn frame: a busy phone that draws none tells an old place, and what it has glided meanwhile is added to the place a jump gives
  const later = (f, ms) => { t = setTimeout(() => requestAnimationFrame(() => { if (!over) f(); }), ms); };
  // not every Safari has scrollend: after 420 ms, look, and look again while the page still moves. A glide that never began, or stopped on
  // its way (a busy phone), is ended here, so that the years never go on out of sight; a finger that has taken the page keeps it
  const look = () => {
    if (!there() && Math.abs(scrollY - was) >= 1 && ++looks <= 5) { was = scrollY; later(look, 100); return; }
    if (there() || held) { go(); return; }
    removeEventListener('scrollend', end); looks = 0; settle();
  };
  // a jump into a glide that still runs may land beyond the place: jump again until the page has stood there at two looks, ten jumps at most
  const settle = () => {
    if (there()) { if (++stood === 2) { go(); return; } } else { if (held || ++looks > 10) { go(); return; } stood = 0; scrollTo(0, y); }
    later(settle, 50);
  };
  addEventListener('scrollend', end); addEventListener('touchstart', touch, { passive: true }); later(look, 420); scrollTo({ top: y, behavior: 'smooth' });
  return off;
};
/* call f once this share of the drawing, or as much as the band can hold, has come to stand in the band: a page that still glides by
   is let past, so that the first years are not spent on the way. f says whether that was all. Returns what ends the watch */
export const whenSeen = (q, share, f) => {
  let io = null, t = 0, size = 0, shown = 0, over = false; // shown: what the reader sees of it, also in a page that embeds this one
  const seen = () => {
    if (!$('.dock')) return false; // the window has grown to the laptop view
    const { top, height } = band(), r = $(q).getBoundingClientRect();
    return r.height > 0 && Math.min(shown, r.bottom - top, top + height - r.top) >= Math.min(share * r.height, .95 * height);
  };
  const look = es => { shown = es.at(-1).intersectionRect.height; clearTimeout(t); if (seen()) rest(scrollY); };
  // the chart may stand whole in the band while the page still glides: look again until the page has stopped, and in a drawn frame, for a
  // busy phone that draws none looks as if it stood still
  const rest = y => { t = setTimeout(() => requestAnimationFrame(() => { if (over || !seen()) return; if (Math.abs(scrollY - y) > 1) rest(scrollY); else if (f()) off(); }), 150); };
  const arm = () => {
    io?.disconnect(); if (!$('.dock')) return; const b = band();
    io = new IntersectionObserver(look, { rootMargin: `-${b.top}px 0px -${innerHeight - b.top - b.height}px 0px`, threshold: Array.from({ length: 41 }, (_, i) => i / 40) }); io.observe($(q));
  };
  const turned = () => { clearTimeout(size); size = setTimeout(arm, 100); }, off = () => { over = true; clearTimeout(t); clearTimeout(size); io?.disconnect(); removeEventListener('resize', turned); };
  arm(); addEventListener('resize', turned); return off; // a phone turned on its side has another band
};
