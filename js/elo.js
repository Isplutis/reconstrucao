// Ligação com o Depois da Queda: um resumo pequeno, cifrado com chave própria. Quem lê o resumo não abre o cofre nem muda nada aqui.
const RESUMO = 'reconstrucao-resumo.json'; let tRes = null, ultRes = '';
function contasAVencer(dias = 45) {
  const o = [], ate = C.dia(HOJE, dias), mm = HOJE.slice(0, 7);
  for (const m of [mm, C.add(mm, 1)]) { const fim = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
    const l = [...S.P.contas.filter(c => !c.ate || m <= c.ate).map(c => ({ id: 'c' + c.nome, nome: c.nome, v: c.v, dia: c.dia })), { id: 'nubank', nome: 'Fatura Nubank', v: fatura(m, 'nubank').total, dia: C.VENC.nubank }, { id: 'mp', nome: 'Fatura Mercado Pago', v: fatura(m, 'mp').total, dia: C.VENC.mp }];
    for (const c of l) { if (!c.dia || !(c.v > 0) || S.pagos[m + c.id]) continue; const data = m + '-' + String(Math.min(c.dia, fim)).padStart(2, '0'); if (data >= HOJE && data <= ate) o.push({ nome: c.nome, v: c.v, data }); } }
  return o.sort((a, b) => a.data.localeCompare(b.data));
}
function montaResumo() {
  const cc = U.cc; U.cc = 'todos';
  try {
    const ab = aberta(), f = fatura(ab), pv = C.previsao(S.P, S.lanc, HOJE, 'todos'), r = proj(), mm = HOJE.slice(0, 7), dv = C.devido(S.P, null), p = r.pts.find(x => x.m && x.m >= mm) || r.pts.at(-1), g = C.resumo(S.lanc, mm + '-01', mm + '-31'), no = mm >= S.P.ini;
    return { v: 1, dia: HOJE, mes: mm, gasto: g.total, revisar: filaRev().length,
      tetos: no ? Object.keys(S.P.tetos).map(c => ({ nome: C.CATS[c], gasto: g.cat[c] || 0, teto: C.valor(S.P, 'teto.' + c, mm) })).filter(t => t.teto || t.gasto).sort((a, b) => b.gasto / (b.teto || 1) - a.gasto / (a.teto || 1)) : [],
      fatura: { mes: ab, total: f.total, prev: pv.prev, cartoes: [['nubank', 'Nubank'], ['mp', 'Mercado Pago']].map(([c, nome]) => ({ nome, total: fatura(ab, c).total, limite: S.P.limites?.[c] ? Math.round(dv[c] / S.P.limites[c] * 100) : null })) },
      plano: { mes: p.m, sobra: p.sobra }, guardado: C.guardadoHoje(S.P), divida: C.soma(Object.values(dv)), virada: r.virada ? r.pts[r.virada].m : null, vence: contasAVencer(), caixas: S.P.caixas.map(c => ({ id: c.id, nome: c.nome, banco: c.banco, v: c.saldos.at(-1).v })), jogo: C.jogo(S, HOJE),
      lanc: S.lanc.filter(l => C.eGasto(l) && l.data >= C.dia(HOJE, -180)).map(l => [l.data, l.nome, l.desc || '', l.v, C.CATS[l.cat] || '']), med: medidores().map(({ nome, txt, e }) => ({ nome, txt, e })) };
  } finally { U.cc = cc; }
}
// refaz o resumo depois das mudanças e só grava se ele ficou diferente
function publicaResumo() {
  if (!S?.elo) return; clearTimeout(tRes);
  tRes = setTimeout(async () => { try { if (!S?.elo) return; const t = JSON.stringify(montaResumo()); if (t === ultRes) return; const em = new Date().toISOString(); await bdPoe('resumo', { app: 'reconstrucao-resumo', v: 1, em, ...await selar(await importaChave(deB64(S.elo)), te.encode(t)) }); ultRes = t; agendarNuvem(); } catch (e) { console.error(e); } }, 800);
}
async function sobeResumo(t) {
  if (!S.elo) return; const env = await bdLe('resumo'); if (!env || env.em === lsLe('reconstrucao.resumo')) return;
  await sobeNuvem(t, await achaNuvem(t, RESUMO), env, RESUMO); lsPoe('reconstrucao.resumo', env.em);
}
const codigoElo = () => 'REC-' + S.elo.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function pElo() {
  $('#elo').innerHTML = `<div class="cab"><h2>Depois da Queda</h2><small>${S.elo ? 'ligado' : 'desligado'}</small></div><p class="mut">${S.elo ? 'A aba Finanças de lá mostra um resumo daqui. Para ligar, cole o código uma vez.' : 'Mostra um resumo daqui na aba Finanças do Depois da Queda. O resumo vai cifrado pelo seu Google Drive.'}</p>${S.elo ? '<div class="acoes"><button class="bt2" data-a="elocod">Copiar código</button><button class="lk" data-a="elofim">Desligar</button></div>' : '<div class="acoes"><button class="bt2" data-a="eloliga">Ligar</button></div>'}`;
}
const AC_ELO = {
  eloliga() { S.elo = b64(sorte(32)); ultRes = ''; grava(); pElo(); AC.elocod(); },
  async elocod() { const c = codigoElo(); try { await navigator.clipboard.writeText(c); toast('Código copiado. No Depois da Queda, abra Finanças e cole.'); } catch { janela('Código de ligação', `<p>Copie e cole no Depois da Queda, em Finanças. Quem tiver este código e acesso ao seu Drive lê o resumo.</p><p class="rec">${c}</p>`, null); } },
  elofim() { janela('Desligar do Depois da Queda', '<p>O resumo é apagado e o código atual deixa de valer.</p>', () => { muda(() => { delete S.elo; }); desfaz = null; ultRes = ''; lsPoe('reconstrucao.resumo', null); (async () => { await bdTira('resumo'); const t = token(); if (NUVEM.ligada && t) { const id = await achaNuvem(t, RESUMO); if (id) await api(t, `drive/v3/files/${id}`, { method: 'DELETE' }); } })().catch(e => toast(e.message)); }); $('#dlg .bt').textContent = 'Desligar'; }
};
