// Cofre: o estado inteiro é cifrado (AES-256-GCM) antes de ir para o IndexedDB, para o Drive ou para um arquivo.
// A chave de dados é aleatória e fica embrulhada por duas chaves derivadas (PBKDF2): a da senha e a de recuperação.
const COFRE = { chave: null, crua: null, cfg: null, em: '' }, ITER = 600000;
const te = new TextEncoder(), td = new TextDecoder();
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), sorte = n => crypto.getRandomValues(new Uint8Array(n));

function bd(fn, modo = 'readonly') {
  return new Promise((ok, ruim) => {
    const q = indexedDB.open('reconstrucao', 1); q.onupgradeneeded = () => q.result.createObjectStore('c'); q.onerror = () => ruim(q.error);
    q.onsuccess = () => { const tx = q.result.transaction('c', modo), r = fn(tx.objectStore('c')); tx.oncomplete = () => { q.result.close(); ok(r?.result); }; tx.onerror = tx.onabort = () => { q.result.close(); ruim(tx.error); }; };
  });
}
const bdLe = k => bd(s => s.get(k)), bdPoe = (k, v) => bd(s => s.put(v, k), 'readwrite'), bdTira = k => bd(s => s.delete(k), 'readwrite');

async function selar(chave, u) { const iv = sorte(12); return { iv: b64(iv), ct: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, u))) }; }
const romper = async (chave, e) => new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(e.iv) }, chave, deB64(e.ct)));
const cifra = (x, chave = COFRE.chave) => selar(chave, te.encode(typeof x === 'string' ? x : JSON.stringify(x)));
const decifra = async (e, chave = COFRE.chave) => JSON.parse(td.decode(await romper(chave, e)));
const importaChave = crua => crypto.subtle.importKey('raw', crua, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function daSenha(senha, sal, iter) {
  const base = await crypto.subtle.importKey('raw', te.encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: deB64(sal), iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function embrulho(segredo, crua) { const sal = b64(sorte(16)); return { sal, iter: ITER, ...await selar(await daSenha(segredo, sal, ITER), crua) }; }
const senhaBoa = s => s.length >= 10 && /\p{L}/u.test(s) && /\d/.test(s) && /[^\p{L}\d\s]/u.test(s);
const REGRA_SENHA = 'Pelo menos 10 caracteres, com letra, número e símbolo.';
// chave de recuperação: 160 bits, sem as letras que se confundem com números
const ALF = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', novaRec = () => Array.from(sorte(32), b => ALF[b & 31]).join('').match(/.{4}/g).join('-');
const limpaRec = s => s.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');

async function criarCofre(senha, rec, estado) {
  const crua = sorte(32); COFRE.crua = crua; COFRE.chave = await importaChave(crua);
  COFRE.cfg = { v: 1, id: b64(sorte(12)), em: new Date().toISOString(), senha: await embrulho(senha, crua), rec: await embrulho(limpaRec(rec), crua) };
  S = estado; await guardarCofre(); await lembrar();
}
async function abrirCofre(env, segredo, comRec) {
  const w = comRec ? env.cfg.rec : env.cfg.senha; let crua;
  try { crua = await romper(await daSenha(comRec ? limpaRec(segredo) : segredo, w.sal, w.iter), w); } catch { throw new Error(comRec ? 'Chave de recuperação incorreta.' : 'Senha incorreta.'); }
  const chave = await importaChave(crua), x = await decifra(env.dados, chave); Object.assign(COFRE, { crua, chave, cfg: env.cfg, em: env.em }); S = x; await lembrar();
}
async function trocarSenha(nova) { COFRE.cfg = { ...COFRE.cfg, em: new Date().toISOString(), senha: await embrulho(nova, COFRE.crua) }; await guardarCofre(); }

const envelope = async () => ({ app: 'reconstrucao', v: 1, cfg: COFRE.cfg, em: COFRE.em, dados: await cifra(S) });
let fila = Promise.resolve(); const canal = 'BroadcastChannel' in self ? new BroadcastChannel('reconstrucao') : null;
// Uma gravação por vez, na ordem em que as mudanças aconteceram. em: hora da última mudança da pessoa
function guardarCofre({ em = new Date().toISOString(), nuvem = true } = {}) {
  COFRE.em = em; const { chave, cfg } = COFRE, texto = JSON.stringify(S);
  const p = fila.then(async () => { await bdPoe('cofre', { app: 'reconstrucao', v: 1, cfg, em, dados: await cifra(texto, chave) }); canal?.postMessage(em); });
  fila = p.catch(e => { console.error(e); toast('Não consegui gravar neste aparelho. Libere espaço e tente de novo.'); }); if (nuvem) agendarNuvem(); publicaResumo(); return p;
}
// outra aba gravou: esta relê, para não gravar por cima com dados velhos
if (canal) canal.onmessage = async () => { const c = await bdLe('cofre'); if (!c || !COFRE.chave || c.em === COFRE.em) return; if (c.cfg.id !== COFRE.cfg.id) return location.reload(); S = await decifra(c.dados); COFRE.em = c.em; COFRE.cfg = c.cfg; desfaz = null; C.usar(S.cats, S.troca); tudo(); };

// ---------- aberto até a meia-noite: a chave fica embrulhada por outra que o navegador não deixa exportar ----------
// shortcut: quem pegar o aparelho desbloqueado no mesmo dia abre o app; "Trancar agora" encerra na hora
async function lembrar() { try { const k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await bdPoe('sessao', { k, e: await selar(k, COFRE.crua), dia: C.hoje(), id: COFRE.cfg.id }); } catch { /* pede a senha na próxima vez */ } }
async function retomar() {
  const [s, env] = await Promise.all([bdLe('sessao'), bdLe('cofre')]); if (!s || !env || s.dia !== C.hoje() || s.id !== env.cfg.id) return false;
  try { const crua = await romper(s.k, s.e), chave = await importaChave(crua); S = await decifra(env.dados, chave); Object.assign(COFRE, { crua, chave, cfg: env.cfg, em: env.em }); return true; } catch { return false; }
}
async function trancar() { await fila; await bdTira('sessao'); location.reload(); }
document.addEventListener('visibilitychange', async () => { if (!document.hidden && S && (await bdLe('sessao'))?.dia !== C.hoje()) trancar(); });

function baixar(nome, texto) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'application/octet-stream' })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
function pCofre() {
  $('#cofre').innerHTML = `<div class="cab"><h2>Segurança</h2></div><p class="mut">Tudo é cifrado neste aparelho e no Drive. Depois da senha, o app fica aberto até a meia-noite.</p><div class="acoes"><button class="bt2" data-a="trancar">Trancar agora</button><button class="bt2" data-a="novasenha">Trocar senha</button><button class="bt2" data-a="copia">Baixar cópia cifrada</button></div><small>Versão ${VERSAO}</small>`;
}
