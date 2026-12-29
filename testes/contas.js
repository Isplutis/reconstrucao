// node testes/contas.js: as contas puras, com dados inventados
const A = require('assert'), C = require('../js/conta.js'), novo = require('./exemplo.js'), H = '2027-01-20', cl = x => JSON.parse(JSON.stringify(x));
const S = novo(), fim = s => C.projetar(s.P, s.lanc, H).pts.map(p => p.g), f0 = fim(S), tot = s => C.soma(s.lanc, l => l.v);
A.equal(C.reais('1.234,56'), 123456); A.equal(C.reais('x'), null); A.equal(C.cartao(S.P, S.lanc, '2027-01', H).total, 52400); A.equal(C.cartao(S.P, S.lanc, '2027-01', H, 'todos').total, 57400);
// categorias: excluir não some com gasto nem muda o plano; mover ensina a regra
C.tirarCat(S, 'padaria', 'mercado'); C.usar(S.cats, S.troca); A.deepEqual(fim(S), f0); A.equal(tot(S), tot(novo())); A.equal(C.classificar('Padaria Nova', S.regras).cat, 'mercado'); A.throws(() => C.tirarCat(S, 'outros', 'mercado'));
C.moverLojas(S, [C.chave('Loja Misteriosa')], 'lazer'); A.equal(C.lojas(S.lanc, null).length, 0); A.equal(C.classificar('Loja Misteriosa', S.regras).cat, 'lazer');
S.P.val.renda = 1; S.P.aj.push({ k: 'casa', m: '2027-02', so: false, v: 9 }); C.voltarPlano(S); A.deepEqual(C.projetar(S.P, novo().lanc, H).pts[12].g, f0[12]); C.usar(C.CATPAD);
// dois aparelhos
const b = novo(), l = cl(b), r = cl(b); l.lanc[0].quem = 'eu'; l.P.limPeq = 1; r.lanc[1].pq = 'imp'; r.lanc.splice(2, 1); r.lanc.push({ id: 'z', v: 1 }); r.P.limPeq = 2;
const m = C.mescla(b, l, r, false); A.equal(m.lanc.find(x => x.id === '1').quem, 'eu'); A.equal(m.lanc.find(x => x.id === '2').pq, 'imp'); A.ok(!m.lanc.some(x => x.id === '3') && m.lanc.some(x => x.id === 'z')); A.equal(m.P.limPeq, 2); A.ok(C.igual(C.mescla(b, r, l, true), m)); A.ok(C.igual(C.mescla(b, b, r), r));
// banco: só entra o que é gasto e ainda não está no app
const itens = [{ banco: 'MeuPluggy', contas: [{ id: 'nc', tipo: 'BANK', nome: 'Nu Pagamentos S.A.' }, { id: 'nk', tipo: 'CREDIT', nome: 'croma' }] }, { banco: 'MeuPluggy', contas: [{ id: 'mc', tipo: 'BANK', nome: 'Mercado Pago (Conta)' }, { id: 'mk', tipo: 'CREDIT', nome: 'Mercado Pago' }] }];
const t = (id, conta, data, descricao, valor, tipo = 'DEBIT', categoria = '', e = {}) => ({ id, conta, data, descricao, valor, tipo, categoria, ...e });
const tx = [t('a', 'nk', '2027-01-09', 'Supermercado Teste', 123.45), t('b', 'nk', '2027-01-10', 'Supermercado Teste', 123.45), t('c', 'nk', '2027-01-11', 'Geladeira 1/10', 200), t('d', 'nk', '2027-01-11', 'Antiga 3/10', 50), t('e', 'nk', '2027-01-12', 'Pagamento recebido', -900, 'CREDIT'), t('f', 'nk', '2027-01-12', 'Loja X', -30, 'CREDIT'),
  t('g', 'nc', '2027-01-13', 'Pagamento de fatura', -900), t('h', 'nc', '2027-01-13', 'Transferência enviada|Bia Testadora', -500), t('i', 'nc', '2027-01-13', 'Transferência enviada|Ana Testadora', -70), t('j', 'mc', '2027-01-14', 'Dinheiro reservado', -99, 'DEBIT', 'Same person transfer'), t('k', 'mc', '2027-01-15', 'Pix enviado 123.456.789-00 Fulano Teste', -25),
  t('l', 'nc', '2027-01-15', 'Transferência recebida|Beltrano', 80, 'CREDIT'), t('m', 'nc', '2027-01-16', 'Escola Ficticia', -100), t('n', 'nk', '2027-01-25', 'Futura', 10), t('o', 'nk', '2026-12-20', 'Velha', 10), t('p', 'zz', '2027-01-10', 'Outro banco', 10), t('q', 'nk', '2027-01-17', 'Apagada', 10), t('r', 'nk', '2027-01-18', 'Sofá', 100, 'DEBIT', '', { parcela: { n: 1, total: 3, totalValor: 299.99 } })];
const e = novo(); e.ign = ['bq']; const n = C.doBanco({ itens, tx, S: e, desde: '2026-12-26', hoje: H }), por = i => n.find(x => x.id === 'b' + i);
A.deepEqual(n.map(x => x.id).sort(), ['bb', 'bc', 'bf', 'bg', 'bh', 'bk', 'bl', 'bm', 'br']); A.equal(por('c').v, 200000); A.equal(por('c').n, 10); A.equal(por('c').nome, 'Geladeira'); A.equal(por('f').v, -3000); A.equal(por('h').tipo, 'casa'); A.equal(por('k').nome, 'Fulano Teste'); A.equal(por('l').tipo, 'entrada'); A.equal(por('m').nome, 'Escola'); A.equal(por('r').v, 29999); A.equal(por('b').cat, 'mercado');
e.lanc.push(...n); A.equal(C.doBanco({ itens, tx, S: e, desde: '2026-12-26', hoje: H }).length, 0); // buscar de novo não repete
// jogo do Depois da Queda: janeiro inventado, visto em 3 de fevereiro
{ const s = novo(), g = (id, d, cat, v, x = {}) => ({ id, data: '2027-01-' + d, nome: id, v, cat, meio: 'pix', ...x }); s.lanc = [g('a', '04', 'mercado', 20000), g('b', '05', 'outros', 100, { rev: true }), g('c', '06', 'assin', 999999), g('d', '10', 'comer', 1000, { pq: 'imp' })];
  s.P.caixas[0].saldos.push({ data: '2027-01-31', v: 1 }); s.pagos = { '2027-01nubank': '2027-01-08', '2027-01mp': '2027-01-05', '2027-02nubank': 1 };
  let j = C.jogo(s, '2027-02-03'); A.deepEqual(j.lanc, ['2027-01-04', '2027-01-10']); A.deepEqual(j.faturas, { 'k-nubank|2027-01': '2027-01-08' }); A.deepEqual(j.conferido, { '2027-01-31': true });
  A.equal(j.dias['2027-01-04'], false); A.equal(j.dias['2027-01-05'], true); A.equal(Object.keys(j.dias).length, 33); A.equal(j.estouro['2027-01'], false); A.equal(j.meses['2027-01'], true); A.equal(j.saude70['2027-01'], true); A.equal(j.metasMes['2027-01'], undefined);
  s.lanc.push(g('e', '12', 'comer', 90000)); s.P.caixas[0].saldos.push({ data: '2027-02-02', v: 1e9 }); j = C.jogo(s, '2027-02-03'); A.equal(j.estouro['2027-01'], true); A.equal(j.meses['2027-01'], false); A.equal(j.saude70['2027-01'], false); A.equal(j.metasMes['2027-01'], true);
  s.P.caixas[0].saldos.at(-1).v = 1; A.equal(C.jogo(s, '2027-02-03').metasMes['2027-01'], false); A.ok(!/\d{4,}(?!-)/.test(JSON.stringify(C.jogo(s, '2027-02-03')).replace(/20\d\d-\d\d(-\d\d)?/g, ''))); }
{ const x = (id, v, e = {}) => ({ id, data: '2027-01-05', v, meio: 'pix', ...e }), r = C.movimento([x('1', 1000, { tipo: 'entrada' }), x('2', 300), x('3', 200, { tipo: 'fatura' }), x('4', -50), x('5', 9, { tipo: 'interna' }), x('6', 7, { meio: 'nubank' })], '2027-01'); A.deepEqual([r.entrou, r.saiu, r.saldo, r.por.gasto, r.por.fatura], [1000, 450, 550, 250, 200]); }
{ // banco e CSV trazem o mesmo movimento com ids diferentes: conta uma vez só, nas duas ordens
  const u = n => 'aaaaaaa' + n + '-0000-4000-8000-000000000000', itens = [{ banco: 'Nubank', contas: [{ id: 'nc', nome: 'Conta', tipo: 'BANK' }] }], t = (n, dia, descricao, valor) => ({ id: u(n), conta: 'nc', data: '2027-01-' + dia, descricao, valor, tipo: valor < 0 ? 'DEBIT' : 'CREDIT', categoria: '' });
  const tx = [t(1, '05', 'Transferência recebida|Fulano Teste', 500), t(2, '08', 'Pagamento de fatura', -900), t(3, '09', 'Transferência enviada|Bia Testadora', -300), t(4, '10', 'Compra no débito|Feira Teste', -45)], s = novo(); s.lanc = [];
  const busca = (lanc, x) => C.doBanco({ itens, tx: x, S: { ...s, lanc }, desde: '2026-12-26', hoje: '2027-01-20' }), b = busca([], tx);
  const csv = C.importar('Data,Valor,Identificador,Descrição\n05/01/2027,500.00,u1,Transferência recebida pelo Pix - Fulano Teste - x\n08/01/2027,-900.00,u2,Pagamento de fatura\n09/01/2027,-300.00,u3,Transferência enviada pelo Pix - Bia Testadora - x\n10/01/2027,-45.00,u4,Compra no débito - Feira Teste\n', 'NU.csv', s.cfg, {}).lanc;
  const j = C.juntar(b, csv); A.deepEqual([b.length, j.lanc.length, j.casou], [4, 4, 4]); A.equal(busca(csv, tx).length, 0); A.equal(busca(j.lanc, tx).length, 0); A.equal(C.juntar(j.lanc, csv).lanc.length, 4);
  A.equal(busca(csv, [t(9, '10', 'Transferência recebida|Fulano Teste', 45)]).length, 1); // entrada não se confunde com gasto de igual valor
  A.equal(C.juntar([], [csv[0], { ...csv[0], id: 'b1234567-1' }]).lanc.length, 2); } // duas entradas iguais no mesmo CSV são duas

console.log('contas: tudo certo');
