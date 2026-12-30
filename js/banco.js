// Banco: busca no servidor do Pluggy (o mesmo do Depois da Queda) e lança sozinho; a pessoa só revisa.
const BANCO = { ocupado: false, msg: '' }, ESPERA = 6 * 36e5; // o Pluggy atualiza uma vez por dia
// Endereço e chave ficam só neste aparelho. Se o Depois da Queda já os tem neste navegador, usa os mesmos.
async function servidor() {
  const meu = await bdLe('servidor'); if (meu) return decifra(meu).catch(() => null);
  try {
    if (!(await indexedDB.databases()).some(d => d.name === 'organizador')) return null; // abrir um banco que não existe criaria um vazio e estragaria o outro app
    return await new Promise(ok => { const q = indexedDB.open('organizador'); q.onerror = () => ok(null); q.onsuccess = () => { const d = q.result; if (!d.objectStoreNames.contains('meta')) { d.close(); return ok(null); } const r = d.transaction('meta').objectStore('meta').get('onlineCfg'); r.onsuccess = () => { d.close(); ok(r.result?.url && r.result?.segredo ? { url: r.result.url, segredo: r.result.segredo } : null); }; r.onerror = () => { d.close(); ok(null); }; }; });
  } catch { return null; }
}
async function pede(s, rota, corpo) {
  const r = await fetch(s.url + rota, { method: 'POST', headers: { 'X-Chave': s.segredo, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), j = await r.json().catch(() => ({}));
  if (!r.ok || j.erro) throw new Error(j.erro || 'O servidor do banco respondeu ' + r.status + '.'); return j;
}
async function buscar(toque) {
  if (BANCO.ocupado || !S || (!toque && S.movs && Date.now() - (S.bancoEm || 0) < ESPERA)) return; const s = await servidor();
  if (!s) { BANCO.msg = 'O endereço do servidor do banco ainda não está neste aparelho.'; if (toque) AC.servidor(); return; }
  if (!navigator.onLine) { BANCO.msg = 'Sem internet.'; return pintaDados(); }
  BANCO.ocupado = true; BANCO.msg = ''; pintaDados();
  try {
    const antes = C.dia(HOJE, -45), pri = C.dia(S.P.base, 1), desde = pri > antes ? pri : antes, { itens = [] } = await pede(s, '/pluggy/contas', {});
    const pega = async (de, cred) => { const contas = itens.flatMap(i => (i.contas || []).filter(c => (c.tipo === 'CREDIT') === cred).map(c => c.id)); return contas.length ? (await pede(s, '/pluggy/transacoes', { desde: de, contas })).transacoes || [] : []; };
    // extrato da conta: seis meses na primeira vez; depois, 45 dias antes da última busca
    const deC = S.movs?.length ? C.dia(C.hoje(new Date(S.bancoEm || 0)), -45) : C.dia(HOJE, -183), tb = await pega(deC, false), tx = [...await pega(C.dia(desde, -1), true), ...tb], novos = C.doBanco({ itens, tx, S, desde, hoje: HOJE }), visto = { ...S.P.visto }, ruins = [];
    for (const i of itens) {
      const k = C.qualBanco(i); if (!k) continue;
      if (i.erro || (i.status && !['UPDATED', 'UPDATING'].includes(i.status))) { ruins.push({ mp: 'Mercado Pago', nubank: 'Nubank' }[k]); continue; }
      const d = new Date(i.atualizadoEm || NaN); if (!isNaN(d)) { const x = C.hoje(d); if (x > (visto[k] || '')) visto[k] = x > HOJE ? HOJE : x; }
    }
    const poe = () => { S.bancoEm = Date.now(); S.P.visto = visto; S.banco = C.comSaldos(S.banco, itens, HOJE); S.movs = C.comMovs(S.movs, { itens, tx: tb, desde: deC, ate: HOJE, cfg: S.cfg }); novos.forEach(x => x.n > 1 ? comGasto(S, x) : S.lanc.push(x)); }, n = novos.filter(l => !l.tipo).length;
    n ? muda(poe, `${n === 1 ? '1 gasto novo' : n + ' gastos novos'} do banco.`) : (poe(), grava(), tudo());
    BANCO.msg = ruins.length ? `${ruins.join(' e ')}: o banco pede nova autorização em meu.pluggy.ai.` : n ? '' : 'Nenhum gasto novo no banco.';
  } catch (e) { BANCO.msg = e.name === 'TypeError' ? 'O servidor do banco não respondeu.' : e.message; }
  BANCO.ocupado = false; pintaDados(); if (toque && BANCO.msg) toast(BANCO.msg);
}
const pintaDados = () => { if (S && U.aba === 'dados') pDados(); };
const AC_BANCO = {
  buscar: () => buscar(true),
  servidor() { janela('Servidor do banco', '<p class="mut">São o endereço e a chave que o Depois da Queda usa em Ajustes, Notificações. Ficam cifrados, só neste aparelho.</p>' + campo('sv-u', 'Endereço', '', 'url', 'livre') + campo('sv-k', 'Chave do app', '', 'password', 'livre'), () => { const url = $('#sv-u').value.trim().replace(/\/+$/, ''), segredo = $('#sv-k').value.trim(); if (!/^https:\/\/[^/]+/.test(url)) return erro('O endereço começa com https://'); if (segredo.length < 12) return erro('A chave tem pelo menos 12 caracteres.'); (async () => { await bdPoe('servidor', await cifra({ url, segredo })); buscar(true); })(); }); }
};
