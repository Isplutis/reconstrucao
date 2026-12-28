// Categorias em gavetas: abre no lugar, salva ao sair do campo, e as lojas mudam de gaveta com dois toques.
const tCats = () => `${cabeca()}<div id="gav" class="gav"></div>`;
const REV = '!rev', mesAt = HOJE.slice(0, 7);
function numeros() { // gasto deste mês e média dos últimos três, por categoria
  const g = m => C.resumo(S.lanc, m + '-01', m + '-31').cat, a = g(mesAt), ms = [0, -1, -2].map(i => g(C.add(mesAt, i)));
  return { mes: c => a[c] || 0, media: c => Math.round(C.soma(ms, x => x[c] || 0) / 3) };
}
const semTeto = id => id === 'casa' || id === 'assin';
function rosto(c, nu) {
  const casa = c.id === 'casa', v = casa ? C.soma(itensCasa(mesAt < S.P.ini ? S.P.ini : mesAt), x => x.v) : nu.mes(c.id), t = casa ? C.valor(S.P, 'casa', S.P.ini) : c.id === 'assin' ? C.valor(S.P, 'assin', S.P.ini) : S.P.tetos[c.id];
  return `<b><i class="pt" style="background:${corDe(c.id)}"></i>${c.nome}</b><span>${R0(v)}</span><span class="fio"><i style="width:${t ? Math.min(100, Math.max(0, v) / t * 100) : 0}%;background:var(--${t && v > t ? 'ruim' : 'ouro'})"></i></span><small>${t ? `de ${R0(t)}` : 'sem teto'}</small>`;
}
function pCats() {
  const nu = numeros(), rev = C.lojas(S.lanc, null), mv = U.gs.size > 0 || !!U.gx; if (U.gv === REV ? !rev.length : !S.cats.some(c => c.id === U.gv)) U.gv = '';
  fala(mv ? 'Agora toque na gaveta de destino.' : 'Cada categoria é uma gaveta.', mv ? (U.gx ? `As compras${U.gx in S.P.tetos ? ' e o teto' : ''} de ${C.CATS[U.gx]} vão para lá.` : `${U.gs.size} ${U.gs.size === 1 ? 'loja escolhida' : 'lojas escolhidas'}. As próximas compras ${U.gs.size === 1 ? 'nela' : 'nelas'} vão junto.`) : 'Abra para mudar nome, teto e subcategorias, ou para levar uma loja para outra gaveta. A barra mostra o gasto deste mês contra o teto.');
  const pode = id => mv && id !== REV && id !== U.gv && !(U.gx && semTeto(id));
  const gt = (id, corpo, cls = '') => `<button class="gt ${cls} ${pode(id) ? 'alvoM' : mv && id !== U.gv ? 'fora' : ''}" data-a="gaveta" data-v="${id}" aria-expanded="${U.gv === id}">${corpo}</button>${U.gv === id ? gaveta(id, nu, rev) : ''}`;
  $('#gav').innerHTML = (rev.length ? gt(REV, `<b>Sem gaveta</b><span>${rev.length} ${rev.length === 1 ? 'loja' : 'lojas'}</span><small>escolha onde guardar</small>`, 'rv') : '') + S.cats.map(c => gt(c.id, rosto(c, nu))).join('') + (mv ? '' : '<button class="gt novo" data-a="novagav"><b>+ Nova gaveta</b></button>');
}
function gaveta(id, nu, rev) {
  const r = id === REV, c = r ? null : S.cats.find(c => c.id === id), l = r ? rev : C.lojas(S.lanc, id), ab = U.ab.has('gl'), n = U.gs.size, md = r ? 0 : nu.media(id);
  const barra = U.gx ? `<div class="mv" role="status"><span>Excluir ${c.nome}: escolha para onde vão as compras.</span>${destinos(id)}<button class="lk" data-a="largar">Cancelar</button></div>` : n ? `<div class="mv" role="status"><span>${n} ${n === 1 ? 'loja escolhida' : 'lojas escolhidas'}. Mover para:</span>${destinos(id)}${c?.subs.length ? `<span>Ou marcar aqui como:</span><div class="cats">${c.subs.map(s => `<button data-a="poesub" data-v="${s.id}">${s.nome}</button>`).join('')}</div>` : ''}<button class="lk" data-a="largar">Cancelar</button></div>` : '';
  const loj = `<div><div class="cab"><h2>${r ? 'Lojas sem gaveta' : 'Lojas nesta gaveta'}</h2><small>marque para mudar de gaveta</small></div>${barra}<div class="ljs">${l.slice(0, ab ? 999 : 10).map(x => `<button data-a="loja" data-v="${esc(x.k)}" aria-pressed="${U.gs.has(x.k)}"><i></i><span>${esc(x.nome)}<small>${x.n} ${x.n === 1 ? 'vez' : 'vezes'}${c && x.sub ? ', ' + (c.subs.find(s => s.id === x.sub)?.nome || '').toLowerCase() : ''}</small></span><b>${R(x.v)}</b></button>`).join('') || `<p class="mut">${id === 'casa' ? 'As contas da casa ficam em Gastos, uma a uma.' : 'Nenhuma loja aqui ainda.'}</p>`}</div>${l.length > 10 ? `<button class="lk" data-a="abre" data-v="gl">${ab ? 'Mostrar menos' : `Ver as ${l.length} lojas`}</button>` : ''}</div>`;
  const fim = `<button class="bt2 fg" data-a="gaveta" data-v="${id}">Fechar gaveta</button>`;
  if (r) return `<div class="gb um">${loj}${fim}</div>`;
  return `<div class="gb"><div><label class="c">Nome<input data-gv="nome" id="gv-nome" value="${c.nome}" maxlength="40" autocomplete="off"></label><label class="c cor">Cor<input type="color" data-gv="cor" value="${corDe(id)}"></label>${semTeto(id) ? `<p class="mut" style="margin-top:10px">O valor no plano vem ${id === 'casa' ? 'da reserva em Gastos, Contas da casa' : 'das assinaturas, no Horizonte'}.</p>` : `<label class="c" style="margin-top:10px">Teto por mês<input data-gv="teto" id="gv-teto" inputmode="decimal" placeholder="sem teto" value="${id in S.P.tetos ? N(S.P.tetos[id]) : ''}" autocomplete="off"></label><div class="acoes" style="margin:0"><small>Média dos últimos 3 meses: ${R0(md)}</small>${md > 0 ? `<button class="lk" data-a="usamedia" data-v="${md}">Usar a média</button>` : ''}</div>`}
    <h3>Subcategorias</h3><div class="sbs">${c.subs.map(s => `<span><input data-gv="sub" data-id="${s.id}" value="${s.nome}" size="${Math.max(4, s.nome.length)}" aria-label="Subcategoria ${s.nome}" maxlength="30"><button data-a="tirasub" data-v="${s.id}" aria-label="Excluir ${s.nome}">×</button></span>`).join('')}<span class="nv"><input id="gv-nova" placeholder="nova" size="8" aria-label="Nova subcategoria" maxlength="30"><button data-a="subnova" aria-label="Adicionar subcategoria">+</button></span></div>
    ${C.FIXAS.includes(id) ? '<small>O plano usa esta gaveta: dá para renomear, não para excluir.</small>' : '<button class="lk" style="color:var(--ruim);margin-top:8px" data-a="tiragav">Excluir gaveta</button>'}</div>${loj}${fim}</div>`;
}
const destinos = id => `<div class="cats">${S.cats.filter(c => c.id !== id && !(U.gx && semTeto(c.id))).map(c => `<button data-a="gaveta" data-v="${c.id}">${c.nome}</button>`).join('')}</div>`;
const gavAt = () => S.cats.find(c => c.id === U.gv), tetoDe = id => id in S.P.tetos ? S.P.tetos[id] : null;
// Grava sem redesenhar a gaveta: redesenhar aqui engoliria o toque que tirou o foco do campo
function guarda(x, msg) { const c = gavAt(); desfaz = JSON.stringify(S); C.salvarCat(S, { id: c.id, nome: c.nome, subs: c.subs, teto: tetoDe(c.id), ...x }); grava(); C.usar(S.cats, S.troca); $(`.gt[data-v="${c.id}"]`).innerHTML = rosto(gavAt(), numeros()); toast(msg, true); }
function mudaGaveta(t) {
  const c = gavAt(), k = t.dataset.gv, nome = nomeCat(t.value); if (!c) return;
  if (k === 'cor') return guarda({ cor: t.value }, `Cor de ${c.nome} atualizada.`);
  if (k === 'teto') { const tx = t.value.trim(), v = tx ? C.reais(tx) : null; if (tx && (v === null || v < 0)) { t.value = tetoDe(c.id) === null ? '' : N(tetoDe(c.id)); return toast('Não entendi esse valor. O teto ficou como estava.'); } t.value = v === null ? '' : N(v); return guarda({ teto: v }, v === null ? `${c.nome} ficou sem teto.` : `Teto de ${c.nome}: ${R(v)}.`); }
  const s = k === 'sub' && c.subs.find(s => s.id === t.dataset.id), antes = s ? s.nome : c.nome, outro = s ? c.subs.some(x => x !== s && C.limpo(x.nome) === C.limpo(nome)) : S.cats.some(x => x !== c && C.limpo(x.nome) === C.limpo(nome));
  if (!nome || outro) { t.value = antes; return toast(nome ? 'Já existe uma com esse nome.' : 'O nome não pode ficar vazio.'); }
  t.value = nome; guarda(s ? { subs: c.subs.map(x => x === s ? { ...x, nome } : x) } : { nome }, 'Nome atualizado.');
}
const AC_CATS = {
  gaveta(b) {
    const id = b.dataset.v, c = S.cats.find(c => c.id === id), mv = U.gs.size > 0 || U.gx;
    if (id === U.gv) { U.gs.clear(); U.gx = ''; } // tocar na gaveta aberta sempre fecha, mesmo com loja marcada
    if (!mv || id === U.gv) { U.gv = U.gv === id ? '' : id; U.ab.delete('gl'); pCats(); return $(`.gt[data-v="${id}"]`)?.focus({ preventScroll: true }); }
    if (!c || (U.gx && semTeto(id))) return; const ks = [...U.gs], de = U.gx; U.gs.clear(); U.gx = '';
    if (de) { const n = C.CATS[de]; U.gv = id; return muda(() => C.tirarCat(S, de, id), `${n} foi para ${c.nome}.`); }
    muda(() => C.moverLojas(S, ks, id), `${ks.length === 1 ? '1 loja foi' : ks.length + ' lojas foram'} para ${c.nome}.`);
  },
  loja(b) { const k = b.dataset.v; U.gx = ''; U.gs.has(k) ? U.gs.delete(k) : U.gs.add(k); pCats(); [...$$('[data-a=loja]')].find(x => x.dataset.v === k)?.focus({ preventScroll: true }); },
  poesub(b) { const ks = [...U.gs]; U.gs.clear(); muda(() => C.moverLojas(S, ks, U.gv, b.dataset.v), 'Subcategoria marcada.'); },
  largar() { U.gs.clear(); U.gx = ''; pCats(); }, tiragav() { U.gs.clear(); U.gx = U.gv; pCats(); },
  usamedia(b) { const c = gavAt(); muda(() => C.salvarCat(S, { ...c, teto: +b.dataset.v }), `Teto de ${c.nome}: ${R(+b.dataset.v)}.`); },
  subnova() { const c = gavAt(), nome = nomeCat($('#gv-nova').value); if (!nome) return $('#gv-nova').focus(); if (c.subs.some(s => C.limpo(s.nome) === C.limpo(nome))) return toast('Já existe uma com esse nome.'); muda(() => C.salvarCat(S, { ...c, teto: tetoDe(c.id), subs: [...c.subs, { id: 's' + Date.now(), nome }] }), 'Subcategoria criada.'); $('#gv-nova').focus(); },
  tirasub(b) { const c = gavAt(); muda(() => C.salvarCat(S, { ...c, teto: tetoDe(c.id), subs: c.subs.filter(s => s.id !== b.dataset.v) }), 'Subcategoria excluída.'); },
  novagav() { const id = 'c' + Date.now(); let nome = 'Nova gaveta', i = 2; while (S.cats.some(c => c.nome === nome)) nome = `Nova gaveta ${i++}`; U.gv = id; muda(() => C.salvarCat(S, { id, nome, subs: [], teto: null, cor: CORNOVA[S.cats.filter(c => !CORES[c.id]).length % CORNOVA.length] }), 'Gaveta criada. Dê um nome a ela.'); $('#gv-nome').select(); }
};

// ---------- Dados: de onde vêm os números e o que a pessoa mudou no plano ----------
const tDados = () => `${cabeca()}<div class="gd"><div><section id="fontes" class="alvo"></section><section id="mexido"></section></div><div><section id="nuvem"></section><section id="elo"></section><section id="cofre"></section></div></div>`;
function mudancas() {
  const B = C.planoOriginal(S), P = S.P, o = [], nome = k => k.startsWith('teto.') ? `Teto de ${(C.CATS[k.slice(5)] || 'categoria excluída').toLowerCase()}` : { renda: 'Salário', bolsa: 'Bolsa', casa: 'Contas da casa', lavinia: (P.par || 'Gastos') + ' na outra cidade', pos: 'Pós', futebol: 'Futebol', assin: 'Assinaturas' }[k] || k, tem = (l, x) => l.some(y => JSON.stringify(y) === JSON.stringify(x));
  P.aj.filter(a => !tem(B.aj, a)).forEach(a => o.push([nome(a.k), `${a.so ? 'só em' : 'a partir de'} ${nma(a.m)}`, R(a.v)]));
  for (const c of new Set([...Object.keys(P.tetos), ...Object.keys(B.tetos)])) if (P.tetos[c] !== B.tetos[c] && c in C.CATS) o.push([nome('teto.' + c), B.tetos[c] === undefined ? 'antes sem teto' : 'antes ' + R(B.tetos[c]), P.tetos[c] === undefined ? 'sem teto' : R(P.tetos[c])]);
  P.avulsos.filter(a => !tem(B.avulsos, a)).forEach(a => o.push([esc(a.nome), 'gasto único em ' + nma(a.m), a.v === null ? 'sem valor' : R(a.v)])); B.avulsos.filter(a => !P.avulsos.some(x => x.id === a.id)).forEach(a => o.push([esc(a.nome), 'tirado do plano', R(a.v || 0)]));
  P.parc.filter(p => !B.parc.some(x => x.nome === p.nome && x.v === p.v && x.ate === p.ate)).forEach(p => o.push([esc(p.nome), 'parcelamento novo', R(p.v)]));
  return { o, dif: proj().pts.at(-1).g - C.projetar(B, S.lanc, HOJE).pts.at(-1).g };
}
function pDados() {
  const { o, dif } = mudancas(), ult = m => S.lanc.filter(l => l.meio === m).reduce((x, l) => l.data > x ? l.data : x, ''), ln = (n, s, v) => `<div class="lin"><span class="t"><span>${n}<br><small>${s}</small></span><b>${v}</b></span></div>`;
  pNuvem(); pElo(); pCofre(); fala('De onde vêm os números.', 'O que o app já conhece, até que dia, e o que você mudou no plano.');
  $('#fontes').innerHTML = `<div class="cab"><h2>Até quando cada fonte está em dia</h2></div>` + ln('Cartão Nubank', 'banco e faturas em CSV', dBR(S.P.visto?.nubank || ult('nubank') || HOJE)) + ln('Cartão Mercado Pago', 'banco', dBR(S.P.visto?.mp || ult('mp') || HOJE)) + ln('Pix e débito', 'banco e extratos em CSV', dBR(S.P.visto?.nubank || ult('pix') || HOJE)) + ln('Saldos guardados', 'informados em Guardado', dBR(S.P.caixas.map(c => c.saldos.at(-1).data).sort().pop() || S.P.base)) + `<div class="acoes"><button class="bt" data-a="buscar">${BANCO.ocupado ? 'Buscando…' : 'Buscar no banco agora'}</button><button class="bt2" data-a="importar">Importar CSV do Nubank</button></div><small>${esc(BANCO.msg)}</small>`;
  $('#mexido').innerHTML = `<div class="cab"><h2>O que você mudou no plano</h2>${dif ? `<b>${dif > 0 ? '+' : '−'} ${R(Math.abs(dif))}</b>` : ''}</div>` + (o.map(x => ln(...x)).join('') || '<p class="mut">Nada: o plano está como foi aprovado.</p>') + (dif ? `<p class="mut" style="margin-top:8px">O valor no alto é a diferença em dezembro de 2027.</p>` : '') + (o.length ? `<div class="acoes"><button class="bt2" data-a="zera">Voltar o plano ao original</button><small>Marcações, categorias e lançamentos ficam.</small></div>` : '');
}
