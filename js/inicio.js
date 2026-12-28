// Partida: retoma a sessão do dia ou mostra a porta. Fica por último, com todas as peças carregadas.
const VERSAO = '1.4.2';
(async () => { try { if (await retomar()) entrar(); else await porta(); } catch (e) { console.error(e); tela('Não consegui abrir os dados.', 'Este navegador bloqueou o armazenamento. Saia da janela anônima ou libere os dados do site.', ''); } })();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
