# python3 testes/telas.py: abre o app de verdade no Chrome, com Google Drive, banco e dados inventados.
import json, subprocess, http.server, threading, os, sys, functools
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://localhost:{srv.server_port}/'
DADOS=open(sys.argv[1]).read() if len(sys.argv)>1 else subprocess.check_output(['node','testes/exemplo.js'],text=True)
SENHA='Teste#12345'; drive={'arq':None,'puts':0,'res':None}; erros=[]; visto=[]
def ok(n,c,x=''): print(('  ok  ' if c else ' FALHA ')+n,'' if c else str(x)[:300]); c or erros.append(n)
GSI="window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>o.callback({access_token:'tk',expires_in:3600,scope:o.scope})})}}}"
TX=[{'id':'a','conta':'nk','data':'2027-01-15','descricao':'Supermercado Teste','valor':77.7,'tipo':'DEBIT','categoria':''},{'id':'b','conta':'nk','data':'2027-01-08','descricao':'Supermercado Teste','valor':123.45,'tipo':'DEBIT','categoria':''}]
def rota(r):
    q=r.request; u=q.url
    if u.startswith(U): return r.continue_()
    visto.append((u,q.post_data or ''))
    if 'gsi/client' in u: return r.fulfill(body=GSI,content_type='text/javascript')
    cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
    if q.method=='OPTIONS': return r.fulfill(status=204,headers=cors)
    if 'googleapis.com/upload' in u:
        t=q.post_data; corpo=t if q.method=='PATCH' else t.split('\r\n\r\n')[2].split('\r\n--')[0]
        if '/files/r?' in u or 'reconstrucao-resumo.json' in t: drive['res']=corpo
        else: drive['puts']+=1; drive['arq']=corpo
        return r.fulfill(json={'id':'f'},headers=cors)
    if 'alt=media' in u: return r.fulfill(body=drive['arq'],content_type='application/json',headers=cors)
    if 'drive/v3/files' in u and 'resumo' in u: return r.fulfill(json={'files':[{'id':'r'}] if drive['res'] else []},headers=cors)
    if '/files/r' in u and q.method=='DELETE': drive['res']=None; return r.fulfill(status=204,headers=cors)
    if 'drive/v3/files' in u: return r.fulfill(json={'files':[{'id':'f'}] if drive['arq'] else []},headers=cors)
    if '/pluggy/contas' in u: return r.fulfill(json={'itens':[{'banco':'MeuPluggy','status':'UPDATED','atualizadoEm':'2027-01-20T05:00:00Z','contas':[{'id':'nk','tipo':'CREDIT','nome':'croma'}]}]},headers=cors)
    if '/pluggy/transacoes' in u: return r.fulfill(json={'transacoes':TX},headers=cors)
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'))
    def aparelho(w=412,h=880):
        c=b.new_context(viewport={'width':w,'height':h}); c.route('**/*',rota); pg=c.new_page(); pg.clock.set_fixed_time('2027-01-20T12:00:00Z'); pg.on('pageerror',lambda e:erros.append(str(e))); pg.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and erros.append(m.text)); pg.goto(U); pg.wait_for_selector('.porta'); return c,pg
    tx=lambda g,s: g.inner_text(s).replace('\xa0',' ')
    grav=lambda g: g.evaluate('fila')
    def espera(g,js): # wait_for_function usa eval, que a política de segurança da página bloqueia
        for _ in range(100):
            if g.evaluate('()=>!!('+js+')'): return
            g.wait_for_timeout(80)
        raise SystemExit('demorou: '+js+' '+str(g.evaluate('()=>[NUVEM.estado,NUVEM.msg,BANCO.msg]'))+str(erros))
    c1,g=aparelho()
    g.screenshot(path='/tmp/r-porta.png'); ok('menu escondido antes da senha',not g.is_visible('nav'))
    g.fill('#p-d','{"x":1}'); g.click('[data-f=colar] button'); ok('recusa dados errados','Faltam partes' in tx(g,'#ef'))
    g.fill('#p-d',DADOS); g.click('[data-f=colar] button'); g.wait_for_selector('#p-b'); g.fill('#p-a','fraca'); g.fill('#p-b','fraca'); g.click('.bt'); ok('recusa senha fraca','10 caracteres' in tx(g,'#ef'))
    g.fill('#p-a',SENHA); g.fill('#p-b',SENHA); g.click('.bt'); g.wait_for_selector('#p-rec'); rec=tx(g,'#p-rec'); g.screenshot(path='/tmp/r-rec.png'); ok('chave de recuperação',len(rec)==39); g.click('.porta .bt'); ok('exige guardar','Guarde a chave' in tx(g,'#ef')); g.check('#p-ok'); g.click('.porta .bt'); g.wait_for_selector('#rconta')
    ok('abre no resumo','deve' in tx(g,'#h1') or 'fatura' in tx(g,'#h1'),tx(g,'#h1')); g.screenshot(path='/tmp/r-resumo0.png')
    cru=g.evaluate("bdLe('cofre').then(JSON.stringify)"); nomes=[l['nome'] for l in json.loads(DADOS)['lanc'][:5]]; ok('gravado cifrado',not any(n in cru for n in nomes if len(n)>4) and 'renda' not in cru)
    # todas as abas
    for a in 'resumo conta diagnostico gastos horizonte dividas guardado simular categorias dados cartao'.split():
        g.evaluate("a=>location.hash=a",a); g.wait_for_timeout(250); ok('aba '+a,len(tx(g,'#h1'))>5 and g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    g.reload(); g.wait_for_selector('#fat'); ok('mesmo dia: não pede senha de novo',True)
    # descrição: grava ao sair do campo, aparece na lista, vale na busca e segue nas parcelas
    g.evaluate("location.hash='cartao'"); g.wait_for_timeout(200); g.evaluate("(U.cc='nubank',U.fat='2027-01',pCartao())"); g.locator('#comp [data-a=editar]').first.click(); g.fill('#g-desc','Presente <b>da</b> tia'); g.click('#dlg .bt'); g.wait_for_timeout(300); ok('aparece na lista, sem virar código','Presente <b>da</b> tia' in g.inner_text('#comp')); ok('sem o quadro De quem',g.locator('#marca,#quem').count()==0); g.screenshot(path='/tmp/r-desc.png',full_page=True)
    ok('marca antiga de impulso não quebra a lista',g.evaluate("(S.lanc.forEach(l=>l.pq='imp'),pCartao(),$$x=document.querySelectorAll('#comp li').length)".replace('$$x=',''))>0)
    ok('busca pela descrição',g.evaluate("(U.busca='tia',(n=>(U.busca='',n))(filtra(S.lanc).length))")>=1); g.evaluate('(U.cc="todos",U.fat="")'); grav(g)
    # cor da categoria: a mesma na lista, na rosca e na gaveta; a escolhida fica gravada e uma cor inválida não entra na tela
    g.evaluate("location.hash='categorias'"); g.wait_for_selector('.gt[data-v=mercado]'); g.click('.gt[data-v=mercado]'); g.wait_for_selector('[data-gv=cor]'); g.evaluate("(t=>{t.value='#123456';t.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('[data-gv=cor]'))"); g.wait_for_timeout(300); g.screenshot(path='/tmp/r-gav.png'); ok('gaveta mostra a cor nova','rgb(18, 52, 86)' in g.get_attribute('.gt[data-v=mercado] .pt','style') or '#123456' in g.get_attribute('.gt[data-v=mercado] .pt','style')); g.fill('#gv-nome','Feira'); g.press('#gv-nome','Tab'); g.wait_for_timeout(200); ok('mudar o nome não apaga a cor',g.evaluate("corDe('mercado')")=='#123456')
    g.evaluate("location.hash='cartao'"); g.wait_for_timeout(300); g.evaluate("(U.cc='nubank',U.fat='2027-01',pCartao())"); g.wait_for_timeout(300); g.screenshot(path='/tmp/r-cor0.png',full_page=True); ok('lista e rosca com a mesma cor',g.locator('#comp .cc[style*="#123456"]').count()>=1 and g.locator('#ccat circle[stroke="#123456"]').count()==1)
    g.click('[data-a=pp][data-v=p]'); ok('filtro parcelas',g.locator('#comp h3').all_inner_texts()==['Parcelas']); g.locator('#ccat').screenshot(path='/tmp/r-filtro.png'); g.click('[data-a=pp][data-v=c]'); ok('filtro sem parcela',g.locator('#comp h3').all_inner_texts()==['Compras']); g.click('[data-a=pp][data-v=""]'); ok('filtro tudo',g.locator('#comp h3').count()==2)
    g.evaluate("(S.lanc.push({id:'te',data:'2027-01-05',nome:'Trabalho',v:500000,meio:'pix',tipo:'entrada',cat:'outros'},{id:'tf',data:'2027-01-08',nome:'Pagamento de fatura',v:90000,meio:'pix',tipo:'fatura',cat:'outros'},{id:'tg',data:'2027-01-09',nome:'Feira',v:4500,meio:'pix',cat:'mercado'}),U.cm='2027-01',location.hash='conta')"); g.wait_for_timeout(1200); g.screenshot(path='/tmp/r-conta.png',full_page=True); ok('conta mostra entradas e saídas',g.locator('#movl li').count()>=3); m1=g.evaluate("(m=>[m.entrou,m.saiu])(C.movimento(S.lanc,HOJE.slice(0,7)))"); g.evaluate("(document.querySelector('#toast').hidden=true,U.cc='nubank',location.hash='resumo')"); g.wait_for_timeout(1200); ok('resumo bate com a conta e soma os dois cartões',[int(g.get_attribute(f'[data-nk={k}]','data-n')) for k in ('re','rs')]==m1 and int(g.get_attribute('[data-nk=rf]','data-n'))==g.evaluate("C.cartao(S.P,S.lanc,aberta(),HOJE,'todos').total") and g.evaluate('U.cc')=='nubank'); g.screenshot(path='/tmp/r-resumo.png',full_page=True); g.set_viewport_size({'width':1200,'height':800}); g.wait_for_timeout(900); g.screenshot(path='/tmp/r-resumo-pc.png',full_page=True); g.set_viewport_size({'width':412,'height':880}); g.evaluate("(S.lanc=S.lanc.filter(l=>!['te','tf','tg'].includes(l.id)),location.hash='cartao')"); g.wait_for_timeout(300)
    ok('cor inválida é ignorada',g.evaluate("(c=>{const a=c.cor;c.cor='red;x';const r=corDe('mercado');c.cor=a;return r})(S.cats.find(c=>c.id==='mercado'))")=='#7fb37a'); g.evaluate("(()=>{const c=S.cats.find(c=>c.id==='mercado');delete c.cor;c.nome='Mercado';C.usar(S.cats,S.troca);U.gv='';U.cc='todos';U.fat='';grava()})()"); grav(g)
    # fechar a gaveta: pelo botão e tocando nela, mesmo com loja marcada
    g.evaluate("location.hash='categorias'"); g.wait_for_selector('.gt[data-v=mercado]'); g.click('.gt[data-v=mercado]'); g.click('.fg'); ok('botão fecha a gaveta',g.locator('.gb').count()==0); g.click('.gt[data-v=mercado]'); g.locator('.ljs button').first.click(); ok('loja marcada',g.locator('.ljs [aria-pressed=true]').count()==1 and g.locator('.mv').count()==1); g.click('.gt[data-v=mercado]'); ok('tocar fecha e desmarca',g.locator('.gb').count()==0 and g.evaluate('U.gs.size')==0)
    # ligação com o Depois da Queda
    g.evaluate("location.hash='dados'"); g.wait_for_selector('[data-a=eloliga]'); g.click('[data-a=eloliga]'); g.wait_for_timeout(1500); res=g.evaluate("(async()=>{const e=await bdLe('resumo');return JSON.stringify([e,await decifra(e,await importaChave(deB64(S.elo))),codigoElo()])})()"); env,claro,cod=json.loads(res); ok('resumo cifrado com chave própria','fatura' not in json.dumps(env) and claro['fatura']['total']==g.evaluate("C.cartao(S.P,S.lanc,aberta(),HOJE,'todos').total") and cod.startswith('REC-') and len(claro['med'])==6 and claro['caixas'] and claro['lanc'] and 'dias' in claro['jogo'])
    # sincronizar
    g.evaluate("location.hash='dados'"); g.wait_for_selector('[data-a=ligar]'); g.click('[data-a=ligar]'); espera(g,"NUVEM.estado==='ok'"); g.wait_for_timeout(200); espera(g,"lsLe('reconstrucao.resumo')"); ok('resumo no Drive, cifrado',drive['res'] and 'fatura' not in drive['res']); open('/tmp/elo.json','w').write(json.dumps({'cod':cod,'env':drive['res']})); ok('subiu ao Drive',drive['arq'] and not any(n in drive['arq'] for n in nomes if len(n)>4)); g.screenshot(path='/tmp/r-dados.png',full_page=True)
    c2,h=aparelho(1200,800); h.click('[data-a=doDrive]'); h.wait_for_selector('#p-s'); h.fill('#p-s','Errada#12345'); h.click('.bt'); espera(h,"document.querySelector('#ef').textContent"); ok('senha errada','incorreta' in tx(h,'#ef')); h.fill('#p-s',SENHA); h.click('.bt'); h.wait_for_selector('#rconta'); ok('segundo aparelho com os mesmos dados',g.evaluate('C.igual(S,S)') and h.evaluate('S.lanc.length')==g.evaluate('S.lanc.length'))
    # os dois mexem ao mesmo tempo
    espera(h,"NUVEM.estado==='ok'"); i0,i1=[l['id'] for l in json.loads(DADOS)['lanc'][:2]]
    g.evaluate("i=>muda(()=>S.lanc.find(l=>l.id===i).quem='lav')",i0); h.evaluate("i=>muda(()=>S.lanc.find(l=>l.id===i).pq='imp')",i1)
    for x in (g,h,g,h): x.evaluate('sincronizar()'); espera(x,"NUVEM.estado==='ok'")
    q="([a,b])=>[S.lanc.find(l=>l.id===a).quem,S.lanc.find(l=>l.id===b).pq]"; ok('as duas mudanças ficam nos dois',g.evaluate(q,[i0,i1])==['lav','imp']==h.evaluate(q,[i0,i1])); n=drive['puts']; g.evaluate('sincronizar()'); g.wait_for_timeout(200); ok('sem novidade, não envia',drive['puts']==n)
    # banco
    g.evaluate("location.hash='dados'"); g.wait_for_timeout(200); n0=g.evaluate('S.lanc.length'); g.click('[data-a=buscar]'); g.fill('#sv-u','https://banco.teste'); g.fill('#sv-k','chave-de-teste-123'); g.click('#dlg .bt'); espera(g,"BANCO.ocupado===false&&S.bancoEm"); novos=g.evaluate('S.lanc.length')-n0
    esperado=1 if len(sys.argv)<2 else 2; ok(f'banco: entraram {novos}',novos==esperado); g.click('[data-a=buscar]'); g.wait_for_timeout(400); ok('buscar de novo não repete',g.evaluate('S.lanc.length')-n0==novos); g.evaluate('grava()'); grav(g); ok('chave do servidor não vai para o Drive','chave-de-teste' not in drive['arq'] and 'chave-de-teste' not in g.evaluate("bdLe('servidor').then(JSON.stringify)"))
    # trocar senha e recuperar
    g.clock.set_fixed_time('2027-01-20T12:05:00Z'); g.click('[data-a=novasenha]'); g.fill('#n-a',SENHA); g.fill('#n-b','Outra#98765'); g.click('#dlg .bt'); espera(g,"!document.querySelector('#dlg').open"); g.evaluate('sincronizar()'); espera(g,"NUVEM.estado==='ok'"); h.evaluate('sincronizar()'); h.wait_for_timeout(500); h.evaluate("location.hash='dados'"); h.wait_for_timeout(200); h.click('[data-a=trancar]'); h.wait_for_selector('#p-s'); h.fill('#p-s','Outra#98765'); h.click('.bt'); h.wait_for_selector('nav',state='visible'); ok('senha nova vale no outro aparelho',True)
    g.click('[data-a=trancar]'); g.wait_for_selector('#p-s'); g.click('[data-a=esqueci]'); g.fill('#p-r',rec.lower()); g.fill('#p-a','Terceira#111'); g.click('.bt'); g.wait_for_selector('nav',state='visible'); ok('entra com a chave de recuperação',g.evaluate('S.lanc.length')>0)
    # Google expirado avisa; outro cofre não é atropelado
    espera(g,"NUVEM.estado==='ok'"); g.evaluate("localStorage.removeItem('sync.token')"); g.evaluate('sincronizar()'); g.wait_for_selector('#aviso',state='visible'); g.click('#aviso'); espera(g,"NUVEM.estado==='ok'"); ok('reconecta pelo aviso',not g.is_visible('#aviso'))
    c3,k=aparelho(); k.fill('#p-d',DADOS); k.click('[data-f=colar] button'); k.fill('#p-a',SENHA); k.fill('#p-b',SENHA); k.click('.bt'); k.check('#p-ok'); k.click('.porta .bt'); k.wait_for_selector('#rconta'); n=drive['puts']; k.evaluate("location.hash='dados'"); k.wait_for_selector('[data-a=ligar]'); k.click('[data-a=ligar]'); espera(k,"NUVEM.estado==='outro'"); k.wait_for_timeout(200); ok('outro cofre no Drive: pergunta antes',drive['puts']==n and k.is_visible('[data-a=usardrive]'))
    # + Gasto vindo do Depois da Queda
    g.evaluate("localStorage.setItem('reconstrucao.novo',JSON.stringify({v:5550,nome:'Loja <i>x</i>',cat:'mercado',sub:'super',data:HOJE}))"); g.goto(U+'#novo'); g.wait_for_selector('#g-v'); ok('gasto já vem preenchido',g.input_value('#g-v')=='55,50' and g.input_value('#g-nome')=='Loja <i>x</i>' and g.evaluate("G.cat+'/'+G.sub")=='mercado/super' and g.evaluate("localStorage.getItem('reconstrucao.novo')") is None); ok('abre direto no gasto',g.evaluate('location.hash')=='#gastos'); g.click('[data-a=fechar]')
    g.evaluate("gasto()"); g.fill('#g-v','10'); g.fill('#g-nome','Feira'); g.click('[data-a=gnova][data-c=cat]'); g.fill('#g-nova','Pets <x>'); g.press('#g-nova','Enter'); ok('cria categoria no gasto, sem salvar o gasto',g.evaluate("[$('#dlg').open,S.cats.find(c=>c.id==G.cat).nome]")==[True,'Pets x'] and g.input_value('#g-nome')=='Feira'); g.click('[data-a=gnova][data-c=sub]'); g.fill('#g-nova','Ração'); g.click('[data-a=gcria]'); ok('cria subcategoria no gasto',g.evaluate("S.cats.find(c=>c.id==G.cat).subs.find(s=>s.id==G.sub).nome")=='Ração'); cor=lambda q:g.evaluate("q=>getComputedStyle($(q)).borderColor",q); q='#g-cats [data-v=mercado]'; antes=cor(q); g.hover(q); g.wait_for_timeout(300); ok('passar o mouse mostra a cor da categoria',cor(q)!=antes,(antes,cor(q))); g.screenshot(path='/tmp/r-nova.png'); n=g.evaluate('S.cats.length'); g.click('[data-a=gnova][data-c=cat]'); g.fill('#g-nova','pets x'); g.click('#dlg button[value=ok]'); ok('repetida não duplica e o gasto salva com ela',g.evaluate('S.cats.length')==n and g.evaluate("(()=>{const l=S.lanc.at(-1);return S.cats.find(c=>c.id==l.cat).nome+'/'+l.nome})()")=='Pets x/Feira')
    g.evaluate("location.hash='dados'"); g.wait_for_selector('[data-a=elofim]'); g.click('[data-a=elofim]'); g.click('#dlg .bt'); g.wait_for_timeout(500); ok('desligar apaga o resumo',drive['res'] is None and g.evaluate("bdLe('resumo')") is None)
    # sem internet
    k.evaluate('navigator.serviceWorker.ready'); k.wait_for_timeout(600); k.evaluate('fila'); c3.unroute_all(); srv.shutdown(); srv.server_close(); k.goto(U); k.wait_for_selector('nav',state='visible',timeout=15000); ok('abre sem internet',True)
    b.close()
print('erros:',erros or 'nenhum'); sys.exit(bool(erros))
