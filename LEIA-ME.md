# Reconstrução

App pessoal de finanças: cartão, diagnóstico, gastos, plano do ano, dívidas e metas. Abre no navegador, funciona sem internet e pode ser instalado.

**Este repositório tem só o código.** Nenhum dado fica aqui: tudo é cifrado (AES-256-GCM) no aparelho antes de ser gravado ou enviado ao Google Drive da própria pessoa.

## Como o código se divide
- `js/conta.js`: contas puras (dinheiro em centavos, mês `AAAA-MM`), importação, projeção, junção de dois aparelhos, leitura do banco.
- `js/cofre.js`: senha, chave de recuperação, gravação cifrada. `js/nuvem.js`: Google Drive. `js/banco.js`: servidor do Pluggy.
- `js/base.js`, `cartao.js`, `diag.js`, `cats.js`, `empresa.js`, `app.js`: telas. `js/entrada.js`: porta. `js/inicio.js`: partida e versão.

Sem etapa de montagem e sem bibliotecas: o que está na pasta é o que roda.

## Testes (dados inventados)
```
node testes/contas.js
python3 testes/telas.py
```

## Nova versão
Mude `VERSAO` em `js/inicio.js` e `CACHE` em `sw.js`.
