# CLAUDE.md — Boletim Maker

Instruções para o Claude neste projeto. Detalhes técnicos: `README.md`.
Histórico: `CHANGELOG.md`. Contexto amplo (banco, Pauta, permissões): `CONTEXTO.md`.

## O projeto em uma linha

Editor do Boletim Econômico semanal da Liga de Mercado Financeiro (com o
Laboratório de CSA da UNISO): 2 páginas A4 em PDF, Pauta de notícias e
Carrossel do Instagram. Site: <https://vt-iak.github.io/Boletimmaker-lmfu/>
(GitHub Pages + Firebase). Repositório **público** `Vt-Iak/Boletimmaker-lmfu`, ramo `main`.

## Como trabalhar com o autor

- Responder sempre em **português do Brasil**, em linguagem simples e direta.
- O autor testa **no site publicado**, inclusive no celular. Mudança que não
  foi publicada "não existe" para ele: depois de alterar o código, publicar
  (ver "Publicar uma versão") e conferir que o site serve a versão nova.
- "Corrija" sobre algo que ele viu no site = corrigir **e publicar**.
- Um professor/tutor revisa as edições. Status da edição e das notícias:
  **Rascunho → Pendente → Aprovado**. "Pendente" é o estado em que o autor
  deixa o material para o professor revisar antes de aprovar (antes se chamava
  "Revisado"; edições antigas são convertidas ao abrir).
- O Claude nunca marca Pendente/Aprovado, não exclui edições e não publica o
  boletim sem pedido explícito.
- Ao terminar, dizer o que foi feito, o que foi testado e o que **não** foi
  testado (ex.: celular de verdade). Não afirmar o que não foi conferido.

## Publicar uma versão (sempre nesta ordem)

1. Versão nova `X.Y.Z-beta` em **todos** estes lugares:
   - `js/app.js` → `APP_VERSION`;
   - `index.html` → `title` do `versionChip` **e** o `?v=X.Y.Z` de
     `css/style.css`, `js/firebase-config.js` e `js/app.js` (evita que o
     celular use a cópia antiga em cache);
   - `desktop/BoletimMaker.cs` → as 4 linhas de versão;
   - `README.md` → linha "Versão".
2. Entrada nova no topo do `CHANGELOG.md` (data AAAA-MM-DD, itens curtos).
3. Testes: `powershell -ExecutionPolicy Bypass -File tests\run-tests.ps1`
   (precisa do Microsoft Edge). Todos têm de passar.
4. Recompilar o aplicativo para Windows: `powershell -ExecutionPolicy Bypass -File desktop\build.ps1`
   (termina com "AUTOTESTE: ok"; o `.exe` vai para `dist/`, fora do Git).
5. Commit em `main` com a mensagem `Boletim Maker X.Y.Z-beta: resumo curto`.
   Adicionar os arquivos pelo nome (nunca `git add -A`: há arquivos pessoais).
6. `git pull --rebase origin main` antes do push: o GitHub Actions faz commits
   sozinho (pautas) no `main`.
7. `git push origin main`. O GitHub Pages publica em ~30 s; conferir com
   `curl` que `index.html` já traz a versão nova. Avisar o autor para
   recarregar a página (Ctrl+F5 no computador).

## Regras do código

- `js/app.js` é um IIFE único em JavaScript **ES2017**, sem framework nem
  build. O topo do arquivo tem um índice de seções: procure pelo título.
- Texto rico vindo de campo editável ou JSON: sempre `sanitizeRichHtml()` /
  `richHtml()`. Em atributos HTML: `esc()`. Imagens: `safeImageSrc()`.
- A chave do `localStorage` `"boletimMaker.v1"` nunca muda. Mudança de formato
  entra como migração única em `runOneTimeMigrations()` (flag em
  `store.migrations`) ou como `ensure*()` idempotente aplicado ao abrir/importar.
- Edições sincronizam pelo Firebase (só o dono grava; junção campo a campo).
  Preferência que é **só do aparelho** (tema, layout de celular, barra
  escondida) fica em `localStorage` próprio, nunca em `prefs` (que acompanha
  a conta em todos os aparelhos).
- **Nomes de classe CSS:** classe de estado posta no `<html>` ou num
  contêiner não pode ter o mesmo nome de classe de elemento. Isso já quebrou
  duas vezes (`.cs-agenda`, `.mob-editor`). Estados do celular usam o prefixo
  `camada-` (ex.: `html.camada-painel`).
- Nada de dado inventado: o que a edição não tem fica vazio para o autor
  preencher (números dos cards do carrossel, por exemplo).
- Arquivos de terceiros ficam no projeto (funciona sem internet e no `.exe`):
  fontes em `css/fonts/` (OFL) e `html2canvas` em `js/vendor/` (MIT).
- `desktop/build.ps1` embute `index.html`, `css/`, `js/`, `js/vendor/`,
  `css/fonts/` e `img/`. Arquivo novo fora dessas pastas precisa entrar na lista.

## Testes (Edge sem janela)

- Executor: `tests/run-tests.ps1`; preparos em `tests/setup/`, suítes em
  `tests/suites/`. Rodar só algumas: `-Only celular,carrossel`.
- O executor usa o relógio simulado do Edge (`--virtual-time-budget`). Nele:
  - `history.back()` fica pendente e trava a página: o preparo
    `tests/setup/celular.js` troca por um `popstate` imediato;
  - o evento `scroll` não dispara sozinho: a suíte dispara à mão;
  - os preparos fazem todo `setTimeout(…, 400)` rodar na hora (salvamento).
- Janela mínima do Edge sem janela ≈ 500 px. Para simular celular, use a
  opção `Janela` da suíte (ex.: `"600,900"`) ou force o layout pelo
  `localStorage["boletimMaker.layout"] = "celular"`.
- Em PowerShell 5.1: não use `&&`; ao chamar o Edge, desligue
  `$ErrorActionPreference = "Stop"` (o Edge escreve avisos no stderr).
- Nunca encerre processos `msedge` em massa: filtre pela linha de comando
  (pasta de perfil do teste), para não fechar o navegador do autor.

## Decisões de produto já tomadas

**Pauta (coleta de notícias, `coleta/coletar.mjs`, Node 20 no GitHub Actions)**
- Roda todo sábado às 08h e pelo botão "Buscar agora" (leva 10–15 min; o app
  espera até ~20 min). Ninguém roda Node no computador do autor.
- **Equilíbrio entre veículos** (pedido do autor: não depender de um canal só,
  para não soar como cópia nem herdar viés):
  - busca no Google Notícias dia a dia (ele corta em 100 resultados por busca);
  - teto de 8 matérias por canal por dia (`MAX_POR_CANAL_DIA`; oficiais sem
    teto) e de 3 por tema;
  - título do tema: fonte oficial, senão o veículo que deu menos títulos;
  - resumo com no máximo uma frase por veículo;
  - relevância conta veículos, não matérias;
  - tema de um veículo só leva `fonteUnica` e o selo "1 veículo".
- 16 canais. Os 6 de 15/11/2026 (Agência Brasil, Valor, Estadão, Folha, g1, CNN
  Brasil) entram "a validar" na lista do app; canal removido não volta
  (`store.migrations.canaisRecusados`). O botão "Coleta" só exporta canais
  **validados**.
- Ministério da Fazenda ficou de fora: domínio `gov.br/fazenda` com caminho
  não funciona com a lógica de domínio do app.
- IBGE: a API volta vazia no GitHub Actions; a busca reserva usa a Agência IBGE.
- Título e resumo são sempre frases reais das matérias, com o link de origem.

**Carrossel do Instagram (aba Carrossel)**
- Slides 1080×1350; exporta PNG 2160×2700 (um ou todos em `.zip`); no celular,
  "Enviar para o Instagram" usa o compartilhamento do aparelho.
- Tipos: capa, termômetro, notícia, agenda, glossário. Montado a partir da
  edição; tudo editável no próprio slide; campo vazio não sai na imagem.
- Fontes: Inter (texto) e Source Serif 4 em corte de título (opsz 60).
- Fica em `data.carrossel`; "Próxima edição" recomeça os slides e mantém
  perfil e nome.

**Layout de celular (1.6.x)**
- Liga quando o navegador é de celular **ou** a tela tem até 820 px (o Chrome
  do celular com "site para computador" se diz computador). Configurações →
  Interface → "Layout da tela" força celular/computador, só naquele aparelho.
- Barra de cima enxuta, fixa, que some ao rolar para baixo e pode ser
  escondida à mão (botão ↑; "Barra" traz de volta).
- Navegação embaixo: Página · Pauta · Carrossel · Painéis · Mais. Painéis com
  as abas Bloco, Estrutura, Fontes e Revisão. Variáveis da edição numa folha
  que sobe (botão de calendário na barra).
- Tocar num texto da folha ou do slide abre uma janela de texto grande.
- O botão "voltar" do celular fecha o que estiver aberto.

**Operar o site pelo Claude**
- O modo "controle do computador" só **vê** navegadores (não clica nem
  digita). Para mexer no site, use o Claude no Chrome ou o navegador
  integrado; o login no Firebase é feito pelo autor.
- O `.exe` aceita controle total, mas tem dados separados (sem Firebase).

## Segurança e privacidade

- Repositório público: nunca commitar senha, chave, token nem dados pessoais.
- A chave do GitHub (Integrações) fica só no navegador de cada aparelho.
- `js/firebase-config.js` é configuração pública do Firebase por natureza; a
  proteção está em `firestore.rules` (publicada no console do Firebase).
- As edições do boletim ficam só no Firebase, nunca no GitHub.
- Fora do Git de propósito (`.gitignore`): `Claude outputs/`, planilhas
  `.xlsx` (exceto as de teste), `dist/`, `.claude/`, `desktop/app.ico`.

## Pendências conhecidas

- Temas parecidos ainda saem separados na Pauta (ex.: vários sobre o mesmo
  assunto escritos de jeitos diferentes ou em outro idioma).
- Reuters, Yahoo e Investing entram nos temas, mas não nas frases de resumo
  (os sites bloqueiam a leitura do trecho).
- O layout de celular foi testado no Edge simulando 412–600 px, ainda não
  num aparelho de verdade.
