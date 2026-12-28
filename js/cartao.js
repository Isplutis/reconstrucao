// Área do cartão: a fatura escolhida (U.fat) comanda a tela inteira. Usa as peças de app.js.
const NL = 'Não me lembro', QUEM = { eu: 'Eu', get lav() { return S.P.par || 'Outra pessoa'; }, nos: 'Os dois', nl: NL }, PQ = { nec: 'Necessidade', imp: 'Impulso', nl: NL };
const tCartao = () => `${cabeca()}<div id="ccs"></div><div class="gd"><section id="fat" class="alvo"></section><section id="feita"></section>
  <div><section id="marca"></section><section id="comp"></section></div><div><section id="ccat"></section><section id="quem"></section><section id="peq"></section><section id="mud"></section></div></div>`;
// limite das pequenas compras: um por cartão; nos dois juntos, a soma
const limP = (c = U.cc) => (c === 'mp' ? 0 : S.P.limPeq) + (c === 'nubank' ? 0 : S.P.limPeqMp ?? 5000);
const aberta = () => C.add(HOJE.slice(0, 7), 1), fatura = (m, c = U.cc) => C.cartao(S.P, S.lanc, m, HOJE, c);
const CARTOES = [['todos', 'Os dois'], ['nubank', 'Nubank'], ['mp', 'Mercado Pago']], doCartao = () => ({ todos: '', nubank: ' do Nubank', mp: ' do Mercado Pago' })[U.cc];
const mil = v => (v / 1e5).toFixed(1).replace('.', ',');

// Rosca com legenda. it: [[chave, nome, valor, cor?]]; acima de 6 itens (24 com cor própria), os menores viram uma fatia só
function rosca(id, it, acao, sel) {
  const p = it.filter(x => x[2] > 0).sort((a, b) => b[2] - a[2]), t = C.soma(p, x => x[2]); if (!t) return ''; const mx = p[0][3] ? 24 : 6, top = p.length > mx ? [...p.slice(0, mx - 1), ['', 'Demais', C.soma(p.slice(mx - 1), x => x[2])]] : p, cor = i => top[i]?.[3] || `var(--r${Math.min(i, 5)})`, is = p.findIndex(x => x[0] === sel); let ac = 0;
  const arcos = Array.from({ length: mx }, (_, i) => { const q = (top[i]?.[2] || 0) / t * 100, de = ac; ac += q; return `<circle r="39" pathLength="100" data-k="${id}${i}" stroke="${cor(i)}" style="stroke-dasharray:${Math.max(0, q - (q > 2 ? .9 : 0))} 100;stroke-dashoffset:${-de};opacity:${is < 0 || Math.min(is, top.length - 1) === i ? 1 : .22}"/>`; }).join('');
  return `<div class="rosca"><svg viewBox="-50 -50 100 100" role="img" aria-label="${esc(p.map(x => `${x[1]} ${R(x[2])}`).join(', '))}"><g transform="rotate(-90)" fill="none" stroke-width="17">${arcos}</g></svg><div class="lg">${p.map(([k, n, v], i) => { const d = `<i style="background:${cor(Math.min(i, top.length - 1))}"></i><span>${n}</span><b>${R0(v)}</b><small>${Math.round(v / t * 100)}%</small>`; return acao ? `<button data-a="${acao}" data-v="${esc(k)}" aria-pressed="${k === sel}">${d}</button>` : `<div>${d}</div>`; }).join('')}</div></div>`;
}

function pCartao() {
  const ab = aberta(), m = U.fat || ab, f = fatura(m), a = fatura(C.add(m, -1)), pv = C.previsao(S.P, S.lanc, HOJE, U.cc), eAb = m === ab, fut = m > ab, prev = eAb && pv.falta > 0 && pv.ritmo, d = f.total - a.total;
  const sobe = f.l.length && a.l.length ? C.mudou(a, f).filter(x => x[1] > 0)[0] : null;
  $('#ccs').innerHTML = abas('cc', CARTOES, U.cc); const dois = U.cc === 'todos', qual = dois ? `As duas faturas de ${nm(m)}` : `A fatura${doCartao()} de ${nm(m)}`;
  fala(prev ? `${qual} ${dois ? 'devem somar' : 'deve fechar'} perto de ${R0(pv.prev)}.` : fut ? `${qual} já ${dois ? 'começam' : 'começa'} com ${R0(f.total)}.` : `${qual} ${dois ? 'somam' : eAb ? 'está em' : 'fechou em'} ${R0(f.total)}.`,
    fut ? 'São só parcelas e assinaturas, ainda sem compras novas.' : (a.total ? `${eAb ? 'Até agora, ' : ''}${R0(Math.abs(d))} a ${d > 0 ? 'mais' : 'menos'} que ${nm(a.m)}.` : '') + (sobe ? ` O que mais subiu foi ${C.CATS[sobe[0]].toLowerCase()}: ${R0(sobe[1])} a mais.` : '') + (f.semDetalhe ? ' Do Nubank só tenho o total deste mês, sem as compras.' : ''));
  const ms = Array.from({ length: 9 }, (_, i) => C.add(ab, i - 6)).filter(x => x <= ab || x >= S.P.ini), F = ms.map(x => fatura(x)), mx = Math.max(...F.map(x => x.total), pv.prev), h = v => Math.max(0, v) / mx * 74;
  troca($('#fat'), `<div class="cab"><h2>${dois ? 'Faturas' : 'Fatura'} de ${nm(m)}</h2><small>${eAb ? `aberta, compras até ${dBR(pv.ult || HOJE)}` : fut ? 'ainda não começou' : 'fechada'}</small></div><div class="gr">${num('ft', f.total)}</div><div class="cols">${F.map(x => `<button data-a="fat" data-v="${x.m}" aria-pressed="${x.m === m}" aria-label="Fatura de ${nma(x.m)}: ${R(x.total)}" class="${x.m > ab ? 'fut' : ''}"><span>${mil(x.total)}</span>${x.m === ab && prev ? `<i class="pv" style="height:${h(pv.prev - x.total)}%"></i>` : ''}<i style="height:${h(x.total)}%"></i>${nm(x.m).slice(0, 3)}</button>`).join('')}</div><small>Em mil reais.${prev ? ` Tracejado: previsão, no ritmo de ${R0(pv.ritmo)} por dia.` : ''}</small>`);
  $('#feita').hidden = f.semDetalhe || !f.total; troca($('#feita'), `<div class="cab"><h2>Do que é feita</h2></div>` + [['nova', 'Compras novas'], ['antigas', 'Parcelas de compras antigas'], ['assin', 'Assinaturas']].map(([k, n]) => medida('fe' + k, n, `${R(f[k])} <small>${Math.round(f[k] / f.total * 100)}%</small>`, f[k] / f.total * 100)).join(''));
  const pc = {}; porTipo(f.l).forEach(x => pc[x.cat] = (pc[x.cat] || 0) + x.v); if (U.fc && !pc[U.fc]) U.fc = '';
  $('#ccat').hidden = !f.l.length; troca($('#ccat'), `<div class="cab"><h2>Por categoria</h2><small>toque para filtrar</small></div>` + abas('pp', [['', 'Tudo', f.l], ['p', 'Parcelas', f.l.filter(eParc)], ['c', 'Sem parcela', f.l.filter(x => !eParc(x))]].map(([k, n, l]) => [k, `${n} ${R0(C.soma(l, x => x.v))}`]), U.pp) + (rosca('cc', Object.entries(pc).map(([k, v]) => [k, C.CATS[k], v, corDe(k)]), 'fcat', U.fc) || '<p class="mut">Nada nesta fatura.</p>'));
  pMarca(f); pQuem(f); pMudou(f); pPeq(f); pCompras(f);
}
const medida = (k, nome, val, pct, cor = 'ouro') => `<div class="me"><span>${nome}</span><b>${val}</b><span class="fio"><i data-k="${k}" style="width:${Math.max(0, Math.min(100, pct))}%;background:var(--${cor})"></i></span></div>`;

// ---------- compras e parcelas ----------
const eParc = l => !!l.p || l.n > 1;
const porTipo = l => U.pp ? l.filter(x => eParc(x) === (U.pp === 'p')) : l;
// a parcela 7/10 aparece com a data da fatura; aqui volta para o mês da compra
const quandoFoi = l => { const i = +(l.p || '1').split('/')[0]; return i > 1 ? C.add(l.data.slice(0, 7), 1 - i) + '-00' : l.data; };
function pCompras(f) {
  const el = $('#comp'); el.hidden = !f.l.length; if (el.hidden) return; const l = porTipo(f.l).filter(x => !U.fc || x.cat === U.fc), o = U.ord;
  const poe = x => [...x].sort((a, b) => o === 'v' ? b.v - a.v : (o === 'd' ? -1 : 1) * quandoFoi(a).localeCompare(quandoFoi(b)));
  const bloco = (k, nome, x) => { const ab = U.ab.has('co' + k), v = ab ? x : x.slice(0, 6); return `<div class="blc"><h3>${nome}</h3><small>${x.length ? `${x.length}, somando ${R(C.soma(x, y => y.v))}` : 'nenhuma'}</small></div><ul class="lista">${v.map(y => itemGasto(y, 1)).join('')}</ul>${x.length > 6 ? `<button class="lk" data-a="abre" data-v="co${k}">${ab ? 'Mostrar menos' : `Ver todas as ${x.length}`}</button>` : ''}`; };
  el.innerHTML = `<div class="cab"><h2>${U.fc ? C.CATS[U.fc] : 'Compras e parcelas'}</h2>${U.fc ? '<button class="lk" data-a="fcat" data-v="">Ver tudo</button>' : ''}</div>${abas('ord', [['v', 'Maiores'], ['d', 'Recentes'], ['a', 'Antigas']], o)}` + (U.pp === 'p' ? '' : bloco('c', 'Compras', poe(l.filter(x => !eParc(x))))) + (U.pp === 'c' ? '' : bloco('p', 'Parcelas', poe(l.filter(eParc))));
}

// ---------- de quem e por quê ----------
const chaveMarca = l => { const k = C.compra(l); return U.um.has(k) ? l.id : k; };
// compras novas primeiro: é nelas que dá para mudar algo
function filaMarca(f) { const o = {}; f.l.filter(l => l.v > 0 && (l.tipo || l.cat !== 'assin') && !(l.quem && l.pq)).forEach(l => (o[chaveMarca(l)] ??= []).push(l)); return Object.entries(o).sort((a, b) => !!a[1][0].tipo - !!b[1][0].tipo || C.soma(b[1], l => l.v) - C.soma(a[1], l => l.v)); }
const total = l => { const n = +(l.p || '').split('/')[1] || l.n; return `${l.p ? `parcela ${l.p.replace('/', ' de ')}` : `${n} parcelas`}, compra de ${R(l.p ? l.v * n : l.v)}`; };
function pMarca(f) {
  const el = $('#marca'); el.hidden = !f.l.length; if (el.hidden) return; const q = filaMarca(f);
  if (!q.length) { el.innerHTML = '<div class="cab"><h2>De quem e por quê</h2></div><p class="mut">Tudo marcado nesta fatura.</p>'; return; }
  const [k, l] = q[(U.pulaM || 0) % q.length], v = C.soma(l, x => x.v); if (U.mk?.k !== k) U.mk = { k, quem: l[0].quem, pq: l[0].pq };
  const op = (c, o) => `<div class="cats">${Object.entries(o).filter(x => x[0] !== 'nl' || U.mk[c === 'quem' ? 'pq' : 'quem']).map(([a, n]) => `<button data-a="marca" data-c="${c}" data-v="${a}" aria-pressed="${U.mk[c] === a}">${n}</button>`).join('')}</div>`;
  el.innerHTML = `<div class="cab"><h2>De quem e por quê</h2><small>faltam ${q.length}</small></div><div class="rev"><small>${l.length > 1 ? `${l.length} vezes` : eParc(l[0]) ? total(l[0]) : 'dia ' + dBR(l[0].data)}, ${C.CATS[l[0].cat].toLowerCase()}</small><p class="nome">${esc(l[0].nome)}</p><b class="nu">${R(v)}${l.length === 1 && eParc(l[0]) ? ' <small>por parcela</small>' : ''}</b><label class="c" style="margin-top:10px">Descrição<input id="mk-desc" data-k0="${esc(k)}" maxlength="80" autocomplete="off" placeholder="${l.length > 1 ? `o que foi (vale para as ${l.length})` : 'o que foi'}" value="${esc(l[0].desc || '')}"></label><h3>Quem comprou</h3>${op('quem', QUEM)}<h3>Foi</h3>${op('pq', PQ)}</div><div class="acoes"><button class="bt2" data-a="nlemb">${NL}</button>${q.length > 1 ? '<button class="lk" data-a="pulam">Pular</button>' : ''}${l.length > 1 ? `<button class="lk" data-a="umaum" data-v="${esc(k)}">Uma por uma</button>` : ''}${q.length > 1 ? `<button class="lk" data-a="nlembt">Não me lembro das ${q.length}</button>` : ''}</div>`;
}
function pQuem(f) {
  const el = $('#quem'), l = f.l.filter(x => x.v > 0 && (x.tipo || x.cat !== 'assin')), feito = l.some(x => x.quem || x.pq); el.hidden = !feito; if (!feito) { el.innerHTML = ''; return; }
  const it = (c, o) => [...Object.keys(o), ''].map(k => [k, o[k] || 'Sem marcar', C.soma(l.filter(x => (x[c] || '') === k), x => x.v)]), imp = C.soma(l.filter(x => x.pq === 'imp'), x => x.v);
  troca(el, `<div class="cab"><h2>${imp ? `${R(imp)} por impulso` : 'O que você já marcou'}</h2></div><h3>Quem comprou</h3>${rosca('qm', it('quem', QUEM))}<h3>Por quê</h3>${rosca('pq', it('pq', PQ))}<small>Assinaturas ficam fora.</small>`);
}
// Grava ao sair do campo, sem redesenhar: assim o toque em "Eu" ou "Pular" logo depois não se perde
function descreve(t) {
  const k = t.dataset.k0, g = filaMarca(fatura(U.fat || aberta())).find(x => x[0] === k); if (!g) return; const ids = new Set(g[1].map(l => l.id)), d = t.value.trim();
  S.lanc.forEach(l => { if (ids.has(l.id) || (l.p && C.compra(l) === k)) d ? l.desc = d : delete l.desc; }); grava();
}
const marcar = (gr, quem, pq, msg) => { const ids = new Set(gr.flatMap(x => x[1].map(l => l.id))), ks = new Set(gr.map(x => x[0])); $('#marca .rev').classList.add('sai'); U.mk = null;
  setTimeout(() => muda(() => S.lanc.forEach(l => { if (!ids.has(l.id) && !(l.p && ks.has(C.compra(l)))) return; if (quem === 'nl' && pq === 'nl') { l.quem ||= 'nl'; l.pq ||= 'nl'; } else Object.assign(l, { quem, pq }); }), msg), reduz ? 0 : 260); };

function pMudou(f) {
  const el = $('#mud'), a = fatura(C.add(f.m, -1)); el.hidden = !f.l.length || !a.l.length; if (el.hidden) return;
  const d = C.mudou(a, f), mx = Math.max(...d.map(x => Math.abs(x[1])), 1);
  troca(el, `<div class="cab"><h2>O que mudou desde ${nm(a.m)}</h2></div>` + d.map(([c, v]) => `<div class="me"><span>${C.CATS[c]}</span><b>${v > 0 ? '+' : '−'} ${R(Math.abs(v))}</b><span class="fio meio" aria-hidden="true"><i data-k="mu${c}" style="margin-left:${v > 0 ? 50 : 50 + v / mx * 50}%;width:${Math.abs(v) / mx * 50}%;background:var(--${v > 0 ? 'ouro' : 'r3'})"></i></span></div>`).join('') + (f.m === aberta() ? '<small>A fatura atual ainda não fechou.</small>' : ''));
}

// ---------- pequenas compras ----------
function pPeq(f) {
  const el = $('#peq'), fs = Array.from({ length: 24 }, (_, i) => fatura(C.add(aberta(), -i))).filter(x => x.peq.length), at = U.pm === 'tudo' ? null : fs.find(x => x.m === (U.pm || f.m)) || fs[0]; el.hidden = !fs.length || !f.l.length; if (el.hidden) return;
  const us = at ? [at] : fs, l = us.flatMap(x => x.peq), t = C.soma(l, x => x.v), lim = limP(), o = {}, ab = U.ab.has('peq'), quando = m => nm(C.add(m, -1));
  us.forEach(x => x.peq.forEach(y => { const q = o[C.chave(y.nome)] ??= { nome: y.nome, n: 0, v: 0, m: {} }; q.n++; q.v += y.v; q.m[x.m] = (q.m[x.m] || 0) + 1; }));
  const g = Object.values(o).sort((a, b) => U.po === 'n' ? b.n - a.n || b.v - a.v : b.v - a.v);
  troca(el, `<div class="cab"><h2>Pequenas compras</h2>${at && t > lim ? '<span class="tag r">Passou do limite</span>' : ''}</div>${abas('pmes', [...fs.slice(0, 4).map(x => [x.m, cap(quando(x.m))]), ['tudo', 'Todos']], at ? at.m : 'tudo')}<p><b class="gr">${R(t)}</b><br><small>${l.length} compras de menos de ${R0(C.PEQ)}${at ? ` feitas em ${quando(at.m)}` : `, em ${fs.length} meses`}</small></p>${at ? medida('peq', `Limite de ${R0(lim)}`, t > lim ? `${R(t - lim)} acima` : `${R(lim - t)} livres`, t / (lim || 1) * 100, t > lim ? 'ruim' : 'ouro') : ''}${abas('pord', [['v', 'Maior valor'], ['n', 'Mais vezes']], U.po)}` +
    g.slice(0, ab ? 999 : 6).map(q => `<div class="lin"><span class="t"><span>${esc(q.nome)}<br><small>${at ? `${q.n} ${q.n === 1 ? 'vez' : 'vezes'}` : `${q.n} ${q.n === 1 ? 'vez' : 'vezes'}: ` + us.filter(x => q.m[x.m]).map(x => `${quando(x.m).slice(0, 3)} ${q.m[x.m]}`).join(', ')}</small></span><b>${R(q.v)}</b></span></div>`).join('') + `<div class="acoes">${g.length > 6 ? `<button class="lk" data-a="abre" data-v="peq">${ab ? 'Mostrar menos' : `Ver as ${g.length} lojas`}</button>` : ''}<button class="lk" data-a="limpeq">Mudar limite</button></div>`);
}
// ---------- Simular ----------
const tSimular = () => `${cabeca()}<div class="gd"><section id="posso" class="alvo"></section><section id="amort"></section></div>`;
function pSimular() {
  fala('Teste uma decisão antes de tomar.', 'Nada do que você digitar aqui altera o plano.'); pPosso();
  const a = S.P.apto; $('#amort').innerHTML = `<div class="cab"><h2>Amortizar o apartamento</h2></div><div class="lin"><span class="t"><span>Saldo devedor</span><b>${a.v === null ? 'falta informar' : R(a.v)}</b></span></div><div class="lin"><span class="t"><span>Prestação hoje</span><b>${R(a.parcela)}</b></span></div><p class="mut" style="margin:10px 0">Esta simulação ainda não está pronta. Para fazer a conta certa, preciso do saldo devedor, da taxa de juros e de quantas prestações faltam. Os três estão no app do banco, em financiamento.</p><button class="bt2" data-a="apto">${a.v === null ? 'Informar saldo' : 'Atualizar saldo'}</button><h3>Outras dívidas</h3><button class="bt2" data-a="simdiv">E se eu quitar antes?</button>`;
}
function pPosso() {
  if (!$('#pa-txt')) $('#posso').innerHTML = `<div class="cab"><h2>Posso parcelar?</h2></div><div class="frm"><label class="c">Valor total<input id="pa-txt" inputmode="decimal" autocomplete="off" placeholder="0,00"></label><label class="c">Parcelas<select id="pa-n">${Array.from({ length: 23 }, (_, i) => `<option value="${i + 2}" ${i === 1 ? 'selected' : ''}>${i + 2} vezes</option>`).join('')}</select></label></div><div id="pa-out"></div>`;
  const v = C.reais($('#pa-txt').value) || 0, n = +$('#pa-n').value, ab = aberta(), T = v > 0 ? comGasto({ P: clone(S.P), lanc: clone(S.lanc) }, { data: HOJE, nome: 'Teste', v, n, meio: 'nubank', cat: 'outros' }) : S;
  const ms = Array.from({ length: 12 }, (_, i) => C.add(ab, i)), A = ms.map(m => fatura(m, 'nubank').preso), B = ms.map(m => C.cartao(T.P, T.lanc, m, HOJE).preso), mx = Math.max(...A, ...B, 1);
  const a = proj(), b = proj(T.P, T.lanc), falta = b.pts.filter((p, i) => i && p.sobra < 0 && a.pts[i].sobra >= 0), pior = b.pts.filter((p, i) => i && p.sobra < a.pts[i].sobra && a.pts[i].sobra < 0), fere = HOJE.slice(0, 7) <= S.P.semParcela, ruim = fere || falta.length || pior.length, z = b.pts.length - 1;
  const lista = l => l.map(p => nm(p.m)).join(' e ').replace(/ e (?=.* e )/g, ', ');
  troca($('#pa-out'), `<div class="mini" role="img" aria-label="Parcelas do Nubank já comprometidas por mês">${ms.map((m, i) => `<div><span><i data-k="pn${i}" style="height:${(B[i] - A[i]) / mx * 100}%;background:var(--ouro)"></i><i data-k="pa${i}" style="height:${A[i] / mx * 100}%;background:var(--r5)"></i></span><small>${nm(m).slice(0, 3)}</small></div>`).join('')}</div>` + (v > 0 ? `<div class="ver ${ruim ? 'r' : ''}" role="status"><b>${ruim ? 'Melhor não' : 'Cabe no plano'}</b><p>Trava ${R(Math.round(v / n))} por mês até ${nma(C.add(ab, n - 1))}.</p><ul>${fere ? `<li>Sua regra até ${nm(S.P.semParcela)} é não parcelar nada.</li>` : ''}${pior.length ? `<li>Em ${lista(pior)} já falta dinheiro, e vai faltar mais.</li>` : ''}${falta.length ? `<li>Passa a faltar dinheiro em ${lista(falta)}.</li>` : ''}${a.pts[z].g > b.pts[z].g ? `<li>Dezembro de 2027 termina com ${R(a.pts[z].g - b.pts[z].g)} a menos.</li>` : ''}</ul></div>` : `<p class="mut">Cinza: parcelas que já existem. São ${R(A[0])} em ${nm(ms[0])} e ${R(A[1])} em ${nm(ms[1])}. Digite um valor para ver o que muda.</p>`));
}

const AC_CARTAO = {
  fat(b) { U.fat = b.dataset.v; U.pulaM = 0; U.pm = ''; U.fc = ''; pCartao(); $(`[data-a=fat][data-v="${U.fat}"]`)?.focus({ preventScroll: true }); },
  cc(b) { U.cc = b.dataset.v; U.fc = U.pm = ''; U.pulaM = 0; pintaAba(); }, fcat(b) { U.fc = U.fc === b.dataset.v ? '' : b.dataset.v; pCartao(); }, ord(b) { U.ord = b.dataset.v; pCartao(); }, pp(b) { U.pp = b.dataset.v; pCartao(); }, pmes(b) { U.pm = b.dataset.v; pCartao(); }, pord(b) { U.po = b.dataset.v; pCartao(); },
  pulam() { U.pulaM = (U.pulaM || 0) + 1; pCartao(); }, umaum(b) { U.um.add(b.dataset.v); pCartao(); },
  marca(b) {
    U.mk[b.dataset.c] = b.dataset.v; const { k, quem, pq } = U.mk, f = fatura(U.fat || aberta()); if (!quem || !pq) return pMarca(f);
    marcar([filaMarca(f).find(x => x[0] === k)], quem, pq, quem === 'nl' && pq === 'nl' ? 'Marcado: não me lembro.' : `Marcado: ${QUEM[quem]}, ${PQ[pq].toLowerCase()}.`);
  },
  nlemb() { const { k } = U.mk; marcar([filaMarca(fatura(U.fat || aberta())).find(x => x[0] === k)], 'nl', 'nl', 'Marcado: não me lembro.'); },
  nlembt() { const q = filaMarca(fatura(U.fat || aberta())); marcar(q, 'nl', 'nl', `${q.length} marcadas como não me lembro.`); },
  limpeq() { janela('Limite das pequenas compras', `<p class="mut">Quanto pode somar por mês em compras de menos de ${R0(C.PEQ)}.</p>` + campo('e-v', 'Cartão Nubank', N(limP('nubank'))) + campo('e-m', 'Cartão Mercado Pago', N(limP('mp'))), () => { const v = pega('e-v'), m = pega('e-m'); if (v === null || m === null || v < 0 || m < 0) return erro('Confira os dois valores.'); muda(() => { S.P.limPeq = v; S.P.limPeqMp = m; }, 'Limites atualizados.'); }); }
};
