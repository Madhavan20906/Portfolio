// Two brains: walk the phone out of range. The two squares are the two models, drawn to scale by parameter count.
import { h, say, range } from './kit.js';
export default function (root) {
  const phone = h('div', { class: 'walk__phone' }, h('i')), wave = h('div', { class: 'walk__waves', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), field = h('div', { class: 'walk' }, h('div', { class: 'walk__mast', 'aria-hidden': 'true' }), wave, phone);
  const big = h('div', { class: 'brain brain--big' }, h('b', {}, '70B'), h('span', {}, 'Llama 3.3, in the cloud')), small = h('div', { class: 'brain brain--small' }, h('b', {}, '1.7B'), h('span', {}, 'Qwen3, on the phone')), note = say();
  const r = range('Walk away from the signal', { min: 0, max: 100, value: 15 }, set); let last;
  function set(v) {
    const on = v < 60; phone.style.left = `calc(64px + (100% - 124px) * ${v / 100})`; field.classList.toggle('is-off', !on); big.classList.toggle('is-on', on); small.classList.toggle('is-on', !on); r.out.textContent = on ? 'online' : 'offline';
    if (last !== on) note.textContent = on ? 'Online, the 70-billion-parameter model answers through Groq.' : 'No signal, and it still answers. A model 41 times smaller takes over, running on the phone through llama.cpp.'; last = on;
  }
  root.append(field, r.el, h('div', { class: 'brains' }, big, small), note); set(15);
}
