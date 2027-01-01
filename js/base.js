// Peças comuns a todas as telas: dinheiro, datas, movimento, avisos.
const C = Conta, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduz = matchMedia('(prefers-reduced-motion:reduce)').matches;
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const N = c => nf.format(c / 100), R0 = c => (c < 0 ? '−' : '') + 'R$\u00a0' + Math.round(Math.abs(c) / 100).toLocaleString('pt-BR'), R = c => (c < 0 ? '−' : '') + 'R$\u00a0' + N(Math.abs(c));
const nm = m => MES[+m.slice(5) - 1], nma = m => nm(m) + ' de ' + m.slice(0, 4), cap = s => s[0].toUpperCase() + s.slice(1);
const dBR = d => d.slice(8) + '/' + d.slice(5, 7);
const agora = new Date(), HOJE = agora.getFullYear() + '-' + String(agora.getMonth() + 1).padStart(2, '0') + '-' + String(agora.getDate()).padStart(2, '0');
const clone = o => JSON.parse(JSON.stringify(o));
let S = null; // o estado inteiro, em claro só na memória (cofre.js grava cifrado)
const U = { aba: 'resumo', cc: 'todos', pco: 'f', gv: '', gs: new Set(), ord: 'v', pp: '', cm: '', cf: '', cb: '', po: 'v', pm: '', fc: '', i: 0, per: 'mes', ref: HOJE, f: '', dia: '', busca: '', mais: 0, ab: new Set(), sim: null, pula: 0, ey: '', em: 0 };
let desfaz = null;
const grava = () => guardarCofre();
const muda = (fn, msg) => { desfaz = JSON.stringify(S); fn(); grava(); C.usar(S.cats, S.troca); tudo(); if (msg) toast(msg, true); };
const proj = (P = S.P, l = S.lanc) => C.projetar(P, l, HOJE);

// ---------- movimento: barras e números saem do valor antigo e chegam ao novo ----------
function troca(el, html) {
  if (!el) return;
  const st = {}, nu = {};
  el.querySelectorAll('[data-k]').forEach(x => st[x.dataset.k] = x.getAttribute('style'));
  el.querySelectorAll('[data-n]').forEach(x => nu[x.dataset.nk] = +x.dataset.n);
  el.innerHTML = html; if (reduz) return;
  const ks = [...el.querySelectorAll('[data-k]')].map(x => [x, x.getAttribute('style')]).filter(([x, n]) => st[x.dataset.k] && st[x.dataset.k] !== n);
  ks.forEach(([x]) => x.setAttribute('style', st[x.dataset.k])); if (ks.length) el.offsetWidth; ks.forEach(([x, n]) => x.setAttribute('style', n));
  el.querySelectorAll('[data-n]').forEach(x => { const a = nu[x.dataset.nk], b = +x.dataset.n; if (a !== undefined && a !== b) anda(320, t => x.textContent = R(Math.round(a + (b - a) * t))); });
}
function anda(ms, f) { if (reduz) return f(1); const t0 = performance.now(), q = t => { const x = Math.min(1, (t - t0) / ms); f(1 - (1 - x) ** 3); if (x < 1) requestAnimationFrame(q); }; requestAnimationFrame(q); }
const num = (k, c) => `<b data-nk="${k}" data-n="${c}">${R(c)}</b>`;
let tt; function toast(msg, undo) { const t = $('#toast'); t.innerHTML = `<p>${esc(msg)}</p>${undo ? '<button class="lk" data-a="desfazer">Desfazer</button>' : ''}`; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 7000); }

// ---------- peças ----------
const cabeca = () => '<header id="frase"><h1 id="h1"></h1><p id="sub"></p></header>', fala = (a, b = '') => { $('#h1').textContent = a; $('#sub').textContent = b; };
const abas = (a, op, v) => `<div class="abas">${op.map(([k, n]) => `<button data-a="${a}" data-v="${k}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>`;
const quando = (r, i = U.i) => i ? 'Fim de ' + nma(r.pts[i].m) : 'Hoje (saldos de ' + dBR(S.P.base) + ')';
const slider = () => `<input type="range" id="tempo" min="0" max="${proj().pts.length - 1}" value="${U.i}" aria-label="Mês mostrado">`;
const faixa = () => `<div class="tempo"><output id="tq"></output>${slider()}</div>`;

