// Contas do Reconstrução: sem tela e sem gravação. Dinheiro sempre em centavos; mês sempre 'AAAA-MM'.
const Conta = (() => {
  // Categorias iniciais. O id nunca muda; nome, subcategorias e a própria lista a pessoa edita (S.cats)
  const CATPAD = [['mercado', 'Mercado', 'super:Supermercado,acougue:Açougue'], ['padaria', 'Padaria', ''], ['farmacia', 'Farmácia', ''], ['lua', 'Pet', 'racao:Ração,banho:Banho,remedio:Remédios'], ['transporte', 'Transporte', '99:99,uber:Uber'], ['viagem', 'Viagem', 'onibus:Ônibus,hosp:Hospedagem'], ['comer', 'Comer fora', 'delivery:Delivery,rest:Restaurante,lanche:Lanche'], ['lojas', 'Compras', 'roupa:Roupas,casa:Casa,eletro:Eletrônicos,online:Online'], ['casa', 'Contas da casa', ''], ['assin', 'Assinaturas', ''], ['seguros', 'Seguros', ''], ['educacao', 'Educação', ''], ['lazer', 'Lazer', ''], ['outros', 'Outros', '']]
    .map(([id, nome, s]) => ({ id, nome, subs: s ? s.split(',').map(x => { const [id, nome] = x.split(':'); return { id, nome }; }) : [] }));
  const FIXAS = ['casa', 'assin', 'outros']; // o plano usa estas: dá para renomear, não para excluir
  const CATS = {}; let TROCA = {}; // TROCA: categoria excluída -> para onde foi
  const usar = (cats, troca = {}) => { for (const k in CATS) delete CATS[k]; cats.forEach(c => CATS[c.id] = c.nome); TROCA = troca; };
  usar(CATPAD);
  // Só nomes genéricos e redes nacionais: a loja do bairro a pessoa ensina, e a regra fica nos dados dela
  const REGRAS = [
    ['transporte', '99', /99 ride|^99$/], ['transporte', 'uber', /uber/],
    ['comer', 'delivery', /ifood|marmita|99 ?food/], ['comer', 'rest', /restaura|spoleto|outback|kfc|chicken/], ['comer', 'lanche', /burg|fastfood|sorvet|lanche|food|snack|pastel|acai/],
    ['viagem', 'onibus', /clickbus|buser/], ['viagem', 'hosp', /airbnb|booking/], ['farmacia', '', /farmacia|drogari/], ['lua', 'racao', /racoes|cobasi|petz|pet ?shop|agropet/], ['lua', '', /veterin/],
    ['padaria', '', /padaria/], ['mercado', 'acougue', /carnes|acougue/], ['mercado', 'super', /supermerc|supermec|emporio|carrefour|mercados ltda|oxxo/],
    ['seguros', '', /porto seguro/], ['assin', '', /youtube|meli|anthropic|hbo|netflix|spotify|iof|google/], ['lazer', '', /cinemark|cinema|ingresso/],
    ['lojas', 'eletro', /asus|kabum/], ['lojas', 'roupa', /riachuelo|renner|youcom|joias/], ['lojas', 'casa', /havan|tintas/], ['lojas', 'online', /mercado ?li|amazon|tiktok|shopee|magalu/], ['lojas', '', /leitura/]
  ];
  const add = (m, n) => { const [a, b] = m.split('-').map(Number), t = a * 12 + b - 1 + n; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  const dif = (a, b) => { const f = m => { const [x, y] = m.split('-').map(Number); return x * 12 + y; }; return f(b) - f(a); };
  const dia = (d, n) => { const [a, m, x] = d.split('-').map(Number), t = new Date(a, m - 1, x + n); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const hoje = (t = new Date()) => t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  const soma = (l, f = x => x) => l.reduce((s, x) => s + f(x), 0);
  const limpo = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const chave = s => limpo(s).replace(/ - parcela.*| - \d+\/\d+$/g, '').replace(/ - nupay/g, '').replace(/^(pg|dl|mp|ec|ifd|hna|zp|ebn) ?\*(mp\*)?/, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

  // 'Pg *99 L2l 99 Ride' vira '99'; 'Mercado*Mercadolivre' vira 'Mercado Livre'
  function apelido(s) {
    if (/99 ride/i.test(s)) return '99';
    s = s.replace(/^(pg|dl|mp|ec|ifd|hna|zp|ebn) ?\*\s*(mp\*)?/i, '');
    if (/^mercado(livre)?\*/i.test(s)) { const x = s.split('*')[1]; return 'Mercado Livre' + (/^mercadol/i.test(x) ? '' : ' · ' + x); }
    if (/^amazon/i.test(s)) { const x = (s.split('*')[1] || '').trim(); return 'Amazon' + (!x || /^amazon/i.test(x) ? '' : ' · ' + x); }
    return s.replace(/^anthropic\*\s*/i, 'Anthropic · ').replace(/melimais/i, 'Meli+').trim();
  }
  function classificar(nome, regras = {}) {
    const k = chave(apelido(nome));
    const [rc, rs] = (regras[k] || '').split('/'); if (rc in CATS) return rs ? { cat: rc, sub: rs } : { cat: rc }; // regra: 'categoria' ou 'categoria/sub'
    const r = REGRAS.find(([, , re]) => re.test(k)); if (!r) return { cat: 'outros', rev: true };
    let c = r[0]; while (!(c in CATS) && TROCA[c]) c = TROCA[c];
    return !(c in CATS) ? { cat: 'outros', rev: true } : c === r[0] && r[1] ? { cat: c, sub: r[1] } : { cat: c };
  }

  // ---------- categorias ----------
  function salvarCat(S, { id, nome, subs, teto, cor }) { // teto null = sem teto
    let c = S.cats.find(c => c.id === id); if (!c) S.cats.splice(-1, 0, c = { id }); Object.assign(c, { nome, subs }, cor && { cor });
    const ok = new Set(subs.map(s => s.id)); for (const k in S.regras) { const [c, s] = S.regras[k].split('/'); if (c === id && s && !ok.has(s)) S.regras[k] = id; } S.lanc.forEach(l => { if (l.cat === id && l.sub && !ok.has(l.sub)) delete l.sub; });
    const k = 'teto.' + id; if (teto === null) { delete S.P.tetos[id]; S.P.aj = S.P.aj.filter(a => a.k !== k); } else if (S.P.tetos[id] !== teto) { S.P.tetos[id] = teto; S.P.aj = S.P.aj.filter(a => a.k !== k || a.so); }
  }
  // Compras, regras e teto vão para outra categoria: nenhum gasto some e a soma dos tetos não muda
  function tirarCat(S, de, para) {
    if (FIXAS.includes(de) || de === para || !S.cats.some(c => c.id === para)) throw new Error('Categoria não pode ser excluída.');
    const P = S.P; S.lanc.forEach(l => { if (l.cat === de) { l.cat = para; delete l.sub; } }); for (const k in S.regras) if (S.regras[k].split('/')[0] === de) S.regras[k] = para;
    if (de in P.tetos) {
      const ks = ['teto.' + de, 'teto.' + para], base = P.tetos[de] + (P.tetos[para] || 0), aj = [];
      for (let m = P.ini; m <= P.fim; m = add(m, 1)) { const v = valor(P, ks[0], m) + valor(P, ks[1], m); if (v !== base) aj.push({ k: ks[1], m, so: true, v }); }
      P.aj = P.aj.filter(a => !ks.includes(a.k)).concat(aj); P.tetos[para] = base; delete P.tetos[de];
    }
    S.cats = S.cats.filter(c => c.id !== de); S.troca[de] = para;
  }
  // O plano como foi trazido, já com as categorias excluídas depois somadas nas de destino
  function planoOriginal(S) {
    const T = JSON.parse(JSON.stringify({ P: S.orig, cats: CATPAD.concat(S.cats.filter(c => !CATPAD.some(x => x.id === c.id))), lanc: [], regras: {}, troca: {} }));
    for (const de in S.troca) if (T.cats.some(c => c.id === de)) tirarCat(T, de, S.troca[de]);
    return T.P;
  }
  function voltarPlano(S) { const o = planoOriginal(S); for (const k of ['val', 'tetos', 'aj', 'avulsos', 'dividas']) S.P[k] = o[k]; S.P.parc = S.P.parc.filter(p => p.nome !== 'Compra simulada'); }
  // Lojas de uma categoria (cat null = a revisar), da que mais pesa para a que menos pesa
  function lojas(lanc, cat) {
    const o = {}; for (const l of lanc) { if (l.tipo && l.tipo !== 'parcela' || (cat ? l.cat !== cat || l.rev : !l.rev)) continue; const k = chave(l.nome), q = o[k] ??= { k, nome: l.nome, n: 0, v: 0, sub: l.sub }; q.n++; q.v += l.v; }
    return Object.values(o).sort((a, b) => b.v - a.v);
  }
  // Leva todas as compras das lojas para a categoria e ensina a regra para as próximas
  function moverLojas(S, ks, cat, sub) {
    const s = new Set(ks); s.forEach(k => S.regras[k] = cat + (sub ? '/' + sub : ''));
    S.lanc.forEach(l => { if ((l.tipo && l.tipo !== 'parcela') || !s.has(chave(l.nome))) return; l.cat = cat; delete l.rev; if (sub) l.sub = sub; else delete l.sub; });
  }

  // ---------- importação ----------
  function linhasCSV(t) {
    return t.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim()).map(l => {
      const o = []; let c = '', q = false;
      for (let i = 0; i < l.length; i++) {
        if (l[i] === '"') { if (q && l[i + 1] === '"') { c += '"'; i++; } else q = !q; }
        else if (l[i] === ',' && !q) { o.push(c); c = ''; } else c += l[i];
      }
      return o.push(c), o;
    });
  }
  const reais = s => { s = s.replace(/[\sR$]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const n = Math.round(Number(s) * 100); return s !== '' && Number.isFinite(n) ? n : null; };
  const titulo = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());

  // cfg (particular, nunca no código): { eu, casa, fixas: [[trecho, nome]] } em minúsculas sem acento
  function importar(texto, arquivo, cfg, regras) {
    const ls = linhasCSV(texto), cab = limpo((ls.shift() || []).join(','));
    if (cab === 'date,title,amount') return fatura(ls, arquivo, regras);
    if (cab === 'data,valor,identificador,descricao') return extrato(ls, cfg, regras);
    throw new Error('Este arquivo não é um extrato nem uma fatura do Nubank em CSV.');
  }
  function fatura(ls, arquivo, regras) {
    const visto = {}, lanc = [], parc = []; let total = 0;
    const m = (/(\d{4}-\d{2})-\d{2}/.exec(arquivo) || [])[1] || add(ls.map(l => l[0]).sort().pop().slice(0, 7), 1);
    for (const [data, nome, val] of ls) {
      const v = reais(val || '');
      if (v === null || !/^\d{4}-\d{2}-\d{2}$/.test(data)) throw new Error('Linha que não consegui ler: ' + [data, nome, val].join(' · '));
      if (/^pagamento recebido/i.test(nome)) continue;
      total += v;
      const p = /(\d+)\/(\d+)$/.exec(nome), base = data + '|' + nome + '|' + v, n = visto[base] = (visto[base] || 0) + 1;
      const limpoNome = apelido(nome.replace(/ - NuPay/, '').replace(/ - (Parcela )?\d+\/\d+$/, ''));
      const l = { id: base + '|' + n, data, nome: limpoNome, v, meio: 'nubank', ...classificar(limpoNome, regras) };
      if (p) { l.p = p[0]; if (+p[1] > 1) l.tipo = 'parcela'; if (+p[2] > +p[1]) parc.push({ nome: limpoNome, v, cartao: 'nubank', de: m, k: +p[1], n: +p[2], ate: add(m, p[2] - p[1]) }); }
      lanc.push(l);
    }
    return { tipo: 'fatura', mes: m, total, lanc, parc };
  }
  function extrato(ls, cfg, regras) {
    const lanc = [];
    for (const [d, val, id, desc] of ls) {
      const v = reais(val || ''), q = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d);
      if (v === null || !q) throw new Error('Linha que não consegui ler: ' + d + ' · ' + val);
      const t = limpo(desc), data = q[3] + '-' + q[2] + '-' + q[1], fixa = cfg.fixas.find(([k]) => t.includes(k));
      let nome = desc.split(' - ').slice(1).join(' - '), tipo;
      if (/rdb$|pagamento de fatura/.test(t) || t.includes(cfg.eu)) { tipo = t.includes(cfg.eu + '') && v > 0 && /servicos/.test(t) ? 'entrada' : 'interna'; nome = /rdb/.test(t) ? desc : /fatura/.test(t) ? 'Pagamento de fatura' : tipo === 'entrada' ? 'Trabalho' : 'Entre contas próprias'; if (/pagamento de fatura/.test(t) && v < 0) tipo = 'fatura'; }
      else if (t.includes(cfg.casa)) { tipo = 'casa'; nome = 'Contas da casa'; }
      else if (fixa) { tipo = 'fixa'; nome = fixa[1]; }
      else {
        const pessoa = desc.includes('•••'), estorno = /^estorno/.test(t);
        nome = nome.replace(/^Compra no débito( via NuPay)? - /, '').split(' - ')[0];
        if (pessoa) { const p = titulo(nome).split(' '); nome = 'Pix para ' + p[0] + ' ' + (p[p.length - 1] || '')[0] + '.'; }
        if (v > 0 && !estorno) { tipo = 'entrada'; nome = nome.replace('para', 'de'); }
      }
      lanc.push({ id, data, nome, v: tipo === 'entrada' ? v : -v, meio: 'pix', ...(tipo ? { tipo, cat: 'outros' } : classificar(nome, regras)) });
    }
    return { tipo: 'extrato', lanc };
  }
  const doPluggy = l => /^b[\da-f]{8}-/.test(l.id); // 'b' + uuid do banco; o uuid do CSV tem só 8 dígitos antes do traço
  // Junta sem repetir: mesmo id é ignorado; lançamento feito à mão com igual valor em até 3 dias é confirmado pelo banco.
  function juntar(atual, novos) {
    const ids = new Set(atual.map(l => l.id)), out = atual.map(l => ({ ...l })); let entrou = 0, casou = 0;
    for (const n of novos) {
      if (ids.has(n.id)) continue;
      const irma = n.p && out.find(l => l.p && l.meio === n.meio && compra(l) === compra(n));
      if (irma) for (const k of ['quem', 'pq', 'desc']) if (irma[k]) n[k] = irma[k]; // a parcela nova herda a marca da compra
      const par = out.find(l => (l.man || doPluggy(l)) && l.meio === n.meio && l.tipo === n.tipo && (l.n > 1 ? Math.round(l.v / l.n) : l.v) === n.v && Math.abs(new Date(l.data) - new Date(n.data)) <= 3 * 864e5);
      ids.add(n.id);
      if (par) { par.id = n.id; par.data = n.data; par.v = n.v; if (n.p) par.p = n.p; delete par.n; delete par.man; casou++; } else { out.push(n); entrou++; }
    }
    return { lanc: out, entrou, casou };
  }
  // ---------- dois aparelhos ----------
  const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v), igual = (a, b) => canon(a) === canon(b);
  // Junta o que mudou nos dois lados desde a última sincronização (b). Só quando os dois mexeram na mesma coisa vale o mais recente.
  // shortcut: listas sem id (parcelas, ajustes do plano, contas) contam como uma coisa só; dar id a cada linha se isso atrapalhar
  function mescla(b, l, r, lNovo) {
    if (igual(l, r) || igual(b, r)) return l; if (igual(b, l)) return r;
    const obj = x => x && typeof x === 'object' && !Array.isArray(x), lista = x => Array.isArray(x) && x.every(y => obj(y) && y.id !== undefined);
    const um = (z, x, y) => x !== undefined && y !== undefined ? mescla(z, x, y, lNovo) : x === undefined ? (z !== undefined && igual(z, y) ? undefined : y) : z !== undefined && igual(z, x) ? undefined : x; // apagado de um lado só volta se o outro lado o mudou
    if (lista(l) && lista(r)) { const m = a => new Map((lista(a) ? a : []).map(x => [x.id, x])), B = m(b), L = m(l), R = m(r); return [...new Set([...L.keys(), ...R.keys()])].map(k => um(B.get(k), L.get(k), R.get(k))).filter(x => x !== undefined); }
    if (obj(l) && obj(r)) { const o = {}, B = obj(b) ? b : {}; for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) { const v = um(B[k], l[k], r[k]); if (v !== undefined) o[k] = v; } return o; }
    return lNovo ? l : r;
  }

  // ---------- banco (servidor do Pluggy) ----------
  const qualBanco = it => { const t = limpo([it.banco, ...(it.contas || []).flatMap(c => [c.nome, c.apelido])].join(' ')); return /mercado ?pago/.test(t) ? 'mp' : /nubank|nu pagamentos|\bcroma\b/.test(t) ? 'nubank' : null; };
  // Anota o saldo de cada conta no dia em que o banco o informou; o que está "rendendo" já vem dentro dele
  function comSaldos(antes, itens, ate) {
    const o = JSON.parse(JSON.stringify(antes || []));
    for (const it of itens || []) {
      const id = qualBanco(it), cs = (it.contas || []).filter(c => c.tipo !== 'CREDIT' && Number.isFinite(c.saldo)), d = new Date(it.atualizadoEm || NaN);
      if (!id || !cs.length || isNaN(d) || it.erro) continue;
      const dia = hoje(d) > ate ? ate : hoje(d), v = Math.round(soma(cs, c => c.saldo) * 100); let b = o.find(x => x.id === id); if (!b) o.push(b = { id, saldos: [] });
      const s = b.saldos.find(x => x.id === dia); if (s) s.v = v; else b.saldos.push({ id: dia, v }); b.saldos.sort((x, y) => x.id.localeCompare(y.id));
    }
    return o;
  }
  const naConta = b => b?.some(x => x.saldos.length) ? soma(b, x => x.saldos.at(-1)?.v || 0) : null;
  const nomeTx = (bruto, q) => apelido(bruto.split('|').pop().replace(/^(pix (enviado|recebido)|pagamento com pix|pagamento efetuado|pagamento de conta|compra no d[eé]bito|transfer[eê]ncia (enviada|recebida)( pelo pix)?)\s+(?=\S)/i, '').replace(/^[\d•*.\-/ ]{8,}/, '').replace(q ? q[0] : '\0', '').trim()).slice(0, 60) || 'Sem nome';
  function tipoMov(d, c, cred, cfg) {
    const tem = x => !!x && d.includes(x);
    if (tem(cfg.eu)) return cred && /servicos/.test(d) ? 'trabalho' : 'propria';
    if (/\b[rc]db\b|cofrinho|caixinha|dinheiro (reservado|retirado|guardado|resgatado)/.test(d) || /investment/.test(c)) return 'guardado';
    if (/same person/.test(c) && !/saque/.test(d)) return 'propria';
    if (tem(cfg.casa)) return 'casa'; if (cfg.fixas.some(([k]) => d.includes(k))) return 'fixa';
    return cred && !/estorno|reembolso/.test(d) ? 'entrada' : 'gasto';
  }
  // Extrato da conta: tudo o que o banco mandou, com sinal. Troca a janela buscada inteira, porque um movimento pendente muda de id quando confirma
  function comMovs(antes, { itens, tx, desde, ate, cfg }) {
    const mapa = {}, cf = { eu: '', casa: '', fixas: [], ...cfg }, novos = new Map();
    for (const it of itens || []) { const b = qualBanco(it); if (b && !it.erro) for (const c of it.contas || []) if (c.tipo !== 'CREDIT') mapa[c.id] = b; }
    for (const t of tx || []) {
      const b = mapa[t.conta], cred = t.tipo === 'CREDIT', d = limpo(t.descricao || ''), c = limpo(t.categoria || ''), v = Math.round(Math.abs(t.valor) * 100) * (cred ? 1 : -1); if (!b || !v || !(t.data >= desde) || t.data > ate) continue;
      if (cred ? d === 'dinheiro reservado' : d === 'dinheiro retirado') continue; // o Mercado Pago repete o movimento visto do lado do cofrinho, com o sinal trocado
      const k = !cred && (/credit card payment/.test(c) || /pagamento (de |da )?(fatura|cartao)/.test(d)) ? 'fatura' : /^rendimento/.test(d) ? 'rend' : tipoMov(d, c, cred, cf);
      novos.set(t.id, { id: t.id, b, data: t.data, v, k: k === 'trabalho' ? 'entrada' : k, nome: { fatura: 'Pagamento de fatura', trabalho: 'Trabalho', propria: 'Entre contas próprias', casa: 'Contas da casa' }[k] || (k === 'fixa' ? cf.fixas.find(([x]) => d.includes(x))[1] : nomeTx(String(t.descricao || ''))) });
    }
    const veio = new Set([...novos.values()].map(x => x.b)); // banco que não mandou nada não apaga o que já havia
    return [...(antes || []).filter(x => !novos.has(x.id) && !(veio.has(x.b) && x.data >= desde)), ...novos.values()].sort((x, y) => y.data.localeCompare(x.data));
  }
  // Anda do saldo de hoje para trás. Rendimento maior do que o saldo renderia num dia é do cofrinho e não passou pela conta
  function trilha(S) {
    const l = [], agora = {}, de = {}, furo = {};
    for (const b of S.banco || []) {
      const ms = (S.movs || []).filter(x => x.b === b.id).sort((x, y) => y.data.localeCompare(x.data)), u = b.saldos.at(-1); if (!u || !ms.length) continue; let s = agora[b.id] = u.v;
      ms.forEach((x, i) => { if (i && ms[i - 1].data !== x.data && s < 0) furo[b.id] ||= x.data; if (x.k === 'rend' && x.v > Math.max(1, s * .0007)) return; l.push(x); s -= x.v; }); de[b.id] = ms.at(-1).data;
    }
    const em = (d, b) => soma(Object.keys(agora).filter(k => !b || k === b), k => agora[k] - soma(l.filter(x => x.b === k && x.data > d), x => x.v));
    return { l: l.sort((x, y) => y.data.localeCompare(x.data)), em, de, furo };
  }
  // O mês na conta. por[k] tem sinal; com o extrato do banco, ini + tudo = fim. Sem ele, usa o que veio do CSV, sem saldo
  function contaMes(S, m, b = '') {
    const t = trilha(S), des = Object.entries(t.de).filter(([k]) => !b || k === b).map(x => x[1]).sort()[0], banco = !!des && m >= des.slice(0, 7), por = {};
    const l = banco ? t.l.filter(x => (!b || x.b === b) && x.data.startsWith(m)) : (b === 'mp' ? [] : S.lanc).filter(x => x.meio === 'pix' && x.tipo !== 'interna' && x.data.startsWith(m)).map(x => ({ id: x.id, data: x.data, nome: x.nome, k: x.tipo || 'gasto', v: x.tipo === 'entrada' ? x.v : -x.v })).sort((x, y) => y.data.localeCompare(x.data));
    for (const x of l) por[x.k] = (por[x.k] || 0) + x.v;
    const p = k => por[k] || 0, entrou = p('entrada') + p('rend'), saiu = -(p('gasto') + p('casa') + p('fixa') + p('fatura'));
    return { l, por, entrou, saiu, saldo: entrou - saiu, ...(banco ? { ini: t.em(m + '-00', b), fim: t.em(m + '-31', b), em: d => t.em(d, b), t } : {}) };
  }
  // Acha o gasto do app que corresponde a cada movimento, para abrir e editar a categoria
  function ligar(l, lanc) {
    const px = lanc.filter(x => x.meio === 'pix'), uso = new Set(), o = {}, dd = (a, b) => Math.abs(new Date(a) - new Date(b)) / 864e5;
    for (const serve of [(x, e) => e.id === 'b' + x.id || e.id === x.id, (x, e) => (e.tipo || 'gasto') === x.k && e.v === -x.v && dd(e.data, x.data) <= 3])
      for (const x of l) { if (o[x.id]) continue; const e = px.filter(e => !uso.has(e.id) && serve(x, e)).sort((p, q) => dd(p.data, x.data) - dd(q.data, x.data))[0]; if (e) { uso.add(e.id); o[x.id] = e; } }
    return o;
  }
  // Devolve só o que é novo: movimento entre contas próprias, investimento e pagamento de fatura ficam de fora
  function doBanco({ itens, tx, S, desde, hoje }) {
    const mapa = {}, cfg = { eu: '', casa: '', fixas: [], ...S.cfg };
    for (const it of itens || []) { const b = qualBanco(it); if (b) for (const c of it.contas || []) mapa[c.id] = c.tipo === 'CREDIT' ? b : 'pix'; }
    const L = [], ign = new Set(S.ign || []);
    for (const t of tx || []) {
      const meio = mapa[t.conta], v = Math.round(Math.abs(t.valor) * 100), id = 'b' + t.id, data = t.data, cred = t.tipo === 'CREDIT'; if (!meio || !v || !(data >= desde) || data > hoje || ign.has(id)) continue;
      const bruto = String(t.descricao || ''), d = limpo(bruto), c = limpo(t.categoria || ''), q = /[\s-]*(?:parcela\s*)?(\d{1,2})\/(\d{1,2})$/i.exec(bruto), pa = t.parcela || (q && +q[2] > 1 ? { n: +q[1], total: +q[2] } : null);
      if (/credit card payment/.test(c) || /pagamento (de |da )?(fatura|cartao)|pagamento recebido/.test(d)) { if (meio === 'pix' && !cred) L.push({ id, data, nome: 'Pagamento de fatura', v, meio, cat: 'outros', tipo: 'fatura' }); continue; }
      const nome = nomeTx(bruto, q), l = { id, data, nome, meio };
      if (meio !== 'pix') { if (pa && pa.n > 1) continue; const n = !cred && pa ? pa.total : 1; L.push({ ...l, v: cred ? -v : n > 1 ? Math.round((pa.totalValor || 0) * 100) || v * n : v, ...(n > 1 ? { n } : {}), ...classificar(nome, S.regras), man: true }); continue; }
      const k = tipoMov(d, c, cred, cfg); if (k === 'propria' || k === 'guardado') continue;
      if (k === 'casa') L.push({ ...l, nome: 'Contas da casa', v: cred ? -v : v, cat: 'outros', tipo: k }); else if (k === 'fixa') L.push({ ...l, nome: cfg.fixas.find(([x]) => d.includes(x))[1], v: cred ? -v : v, cat: 'outros', tipo: k });
      else if (k !== 'gasto') L.push({ ...l, ...(k === 'trabalho' ? { nome: 'Trabalho' } : {}), v, cat: 'outros', tipo: 'entrada' }); else L.push({ ...l, v: cred ? -v : v, ...classificar(nome, S.regras), man: true });
    }
    // o que já está no app (CSV, à mão ou busca anterior) explica um movimento, uma vez cada
    const porP = l => l.n > 1 ? Math.round(l.v / l.n) : l.v, dias = (a, b) => Math.abs(new Date(a) - new Date(b)) / 864e5, pares = [], uL = new Set(), uE = new Set();
    L.forEach((x, i) => S.lanc.forEach((e, j) => { const n = dias(x.data, e.data); if (x.id === e.id) pares.push([-1, i, j]); else if (e.meio === x.meio && (e.tipo === 'entrada') === (x.tipo === 'entrada') && n <= 3 && Math.abs(porP(e) - porP(x)) <= 2) pares.push([n, i, j]); }));
    for (const [, i, j] of pares.sort((a, b) => a[0] - b[0])) if (!uL.has(i) && !uE.has(j)) { uL.add(i); uE.add(j); }
    return L.filter((_, i) => !uL.has(i));
  }

  const eGasto = l => !l.tipo;
  function resumo(lanc, de, ate) {
    const l = lanc.filter(x => eGasto(x) && x.data >= de && x.data <= ate), cat = {}, dias = {};
    for (const x of l) { cat[x.cat] = (cat[x.cat] || 0) + x.v; dias[x.data] = (dias[x.data] || 0) + x.v; }
    return { l, cat, dias, total: soma(l, x => x.v) };
  }

  // ---------- cartão ----------
  const fatDe = l => l.fat || add(l.data.slice(0, 7), 1); // fecha no dia 1º: o que se compra no mês cai na fatura do mês seguinte
  // A mesma compra parcelada em faturas diferentes (o centavo do arredondamento varia)
  // shortcut: duas compras na mesma loja, com igual número de parcelas e valor, contam como uma; separar quando acontecer
  const compra = l => chave(l.nome) + (l.p ? '|' + l.p.split('/')[1] + '|' + Math.round(l.v / 100) : '');
  const PEQ = 3000;
  function cartao(P, lanc, m, hoje, c = 'nubank') {
    if (c === 'todos') { const [a, b] = ['nubank', 'mp'].map(x => cartao(P, lanc, m, hoje, x)), o = { m, semDetalhe: a.semDetalhe || b.semDetalhe }; for (const k of ['l', 'novas', 'peq']) o[k] = a[k].concat(b[k]); for (const k of ['antigas', 'nova', 'assin', 'preso', 'total']) o[k] = a[k] + b[k]; return o; }
    const l = lanc.filter(x => x.meio === c && fatDe(x) === m).map(x => x.n > 1 ? { ...x, v: Math.round(x.v / x.n) } : x);
    const velhas = l.filter(x => x.tipo === 'parcela'), as = l.filter(x => !x.tipo && x.cat === 'assin'), novas = l.filter(x => !x.tipo && x.cat !== 'assin'), parc = novas.filter(x => x.p || x.n > 1);
    const antigas = velhas.length ? soma(velhas, x => x.v) : Math.max(0, parcelas(P, c, m) - soma(l.filter(x => x.n > 1), x => x.v));
    const assin = c === 'nubank' && m > add(hoje.slice(0, 7), 1) ? valor(P, 'assin', m) : soma(as, x => x.v);
    const o = { m, l, novas, antigas, nova: soma(novas, x => x.v), assin, preso: antigas + soma(parc, x => x.v), peq: novas.filter(x => !parc.includes(x) && x.v > 0 && x.v < PEQ) };
    const h = !l.length && c === 'nubank' && (P.hist || {})[m]; o.total = h || antigas + o.nova + assin; o.semDetalhe = !!h;
    return o;
  }
  // Fecha em quanto, se as compras à vista seguirem no mesmo ritmo até o último dia do mês
  function previsao(P, lanc, hoje, c = 'nubank') {
    if (c === 'todos') { const [a, b] = ['nubank', 'mp'].map(x => previsao(P, lanc, hoje, x)); return { ...cartao(P, lanc, a.m, hoje, c), ult: a.ult, falta: a.falta, ritmo: a.ritmo + b.ritmo, prev: a.prev + b.prev }; }
    const mm = hoje.slice(0, 7), f = cartao(P, lanc, add(mm, 1), hoje, c), v = (P.visto || {})[c] || '', ult = f.l.reduce((m, l) => l.data > m ? l.data : m, v.startsWith(mm) ? v : ''), fim = new Date(+mm.slice(0, 4), +mm.slice(5), 0).getDate();
    const dias = ult ? +ult.slice(8) : 0, ritmo = dias ? soma(f.novas.filter(x => !x.p && !(x.n > 1)), x => x.v) / dias : 0;
    return { ...f, ult, falta: fim - dias, ritmo: Math.round(ritmo), prev: f.total + Math.round(ritmo * (dias ? fim - dias : 0)) };
  }
  function mudou(a, b) { // diferença por categoria, de uma fatura para outra
    const o = {}; for (const [f, s] of [[a, -1], [b, 1]]) for (const x of f.l) o[x.cat] = (o[x.cat] || 0) + s * x.v;
    return Object.entries(o).filter(x => x[1]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
  }

  // ---------- projeção ----------
  const valor = (P, k, m) => { let v = k.startsWith('teto.') ? P.tetos[k.slice(5)] || 0 : P.val[k] || 0; for (const a of P.aj) if (a.k === k && (a.so ? a.m === m : a.m <= m)) v = a.v; return v; };
  const paga = (d, m) => m >= d.de && m <= d.ate && dif(d.de, m) % (d.cada || 1) === 0;
  const parcelas = (P, c, m) => soma(P.parc.filter(p => p.cartao === c && m >= p.de && m <= p.ate), p => p.v);
  const faturaDe = (P, c, m) => P.faturas[c + '|' + m] ?? parcelas(P, c, m) + (c === 'nubank' ? valor(P, 'assin', m) : 0);

  function mes(P, m, lanc = [], hoje = P.base, rolado = 0) {
    const atual = hoje.slice(0, 7), g = {}; let algum = 0;
    for (const l of lanc) if (eGasto(l) && l.data > P.base && l.data.startsWith(m) && !(l.n > 1)) { g[l.cat] = (g[l.cat] || 0) + l.v; algum = 1; }
    const linhas = [
      { id: 'renda', nome: 'Salário', v: valor(P, 'renda', m), ed: 1 },
      { id: 'bolsa', nome: 'Bolsa' + (P.par ? ' da ' + P.par : ''), v: valor(P, 'bolsa', m), ed: 1 },
      { id: 'casa', nome: 'Contas da casa', v: -Math.max(valor(P, 'casa', m), g.casa || 0), ed: 1 },
      { id: 'lavinia', nome: (P.par || 'Gastos') + ' na outra cidade', v: -valor(P, 'lavinia', m), ed: 1 },
      { id: 'pos', nome: 'Pós', v: -valor(P, 'pos', m), ed: 1 },
      { id: 'futebol', nome: 'Futebol', v: -valor(P, 'futebol', m), ed: 1 },
      ...P.dividas.filter(d => paga(d, m)).map(d => ({ id: d.id, nome: d.nome, v: -d.v, div: 1 })),
      { id: 'nubank', nome: 'Cartão Nubank', v: -faturaDe(P, 'nubank', m), div: 1 },
      { id: 'mp', nome: 'Cartão Mercado Pago', v: -faturaDe(P, 'mp', m), div: 1 },
      ...Object.keys(P.tetos).map(c => { const t = valor(P, 'teto.' + c, m), x = g[c] || 0; return { id: 'teto.' + c, nome: CATS[c], v: -(m < atual && algum ? x : Math.max(t, x)), teto: t, gasto: x, ed: 1, dia: 1 }; }),
      ...Object.keys(g).filter(c => !(c in P.tetos) && c !== 'assin' && c !== 'casa').map(c => ({ id: 'x.' + c, nome: CATS[c] + ' (sem teto)', v: -g[c], dia: 1 })),
      ...P.avulsos.filter(a => a.m === m).map(a => ({ id: a.id, nome: a.nome, v: -(a.v || 0), av: 1, falta: a.v === null }))
    ];
    if (m === P.ini) { // o que foi gasto entre a data do saldo e o começo do plano
      const x = soma(lanc.filter(l => eGasto(l) && l.data > P.base && l.data < P.ini && !(l.n > 1) && !l.id.includes('|')), l => l.v);
      if (x) linhas.push({ id: 'antes', nome: 'Gastos lançados depois de ' + P.base.slice(8) + '/' + P.base.slice(5, 7), v: -x, dia: 1 });
    }
    if (rolado) linhas.push({ id: 'rolado', nome: 'Faltou no mês anterior', v: -rolado });
    return { m, linhas, sobra: soma(linhas, l => l.v), saidas: -soma(linhas.filter(l => l.v < 0), l => l.v) };
  }
  const guardadoHoje = P => soma(P.caixas, c => c.saldos[c.saldos.length - 1].v);
  // Tudo o que ainda será pago depois do mês m (null = hoje)
  function devido(P, m) {
    const ini = m ? add(m, 1) : P.ini, o = {};
    for (const d of P.dividas) { o[d.id] = 0; for (let x = d.de; x <= d.ate; x = add(x, 1)) if (x >= ini && paga(d, x)) o[d.id] += d.v; }
    for (const c of ['nubank', 'mp']) {
      o[c] = 0;
      for (let x = ini; x <= '2029-12'; x = add(x, 1)) o[c] += P.faturas[c + '|' + x] ?? parcelas(P, c, x);
    }
    return o;
  }
  function projetar(P, lanc, hoje) {
    const pts = [{ m: null, g: guardadoHoje(P), d: soma(Object.values(devido(P, null))) }]; let g = pts[0].g, rolado = 0;
    for (let m = P.ini; m <= P.fim; m = add(m, 1)) {
      const x = mes(P, m, lanc, hoje, rolado); rolado = 0;
      if (x.sobra < 0 && P.rola.includes(m)) { rolado = -x.sobra; x.rolou = rolado; } else g += x.sobra;
      pts.push({ ...x, g, d: soma(Object.values(devido(P, m))) + rolado });
    }
    const i = pts.findIndex(p => p.g >= p.d);
    return { pts, virada: i < 0 ? null : i };
  }
  // Quantos meses o guardado paga se a renda parar depois do ponto i
  function folego(P, pts, i) {
    let g = pts[i].g, m = i ? add(pts[i].m, 1) : P.ini, n = 0;
    for (; n < 60; n++, m = add(m, 1)) { const s = mes(P, m).saidas; if (s <= 0) return 60; if (g < s) return n + Math.max(0, g) / s; g -= s; }
    return n;
  }
  function metas(P, pts, i) {
    let antes = 0;
    return P.metas.map(t => {
      const a = antes; antes += t.espera ? 0 : t.v;
      const q = t.espera ? 0 : Math.max(0, Math.min(t.v, pts[i].g - a)), j = t.espera ? -1 : pts.findIndex(p => p.g >= a + t.v);
      return { ...t, tem: q, quando: j < 0 ? null : pts[j], fim: t.espera ? 0 : Math.max(0, Math.min(t.v, pts[pts.length - 1].g - a)) };
    });
  }
  function simular(P, s) {
    const Q = JSON.parse(JSON.stringify(P));
    s = { ...s, n: +s.n || 1 }; // vem de um <select>, como texto
    if (s.t === 'compra') s.n > 1 ? Q.parc.push({ nome: s.nome || 'Compra simulada', v: Math.round(s.v / s.n), cartao: 'nubank', de: add(s.m, 1), ate: add(s.m, s.n), k: 0, n: s.n }) : Q.avulsos.push({ id: 'sim' + Q.avulsos.length, nome: s.nome || 'Compra simulada', m: s.m, v: s.v });
    if (s.t === 'corte') { const k = 'teto.' + s.cat; for (let m = s.m; m <= P.fim; m = add(m, 1)) Q.aj.push({ k, m, so: true, v: Math.max(0, valor(P, k, m) - s.v) }); }
    if (s.t === 'renda') for (let m = s.m; m <= P.fim; m = add(m, 1)) Q.aj.push({ k: 'renda', m, so: true, v: Math.max(0, valor(P, 'renda', m) + s.v) });
    if (s.t === 'quitar') {
      const d = Q.dividas.find(x => x.id === s.id); let r = 0;
      for (let x = s.m; x <= d.ate; x = add(x, 1)) if (paga(d, x)) r += d.v;
      if (!r) return Q; // já terá acabado nesse mês
      d.ate = add(s.m, -1); Q.avulsos.push({ id: 'quita' + d.id, nome: 'Quitar ' + d.nome, m: s.m, v: Math.round(r * (1 - s.desc / 100)) });
    }
    return Q;
  }
  // ---------- empresa (conta PJ) ----------
  const EMP = { recebido: 'Recebido da Wise', imposto: 'Impostos', inss: 'INSS', mensal: 'Mensalidade da contabilidade', outro: 'Outra despesa', envio: 'Salário para a Nubank', sobra: 'Sobra para a Nubank', ini: 'Já estava na conta' }, CUSTOS = ['imposto', 'inss', 'mensal', 'outro'];
  const entraEmp = x => x.k === 'recebido' || x.k === 'ini', recente = (a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id);
  const ultimoEmp = (l, k) => l.filter(x => x.k === k).sort(recente)[0]?.v || 0;
  function empresa(lista, ano, ate = ano + '-12-31') {
    const l = lista.filter(x => x.data.startsWith(ano) && x.data <= ate).sort(recente), por = {}, meses = {};
    for (const x of l) { por[x.k] = (por[x.k] || 0) + x.v; if (CUSTOS.includes(x.k)) { const m = meses[x.data.slice(0, 7)] ??= { custo: 0 }; m[x.k] = (m[x.k] || 0) + x.v; m.custo += x.v; } }
    return { l, por, meses, recebido: por.recebido || 0, custo: soma(CUSTOS, k => por[k] || 0) };
  }
  // As três contas de todo mês: o que já foi pago ou, se falta, o último valor lançado
  const empresaMes = (l, m) => ({ saldo: soma(l, x => entraEmp(x) ? x.v : -x.v), contas: ['mensal', 'inss', 'imposto'].map(k => ({ k, pago: soma(l.filter(x => x.k === k && x.data.startsWith(m)), x => x.v), v: ultimoEmp(l, k) })) });
  // ---------- para o jogo do Depois da Queda: só sim/não e datas, nunca valores ----------
  const VENC = { nubank: 8, mp: 4 }; // dia em que cada fatura vence
  function jogo(S, hoje) {
    const { P } = S, mm = hoje.slice(0, 7), ant = add(mm, -1), o = { lanc: [], dias: {}, meses: {}, estouro: {}, saude70: {}, metasMes: {}, conferido: {}, faturas: {} };
    const G = S.lanc.filter(l => eGasto(l) && l.data >= P.ini + '-01' && l.data <= hoje && !['casa', 'assin'].includes(l.cat)), rev = new Set(G.filter(l => l.rev).map(l => l.data));
    o.lanc = [...new Set(G.map(l => l.data))].filter(d => !rev.has(d)).sort(); // dia com gasto e tudo já com categoria
    for (const c of P.caixas) for (const s of c.saldos) if (s.data >= P.ini + '-01' && new Date(s.data + 'T12:00').getDay() === 0) o.conferido[s.data] = true;
    for (const m of [ant, mm]) {
      if (m < P.ini) continue;
      for (const c in VENC) { const d = S.pagos[m + c]; if (typeof d === 'string' && d <= m + '-0' + VENC[c]) o.faturas['k-' + c + '|' + m] = d; }
      const cs = Object.keys(P.tetos), t = Object.fromEntries(cs.map(c => [c, valor(P, 'teto.' + c, m)])), lim = soma(Object.values(t)), g = resumo(G, m + '-01', m + '-31'); if (!lim) continue;
      const n = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(); let acum = 0;
      for (let d = 1; d <= n; d++) { const s = m + '-' + String(d).padStart(2, '0'); if (s >= hoje) break; const v = g.dias[s] || 0; o.dias[s] = v <= Math.max(0, (lim - acum) / (n - d + 1)); acum += v; }
      o.estouro[m] = Object.keys(g.cat).some(c => g.cat[c] > (t[c] || 0));
      if (m !== ant || !g.l.length) continue;
      o.meses[m] = g.total <= lim && !o.estouro[m]; o.saude70[m] = g.total > 0 && soma(Object.keys(g.cat), c => Math.max(0, g.cat[c] - (t[c] || 0))) <= g.total / 10; // até 10% acima do teto
      // reserva no ritmo: só se os saldos foram atualizados até o dia 10 do mês seguinte
      const pl = projetar(planoOriginal(S), [], hoje).pts.find(x => x.m === m); if (pl && hoje.slice(8) <= '10' && P.caixas.every(c => c.saldos.at(-1).data >= mm + '-01')) o.metasMes[m] = guardadoHoje(P) >= pl.g - 100;
    }
    return o;
  }
  return { EMP, CUSTOS, entraEmp, ultimoEmp, empresa, empresaMes, VENC, jogo, CATS, CATPAD, FIXAS, usar, salvarCat, tirarCat, lojas, moverLojas, planoOriginal, voltarPlano, mescla, igual, hoje, doBanco, qualBanco, comSaldos, naConta, add, dif, dia, soma, limpo, chave, apelido, classificar, reais, importar, juntar, eGasto, resumo, comMovs, trilha, contaMes, ligar, valor, paga, parcelas, faturaDe, mes, guardadoHoje, devido, projetar, folego, metas, simular, fatDe, compra, PEQ, cartao, previsao, mudou };
})();
if (typeof module !== 'undefined') module.exports = Conta;
