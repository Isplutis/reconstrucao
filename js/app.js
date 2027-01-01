// Telas Horizonte, Gastos, Dívidas e Guardado, janelas, ações e ligação dos eventos.
// ---------- Horizonte ----------
const T = {
  resumo: () => tResumo(), cartao: () => tCartao(), conta: () => `${cabeca()}<div class="gd"><div><section id="saldo" class="alvo"></section><section id="mov"></section><section id="meses"></section></div><section id="movl"></section></div>`, diagnostico: () => tDiag(), simular: () => tSimular(), empresa: () => tEmp(), categorias: () => tCats(), dados: () => tDados(),
  horizonte: () => `${cabeca()}<section class="alvo"><div class="nums" id="nums"></div><svg id="hz" role="img" aria-label="Guardado acima da linha e dívidas abaixo, mês a mês"></svg>${slider()}<div id="sim"></div></section>
    <div class="gd"><div><section id="mes"></section><section id="neste"></section></div><div><section id="vence"></section><section><details><summary>Ver os números do ano</summary><div id="tab"></div></details></section></div></div>`,
  gastos: () => `${cabeca()}<div class="gd"><section class="alvo"><div class="cab"><div class="abas">${[['semana', 'Semana'], ['mes', 'Mês']].map(([k, n]) => `<button data-a="per" data-v="${k}" aria-pressed="${U.per === k}">${n}</button>`).join('')}</div><div class="ord"><button data-a="ant" aria-label="Período anterior">←</button><button data-a="prox" aria-label="Próximo período">→</button></div></div><svg id="rit" role="img" aria-label="Gasto acumulado no período"></svg><small id="rl"></small></section><section id="rosc"></section>
    <div><section id="rev"></section><section id="cat"></section><section id="casa"></section></div><section><div class="cab"><h2>Lançamentos</h2><button class="lk" data-a="importar">Importar CSV</button></div><label class="c">Buscar<input id="busca" type="search" placeholder="Loja, valor ou categoria" value="${esc(U.busca)}"></label><div class="chips" id="chips"></div><div id="cal"></div><div id="lista"></div></section></div>`,
  dividas: () => `${cabeca()}${faixa()}<section class="alvo"><div class="nums" id="nums"></div><svg id="esc" role="img" aria-label="Pagamentos de dívidas por mês em 2027"></svg><div class="leg" id="eleg"></div></section><div class="gd"><section id="divs"></section><section id="parc"></section></div>`,
  guardado: () => `${cabeca()}${faixa()}<div class="gd"><section id="metas" class="alvo"></section><div><section id="futuro"><div class="nums" id="nums" style="margin:0"></div></section><section id="caixas"></section></div></div>`
};
const V = { g: [], d: [], gm: 1, dm: 1 }; // o que está desenhado agora
const simulado = () => { if (!U.sim) return null; const s = U.sim, v = C.reais(s.txt || '') || 0; return s.t === 'quitar' ? { ...s, desc: Math.min(100, Math.max(0, +s.desc || 0)) } : { ...s, v: s.t === 'renda' && s.menos ? -v : v }; };

function pHorizonte() {
  const r = proj(), sm = simulado(), r2 = sm ? proj(C.simular(S.P, sm)) : r, p = r2.pts[U.i], fim = r2.pts.length - 1;
  const vir = r2.virada, h = sm ? efeito(r, r2, sm) : vir === null ? 'Em 2027 as dívidas ainda passam o guardado' : vir === 0 ? 'O guardado já passa as dívidas' : `Em ${nm(r2.pts[vir].m)}, o guardado passa as dívidas`;
  fala(h, 'Guardado acima da linha, dívidas abaixo. Arraste para mudar o mês.');
  troca($('#nums'), `<div><small><i style="background:var(--g)"></i>Guardado</small>${num('g', p.g)}</div><div><small><i style="background:var(--d)"></i>Dívidas a pagar</small>${num('d', p.d)}</div><div style="flex-basis:100%"><small>${quando(r2)}${U.i && p.m > S.P.certoAte ? ' · provisório' : ''}</small></div>`);
  const alvo = { g: r2.pts.map(x => x.g), d: r2.pts.map(x => x.d) }; alvo.gm = Math.max(...alvo.g, ...r.pts.map(x => x.g), 1); alvo.dm = Math.max(...alvo.d, ...r.pts.map(x => x.d), 1);
  const de = clone(V.g.length === alvo.g.length ? V : { ...alvo, g: alvo.g.map(() => alvo.g[0]), d: alvo.d.map(() => alvo.d[0]) }), id = V.id = (V.id || 0) + 1;
  const mix = (a, b, t) => a + (b - a) * t, igual = JSON.stringify([de.g, de.d]) === JSON.stringify([alvo.g, alvo.d]);
  const pinta = t => { if (V.id !== id) return; V.g = alvo.g.map((b, i) => mix(de.g[i], b, t)); V.d = alvo.d.map((b, i) => mix(de.d[i], b, t)); V.gm = mix(de.gm, alvo.gm, t); V.dm = mix(de.dm, alvo.dm, t); desenha(r2, sm ? r : null); };
  igual ? pinta(1) : anda(650, pinta);
  pSim(); pMes(r2);
  troca($('#tab'), `<table><thead><tr><th>Mês</th><th>Sobra</th><th>Guardado</th><th>Dívidas</th></tr></thead><tbody>${r2.pts.slice(1).map(x => `<tr><td>${nm(x.m).slice(0, 3)}</td><td>${N(x.sobra).replace('-', '−')}</td><td>${N(x.g)}</td><td>${N(x.d)}</td></tr>`).join('')}</tbody></table>`);
}
function efeito(a, b, s) {
  const z = a.pts.length - 1, x = b.pts[z].g - a.pts[z].g, va = a.virada, vb = b.virada;
  const l = i => i === null ? 'depois de 2027' : i === 0 ? 'hoje' : nm(b.pts[i].m);
  if (!x && va === vb && a.pts.every((p, i) => p.g === b.pts[i].g)) return s.v ? 'Nada muda em 2027: esse valor só pesa em 2028' : s.t === 'quitar' ? 'Sem desconto, quitar antes não muda o fim do ano' : 'Preencha o valor e veja a linha se mover';
  return (x ? `Dezembro termina com ${R(Math.abs(x))} a ${x < 0 ? 'menos' : 'mais'}` : s.t === 'quitar' ? 'Sem desconto, dezembro termina igual' : 'Dezembro termina igual') + (va === vb ? '' : `; a virada passa para ${l(vb)}`);
}
function curva(p) { // cúbica monótona: não inventa picos entre os meses
  const n = p.length, m = [], s = []; for (let i = 0; i < n - 1; i++) s.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 / (1 / s[i - 1] + 1 / s[i]));
  let o = `M${p[0][0]},${p[0][1]}`; for (let i = 0; i < n - 1; i++) { const h = (p[i + 1][0] - p[i][0]) / 3; o += `C${p[i][0] + h},${p[i][1] + m[i] * h} ${p[i + 1][0] - h},${p[i + 1][1] - m[i + 1] * h} ${p[i + 1][0]},${p[i + 1][1]}`; } return o;
}
const PAD = 14;
function desenha(r, ant) {
  const el = $('#hz'); if (!el) return;
  const w = el.clientWidth; if (!w) return; const H = innerWidth < 900 ? 220 : 290, top = 30, bot = 24, n = V.g.length - 1, k = (H - top - bot) / (V.gm + V.dm), y0 = top + V.gm * k;
  const x = i => PAD + i * (w - 2 * PAD) / n, G = V.g.map((v, i) => [x(i), y0 - v * k]), D = V.d.map((v, i) => [x(i), y0 + v * k]), xc = x(Math.max(0, C.dif(S.P.ini, S.P.certoAte) + 1));
  const ar = c => curva(c) + `L${x(n)},${y0}L${x(0)},${y0}Z`, i = U.i, vi = r.virada, fant = (f, s) => curva(ant.pts.map((p, j) => [x(j), y0 + s * p[f] * k]));
  el.setAttribute('viewBox', `0 0 ${w} ${H}`); el.style.height = H + 'px';
  const vx = vi ? x(vi) : 0, fimV = vx > w * .6;
  el.innerHTML = `<defs>${['g', 'd'].map(c => `<pattern id="h${c}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--${c})" opacity=".3"/><rect width="4" height="7" fill="var(--${c})"/></pattern>`).join('')}<clipPath id="c1"><rect x="0" y="0" width="${xc}" height="${H}"/></clipPath><clipPath id="c2"><rect x="${xc}" y="0" width="${w}" height="${H}"/></clipPath></defs>
  <path d="${ar(G)}" clip-path="url(#c1)" fill="var(--g)"/><path d="${ar(G)}" clip-path="url(#c2)" fill="url(#hg)"/><path d="${ar(D)}" clip-path="url(#c1)" fill="var(--d)"/><path d="${ar(D)}" clip-path="url(#c2)" fill="url(#hd)"/>
  <path d="${curva(G)}" fill="none" stroke="var(--g)" stroke-width="2.5"/><path d="${curva(D)}" fill="none" stroke="var(--d)" stroke-width="2.5"/>
  ${ant ? `<g fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"><path d="${fant('g', -1)}"/><path d="${fant('d', 1)}"/></g>` : ''}
  <line x1="0" x2="${w}" y1="${y0}" y2="${y0}" stroke="var(--campo)" stroke-width="3"/>
  ${vi ? `<line x1="${vx}" x2="${vx}" y1="20" y2="${H - bot}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${vx + (fimV ? -6 : 0)}" y="14" text-anchor="${fimV ? 'end' : 'middle'}" style="font-weight:700">Virada: ${nm(r.pts[vi].m)}</text>` : ''}
  <line x1="${x(i)}" x2="${x(i)}" y1="${G[i][1]}" y2="${D[i][1]}" stroke="var(--ink)" stroke-width="2.5"/>${[G[i], D[i]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6.5" fill="var(--ink)" stroke="var(--campo)" stroke-width="2.5"/>`).join('')}
  ${r.pts.map((p, j) => `<text x="${x(j)}" y="${H - 4}" text-anchor="${j ? 'middle' : 'start'}" ${j ? '' : `dx="-14"`} style="font-weight:${j === i ? 800 : 500}">${j ? nm(p.m)[0].toUpperCase() : 'Hoje'}</text>`).join('')}`;
}
function pSim() {
  const el = $('#sim'), s = U.sim, ms = C.dif(S.P.ini, S.P.fim), op = Array.from({ length: ms + 1 }, (_, i) => C.add(S.P.ini, i));
  if (!s) { if (el.dataset.t !== '') { el.dataset.t = ''; el.innerHTML = '<button class="bt2" data-a="sim" data-v="compra">E se…?</button> <small style="margin-left:8px">Teste uma decisão antes de tomar</small>'; } return; }
  if (el.dataset.t === s.t) return; el.dataset.t = s.t; // não redesenha enquanto a pessoa digita
  const sel = (id, l, os, v) => `<label class="c">${l}<select id="s-${id}" data-s="${id}">${os.map(([a, b]) => `<option value="${esc(a)}" ${a == v ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`, mm = l => sel('m', l, op.map(m => [m, cap(nm(m))]), s.m), val = l => `<label class="c">${l}<input id="s-txt" data-s="txt" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(s.txt || '')}"></label>`;
  el.innerHTML = `<div class="abas" style="margin:4px 0 10px">${[['compra', 'Comprar'], ['corte', 'Cortar'], ['renda', 'Renda'], ['quitar', 'Quitar']].map(([k, n]) => `<button data-a="sim" data-v="${k}" aria-pressed="${s.t === k}">${n}</button>`).join('')}</div><div class="frm">${
    s.t === 'compra' ? val('Valor total') + sel('n', 'Pagamento', Array.from({ length: 12 }, (_, i) => [i + 1, i ? i + 1 + ' vezes' : 'À vista']), s.n) + mm('Quando') :
    s.t === 'corte' ? val('Menos por mês') + sel('cat', 'Em', Object.keys(S.P.tetos).map(c => [c, C.CATS[c]]), s.cat) + mm('A partir de') :
    s.t === 'renda' ? val('Mudança por mês') + sel('menos', 'Sentido', [['', 'Aumenta'], ['1', 'Diminui']], s.menos) + mm('A partir de') :
    sel('id', 'Dívida', S.P.dividas.map(d => [d.id, d.nome]), s.id) + `<label class="c">Desconto (%)<input id="s-desc" data-s="desc" inputmode="decimal" autocomplete="off" value="${esc(s.desc ?? 0)}"></label>` + mm('Em')
  }<div style="display:flex;gap:8px;align-items:end"><button class="bt" data-a="aplicar">Aplicar</button><button class="lk" data-a="simx" style="padding:0 8px">Fechar</button></div></div>`;
}
const GRUPOS = [['casa', 'Casa e contas', l => ['casa', 'lavinia', 'pos', 'futebol'].includes(l.id)], ['div', 'Dívidas e cartões', l => l.div || l.id === 'rolado'], ['dia', 'Dia a dia (tetos)', l => l.dia], ['av', 'Gastos únicos', l => l.av]];
function pMes(r) {
  const i = Math.max(1, U.i), p = r.pts[i], entra = C.soma(p.linhas.filter(l => ['renda', 'bolsa'].includes(l.id)), l => l.v), max = Math.max(entra, p.saidas); let ac = entra;
  const linha = l => `<button class="lin" data-a="linha" data-v="${esc(l.id)}"><span class="t"><span>${esc(l.nome)}${l.teto !== undefined && l.gasto ? `<br><small>${R(l.gasto)} de ${R(l.teto)}</small>` : ''}</span><b>${l.falta ? 'definir valor' : R(Math.abs(l.v))}</b></span></button>`;
  const vis = l => l.v || l.falta || ['renda', 'casa'].includes(l.id) || (l.teto !== undefined) || (p.m > S.P.certoAte && ['bolsa', 'lavinia'].includes(l.id));
  const g = (k, nome, ls, v, cor) => { const a = v < 0 ? ac + v : 0, larg = Math.abs(v) / max * 100, esq = Math.max(0, a / max * 100), ab = U.ab.has(k); if (v < 0) ac += v; return `<button class="lin" data-a="abre" data-v="${k}" aria-expanded="${ab}"><span class="t"><span>${nome} <small>${ab ? '▴' : '▾'}</small></span><b>${v < 0 ? '− ' : ''}${R(Math.abs(v))}</b></span><span class="bar" style="display:block"><i data-k="${k}" style="left:${esq}%;width:${larg}%;background:${cor}"></i></span></button>${ab ? `<div class="sub">${ls.filter(vis).map(l => linha(l) + (l.id === 'casa' ? itensCasa(p.m).map(c => `<div class="lin sub2"><span class="t"><small>${esc(c.nome)}</small><small>${R(c.v)}</small></span></div>`).join('') : '')).join('')}${k === 'av' ? '<button class="lk" data-a="unico" style="margin:6px 0">Adicionar gasto único</button>' : ''}</div>` : ''}`; };
  const pro = p.m > S.P.certoAte, s = p.sobra;
  troca($('#mes'), `<div class="cab"><h2>${cap(nma(p.m))}</h2><span class="tag ${pro ? 'pro' : ''}">${pro ? 'Provisório' : 'Plano certo'}</span></div>` + g('ent', 'Entra', p.linhas.filter(l => ['renda', 'bolsa'].includes(l.id)), entra, 'var(--ink)') + GRUPOS.map(([k, n, f]) => { const ls = p.linhas.filter(f); return ls.length || k === 'av' ? g(k, n, ls, C.soma(ls, l => l.v), 'var(--r3)') : ''; }).join('') +
    `<div class="lin" style="border:0"><span class="t"><b>${s < 0 ? 'Falta' : 'Sobra para guardar'}</b><b data-nk="so" data-n="${Math.abs(s)}" style="font-size:18px">${R(Math.abs(s))}</b></span><span class="bar" style="display:block"><i data-k="so" style="width:${Math.abs(s) / max * 100}%;background:var(--${s < 0 ? 'ruim' : 'g'})"></i></span>${p.rolou ? `<small>Vai para o cartão e é pago em ${nm(C.add(p.m, 1))}.</small>` : s < 0 ? '<small>Sai do guardado.</small>' : ''}</div>`);
  const ev = i === 1 ? ['O plano começa: os tetos valem a partir do dia 1º.'] : []; for (const d of S.P.dividas) if (d.ate === p.m) ev.push(`Acaba: ${d.nome}. Libera ${R(d.v)} por mês.`); else if (d.cada && C.paga(d, p.m)) ev.push(`Vence a parcela semestral da construtora: ${R(d.v)}.`);
  const fp = S.P.parc.filter(x => x.ate === p.m || (i === 1 && x.ate < p.m)); if (fp.length) ev.push(`${fp.length === 1 ? 'Acaba 1 parcelamento' : 'Acabam ' + fp.length + ' parcelamentos'}: ${fp.map(x => x.nome).join(', ')}. Libera ${R(C.soma(fp, x => x.v))} por mês.`);
  if (r.virada === i) ev.push('Virada: o guardado passa o total de dívidas.'); C.metas(S.P, r.pts, i).forEach(t => t.quando === p && ev.push(`Meta completa: ${t.nome}.`));
  if (p.m === C.add(S.P.certoAte, 1)) ev.push('Daqui em diante é provisório: faltam o reajuste, a bolsa e os gastos na outra cidade.'); S.P.avulsos.forEach(a => a.m === p.m && a.v === null && ev.push(`${a.nome}: valor ainda não definido, fora da conta.`));
  troca($('#neste'), `<div class="cab"><h2>O que muda em ${nm(p.m)}</h2></div>` + (ev.length ? `<ul>${ev.map(e => `<li class="lin">${esc(e)}</li>`).join('')}</ul>` : '<p class="mut">Nada começa nem acaba neste mês.</p>'));
  const vs = [...S.P.contas.filter(c => !c.ate || p.m <= c.ate).map(c => ({ ...c, id: 'c' + c.nome })), { id: 'nubank', nome: 'Fatura Nubank', v: C.faturaDe(S.P, 'nubank', p.m), dia: 8 }, { id: 'mp', nome: 'Fatura Mercado Pago', v: C.faturaDe(S.P, 'mp', p.m), dia: 0 }].filter(c => c.v).sort((a, b) => (a.dia || 99) - (b.dia || 99));
  troca($('#vence'), `<div class="cab"><h2>O que vence</h2><small>${vs.filter(c => S.pagos[p.m + c.id]).length} de ${vs.length} pagas</small></div><ul class="lista">${vs.map(c => `<li><input class="ck" type="checkbox" id="pg-${esc(c.id)}" data-pg="${esc(p.m + c.id)}" ${S.pagos[p.m + c.id] ? 'checked' : ''}><label for="pg-${esc(c.id)}" style="flex:1;padding:12px 0">${esc(c.nome)}<br><small>${c.dia ? 'dia ' + c.dia : 'dia não informado'}</small></label><b>${R(c.v)}</b></li>`).join('')}</ul>`);
}

// ---------- Conta: Pix e débito ----------
const PARTES = [['entrada', 'Entrou'], ['rend', 'Rendeu na conta'], ['gasto', 'Compras e Pix'], ['casa', 'Contas da casa'], ['fixa', 'Contas fixas'], ['fatura', 'Faturas pagas'], ['guardado', 'Caixinha e cofrinho'], ['propria', 'Outras contas suas']];
const sinal = v => (v < 0 ? '− ' : '+ ') + R(Math.abs(v));
function pSaldo() {
  const t = C.naConta(S.banco), v7 = contasAVencer(7), dv = C.soma(v7, x => x.v), g = C.guardadoHoje(S.P), lin = (n, v, s) => `<div class="lin"><span class="t"><span>${n}<br><small>${s}</small></span><b>${v}</b></span></div>`;
  if (t === null) return troca($('#saldo'), '<div class="cab"><h2>Saldo na conta</h2></div><p class="mut">O banco ainda não informou o saldo neste aparelho.</p><div class="acoes"><button class="bt2" data-a="buscar">Buscar no banco agora</button></div>');
  troca($('#saldo'), `<div class="cab"><h2>Saldo na conta</h2><button class="lk" data-a="buscar">Buscar agora</button></div><div class="gr">${num('sc', t)}</div>` + S.banco.filter(b => b.saldos.length).map(b => { const [a, u] = [b.saldos.at(-2), b.saldos.at(-1)]; return lin({ nubank: 'Nubank', mp: 'Mercado Pago' }[b.id], R(u.v), `lido pelo banco em ${dBR(u.id)}${a ? `, ${u.v < a.v ? '−' : '+'} ${R(Math.abs(u.v - a.v))} desde ${dBR(a.id)}` : ''}`); }).join('') +
    (dv ? lin(t < dv ? 'Falta para pagar o que vence em 7 dias' : 'Sobra depois do que vence em 7 dias', R(Math.abs(t - dv)), `vencem ${R(dv)}; não conta o que ainda vai entrar`) : '') + lin('Conta e guardado juntos', R(t + g), `${R(g)} no guardado`));
}
function pConta() {
  pSaldo(); const sc = C.naConta(S.banco), m = U.cm || HOJE.slice(0, 7), r = C.contaMes(S, m, U.cb), f = U.cf, temB = r.ini !== undefined, passou = m < HOJE.slice(0, 7), resto = temB ? r.fim - r.ini - r.saldo : 0;
  const frase = !r.l.length ? `Nada no Pix ou débito em ${nm(m)}.` : temB ? `${cap(nm(m))} começou com ${R(r.ini)}: entrou ${R(r.entrou)}, saiu ${R(r.saiu)}${resto ? `, ${R(Math.abs(resto))} ${resto > 0 ? 'vieram do guardado ou de' : 'foram para o guardado ou para'} outras contas suas` : ''} e ${passou ? 'terminou' : 'está'} em ${R(r.fim)}.` : `${cap(nm(m))}: entrou ${R(r.entrou)} e saiu ${R(r.saiu)}.`;
  fala(sc === null ? frase : `Você tem ${R(sc)} na conta.`, sc === null ? 'Pix e débito, com as faturas pagas.' : frase);
  const ponta = (n, v) => `<div class="lin"><span class="t"><b>${n}</b><b>${R(v)}</b></span></div>`, ida = k => { const e = r.l.filter(x => x.k === k), a = C.soma(e.filter(x => x.v > 0), x => x.v), b = C.soma(e.filter(x => x.v < 0), x => -x.v); return k === 'guardado' ? `tirou ${R(a)}, guardou ${R(b)}` : `recebeu ${R(a)}, enviou ${R(b)}`; };
  const avisos = temB ? Object.entries(r.t.de).filter(([k]) => !U.cb || k === U.cb).flatMap(([k, d]) => { const n = k === 'mp' ? 'Mercado Pago' : 'Nubank', fu = r.t.furo[k]; return [d > m + '-01' && d.slice(0, 7) >= m ? `O banco só mandou o ${n} a partir de ${dBR(d)}.` : '', fu && fu >= m + '-01' ? `Falta movimento do ${n} antes de ${dBR(fu)}: o saldo desses dias não fecha.` : ''].filter(Boolean); }) : ['Sem o extrato do banco neste mês: só o que veio por CSV, sem saldo.'];
  troca($('#mov'), `<div class="cab"><h2>${cap(nma(m))}</h2><div class="ord"><button data-a="cm" data-v="${C.add(m, -1)}" aria-label="Mês anterior">←</button><button data-a="cm" data-v="${C.add(m, 1)}" aria-label="Próximo mês">→</button></div></div>${temB || U.cb ? abas('cb', [['', 'Os dois'], ['nubank', 'Nubank'], ['mp', 'Mercado Pago']], U.cb) : ''}` + (temB ? ponta('Começou o mês com', r.ini) : '') +
    PARTES.filter(([k]) => r.l.some(x => x.k === k)).map(([k, n]) => `<button class="lin" data-a="cf" data-v="${k}" aria-pressed="${f === k}"><span class="t"><span>${n}${k === 'guardado' || k === 'propria' ? `<br><small>${ida(k)}</small>` : ''}</span><b>${sinal(r.por[k])}</b></span></button>`).join('') + (temB ? ponta(passou ? 'Terminou com' : 'Saldo agora', r.fim) : '') + avisos.map(a => `<small>${a}</small>`).join('<br>'));
  const l = r.l.filter(x => !f || (f === 'e' ? x.v > 0 : f === 's' ? x.v < 0 : x.k === f)), par = C.ligar(l.filter(x => x.k === 'gasto'), S.lanc), BC = { nubank: 'Nubank', mp: 'Mercado Pago' };
  const linha = x => { const e = par[x.id], s = [BC[x.b], e ? C.CATS[e.cat] : '', e?.desc ? esc(e.desc) : ''].filter(Boolean).join(' · '), t = `<span class="t" style="width:100%"><span>${esc(e?.nome || x.nome)}<br><small>${s}</small></span><b>${sinal(x.v)}</b></span>`; return `<li class="lin">${e ? `<button data-a="editar" data-v="${esc(e.id)}" style="width:100%">${t}</button>` : t}</li>`; };
  const dias = [...new Set(l.map(x => x.data))];
  $('#movl').innerHTML = `<div class="cab"><h2>${PARTES.find(x => x[0] === f)?.[1] || 'Movimentos'}</h2><small>${l.length} em ${nm(m)}</small></div>` + abas('cf', [['', 'Tudo'], ['e', 'Entradas'], ['s', 'Saídas']], f) + (dias.map(d => `<div class="cab" style="margin-top:14px"><small>${dBR(d)}</small>${temB && !f ? `<small>fim do dia: ${R(r.em(d))}</small>` : ''}</div><ul class="lista">${l.filter(x => x.data === d).map(linha).join('')}</ul>`).join('') || '<p class="mut">Nada aqui neste mês.</p>');
  const de = (S.movs || []).reduce((a, x) => !a || x.data < a ? x.data : a, '').slice(0, 7), ms = []; for (let x = HOJE.slice(0, 7); de && x >= de; x = C.add(x, -1)) ms.push(x);
  $('#meses').hidden = !ms.length; $('#meses').innerHTML = `<div class="cab"><h2>Mês a mês</h2><small>saldo no fim</small></div>` + ms.map(x => { const q = C.contaMes(S, x, U.cb); return `<button class="lin" data-a="cm" data-v="${x}"><span class="t"><span>${cap(nma(x))}<br><small>entrou ${R(q.entrou)}, saiu ${R(q.saiu)}</small></span><b>${q.fim === undefined ? '' : R(q.fim)}</b></span></button>`; }).join('');
}

// ---------- Gastos ----------
const subNome = l => S.cats.find(c => c.id === l.cat)?.subs.find(s => s.id === l.sub)?.nome || '';
function periodo(ref = U.ref, per = U.per) {
  if (per === 'mes') { const m = ref.slice(0, 7), n = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(); return { de: m + '-01', ate: m + '-' + n, n, nome: nma(m), ant: C.add(m, -1) + '-01', prox: C.add(m, 1) + '-01', m }; }
  const [a, b, c] = ref.split('-').map(Number), s = (new Date(a, b - 1, c).getDay() + 6) % 7, de = C.dia(ref, -s), ate = C.dia(de, 6); return { de, ate, n: 7, nome: `${dBR(de)} a ${dBR(ate)}`, ant: C.dia(de, -7), prox: C.dia(de, 7), m: ref.slice(0, 7) };
}
function filtra(l) { if (U.f && U.f[0] !== '!' && !(U.f in C.CATS)) U.f = ''; const b = C.limpo(U.busca.trim()); return l.filter(x => (!U.f || (U.f === '!rev' ? x.rev : x.cat === U.f)) && (!b || C.limpo(x.nome + ' ' + (x.desc || '') + ' ' + C.CATS[x.cat] + ' ' + subNome(x) + ' ' + N(x.v)).includes(b))); }
function pGastos() {
  const p = periodo(), r = C.resumo(S.lanc, p.de, p.ate), pa = periodo(p.ant), ra = C.resumo(S.lanc, pa.de, pa.ate), ult = S.lanc.filter(C.eGasto).reduce((m, l) => l.data > m ? l.data : m, ''), lim = ult < HOJE ? ult : HOJE, corre = lim >= p.de && lim < p.ate && HOJE <= p.ate, dn = corre ? Math.round((new Date(lim) - new Date(p.de)) / 864e5) + 1 : p.n;
  const acum = (q, o, n) => { let s = 0; return Array.from({ length: n }, (_, i) => s += o.dias[C.dia(q.de, i)] || 0); }, A = acum(p, r, dn), B = acum(pa, ra, pa.n), ref = B[Math.min(dn, B.length) - 1], dl = ref ? Math.round((r.total - ref) / ref * 100) : 0;
  fala(r.total ? `${R(r.total)} ${U.per === 'mes' ? 'em ' + nm(p.m) : 'de ' + p.nome}` + (ref ? `, ${dl === 0 ? 'igual ao' : Math.abs(dl) + '% ' + (dl < 0 ? 'abaixo do' : 'acima do')} mesmo ponto ${U.per === 'mes' ? 'de ' + nm(pa.m) : 'da semana anterior'}` : '') : `Nenhum gasto ${U.per === 'mes' ? 'em ' + nm(p.m) : 'de ' + p.nome} ainda`, 'Compras e Pix do dia a dia. Contas da casa, dívidas e parcelas antigas ficam fora deste total.');
  $$('[data-a=per]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === U.per));
  ritmo(p, pa, A, B, r, ra, corre ? ` Dados até ${dBR(lim)}.` : ''); pRev(); pCat(p, r); pCasa(); pLista(p, r);
}
function ritmo(p, pa, A, B, r, ra, nota) {
  const el = $('#rit'), w = el.clientWidth, H = 170, b = 22, top = 22; if (!w) return; el.setAttribute('viewBox', `0 0 ${w} ${H}`); el.style.height = H + 'px'; let q;
  if (U.per === 'mes') {
    const mx = Math.max(...A, ...B, 1), n = Math.max(p.n, B.length), x = i => 6 + i * (w - 12) / (n - 1), y = v => top + (1 - v / mx) * (H - top - b), ln = a => a.map((v, i) => (i ? 'L' : 'M') + x(i) + ',' + y(v)).join(''), u = A.length - 1;
    el.innerHTML = `<line x1="0" x2="${w}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink)" opacity=".35"/><path d="${ln(B)}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round"/><path d="${ln(A)}" fill="none" stroke="var(--g)" stroke-width="3" stroke-linejoin="round" ${reduz ? '' : 'pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"'}>${reduz ? '' : '<animate attributeName="stroke-dashoffset" from="1" to="0" dur=".7s" fill="freeze"/>'}</path><circle cx="${x(u)}" cy="${y(A[u])}" r="5.5" fill="var(--g)" stroke="var(--campo)" stroke-width="2"/>${[1, 8, 15, 22, 29].filter(d => d <= n).map(d => `<text x="${x(d - 1)}" y="${H - 4}" text-anchor="${d === 1 ? 'start' : 'middle'}">${d}</text>`).join('')}<g id="mira"></g>`;
    q = px => { const i = Math.max(0, Math.min(n - 1, Math.round((px - 6) / (w - 12) * (n - 1)))); return [x(i), `Dia ${i + 1}: ${A[i] === undefined ? 'sem dados' : R(A[i])} · ${nm(pa.m)} ${R(B[Math.min(i, B.length - 1)])}`]; };
    $('#rl').textContent = `Linha cheia: ${nm(p.m)}. Pontilhada: ${nm(pa.m)}.${nota} Toque no gráfico para ler um dia.`;
  } else {
    const v = Array.from({ length: 7 }, (_, i) => r.dias[C.dia(p.de, i)] || 0), mx = Math.max(...v, 1), c = w / 7, y = a => top + (1 - a / mx) * (H - top - b), im = v.indexOf(Math.max(...v));
    el.innerHTML = v.map((a, i) => `<rect x="${i * c + 4}" y="${y(Math.max(a, 0))}" width="${c - 8}" height="${Math.max(2, y(0) - y(Math.max(a, 0)))}" fill="var(--g)"/><text x="${i * c + c / 2}" y="${H - 4}" text-anchor="middle">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'][i]}</text>${i === im && a ? `<text x="${Math.min(w - 32, Math.max(32, i * c + c / 2))}" y="${y(a) - 7}" text-anchor="middle" style="font-weight:700">${N(a)}</text>` : ''}`).join('') + '<g id="mira"></g>';
    q = px => { const i = Math.max(0, Math.min(6, Math.floor(px / c))); return [i * c + c / 2, `${dBR(C.dia(p.de, i))}: ${R(v[i])}`]; };
    $('#rl').textContent = `Semana anterior: ${R(ra.total)}.${nota} Toque numa barra para ler o dia.`;
  }
  const txt = $('#rl').textContent; el.onpointermove = el.onpointerdown = e => { const [mx, t] = q(e.clientX - el.getBoundingClientRect().left); $('#mira').innerHTML = `<line x1="${mx}" x2="${mx}" y1="${top}" y2="${H - b}" stroke="var(--ink)" stroke-width="1.5"/>`; $('#rl').textContent = t; }; el.onpointerleave = () => { $('#mira').innerHTML = ''; $('#rl').textContent = txt; };
}
const filaRev = () => { const o = {}; S.lanc.filter(l => l.rev && (C.eGasto(l) || l.tipo === 'parcela')).forEach(l => (o[C.chave(l.nome)] ??= []).push(l)); return Object.entries(o).sort((a, b) => C.soma(b[1], l => l.v) - C.soma(a[1], l => l.v)); };
function pRev() {
  const f = filaRev(), el = $('#rev'); if (!f.length) { el.innerHTML = '<div class="rev"><b>Tudo classificado.</b><br><span class="mut">Quando entrar uma loja nova, ela aparece aqui.</span></div>'; return; }
  const [k, l] = f[U.pula % f.length];
  el.innerHTML = `<div class="cab"><h2>Para revisar: ${f.length}</h2>${f.length > 1 ? '<button class="lk" data-a="pular">Pular</button>' : ''}</div><div class="rev"><small>${l.length === 1 ? 'Dia ' + dBR(l[0].data) : l.length + ' vezes, a última em ' + dBR(l.map(x => x.data).sort().pop())}</small><p class="nome">${esc(l[0].nome)}</p><b>${R(C.soma(l, x => x.v))}</b><div class="cats">${Object.entries(C.CATS).map(([c, n]) => `<button data-a="classifica" data-v="${c}" data-ch="${esc(k)}">${n}</button>`).join('')}</div></div><p class="mut" style="margin-top:8px">Um toque resolve todas as compras nesse lugar, inclusive as próximas.</p>`;
}
function pCat(p, r) {
  const at = U.f && r.cat[U.f] > 0 ? S.cats.find(c => c.id === U.f) : null, so = {}; if (at) r.l.filter(l => l.cat === at.id).forEach(l => so[subNome(l) || 'Sem subcategoria'] = (so[subNome(l) || 'Sem subcategoria'] || 0) + l.v);
  $('#rosc').hidden = !(r.total > 0); troca($('#rosc'), `<div class="cab"><h2>${at ? at.nome : 'Para onde foi'}</h2>${at ? `<button class="lk" data-a="filtro" data-v="${at.id}">Ver tudo</button>` : '<small>toque para filtrar</small>'}</div>` + (at ? rosca('go', Object.entries(so).map(([n, v]) => [n, n, v])) : rosca('go', Object.entries(r.cat).map(([k, v]) => [k, C.CATS[k], v, corDe(k)]), 'filtro', '')));
  const mt = p.m < S.P.ini ? S.P.ini : p.m, sem = U.per === 'semana', teto = c => { const t = c in S.P.tetos ? C.valor(S.P, 'teto.' + c, mt) : null; return t === null ? null : sem ? Math.round(t * 7 / 30.4) : t; };
  const cs = Object.keys(C.CATS).filter(c => r.cat[c] || teto(c)).sort((a, b) => (r.cat[b] || 0) - (r.cat[a] || 0)), mx = Math.max(...cs.map(c => Math.max(r.cat[c] || 0, teto(c) || 0)), 1);
  troca($('#cat'), `<div class="cab"><h2>Gasto contra o teto de ${nm(mt)}${sem ? ', por semana' : ''}</h2><button class="lk" data-a="vaia" data-v="categorias">Editar categorias</button></div>` + cs.map(c => { const v = r.cat[c] || 0, t = teto(c), d = t === null ? 'sem teto no plano' : v > t ? `${R(v - t)} acima do teto` : `${R(t - v)} abaixo do teto`; return `<button class="lin" data-a="filtro" data-v="${c}"><span class="t"><span>${C.CATS[c]}</span><b data-nk="c${c}" data-n="${v}">${R(v)}</b></span><span class="bar" style="display:block"><i data-k="${c}" style="width:${Math.max(0, v) / mx * 100}%;background:${t !== null && v > t ? 'var(--ruim)' : 'var(--r3)'}"></i>${t ? `<u style="left:calc(${t / mx * 100}% - 3px)"></u>` : ''}</span><small>${d}</small></button>`; }).join(''));
}
// Cor fixa de cada categoria: a mesma na lista, na rosca e na gaveta. A escolhida pela pessoa fica em S.cats
const CORES = { mercado: '#7fb37a', padaria: '#b98a63', farmacia: '#e58aa6', lua: '#c9a0e6', transporte: '#6aa9e0', viagem: '#4cc2bd', comer: '#ee8433', lojas: '#9a8cf0', casa: '#c2b968', assin: '#d766b8', seguros: '#c3cfdb', educacao: '#4468de', lazer: '#a9d860', outros: '#85807a' }, CORNOVA = ['#f2d0b0', '#7de0b0', '#b3595f', '#5d8f8a'];
const corNova = () => CORNOVA[S.cats.filter(c => !CORES[c.id]).length % CORNOVA.length];
const corDe = id => { const c = S.cats.find(c => c.id === id)?.cor; return /^#[0-9a-f]{6}$/i.test(c) ? c : CORES[id] || CORNOVA[0]; };
const itemGasto = (x, noCartao) => `<li class="cc" style="--c:${corDe(x.cat)}"><button data-a="editar" data-v="${esc(x.id)}"><span>${esc(x.nome)}${x.desc ? `<em>${esc(x.desc)}</em>` : '<br>'}<small>${[eParc(x) ? total(x) + (/^([2-9]|\d\d)/.test(x.p || '') ? `, de ${nm(quandoFoi(x).slice(0, 7))}` : '') : noCartao ? dBR(x.data) : '', noCartao === 1 && U.fc ? subNome(x) : C.CATS[x.cat] + (subNome(x) && !eParc(x) ? ', ' + subNome(x).toLowerCase() : ''), noCartao === 1 ? '' : x.meio === 'nubank' ? 'cartão' : x.meio === 'mp' ? 'cartão MP' : '', x.rev ? 'revisar' : ''].filter(Boolean).join(' · ')}</small></span><b>${R(x.v)}</b></button></li>`;

// ---------- contas da casa ----------
const itensCasa = m => S.P.contas.filter(c => c.casa && (!c.ate || m <= c.ate));
function pCasa() {
  const m = HOJE.slice(0, 7) > S.P.ini ? HOJE.slice(0, 7) : S.P.ini, l = itensCasa(m).sort((a, b) => b.v - a.v), t = C.soma(l, c => c.v), v = C.valor(S.P, 'casa', m), mx = Math.max(...l.map(c => c.v), 1);
  troca($('#casa'), `<div class="cab"><h2>${C.CATS.casa}</h2><b>${R(t)}</b></div>` + l.map(c => `<button class="lin" data-a="conta" data-v="${S.P.contas.indexOf(c)}"><span class="t"><span>${esc(c.nome)}<br><small>${c.dia ? 'dia ' + c.dia : 'sem dia'}</small></span><b>${R(c.v)}</b></span><span class="fio"><i data-k="cs${esc(c.nome)}" style="width:${c.v / mx * 100}%"></i></span></button>`).join('') + `<p class="mut" style="margin:10px 0 4px">O plano reserva ${R(v)} por mês${v >= t ? `: ${R(v - t)} de folga.` : `: faltam ${R(t - v)}.`}</p><div class="acoes"><button class="bt2" data-a="conta" data-v="-1">Adicionar conta</button><button class="lk" data-a="reserva">Mudar a reserva</button></div>`);
}
function pLista(p, r) {
  const op = [['', 'Todos'], ['!rev', 'A revisar'], ...Object.entries(C.CATS)], f = filtra(r.l), dias = {}; f.forEach(l => dias[l.data] = (dias[l.data] || 0) + l.v);
  $('#chips').innerHTML = op.map(([k, n]) => `<button data-a="filtro" data-v="${k}" aria-pressed="${U.f === k}">${n}</button>`).join('');
  if (U.per === 'mes') { const mx = Math.max(...Object.values(dias), 1), [a, b] = p.m.split('-').map(Number), vz = (new Date(a, b - 1, 1).getDay() + 6) % 7; $('#cal').innerHTML = `<div class="cal">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(vz)}${Array.from({ length: p.n }, (_, i) => { const d = p.m + '-' + String(i + 1).padStart(2, '0'), v = dias[d] || 0, q = v > 0 ? Math.round(12 + 88 * Math.sqrt(v / mx)) : 0; return `<button data-a="dia" data-v="${d}" class="${q > 55 ? 'esc' : ''}" style="--q:${q}" aria-pressed="${U.dia === d}" aria-label="Dia ${i + 1}: ${R(v)}">${i + 1}</button>`; }).join('')}</div><p class="mut" style="margin-top:8px">Quanto mais dourado, maior o gasto do dia.</p>`; } else $('#cal').innerHTML = '';
  const l = f.filter(x => !U.dia || x.data === U.dia).sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : 0), lim = 25 + U.mais * 50; let ult = '';
  $('#lista').innerHTML = l.length ? '<ul class="lista">' + l.slice(0, lim).map(x => (x.data !== ult ? `<li class="dh" style="border:0"><span>${dBR(ult = x.data)}</span><span>${R(dias[x.data])}</span></li>` : '') + itemGasto(x)).join('') + '</ul>' + (l.length > lim ? `<button class="bt2" data-a="mais" style="width:100%;margin-top:14px">Mostrar mais ${l.length - lim}</button>` : '') : '<p class="mut" style="padding:20px 0">Nada com esse filtro no período.</p>';
}

// ---------- Dívidas ----------
const DIV = () => [...S.P.dividas.map(d => ({ id: d.id, nome: d.nome, ate: d.ate, txt: d.cada ? `${R(d.v)} a cada ${d.cada} meses` : `${R(d.v)} por mês` })), { id: 'nubank', nome: 'Cartão Nubank', ate: S.P.parc.filter(p => p.cartao === 'nubank').map(p => p.ate).sort().pop() || S.P.ini, txt: 'próxima fatura e parcelas já feitas' }, { id: 'mp', nome: 'Cartão Mercado Pago', ate: S.P.parc.filter(p => p.cartao === 'mp').map(p => p.ate).sort().pop() || S.P.ini, txt: 'próxima fatura e parcelas já feitas' }];
function pDividas() {
  const r = proj(), i = U.i, m = i ? r.pts[i].m : null, a = C.devido(S.P, null), b = C.devido(S.P, m), t = C.soma(Object.values(b)), t0 = C.soma(Object.values(a)); $('#tq').textContent = quando(r);
  const pro = S.P.dividas.filter(d => d.ate >= (m || S.P.ini)).sort((x, y) => x.ate < y.ate ? -1 : 1)[0];
  fala(t0 === 0 ? 'Nenhuma dívida em aberto' : i ? `${Math.round((1 - t / t0) * 100)}% do que você deve hoje já estará pago` : pro ? `A próxima a acabar é a ${pro.nome.toLowerCase()}, em ${nm(pro.ate)}` : 'Só restam os cartões', 'O que sai por mês e quando cada dívida acaba.');
  const mz = C.add(m || C.add(S.P.ini, -1), 1), pg = x => S.P.dividas.filter(d => C.paga(d, x)).map(d => [d.id, d.v]).concat(['nubank', 'mp'].map(c => [c, S.P.faturas[c + '|' + x] ?? C.parcelas(S.P, c, x)])).filter(q => q[1]);
  troca($('#nums'), `<div><small>Falta pagar</small>${num('f', t)}</div><div><small>Sai em ${nm(mz)}</small>${num('s', C.soma(pg(mz), q => q[1]))}</div>`);
  const el = $('#esc'), w = el.clientWidth || 360, H = 200, bt = 22, tp = 22, ms = r.pts.slice(1).map(p => p.m), D = ms.map(pg), mx = Math.max(...D.map(d => C.soma(d, q => q[1])), 1), c = w / ms.length, ordem = ['seguradora', 'nubank', 'construtora', 'mp']; el.setAttribute('viewBox', `0 0 ${w} ${H}`); el.style.height = H + 'px';
  el.innerHTML = D.map((d, j) => { let y = H - bt; const at = j + 1 === i, lg = Math.min(c - 6, 44), x = j * c + (c - lg) / 2, tt = C.soma(d, q => q[1]); return `<g opacity="${i && j + 1 < i ? .35 : 1}"><title>${cap(nm(ms[j]))}: ${R(tt)}</title>` + d.sort((p, q) => ordem.indexOf(p[0]) - ordem.indexOf(q[0])).map(([k, v]) => { const h = v / mx * (H - bt - tp); y -= h; return `<rect x="${x}" y="${y}" width="${lg}" height="${Math.max(1, h - 2)}" fill="var(--${k},var(--ink))"/>`; }).join('') + (at || (!i && !j) ? `<text x="${Math.min(w - 32, Math.max(32, j * c + c / 2))}" y="${y - 7}" text-anchor="middle" style="font-weight:700">${N(tt)}</text>` : '') + `<text x="${j * c + c / 2}" y="${H - 4}" text-anchor="middle" style="font-weight:${at ? 800 : 500}">${w > 620 ? nm(ms[j]).slice(0, 3) : nm(ms[j])[0].toUpperCase()}</text><rect data-a="ir" data-v="${j + 1}" x="${j * c}" y="0" width="${c}" height="${H}" fill="transparent" style="cursor:pointer"/></g>`; }).join('');
  $('#eleg').innerHTML = DIV().map(d => `<span><i style="background:var(--${d.id},var(--ink))"></i>${esc(d.nome)}</span>`).join('');
  troca($('#divs'), `<div class="cab"><h2>Quanto falta em cada uma</h2></div>` + DIV().map(d => `<div class="lin"><span class="t"><span>${esc(d.nome)}</span><b data-nk="${d.id}" data-n="${b[d.id]}">${R(b[d.id])}</b></span><span class="bar" style="display:block"><i data-k="${d.id}" style="width:${a[d.id] ? b[d.id] / a[d.id] * 100 : 0}%;background:var(--${d.id},var(--ink))"></i></span><small>${b[d.id] ? `${d.txt} · acaba em ${nma(d.ate)}` : 'Quitada'}</small></div>`).join('') +
    `<button class="lin" data-a="apto"><span class="t"><span>Financiamento do apartamento</span><b>${S.P.apto.v === null ? 'informar saldo' : R(S.P.apto.v)}</b></span><small>${R(S.P.apto.parcela)} por mês, já nas contas da casa. Fica fora do total e da virada.</small></button><button class="bt2" data-a="simdiv" style="margin-top:14px">E se eu quitar antes?</button>`);
  const mes = m || C.add(S.P.ini, -1), pc = S.P.parc.map(p => ({ ...p, rest: Math.max(0, Math.min(C.dif(p.de, p.ate) + 1, C.dif(mes, p.ate))) })); const ini = p => { const l = !p.n && S.lanc.find(l => l.p && l.meio === p.cartao && l.nome === p.nome); return p.n ? C.add(p.ate, -p.n) : l ? quandoFoi(l).slice(0, 7) : ''; }, viv = pc.filter(p => p.rest).map(p => ({ ...p, ini: ini(p) })).sort((x, y) => (U.pco === 'v' ? 0 : U.pco === 'f' ? x.ate.localeCompare(y.ate) : (U.pco === 'd' ? -1 : 1) * x.ini.localeCompare(y.ini)) || y.v - x.v);
  troca($('#parc'), `<div class="cab"><h2>Parcelamentos: ${viv.length}</h2><small>${R(C.soma(viv, p => p.v))} por mês</small></div>${abas('pco', [['f', 'Acabam antes'], ['v', 'Maiores'], ['d', 'Recentes'], ['a', 'Antigos']], U.pco)}` + (viv.map(p => `<div class="lin"><span class="t"><span>${esc(p.nome)}</span><b>${R(p.v)}</b></span><span class="pts ${p.cartao}" aria-hidden="true">${Array.from({ length: Math.min(24, C.dif(p.de, p.ate) + 1) }, (_, j) => `<i class="${j < p.rest ? 'on' : ''}"></i>`).join('')}</span><small>${p.rest === 1 ? 'falta 1 parcela' : `faltam ${p.rest} parcelas`}, até ${nma(p.ate)}${p.ini ? `. Comprado em ${nma(p.ini)}` : ''}</small></div>`).join('') || '<p class="mut">Nenhuma parcela em aberto nessa data.</p>'));
}

// ---------- Guardado ----------
function pGuardado() {
  const r = proj(), i = U.i, p = r.pts[i], f = C.folego(S.P, r.pts, i), fx = f >= 60 ? 'mais de 5 anos' : f.toFixed(1).replace('.', ',') + (f < 2 ? ' mês' : ' meses'); $('#tq').textContent = quando(r);
  fala(`O guardado ${i ? 'pagaria' : 'paga'} ${fx} sem renda.`, 'As metas enchem na ordem em que aparecem.'); troca($('#nums'), `<div><small>Guardado</small>${num('g', p.g)}</div>${i ? `<div><small>Desde hoje</small>${num('dl', p.g - r.pts[0].g)}</div>` : ''}`);
  const ms = C.metas(S.P, r.pts, i), at = ms.filter(t => !t.espera);
  troca($('#metas'), `<div class="cab"><h2>Metas, na ordem em que enchem</h2></div>` + ms.map((t, j) => `<div class="lin"><span class="t"><button data-a="meta" data-v="${j}" style="flex:1"><b>${esc(t.nome)}</b><br><small>${t.espera ? 'em espera' : t.quando ? (t.quando.m ? 'completa em ' + nma(t.quando.m) : 'completa') : `não fecha em 2027: chega a ${R(t.fim)}`}</small></button><span class="ord"><button data-a="sobe" data-v="${j}" aria-label="Subir ${esc(t.nome)}" ${j ? '' : 'disabled'}>↑</button><button data-a="desce" data-v="${j}" aria-label="Descer ${esc(t.nome)}" ${j < ms.length - 1 ? '' : 'disabled'}>↓</button></span></span><span class="bar" style="display:block"><i data-k="${t.id}" style="width:${t.tem / t.v * 100}%;background:var(--g)"></i></span><small>${R(t.tem)} de ${R(t.v)}</small></div>`).join('') + '<button class="lk" data-a="meta" data-v="-1" style="margin-top:8px">Nova meta</button>');
  $('#futuro').hidden = !i; const ult = c => c.saldos[c.saldos.length - 1], tt = C.guardadoHoje(S.P);
  troca($('#caixas'), `<div class="cab"><h2>Onde está o dinheiro</h2><small>hoje</small></div><div class="gr">${num('ct', tt)}</div><div class="fatias" aria-hidden="true">${S.P.caixas.map((c, j) => `<i data-k="fx${c.id}" style="flex-grow:${ult(c).v / (tt || 1)};background:var(--r${j % 6})"></i>`).join('')}</div>` + S.P.caixas.map((c, j) => { const u = ult(c), a = c.saldos[c.saldos.length - 2], d = a ? u.v - a.v : 0; return `<div class="cx"><i style="background:var(--r${j % 6})"></i><div><b>${esc(c.nome)}</b><small>${esc(c.banco)}, ${Math.round(u.v / (tt || 1) * 100)}% do total</small></div><div>${num('q' + c.id, u.v)}<small>${a ? `${d >= 0 ? '+' : '−'} ${R(Math.abs(d))} desde ${dBR(a.data)}` : ''}${u.rend !== undefined ? `<br>rendeu ${R(u.rend)}` : ''}</small></div><button class="bt2" data-a="saldo" data-v="${j}">Atualizar</button><small>saldo de ${dBR(u.data)}</small></div>`; }).join(''));
}

// ---------- janelas ----------
const dlg = $('#dlg'); let aoSalvar = null;
function janela(tit, corpo, salvar, extra = '') { dlg.innerHTML = `<form method="dialog"><div class="cab" style="margin:0"><h2>${esc(tit)}</h2><button type="button" class="lk" data-a="fechar">Fechar</button></div>${corpo}${extra}<div class="pe"><p class="ef" id="ef" role="status"></p>${salvar ? '<button class="bt" value="ok" style="min-height:52px">Salvar</button>' : ''}</div></form>`; aoSalvar = salvar; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; const i = dlg.querySelector('input:not([type=radio]):not([type=checkbox])'); if (i) i.focus(); }
const campo = (id, l, v = '', t = 'text', x = '') => `<label class="c ${x}">${l}<input id="${id}" type="${t}" ${t === 'text' && x !== 'livre' ? 'inputmode="decimal"' : ''} autocomplete="off" value="${esc(v)}"></label>`;
const erro = t => { $('#ef').textContent = t; return false; };
const pega = id => C.reais($('#' + id).value);
let G; // gasto em edição
function gasto(l, ini) {
  G = l ? clone(l) : { data: HOJE, nome: '', v: 0, meio: 'pix', cat: '', n: 1, ...ini }; const ed = !!l;
  const esco = (a, op, v) => `<div class="cats">${op.map(([k, n]) => `<button type="button" data-a="g" data-c="${a}" data-v="${esc(k)}" aria-pressed="${String(v) === String(k)}">${n}</button>`).join('')}</div>`;
  janela(ed ? 'Editar gasto' : 'Novo gasto', campo('g-v', 'Valor', G.v ? N(G.v) : '', 'text', 'valor') + campo('g-nome', 'Onde', G.nome, 'text', 'livre') + campo('g-desc', 'Descrição (opcional)', G.desc || '', 'text', 'livre') + `<fieldset><h3 style="margin-bottom:6px">Categoria</h3><div id="g-cats"></div><div id="g-sub"></div></fieldset>${ed ? `<label class="op"><input class="ck" type="checkbox" id="g-todas">Usar para todas as compras neste lugar</label>` : ''}` + (ed && !G.man ? '' : `<fieldset><h3 style="margin-bottom:6px">Pago com</h3>${esco('meio', [['pix', 'Pix ou débito'], ['nubank', 'Cartão Nubank'], ['mp', 'Cartão Mercado Pago']], G.meio)}</fieldset><div class="frm">${campo('g-data', 'Dia', G.data, 'date')}${ed ? '' : `<label class="c" id="g-np" hidden>Parcelas<select id="g-n">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i ? i + 1 + ' vezes' : 'À vista'}</option>`).join('')}</select></label>`}</div>`) + ``, () => salvaGasto(ed), ed ? '<button type="button" class="lk" data-a="apaga" style="text-align:center;color:var(--ruim)">Excluir gasto</button>' : ''); pCat(); pSub();
}
// categoria e subcategoria criadas sem sair do gasto; nova = o botão virou campo
const chips = (t, lista, nova) => lista.map(x => `<button type="button" data-a="g" data-c="${t}" data-v="${x.id}" style="--c:${corDe(t === 'cat' ? x.id : G.cat)}" aria-pressed="${G[t] === x.id}">${x.nome}</button>`).join('') + (nova ? `<span class="nvg"><input id="g-nova" data-c="${t}" placeholder="nome" size="12" maxlength="30" aria-label="Nome da nova ${t === 'cat' ? 'categoria' : 'subcategoria'}"><button type="button" data-a="gcria">Criar</button></span>` : `<button type="button" data-a="gnova" data-c="${t}">+ ${t === 'cat' ? 'categoria' : 'subcategoria'}</button>`);
function pCat(nova) { const el = $('#g-cats'); if (el) el.innerHTML = `<div class="cats">${chips('cat', Object.entries(C.CATS).map(([id, nome]) => ({ id, nome })), nova)}</div>`; }
function pSub(nova) { const c = S.cats.find(c => c.id === G.cat), el = $('#g-sub'); if (el) el.innerHTML = c ? `<div class="cats fina">${chips('sub', c.subs, nova)}</div>` : ''; }
function leGasto() { const v = pega('g-v'), q = $('#g-data'), n = $('#g-n'); return { ...G, v: v || 0, nome: $('#g-nome').value.trim(), desc: $('#g-desc').value.trim() || undefined, data: q ? q.value : G.data, n: n && G.meio !== 'pix' ? +n.value : G.n || 1 }; }
function comGasto(T, x) { // devolve o estado com o gasto dentro
  const l = { ...x, id: x.id || 'm' + Date.now(), man: true, cat: x.cat || 'outros', nome: x.nome || C.CATS[x.cat || 'outros'] }; if (!(l.n > 1)) delete l.n;
  if (l.n > 1) { const v = Math.round(l.v / l.n), de = C.add(l.data.slice(0, 7), 1), k = l.meio + '|' + de; T.P.parc.push({ nome: l.nome, v, cartao: l.meio, de: T.P.faturas[k] !== undefined ? C.add(de, 1) : de, ate: C.add(de, l.n - 1), k: 0, n: l.n, lanc: l.id }); if (T.P.faturas[k] !== undefined) T.P.faturas[k] += v; }
  T.lanc.push(l); return T;
}
function falaEfeito(x, T) {
  if (!(x.v > 0)) return ''; const a = proj(), b = proj(T.P, T.lanc), z = a.pts.length - 1, dl = b.pts[z].g - a.pts[z].g, m = x.data.slice(0, 7), cab = x.cat || 'outros';
  if (x.n > 1) return `${x.n} parcelas de ${R(Math.round(x.v / x.n))}. ${dl ? `Dezembro cai ${R(-dl)}.` : ''}`;
  if (m < S.P.ini) return dl ? `O plano começa em janeiro: dezembro de 2027 cai ${R(-dl)}.` : 'Já está nos saldos ou na fatura: o plano não muda.';
  if (!(cab in S.P.tetos)) return `${C.CATS[cab]} não tem teto. ${dl ? `Dezembro cai ${R(-dl)}.` : ''}`;
  const L = (b.pts.find(p => p.m === m) || { linhas: [] }).linhas.find(q => q.id === 'teto.' + cab); if (!L) return '';
  return L.gasto <= L.teto ? `Cabe no teto de ${C.CATS[cab].toLowerCase()}: sobram ${R(L.teto - L.gasto)} em ${nm(m)}. O fim do ano não muda.` : `Passa ${R(L.gasto - L.teto)} do teto de ${C.CATS[cab].toLowerCase()}. ${dl ? `Dezembro cai ${R(-dl)}.` : ''}`;
}
function salvaGasto(ed) {
  if ($('#g-nova')?.value.trim()) AC.gcria(); // nome digitado e não confirmado não se perde
  const x = leGasto(); if (!(x.v > 0)) return erro('Informe um valor maior que zero.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(x.data)) return erro('Escolha o dia.');
  if (ed) { muda(() => { const l = S.lanc.find(l => l.id === x.id); Object.assign(l, { v: x.v, nome: x.nome || l.nome, cat: x.cat, sub: x.sub, desc: x.desc, data: x.data, quem: x.quem, pq: x.pq }); delete l.rev;
    if ($('#g-todas').checked) { const k = C.chave(l.nome); S.regras[k] = x.cat + (x.sub ? '/' + x.sub : ''); S.lanc.forEach(o => { if (C.chave(o.nome) === k && (C.eGasto(o) || o.tipo === 'parcela')) { o.cat = x.cat; o.sub = x.sub; delete o.rev; } }); } }, 'Gasto atualizado.'); return; }
  const T = comGasto({ P: clone(S.P), lanc: clone(S.lanc) }, x), m = falaEfeito(x, T); muda(() => comGasto(S, x), m || 'Gasto lançado.');
}
const AC = {
  ...AC_CARTAO, ...AC_CATS, ...AC_ENTRADA, ...AC_NUVEM, ...AC_ELO, ...AC_BANCO, ...AC_EMP, pco(b) { U.pco = b.dataset.v; pDividas(); },
  desfazer() { if (desfaz) { S = JSON.parse(desfaz); desfaz = null; grava(); C.usar(S.cats, S.troca); tudo(); $('#toast').hidden = true; } },
  gasto: () => U.aba === 'empresa' ? AC.emp() : gasto(), editar: b => gasto(S.lanc.find(l => l.id === b.dataset.v)), fechar: () => dlg.close(),
  g(b) { G[b.dataset.c] = b.dataset.v; $$(`[data-a=g][data-c=${b.dataset.c}]`).forEach(x => x.setAttribute('aria-pressed', x === b)); if (b.dataset.c === 'cat') { G.toque = 1; delete G.sub; pSub(); } const n = $('#g-np'); if (n) n.hidden = G.meio === 'pix'; previa(); },
  gnova(b) { const t = b.dataset.c; pCat(t === 'cat'); pSub(t === 'sub'); $('#g-nova').focus(); },
  gcria() {
    const el = $('#g-nova'), t = el.dataset.c, nome = nomeCat(el.value); if (!nome) return el.focus();
    const c = t === 'sub' && S.cats.find(c => c.id === G.cat); let x = (c ? c.subs : S.cats).find(x => C.limpo(x.nome) === C.limpo(nome)); // nome repetido: só marca a que já existe
    if (!x) { x = { id: (c ? 's' : 'c') + Date.now(), nome }; muda(() => C.salvarCat(S, c ? { ...c, teto: tetoDe(c.id), subs: [...c.subs, x] } : { ...x, subs: [], teto: null, cor: corNova() })); }
    G[t] = x.id; if (!c) delete G.sub; G.toque = 1; pCat(); pSub(); previa(); $(`#g-${c ? 'sub' : 'cats'} [data-v="${x.id}"]`)?.focus();
  },
  apaga() { const id = G.id; dlg.close(); muda(() => { S.lanc = S.lanc.filter(l => l.id !== id); if (id[0] === 'b') (S.ign ??= []).push(id); const p = S.P.parc.find(p => p.lanc === id), k = p && p.cartao + '|' + C.add(p.ate, 1 - p.n); if (p && C.dif(p.de, p.ate) + 1 < p.n) S.P.faturas[k] -= p.v; S.P.parc = S.P.parc.filter(p => p.lanc !== id); }, 'Gasto excluído.'); },
  per(b) { U.per = b.dataset.v; U.dia = ''; U.mais = 0; pGastos(); }, ant() { U.ref = periodo().ant; U.dia = ''; U.mais = 0; pGastos(); }, prox() { U.ref = periodo().prox; U.dia = ''; U.mais = 0; pGastos(); },
  filtro(b) { U.f = U.f === b.dataset.v ? '' : b.dataset.v; U.mais = 0; U.dia = ''; pGastos(); if (b.classList.contains('lin') && U.f) $('#chips').scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' }); }, dia(b) { U.dia = U.dia === b.dataset.v ? '' : b.dataset.v; pGastos(); }, mais() { U.mais++; pGastos(); },
  pular() { U.pula++; pRev(); },
  classifica(b) { const { v, ch } = b.dataset, q = S.lanc.filter(l => l.rev && C.chave(l.nome) === ch).length; $('.rev').classList.add('sai'); setTimeout(() => muda(() => { S.regras[ch] = v; S.lanc.forEach(l => { if (l.rev && C.chave(l.nome) === ch) { l.cat = v; delete l.rev; delete l.sub; } }); }, `${q === 1 ? '1 compra foi' : q + ' compras foram'} para ${C.CATS[v]}.`), reduz ? 0 : 260); },
  importar: () => $('#arq').click(),
  abre(b) { const v = b.dataset.v; U.ab.has(v) ? U.ab.delete(v) : U.ab.add(v); pintaAba(); }, vaia(b) { location.hash = b.dataset.v; }, ir(b) { vai(+b.dataset.v); },
  sim(b) { const s = U.sim || {}; U.sim = { m: HOJE.slice(0, 7) > S.P.ini ? HOJE.slice(0, 7) : S.P.ini, n: 1, cat: Object.keys(S.P.tetos)[0], id: S.P.dividas[0] && S.P.dividas[0].id, desc: 0, menos: '', txt: s.txt || '', ...s, t: b.dataset.v }; if (!s.t) U.i = proj().pts.length - 1; tudo(); }, simx() { U.sim = null; tudo(); },
  simdiv() { U.aba = 'horizonte'; location.hash = 'horizonte'; U.sim = { t: 'quitar', m: S.P.ini, id: S.P.dividas[0]?.id, desc: 0 }; U.i = proj().pts.length - 1; abrir('horizonte'); },
  aplicar() { const s = simulado(); if (s.t !== 'quitar' && !s.v) return toast('Preencha o valor antes de aplicar.'); U.sim = null; muda(() => S.P = C.simular(S.P, s), 'Aplicado ao plano.'); },
  linha(b) {
    const id = b.dataset.v, p = proj().pts[Math.max(1, U.i)], l = p.linhas.find(x => x.id === id), av = S.P.avulsos.find(a => a.id === id);
    if (av) return janela(av.nome, campo('e-n', 'Nome', av.nome, 'text', 'livre') + campo('e-v', 'Valor', av.v === null ? '' : N(av.v)), () => { const v = pega('e-v'); if (v === null || v < 0) return erro('Informe um valor.'); muda(() => Object.assign(S.P.avulsos.find(a => a.id === id), { v, nome: $('#e-n').value.trim() || av.nome }), 'Plano atualizado.'); }, '<button type="button" class="lk" data-a="tiraav" data-v="' + esc(id) + '" style="text-align:center;color:var(--ruim)">Tirar do plano</button>');
    if (!l || !l.ed) return l && l.div ? void (location.hash = 'dividas') : toast('Esta linha vem dos seus lançamentos.');
    janela(l.nome, campo('e-v', `Valor em ${nma(p.m)}`, N(C.valor(S.P, id, p.m))) + `<label class="op"><input class="ck" type="radio" name="e-q" id="e-so" checked>Só em ${nm(p.m)}</label><label class="op"><input class="ck" type="radio" name="e-q" id="e-dd">De ${nm(p.m)} em diante</label>`, () => { const v = pega('e-v'); if (v === null || v < 0) return erro('Informe um valor.'); const so = $('#e-so').checked; muda(() => { S.P.aj = S.P.aj.filter(a => !(a.k === id && (so ? a.so && a.m === p.m : a.m >= p.m))); S.P.aj.push({ k: id, m: p.m, so, v }); }, 'Plano atualizado.'); });
  },
  tiraav(b) { dlg.close(); muda(() => S.P.avulsos = S.P.avulsos.filter(a => a.id !== b.dataset.v), 'Tirado do plano.'); },
  unico() { const m = proj().pts[Math.max(1, U.i)].m; janela('Gasto único em ' + nm(m), campo('e-n', 'Nome', '', 'text', 'livre') + campo('e-v', 'Valor'), () => { const v = pega('e-v'), nome = $('#e-n').value.trim(); if (!nome || !(v > 0)) return erro('Preencha o nome e o valor.'); muda(() => S.P.avulsos.push({ id: 'a' + Date.now(), nome, m, v }), 'Incluído no plano.'); }); },
  apto() { janela('Financiamento do apartamento', campo('e-v', 'Saldo devedor (está no app do banco)', S.P.apto.v === null ? '' : N(S.P.apto.v)), () => { const v = pega('e-v'); if (v === null || v < 0) return erro('Informe um valor.'); muda(() => S.P.apto.v = v, 'Saldo devedor salvo.'); }); },
  sobe: b => moveMeta(+b.dataset.v, -1), desce: b => moveMeta(+b.dataset.v, 1),
  meta(b) { const j = +b.dataset.v, t = S.P.metas[j]; janela(t ? t.nome : 'Nova meta', campo('e-n', 'Nome', t ? t.nome : '', 'text', 'livre') + campo('e-v', 'Quanto precisa', t ? N(t.v) : '') + `<label class="op"><input class="ck" type="checkbox" id="e-es" ${t && t.espera ? 'checked' : ''}>Deixar em espera</label>`, () => { const v = pega('e-v'), nome = $('#e-n').value.trim(), espera = $('#e-es').checked; if (!nome || !(v > 0)) return erro('Preencha o nome e o valor.'); muda(() => { t ? Object.assign(S.P.metas[j], { nome, v, espera }) : S.P.metas.push({ id: 't' + Date.now(), nome, v, espera }); }, 'Meta salva.'); }, t ? `<button type="button" class="lk" data-a="tirameta" data-v="${j}" style="text-align:center;color:var(--ruim)">Excluir meta</button>` : ''); },
  tirameta(b) { dlg.close(); muda(() => S.P.metas.splice(+b.dataset.v, 1), 'Meta excluída.'); },
  saldo(b) { const c = S.P.caixas[+b.dataset.v], u = c.saldos[c.saldos.length - 1]; janela(c.nome, campo('e-v', 'Saldo que aparece no banco', N(u.v)) + campo('e-d', 'Quanto você depositou (ou −retirou) desde ' + dBR(u.data), '0,00') + '<p class="mut">O que passar disso é rendimento.</p>', () => { const v = pega('e-v'), d = C.reais($('#e-d').value.replace('−', '-')); if (v === null || v < 0 || d === null) return erro('Confira os dois valores.'); muda(() => S.P.caixas[+b.dataset.v].saldos.push({ data: HOJE, v, dep: d, rend: v - u.v - d }), `Rendimento desde ${dBR(u.data)}: ${R(v - u.v - d)}.`); }); },
  conta(b) {
    const j = +b.dataset.v, c = S.P.contas[j]; janela(c ? 'Editar conta' : 'Nova conta', campo('e-n', 'Nome', c?.nome || '', 'text', 'livre') + campo('e-v', 'Valor por mês', c ? N(c.v) : '') + campo('e-d', 'Dia do vencimento', c?.dia || '', 'number'), () => {
      const v = pega('e-v'), nome = $('#e-n').value.trim(), dia = +$('#e-d').value; if (!nome || !(v > 0)) return erro('Preencha o nome e o valor.'); if (dia && !(dia >= 1 && dia <= 31)) return erro('O dia vai de 1 a 31.');
      muda(() => { if (!c) return S.P.contas.push({ nome, v, dia, casa: 1 }); if (nome !== c.nome) for (const k in S.pagos) if (k.slice(7) === 'c' + c.nome) { S.pagos[k.slice(0, 7) + 'c' + nome] = S.pagos[k]; delete S.pagos[k]; } Object.assign(S.P.contas[j], { nome, v, dia }); }, 'Conta salva.');
    }, c ? `<button type="button" class="lk" data-a="tiraconta" data-v="${j}" style="text-align:center;color:var(--ruim)">Excluir conta</button>` : '');
  },
  tiraconta(b) { dlg.close(); muda(() => S.P.contas.splice(+b.dataset.v, 1), 'Conta excluída.'); },
  reserva() { const m = HOJE.slice(0, 7) > S.P.ini ? HOJE.slice(0, 7) : S.P.ini; janela('Reserva para as contas da casa', campo('e-v', `Por mês, de ${nm(m)} em diante`, N(C.valor(S.P, 'casa', m))) + '<p class="mut">Muda o plano do ano inteiro.</p>', () => { const v = pega('e-v'); if (v === null || v < 0) return erro('Informe um valor.'); muda(() => { S.P.aj = S.P.aj.filter(a => a.k !== 'casa' || a.m < m); S.P.aj.push({ k: 'casa', m, so: false, v }); }, 'Reserva atualizada.'); }); },
  outras() { janela('Mais', '<div class="grade">' + [['diagnostico', 'Diagnóstico'], ['dividas', 'Dívidas'], ['guardado', 'Guardado'], ['simular', 'Simular'], ['empresa', 'Empresa'], ['categorias', 'Categorias'], ['dados', 'Dados']].map(([k, n]) => `<button type="button" class="bt2" data-a="vaifecha" data-v="${k}">${n}</button>`).join('') + '</div>', null); },
  vaifecha(b) { dlg.close(); location.hash = b.dataset.v; },
  cm(b) { U.cm = b.dataset.v; pConta(); }, cf(b) { U.cf = b.dataset.v === U.cf ? '' : b.dataset.v; pConta(); }, cb(b) { U.cb = b.dataset.v; pConta(); },
  zera() { muda(() => C.voltarPlano(S), 'O plano voltou ao original.'); },
};
// nomes entram direto no HTML: sem os sinais que o quebrariam
const nomeCat = s => s.replace(/[<>"'&]/g, '').trim().slice(0, 40);
function moveMeta(j, d) { muda(() => { const m = S.P.metas; [m[j], m[j + d]] = [m[j + d], m[j]]; }); }
function previa() { if (!$('#g-v')) return; const x = leGasto(), n = x.nome && !G.toque && !G.id ? C.classificar(x.nome, S.regras) : null; if (n && !n.rev && G.cat !== n.cat) { G.cat = x.cat = n.cat; G.sub = n.sub; pSub(); $$('[data-a=g][data-c=cat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === n.cat)); } 
  if (G.id) return; const T = comGasto({ P: clone(S.P), lanc: clone(S.lanc) }, x); let m = falaEfeito(x, T);
  if (x.meio === 'nubank' && x.v > 0 && x.v < C.PEQ && !(x.n > 1)) { const p = C.cartao(T.P, T.lanc, C.fatDe(x), HOJE).peq, v = C.soma(p, l => l.v); if (p.length) m += ` É a ${p.length}ª compra pequena da fatura: ${R(v)} no total${v > limP('nubank') ? ', acima do limite' : ''}.`; }
  $('#ef').textContent = m; }
async function importa(arqs) {
  const msg = [], antes = JSON.stringify(S); let ok = 0;
  for (const a of arqs) try {
    const r = C.importar(await a.text(), a.name, S.cfg, S.regras), j = C.juntar(S.lanc, r.lanc.filter(l => l.tipo !== 'interna')); S.lanc = j.lanc; ok++;
    if (r.tipo === 'fatura') { const P = S.P; if (r.mes >= (P.ultFat || P.ini)) { for (let m = P.ini; m < r.mes; m = C.add(m, 1)) P.faturas['nubank|' + m] ??= C.faturaDe(P, 'nubank', m); if (r.mes === P.ini) P.faturas['nubank|' + r.mes] = C.cartao(P, S.lanc, r.mes, HOJE).total; const falta = new Set(S.lanc.filter(l => l.man).map(l => l.id)); P.parc = P.parc.filter(p => p.cartao !== 'nubank' || falta.has(p.lanc)).concat(r.parc.map(p => ({ ...p, de: r.mes === P.ini ? C.add(r.mes, 1) : r.mes }))); P.ultFat = r.mes; } }
    if (j.entrou || j.casou) msg.push(`${r.tipo === 'fatura' ? 'Fatura de ' + nm(r.mes) + ' (' + R(r.total) + ')' : 'Extrato'}: ${j.entrou ? j.entrou + ' novos' : 'nada novo'}${j.casou ? ', ' + j.casou + ' já lançados por você' : ''}.`);
  } catch (e) { msg.push(a.name + ': ' + e.message); }
  if (ok) { desfaz = antes; grava(); } tudo(); const s = msg.length - (arqs.length - ok); toast(msg.length ? msg.join(' ') : `${ok === 1 ? '1 arquivo lido' : ok + ' arquivos lidos'}: nada novo, já estava tudo aqui.`, s > 0);
}

// ---------- ligação ----------
const P = { resumo: pResumo, cartao: pCartao, conta: pConta, diagnostico: pDiag, simular: pSimular, empresa: pEmp, categorias: pCats, dados: pDados, horizonte: pHorizonte, gastos: pGastos, dividas: pDividas, guardado: pGuardado };
function pintaAba() { if (S) P[U.aba](); }
function tudo() { if (!S) return; pintaAba(); const q = filaRev().length, e = $('#q'); e.hidden = !q; e.textContent = q; const t = $('#tempo'); if (t) { t.value = U.i; t.setAttribute('aria-valuetext', quando(proj())); } }
function vai(i) { U.i = Math.max(0, Math.min(proj().pts.length - 1, i)); tudo(); }
function abrir(a) { if (!S) return; U.aba = T[a] ? a : 'resumo'; U.gs.clear(); U.gx = ''; $('#tela').innerHTML = T[U.aba](); $$('nav a').forEach(x => x.hash === '#' + U.aba ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')); $('#maisnav').classList.toggle('at', ['diagnostico', 'dividas', 'guardado', 'simular', 'empresa', 'categorias', 'dados'].includes(U.aba)); scrollTo(0, 0); tudo(); }
addEventListener('hashchange', () => { if (location.hash === '#novo') return pedidoNovo(); const a = location.hash.slice(1); if (T[a] && a !== U.aba) abrir(a); });
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && AC[b.dataset.a]) AC[b.dataset.a](b); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'tempo') vai(+t.value); else if (t.dataset.s) { U.sim[t.dataset.s] = t.value; pHorizonte(); } else if (t.id === 'busca') { U.busca = t.value; const p = periodo(); pLista(p, C.resumo(S.lanc, p.de, p.ate)); } else if (/^pa-/.test(t.id)) pPosso(); else if (/^g-/.test(t.id)) previa(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'gv-nova') AC.subnova(); if (e.key === 'Enter' && e.target.id === 'g-nova') { e.preventDefault(); AC.gcria(); } if (e.key === 'Enter' && e.target.dataset.gv) e.target.blur(); if (e.key === 'Enter' && e.target.matches('rect[data-a]')) { const v = e.target.dataset.v; AC[e.target.dataset.a](e.target); $(`rect[data-v="${v}"]`)?.focus(); } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset.gv) mudaGaveta(t); if (t.dataset.pg) { t.checked ? S.pagos[t.dataset.pg] = HOJE : delete S.pagos[t.dataset.pg]; grava(); pintaAba(); } if (t.id === 'arq' && t.files.length) { importa([...t.files]); t.value = ''; } });
dlg.addEventListener('submit', e => { e.preventDefault(); if (aoSalvar && aoSalvar() !== false) dlg.close(); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
let arrasta = false; const mira = e => { const el = $('#hz'), b = el.getBoundingClientRect(), n = proj().pts.length - 1, i = Math.round((e.clientX - b.left - PAD) / (b.width - 2 * PAD) * n); if (i !== U.i) vai(i); };
document.addEventListener('pointerdown', e => { if (e.target.closest('#hz')) { arrasta = true; mira(e); } }); document.addEventListener('pointermove', e => arrasta && $('#hz') && mira(e)); for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => arrasta = false);
let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; pintaAba(); } });
