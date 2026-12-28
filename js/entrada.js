// Primeira abertura, senha e recuperação. Enquanto o cofre está fechado, só isto aparece.
const E = { dados: null, rec: '', env: null };
const tela = (tit, sub, html) => { document.body.classList.add('fora'); $('#tela').innerHTML = `<div class="porta"><p class="marca">Reconstrução</p><h1>${tit}</h1><p class="mut">${sub}</p>${html}<p class="ef" id="ef" role="alert"></p></div>`; $('#tela input:not([type=checkbox])')?.focus(); };
const senhaCampo = (id, l, auto) => `<label class="c">${l}<input id="${id}" type="password" autocomplete="${auto}"></label>`;
const formu = (id, corpo, bt) => `<form data-f="${id}">${corpo}<button class="bt">${bt}</button></form>`;
function entrar() { document.body.classList.remove('fora'); C.usar(S.cats, S.troca); location.hash === '#novo' ? pedidoNovo() : abrir(location.hash.slice(1)); publicaResumo(); iniciarNuvem(); buscar(false); }
// o + Gasto do Depois da Queda abre aqui, já no formulário
function pedidoNovo() { history.replaceState(null, '', '#gastos'); abrir('gastos'); gasto(null, lePedido()); }
// valor, loja e categoria que o Depois da Queda deixou neste navegador; é de outro app, então confere tudo
function lePedido() {
  let x; try { x = JSON.parse(lsLe('reconstrucao.novo') || 'null'); } catch { /* ignora */ } lsPoe('reconstrucao.novo', null); if (!x || typeof x !== 'object') return;
  const o = { nome: String(x.nome || '').slice(0, 60) }; if (Number.isInteger(x.v) && x.v > 0 && x.v < 1e9) o.v = x.v; if (/^20\d\d-\d\d-\d\d$/.test(x.data) && x.data <= HOJE) o.data = x.data;
  const c = S.cats.find(c => c.id === x.cat); if (c) { o.cat = c.id; o.toque = 1; if (c.subs.some(s => s.id === x.sub)) o.sub = x.sub; } return o;
}
async function porta() {
  E.env = await bdLe('cofre');
  if (E.env) return tela('Digite sua senha.', 'O app fica aberto até a meia-noite.', formu('abrir', senhaCampo('p-s', 'Senha', 'current-password'), 'Abrir') + '<button class="lk" data-a="esqueci">Esqueci a senha</button>');
  tela('Traga seus dados.', 'Eles são cifrados aqui antes de gravar. Nada vai para o GitHub.', `<section><h2>Primeiro aparelho</h2><p class="mut">No protótipo, abra Dados, toque em "Copiar meus dados" e cole abaixo.</p>${formu('colar', '<textarea id="p-d" rows="4" aria-label="Dados copiados" spellcheck="false"></textarea>', 'Continuar')}<button class="lk" data-a="arquivo">Usar uma cópia em arquivo</button></section><section><h2>Já uso em outro aparelho</h2><p class="mut">Entre no Google e use a mesma senha.</p><button class="bt2" data-a="doDrive">Trazer do Google Drive</button></section>`);
}
async function recebe(texto) {
  let x; try { x = JSON.parse(texto); } catch { throw new Error('Isso não parece ser a cópia dos dados. Copie de novo e cole inteiro.'); }
  if (x?.cfg?.id && x.dados?.ct) { if (await bdLe('cofre')) throw new Error('Já existe um cofre neste aparelho.'); await bdPoe('cofre', { app: 'reconstrucao', v: 1, cfg: x.cfg, em: x.em, dados: x.dados }); return porta(); }
  if (x?.v !== 3 || !x.P?.val || !Array.isArray(x.lanc) || !Array.isArray(x.cats) || !x.regras) throw new Error('Faltam partes nesses dados. Copie de novo no protótipo.');
  x.cats.forEach(c => { c.id = String(c.id).replace(/[^\w-]/g, ''); c.nome = nomeCat(String(c.nome)); c.subs.forEach(s => { s.id = String(s.id).replace(/[^\w-]/g, ''); s.nome = nomeCat(String(s.nome)); }); }); if (x.P.par) x.P.par = nomeCat(String(x.P.par));
  x.troca ??= {}; x.pagos ??= {}; x.orig ??= clone(x.P); E.dados = x; pedeSenha();
}
const pedeSenha = () => tela('Crie sua senha.', `${REGRA_SENHA} Ela não pode ser recuperada pelo app.`, formu('criar', senhaCampo('p-a', 'Senha', 'new-password') + senhaCampo('p-b', 'Repita a senha', 'new-password'), 'Continuar'));
const mostraRec = (tit, id) => tela(tit, 'É a única forma de entrar se você esquecer a senha. Guarde fora deste aparelho.', `<p class="rec" id="p-rec">${E.rec}</p><div class="acoes"><button class="bt2" data-a="copiarec">Copiar</button><button class="bt2" data-a="baixarec">Baixar</button></div>${formu(id, '<label class="op"><input class="ck" type="checkbox" id="p-ok">Guardei a chave</label>', 'Abrir o app')}`);
const FORMS = {
  async abrir() { await abrirCofre(await bdLe('cofre'), $('#p-s').value); entrar(); },
  async colar() { await recebe($('#p-d').value.trim()); },
  async criar() { const a = $('#p-a').value; if (!senhaBoa(a)) throw new Error(REGRA_SENHA); if (a !== $('#p-b').value) throw new Error('As duas senhas estão diferentes.'); E.senha = a; E.rec = novaRec(); mostraRec('Guarde esta chave de recuperação.', 'pronto'); },
  async pronto() { if (!$('#p-ok').checked) throw new Error('Guarde a chave e marque a caixa para continuar.'); await criarCofre(E.senha, E.rec, E.dados); E.senha = E.rec = ''; E.dados = null; entrar(); toast('Pronto. Agora ligue o Google Drive em Dados para usar no celular.'); },
  async recuperar() { const n = $('#p-a').value; if (!senhaBoa(n)) throw new Error(REGRA_SENHA); await abrirCofre(await bdLe('cofre'), $('#p-r').value, true); await trocarSenha(n); entrar(); toast('Senha nova criada.'); }
};
document.addEventListener('submit', async e => { const f = e.target.dataset.f; if (!f) return; e.preventDefault(); const b = $('button', e.target) || e.target.querySelector('button'); if (b.disabled) return; b.disabled = true; $('#ef').textContent = ''; try { await FORMS[f](); } catch (x) { const m = $('#ef'); if (m) m.textContent = x.message; } b.disabled = false; });
const AC_ENTRADA = {
  esqueci: () => tela('Entrar com a chave de recuperação.', 'Você cria uma senha nova em seguida.', formu('recuperar', '<label class="c">Chave de recuperação<input id="p-r" autocomplete="off" spellcheck="false"></label>' + senhaCampo('p-a', 'Senha nova', 'new-password'), 'Criar senha nova') + '<button class="lk" data-a="voltaporta">Voltar</button>'),
  voltaporta: () => porta(), copiarec: async () => { try { await navigator.clipboard.writeText(E.rec); toast('Chave copiada. Cole num lugar seguro.'); } catch { toast('Não consegui copiar. Anote ou baixe.'); } },
  baixarec: () => baixar('reconstrucao-chave-de-recuperacao.txt', `Reconstrução: chave de recuperação\r\n\r\n${E.rec}\r\n\r\nQuem tiver esta chave e uma cópia dos dados consegue abri-los. Guarde fora do celular.\r\n`),
  arquivo() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { await recebe(await i.files[0].text()); } catch (e) { $('#ef').textContent = e.message; } }; i.click(); },
  async doDrive() { try { $('#ef').textContent = 'Procurando no Drive…'; const nu = await baixaNuvem(token() || await pedeToken()); if (!nu) throw new Error('Não achei dados do Reconstrução neste Google Drive. Ligue a sincronização primeiro no outro aparelho.'); await bdPoe('cofre', nu.env); lsPoe('reconstrucao.drive', '1'); porta(); } catch (e) { $('#ef').textContent = e.message; } },
  trancar: () => trancar(), async copia() { baixar(`reconstrucao-copia-${HOJE}.json`, JSON.stringify(await envelope())); toast('Cópia cifrada baixada. Ela abre com a sua senha.'); },
  novasenha() { janela('Trocar senha', campo('n-a', 'Senha atual', '', 'password', 'livre') + campo('n-b', 'Senha nova', '', 'password', 'livre') + `<small>${REGRA_SENHA}</small>`, () => { const a = $('#n-a').value, b = $('#n-b').value; if (!senhaBoa(b)) return erro(REGRA_SENHA); (async () => { try { const w = COFRE.cfg.senha; await romper(await daSenha(a, w.sal, w.iter), w); } catch { return erro('A senha atual está incorreta.'); } await trocarSenha(b); dlg.close(); toast('Senha trocada.'); })(); return false; }); }
};
