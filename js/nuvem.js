// Google Drive: um arquivo cifrado na pasta oculta do app. O Drive nunca vê os dados em claro.
// O login é o mesmo do Depois da Queda (mesmo endereço, mesmo cliente do Google): entrar em um serve para os dois.
const CLIENTE = '910016391965-7obnvg7qcv9ch7735ki8ccs9373v0nom.apps.googleusercontent.com', ESCOPO = 'https://www.googleapis.com/auth/drive.appdata', ARQUIVO = 'reconstrucao.json';
const NUVEM = { ligada: false, estado: '', msg: '' }, lsLe = k => { try { return localStorage.getItem(k); } catch { return null; } }, lsPoe = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
class SemAcesso extends Error { }
const token = () => { try { const t = JSON.parse(lsLe('sync.token')); return t && t.expira > Date.now() + 6e4 ? t.valor : null; } catch { return null; } };
const carregaGoogle = () => window.google?.accounts?.oauth2 ? Promise.resolve() : new Promise((ok, ruim) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => ruim(new Error('Não consegui carregar o login do Google.')); document.head.append(s); });
async function pedeToken() { // precisa nascer de um toque: o navegador bloqueia a janela sem isso
  await carregaGoogle();
  return new Promise((ok, ruim) => google.accounts.oauth2.initTokenClient({ client_id: CLIENTE, scope: ESCOPO, include_granted_scopes: true, error_callback: () => ruim(new Error('O login do Google não foi concluído.')),
    callback: r => { if (r.error) return ruim(new Error(r.error_description || r.error)); lsPoe('sync.token', JSON.stringify({ valor: r.access_token, expira: Date.now() + (+r.expires_in || 3600) * 1000, escopos: r.scope || '' })); ok(r.access_token); } }).requestAccessToken({ prompt: '' }));
}
async function api(t, url, o = {}) { const r = await fetch('https://www.googleapis.com/' + url, { ...o, headers: { Authorization: 'Bearer ' + t, ...o.headers } }); if (r.status === 401 || r.status === 403) throw new SemAcesso('O acesso ao Google expirou.'); if (!r.ok) throw new Error('O Google Drive respondeu ' + r.status + '.'); return r; }
const achaNuvem = async (t, nome) => (await (await api(t, `drive/v3/files?spaces=appDataFolder&orderBy=modifiedTime desc&fields=files(id)&q=${encodeURIComponent(`name='${nome}'`)}`)).json()).files?.[0]?.id;
async function baixaNuvem(t) {
  const id = await achaNuvem(t, ARQUIVO); if (!id) return null;
  const env = await (await api(t, `drive/v3/files/${id}?alt=media`)).json(); if (!env?.cfg?.id || !env.dados?.ct) throw new Error('O arquivo no Drive não é deste app.'); return { id, env };
}
async function sobeNuvem(t, id, env, nome = ARQUIVO) {
  const corpo = JSON.stringify(env); if (id) return api(t, `upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: corpo });
  const b = 'rec' + Date.now(); return api(t, 'upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: nome, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${corpo}\r\n--${b}--` });
}
const diz = (estado, msg = '') => { NUVEM.estado = estado; NUVEM.msg = msg; const a = $('#aviso'); a.hidden = !NUVEM.ligada || !['reconectar', 'erro', 'outro'].includes(estado); a.textContent = estado === 'reconectar' ? 'Sincronização parada. Toque para reconectar ao Google.' : 'Sincronização com problema. Toque para ver.'; if (S && U.aba === 'dados') pNuvem(); };

let rodando = null, timer = null;
const agendarNuvem = (ms = 6000) => { if (!NUVEM.ligada) return; clearTimeout(timer); timer = setTimeout(() => sincronizar(), ms); };
// trocar: só com o pedido da pessoa, põe este cofre no lugar do que está no Drive
function sincronizar({ toque = false, trocar = false } = {}) {
  return rodando ??= (async () => {
    clearTimeout(timer); timer = null;
    try {
      if (!S || !NUVEM.ligada) return; if (!navigator.onLine) return diz('offline', 'Sem internet. Sincronizo quando voltar.');
      const t = token() || (toque ? await pedeToken() : null); if (!t) return diz('reconectar', 'Entre de novo no Google.');
      diz('indo', 'Sincronizando…'); const nu = await baixaNuvem(t);
      if (nu && nu.env.cfg.id !== COFRE.cfg.id && !trocar) return diz('outro', 'No Drive há outro cofre, criado em outro aparelho.');
      let subir = !nu || trocar;
      if (nu && !trocar) {
        const guardada = await bdLe('base'), base = guardada ? await decifra(guardada).catch(() => null) : null, r = await decifra(nu.env.dados), novo = C.mescla(base, S, r, COFRE.em >= nu.env.em) , cfgNova = nu.env.cfg.em > COFRE.cfg.em;
        subir = !C.igual(novo, r) || COFRE.cfg.em > nu.env.cfg.em;
        if (cfgNova) COFRE.cfg = nu.env.cfg;
        if (cfgNova || !C.igual(novo, S)) { S = novo; desfaz = null; C.usar(S.cats, S.troca); guardarCofre({ em: COFRE.em > nu.env.em ? COFRE.em : nu.env.em, nuvem: false }); if (!dlg.open) tudo(); }
      }
      const foto = JSON.stringify(S); // o que mudar durante o envio entra na próxima vez
      if (subir) await sobeNuvem(t, nu?.id, await envelope()); await bdPoe('base', await cifra(foto)); await sobeResumo(t);
      lsPoe('reconstrucao.sinc', new Date().toISOString()); diz('ok', '');
    } catch (e) { if (e instanceof SemAcesso) { lsPoe('sync.token', null); diz('reconectar', e.message); } else diz(navigator.onLine ? 'erro' : 'offline', e.message); }
  })().finally(() => rodando = null);
}
function iniciarNuvem() {
  NUVEM.ligada = lsLe('reconstrucao.drive') === '1'; if (!NUVEM.ligada) return; carregaGoogle().catch(() => { }); sincronizar();
  if (NUVEM.ouvindo) return; NUVEM.ouvindo = true;
  addEventListener('online', () => sincronizar()); document.addEventListener('visibilitychange', () => { if (!document.hidden) agendarNuvem(300); else if (timer) sincronizar(); }); setInterval(() => document.hidden || sincronizar(), 3e5);
}
function pNuvem() {
  const u = lsLe('reconstrucao.sinc'), n = NUVEM, bt = (a, t, c = 'bt2') => `<button class="${c}" data-a="${a}">${t}</button>`;
  $('#nuvem').innerHTML = `<div class="cab"><h2>PC e celular</h2><small>${n.ligada ? n.estado === 'ok' ? 'em dia' : '' : 'desligado'}</small></div><p class="mut">${n.ligada ? esc(n.msg) || (u ? `Última sincronização: ${new Date(u).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}.` : '') : 'Ligue para usar os mesmos dados no computador e no celular, pelo seu Google Drive.'}</p><div class="acoes">${!n.ligada ? bt('ligar', 'Conectar ao Google Drive', 'bt') : n.estado === 'outro' ? bt('usardrive', 'Usar os dados do Drive', 'bt') + bt('usarmeu', 'Usar os deste aparelho') : bt('sinc', n.estado === 'reconectar' ? 'Reconectar' : 'Sincronizar agora')}${n.ligada ? '<button class="lk" data-a="desligar">Desligar</button>' : ''}</div>`;
}
const AC_NUVEM = {
  async ligar() { try { if (!token()) await pedeToken(); lsPoe('reconstrucao.drive', '1'); iniciarNuvem(); await rodando; if (NUVEM.estado === 'ok') toast('Sincronizado com o Google Drive.'); } catch (e) { toast(e.message); } pNuvem(); },
  sinc: () => sincronizar({ toque: true }), aviso: () => NUVEM.estado === 'reconectar' ? sincronizar({ toque: true }) : location.hash = 'dados',
  desligar() { lsPoe('reconstrucao.drive', null); NUVEM.ligada = false; diz(''); pNuvem(); },
  usarmeu() { janela('Usar os dados deste aparelho', '<p>O que está no Drive será trocado pelos dados daqui. Isso não tem volta.</p>', () => { sincronizar({ toque: true, trocar: true }); }); $('#dlg .bt').textContent = 'Trocar o que está no Drive'; },
  usardrive() { janela('Usar os dados do Drive', '<p>Os dados deste aparelho serão trocados pelos do Drive. Antes, baixe uma cópia cifrada se quiser guardar os daqui.</p>', () => { (async () => { const nu = await baixaNuvem(token() || await pedeToken()); await fila; await bdPoe('cofre', nu.env); await bdTira('base'); await bdTira('sessao'); location.reload(); })().catch(e => toast(e.message)); }); $('#dlg .bt').textContent = 'Trocar os deste aparelho'; }
};
