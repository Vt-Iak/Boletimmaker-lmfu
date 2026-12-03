# Boletim Maker: contexto do projeto (para outras conversas e automações)

> **Para quem é:** outra conversa do Claude (ou outra pessoa) que vai continuar o projeto, em especial a **Pauta**: coleta e agrupamento automático de notícias do mercado financeiro.
> **Situação em:** 25/10/2026 · versão **1.4.0-beta** · a Pauta (seções 4 e 5) está **implementada e testada**; a primeira pauta real cobre a semana de 19 a 23/10/2026.
> Detalhes técnicos completos estão no [README.md](README.md) e o histórico no [CHANGELOG.md](CHANGELOG.md).

---

## 1. O que é

O **Boletim Maker** é o editor do **Boletim Econômico semanal** da **Liga de Mercado Financeiro**, publicado em parceria com o **Laboratório de CSA da UNISO**. Autor: **João Vitor C. Soares**. Um professor revisa o material.

- **Formato:** cada edição tem **2 páginas A4** (frente e verso) e é exportada em **PDF com links clicáveis**.
- **Página 1:** manchete, cards de cotação (Ibovespa, Dólar, Brent, Ouro, S&P 500, Bitcoin), notícias com fonte e a tabela "A semana, dia a dia".
- **Página 2:** Termômetro da Semana (fechamento e variações dia, semana e ano), agenda "O que vem por aí", destaque e glossário.
- **Cobertura:** uma semana por edição (seg–sex). A edição é publicada no fim de semana.

---

## 2. Onde as coisas estão

| O quê | Onde |
|---|---|
| **Site principal** | <https://vt-iak.github.io/Boletimmaker-lmfu/> (GitHub Pages, no ar). |
| **Código-fonte** | GitHub `Vt-Iak/Boletimmaker-lmfu`, repositório **público**, ramo `main`. Também em `C:\Users\Iak-MainPC\OneDrive\Documentos\Boletim_Maker`. |
| **Banco de dados e login** | Firebase, projeto **`boletimmaker-lmfu`** (Google). Firestore (região recomendada: `southamerica-east1`, São Paulo). Login por **link no e-mail** ou **Google**, sem conta Claude. |
| **Regras de segurança** | Arquivo `firestore.rules`, que precisa estar colado e publicado no console do Firebase. |
| **Configuração pública** | `js/firebase-config.js`: projeto do Firebase, e-mail do dono e repositório. É pública por natureza; a proteção vem das regras. |
| **Coleta da Pauta** | `coleta/` (coletor, canais, editorias), `.github/workflows/pauta.yml` (agendamento) e `pautas/` (resultado). |
| **Reserva no claude.ai** | Artifact privado <https://claude.ai/artifact/SoS7CwLiUCnM2W8Gjo173J>. Tem as edições antigas; exige conta Claude. |
| **Reserva offline (Windows)** | `dist\BoletimMaker-Beta.exe`, gerado por `desktop\build.ps1`. Dados só no computador. |

**Fora do GitHub (pessoal):** a pasta `Claude outputs/`, a planilha `Controle-de-cotacoes.xlsx` e o `.exe`. **As edições nunca ficam no GitHub.** Elas ficam só no Firebase (e nas reservas).

### Pessoas e permissões

| Papel | Quem | Pode |
|---|---|---|
| **Dono** | `joaovcsoares5@gmail.com` | Tudo: editar, comentar, excluir edições e gerenciar o acesso |
| **Editor** | O professor, cadastrado pelo dono em *Configurações → Acesso* | Editar e comentar, ao mesmo tempo que o dono |
| **Revisor** | Opcional | Ler e comentar |

Quem não está na lista é barrado, mesmo logado. A lista fica no documento `app/acesso`. Quem entra e não está na lista pode **pedir acesso** (`pedidos/<uid>`); o dono vê o aviso na engrenagem e aprova ou recusa em *Configurações → Acesso*. Ninguém cria senha: a entrada é por link no e-mail ou Google (os dois precisam estar ligados no Firebase, em *Authentication → Método de login*).

---

## 3. Como o banco está organizado (Firestore)

| Caminho | Conteúdo |
|---|---|
| `editions/<idEdicao>` | `{ name, updatedAt, json }`. **`json` é uma STRING** com a edição inteira (ver 3.1). |
| `app/settings` | `{ json, updatedAt }`. `json` (string) traz `{ order, customDefaultTemplate, migrations, canais, canaisAt }`. **`canais` é a lista de fontes selecionadas** (seção 4). |
| `app/acesso` | `{ editores: [e-mails], revisores: [e-mails] }` |
| `pedidos/<uid>` | Pedido de acesso: `{ uid, email, nome, mensagem, criadoEm, status }`. A própria pessoa cria; só o dono lê e apaga (ao aprovar ou recusar). |
| `notas/<idNota>` | Observações de revisão: `{ id, edicaoId, alvo, trecho, texto, autorId, autorNome, papel, criadoEm, status: "aberta"\|"resolvida", respostas[] }` |
| `imagens/<hash>` | `{ data: "data:image/..." }`. As edições usam `"imgref:<hash>"`. |
| `data/users/<uid>/prefs` | Configurações pessoais (atalhos, tema). Privado de cada pessoa. |

**Regras:**
- Só membros da lista leem.
- Editores gravam edições, configurações e imagens.
- Só o dono exclui edições e altera `app/acesso`.
- Cada pessoa só acessa as próprias `prefs`.

**Edição simultânea:** o app junta as alterações **campo a campo** (`merge3` em `js/app.js`). Isso acontece ao receber mudanças e também numa transação ao enviar. Se duas pessoas mudarem o mesmo campo, vale o último envio.

### 3.1 Estrutura de uma edição (o `json`)

As chaves principais, com o que interessa às notícias:

```js
{
  meta: { title, subtitle, logo, publisherLogo,
          vars: { edicao: "07/2026", data: "AAAA-MM-DD", coberturaInicio, coberturaFim, proxima },
          status: "rascunho"|"pendente"|"aprovado", refFormat, overrides, ignoredChecks },
  masthead: { line1, line2 },                      // gerados a partir de meta.vars
  headline: { tag, title, deck, image, paragraphs[] },   // MANCHETE
  ticker: [ { label, value, change, tipo, periodo, refData, modoCor } ],   // cards de cotação
  columns: [ {                                     // NOTÍCIAS
      tag: "BRASIL · POLÍTICA MONETÁRIA",          // editoria
      title: "…", body: "…",                       // HTML simples
      linkText: "<span>Fonte: <a href='https://…'>InfoMoney</a></span>",
      sourceId: "src_…",                           // aponta para sources[]
      status: "rascunho"|"pendente"|"aprovado", image } ],
  sources: [ { id, veiculo, titulo, url, publicadoEm: "AAAA-MM-DD", acessoEm } ],  // fontes numeradas [1], [2]…
  pauta: { arquivo: "2026-10-19.json",             // pauta aberta para esta edição
           estado: { "2026-10-19.json": { temas: { tema_1: "confirmado"|"descartado" }, criadas: { tema_1: true } } } },
  weekTable: { title, rows: [ { day, text, change, trend } ] },     // "A semana, dia a dia"
  thermometer: { title, subtitle, fontesLegenda,
                 groups: [ { name: "BRASIL"|"MUNDO", rows: [ { ativo, fechamento, varDia, varSemana, var2026, fonte,
                         calc: { tipo: "preco"|"taxa", fech, abDia, abSem, abAno } } ] } ] },
  calendar: { title, subtitle, rows: [ { data, evento, pais, relevancia, bold } ] },
  superQuarta, glossary: { items: [ { term, def } ] }, footerFront, footerBack, page2Header,
  blockLayout, elements, fieldFontScale
}
```

Textos usam HTML simples já sanitizado: `span` com estilo, `br` e `a` com `href` http(s).

---

## 4. Fontes selecionadas (canais de referência)

Ficam em `app/settings → json.canais`. O usuário valida e edita a lista em *Fontes → Canais de referência*. São a base da Pauta: **a coleta só aceita matérias desses domínios.**

**Formato de cada canal** (em `js/app.js`: `defaultCanais` e `COLETA_PADRAO`):

```js
{ id: "canal_bcb", nome: "Banco Central do Brasil", dominio: "bcb.gov.br",
  grupo: "oficial" | "br" | "intl",   // Fontes oficiais | Imprensa econômica BR | Internacional
  validado: false,                   // "Conferi nome, domínio e grupo"
  prioridade: 1,                     // 1 = mais alta
  coleta: { metodo: "atom"|"rss"|"api"|"busca_site", idioma: "pt"|"en", endereco|enderecos|porDia|busca, editoria? } }
```

- O domínio vale também para subdomínios (`br.investing.com` → `investing.com`) e é guardado sem `www`.
- **Já implementado:**
  - `prioridade` e `coleta` existem no app. A migração `canaisColeta` preenche os 10 canais padrão.
  - O painel do canal permite editar os dois campos.
  - O botão **Coleta** exporta só os **validados** para `coleta/canais.json`: direto ao GitHub, com a chave do aparelho, ou baixando o arquivo.
- **Atenção:** o arquivo `coleta/canais.json` atual foi montado com os 10 canais padrão (todos ainda "a validar" no app). Depois de validar no app, use o botão **Coleta** para atualizar.

**Ordem de prioridade** (definida pelo autor em 24/10/2026): órgãos oficiais primeiro; depois a imprensa, por credibilidade; por último os agregadores de dados.

| Prioridade | Canal | Grupo | Domínio | Como coletar (testado em 25/10/2026) | Resultado |
|---|---|---|---|---|---|
| 1 | Banco Central do Brasil | oficial | `bcb.gov.br` | Feeds Atom: **notas à imprensa** (mais frequente) e notícias | ✅ |
| 2 | IBGE | oficial | `ibge.gov.br` | API `servicodados.ibge.gov.br/api/v3/noticias/?de=MM-DD-AAAA&ate=…` | ✅ (o RSS bloqueia robôs) |
| 3 | IFI/Senado | oficial | `senado.leg.br` | Busca por site `site:senado.leg.br/ifi` | ✅ (pouco volume) |
| 4 | B3 | oficial | `b3.com.br` | Busca por site `site:b3.com.br/pt_br/noticias` (sem as páginas de cotação) | ✅ |
| 5 | Reuters | intl | `reuters.com` | Busca por site | ✅ |
| 6 | InfoMoney | br | `infomoney.com.br` | **Feed por dia** `/AAAA/MM/DD/feed/?paged=N` | ✅ |
| 7 | Advisor Perspectives | intl | `advisorperspectives.com` | RSS `dshort.rss` (só as 20 mais recentes) | ✅ |
| 8 | O Povo | br | `opovo.com.br` | Busca por site (seção Economia) | ✅ |
| 9 | Investing.com | intl | `investing.com` | Busca por site `site:br.investing.com/news` | ✅ (o RSS só traz o dia) |
| 10 | Yahoo Finance | intl | `finance.yahoo.com` | Busca por site | ✅ (o RSS antigo dá 404) |

- **A prioridade vale para notícias.** Para as cotações do Termômetro, Investing.com e Yahoo Finance continuam válidos pela **tabela de histórico** (nunca pelo preço do topo da página).
- **B3** está em "Fontes oficiais" no app: é empresa privada, mas é a operadora oficial da bolsa.
- **Fora da lista:** Agência Brasil, Valor, Estadão/Broadcast, Folha, Datafolha, Money Times, CNBC e Bloomberg já aparecem em edições, mas a coleta **descarta** esses domínios. A edição 01 cita a Agência Brasil (fim da escala 6x1). Decisão pendente na seção 8.

---

## 5. Pauta: coleta e agrupamento automático de matérias (implementada)

**Objetivo:** toda semana, **coletar e agrupar por tema** as notícias de mercado financeiro do período de cobertura, **só dos canais da seção 4**. A partir disso:
- o autor (e o professor) escolhem os temas;
- cada tema confirmado vira notícia do boletim, com a fonte numerada.

**Premissas (atendidas):** não depender de abrir o Claude, não usar servidor pago e não guardar credencial do Firebase fora do app.

### 5.1 Como funciona

```
coleta/canais.json ──► GitHub Actions ──────────► pautas/AAAA-MM-DD.json ──► aba Pauta
 (botão "Coleta"       coleta/coletar.mjs          commit no main             (API do GitHub, raw ou site)
  no app)              sábado 08h + Buscar agora
```

| Peça | O que faz |
|---|---|
| `coleta/canais.json` | Os canais com `prioridade` e `coleta`. Vem do app (botão **Coleta**, só canais validados). |
| `coleta/editorias.json` | Dicionário de editorias, palavras-chave (pt e en) e "eventos" (5.4). |
| `coleta/coletar.mjs` | Coletor em Node 20, sem dependências: coleta, filtra, agrupa, valida e grava. Uma semana leva cerca de 6 minutos. |
| `.github/workflows/pauta.yml` | Roda o coletor todo **sábado às 08h (Brasília)** e quando acionado (*Actions → Pauta → Run workflow* ou **Buscar agora** no app). Campos opcionais: `inicio`, `fim` e `termo`. Faz o commit em `pautas/` e pede a atualização do Pages. |
| `pautas/` | Um arquivo por semana (`2026-10-19.json`, nome = início da cobertura) ou busca (`busca-AAAA-MM-DD-<termo>.json`), mais o `index.json` com a lista. |
| Aba **Pauta** | Botão no topo ou Ctrl+Alt+P. Lê `pautas/index.json` e abre a pauta da semana da edição (`meta.vars.coberturaInicio`) ou a mais recente. A leitura usa, nesta ordem: API do GitHub com a chave do aparelho, `raw.githubusercontent.com` e o próprio site. Sem acesso, mostra a última pauta aberta ou permite **Importar** o `.json`. |

**Por que assim, e não outro caminho:**
- **Firebase Cloud Functions** exigiria o plano pago, o mesmo motivo de o projeto não usar o Firebase Storage.
- **Gravar direto no Firestore** exigiria guardar a credencial de serviço do Firebase no GitHub. Essa credencial ignora as regras e não deve ser compartilhada.
- **A IA que roda dentro da página não navega na internet:** a coleta precisa rodar fora dela.
- **Reserva:** se o coletor falhar, uma rotina agendada do Claude pode gerar o mesmo JSON, para importar à mão.

**Atenção:** a pasta `pautas/` é pública, como o repositório. Ela guarda só título, link, data e trecho curto de matérias já publicadas, **nunca edições**. Se o autor preferir não expor a pauta, a alternativa é o workflow entregar o arquivo como anexo da execução, para baixar no GitHub e importar no app.

O coletor **não acessa o Firebase:** nada grava em `editions/*`.

### 5.2 Etapas do coletor (como está implementado)

1. **Período:** `inicio` e `fim` informados à mão; se vazios, a última semana de segunda a sexta, no fuso de Brasília.
2. **Coleta por canal, na ordem de prioridade:**
   - `atom`/`rss`: lê o feed (ou os feeds). Com `porDia` (InfoMoney), lê o feed de cada dia do período e as páginas seguintes (`?paged=N`, até `maxPaginas`);
   - `api` (IBGE): pede direto o período;
   - `busca_site`: RSS de busca do Google Notícias (`busca` + `after:`/`before:`), com o nome do veículo tirado do fim do título.
3. **Filtros obrigatórios.** A matéria que falhar em qualquer um sai e entra na contagem `descartadas`:
   - domínio na lista (sem `www`, subdomínios aceitos);
   - data de publicação dentro do período (sem data, descarta);
   - assunto econômico: um termo do dicionário no **título** (ou dois no trecho). **Fontes oficiais entram sempre**, na editoria padrão do canal;
   - página de anexo (`arquivo.jpg`, `.pdf`) é descartada;
   - duplicadas (mesmo link ou mesmo título) contam uma vez só.
4. **Link original:** os links do Google Notícias são redirecionamentos. O coletor obtém o endereço original pela página `news.google.com/rss/articles/<id>` e pela chamada interna `batchexecute`, espaçando os pedidos. Matéria sem endereço confirmado fica com `linkConfirmado: false`, e o app só a aceita como fonte depois que o autor cola o endereço verdadeiro. **No teste de 19 a 23/10, os 104 links vindos da busca por site foram todos confirmados.**
5. **Trecho:** a descrição do feed ou, para as matérias da busca, a descrição (`og:description`) da própria página, até ~300 caracteres. O rodapé "The post … appeared first on …" é removido.
6. **Editoria:** pelo dicionário (5.4), com termos em português para fontes em português e em inglês para fontes em inglês. O título pesa 2 e o trecho pesa 1.
7. **Temas:** cada tema nasce de uma **matéria-semente** (a de maior prioridade). As outras entram se forem da mesma editoria, até 2 dias de diferença e (a) dividirem um **evento** no título (ex.: "IPCA-15", "Copom", "payroll") ou (b) dividirem 3+ palavras relevantes do título (ou 2 com 25% de semelhança). Não há encadeamento (A parecida com B, B com C). Matéria sem par fica em `avulsas`.
8. **Montagem do tema, sem IA, com equilíbrio entre veículos (desde a 1.5.0):**
   - antes de agrupar, cada canal fica com no máximo 8 matérias por dia (`MAX_POR_CANAL_DIA`), as mais ligadas ao assunto. Fontes oficiais não têm teto. As cortadas contam em `descartadas.acimaDoTeto`;
   - um tema aceita no máximo 3 matérias do mesmo veículo. As demais saem e contam em `descartadas.repetidasNoTema`;
   - `titulo`: o título real de uma matéria do tema. Vem da fonte oficial, se houver; senão, do veículo que menos deu títulos até ali (os temas com mais veículos escolhem primeiro);
   - `resumo`: até 3 frases, no máximo uma por veículo (tema de um veículo só: até 2), sem frases cortadas. `resumoDe` e `resumoFrases` dizem de qual matéria saiu cada frase;
   - `materias`: em rodízio, uma de cada veículo por vez, começando pela do título;
   - `relevancia` (1 a 5): começa em 1; +1 com 2 ou mais veículos; +1 com 3 ou mais; +1 com fonte oficial; +1 com 4 ou mais. Conta veículos, não matérias;
   - `fonteUnica: true` quando só um veículo cobriu o tema. Esses temas ficam abaixo dos demais e levam o selo "1 veículo" no app.
   - Motivo: até a 1.4 o InfoMoney tinha 44% a 69% das matérias e dava cerca de dois terços dos títulos. Uma pauta assim soa como cópia de um veículo e herda o viés dele.
9. **Validação e gravação:** só grava se cada link for http(s) e do domínio certo, cada data estiver no período, cada trecho tiver até ~300 caracteres e cada frase do resumo tiver matéria de origem. Grava `pautas/<inicio>.json` (ou `busca-…`) e atualiza `pautas/index.json`.

**Primeira execução real (semana de 19 a 23/10/2026):**
- leu 1.061 itens e aceitou 290;
- descartou 34 fora do período, 731 fora do tema e 5 duplicadas;
- formou 49 temas e 139 avulsas, com 0 links sem confirmação.

Por canal: BC 7 · IBGE 9 · B3 8 · Reuters 22 · InfoMoney 168 · Advisor 2 · O Povo 23 · Investing 6 · Yahoo 45.

### 5.3 Formato de saída (`boletimMaker.pauta`, versão 1)

Os campos marcados **(novo)** são opcionais: quem lê deve ignorar os campos que não conhece.

```jsonc
{
  "formato": "boletimMaker.pauta",
  "versao": 1,
  "geradoEm": "2026-10-25T13:51:55.157Z",
  "cobertura": { "inicio": "2026-10-19", "fim": "2026-10-23" },
  "canais": ["bcb.gov.br", "ibge.gov.br", "senado.leg.br", "b3.com.br", "reuters.com",
             "infomoney.com.br", "advisorperspectives.com", "opovo.com.br", "investing.com", "finance.yahoo.com"],
  "coleta": {                                      // (novo)
    "origem": "github-actions" | "local", "termo": null,
    "descartadas": { "foraDaLista": 0, "foraDoPeriodo": 34, "semData": 0, "foraDoTema": 731, "duplicadas": 5 },
    "porCanal": { "IBGE": { "brutos": 9, "aceitas": 9 }, "InfoMoney": { "brutos": 600, "aceitas": 40, "acimaDoTeto": 132 } },
    "equilibrio": {                                // (novo, 1.5.0)
      "maxPorCanalDia": 8, "maxPorVeiculoTema": 3,
      "participacao": { "Reuters": { "materias": 31, "titulos": 6, "frases": 9 } }
    }
  },
  "temas": [
    {
      "id": "tema_1",
      "titulo": "O IPCA-15 é de 0,32% em outubro",
      "editoria": "BRASIL · INFLAÇÃO",
      "resumo": "Frase 1. Frase 2. Frase 3.",
      "resumoDe": ["m_9", "m_20"],                 // (novo)
      "resumoFrases": [ { "texto": "Frase 1.", "de": "m_9" } ],   // (novo) frase → matéria
      "relevancia": 5,
      "veiculos": 3,                               // (novo)
      "fonteUnica": false,                         // (novo, 1.5.0) true = um veículo só
      "materias": [
        {
          "id": "m_9", "canalId": "canal_ibge",    // (novo)
          "veiculo": "IBGE", "dominio": "ibge.gov.br", "grupo": "oficial",
          "prioridade": 2,                         // (novo)
          "titulo": "…", "url": "https://agenciadenoticias.ibge.gov.br/…",
          "linkConfirmado": true,                  // (novo)
          "publicadoEm": "2026-10-23",
          "editoria": "BRASIL · INFLAÇÃO",         // (novo)
          "trecho": "Até ~300 caracteres."
        }
      ]
    }
  ],
  "avulsas": []                                    // (novo) matérias sem tema
}
```

**Mapeamento para o boletim (como o app faz):**
- **Usar como fonte:** a matéria vira item de `sources[]` (`veiculo`, `titulo`, `url`, `publicadoEm`, `acessoEm` = hoje). Se `linkConfirmado: false`, o app pede o endereço verdadeiro e confere o domínio.
- **Criar notícia com este tema:** cria um item de `columns[]` com:
  - `tag` = editoria e `title` = título do tema;
  - `body` = as frases do resumo, cada uma seguida do link da matéria de onde saiu, por exemplo `Frase (<a>IBGE</a>)`;
  - `sourceId` = a matéria principal (selo `[n]`) e **`status: "rascunho"`**.

  As demais matérias citadas também entram em `sources[]`. O texto é dos veículos e precisa ser reescrito antes de "aprovado".
- O tema fica marcado como confirmado/criado em `pauta.estado` da edição.

### 5.4 Editorias (dicionário inicial, a validar pelo autor)

Está em `coleta/editorias.json`, com termos `termos` (pt), `en` (fontes em inglês), `ambiguos` (só contam junto de outro termo) e uma lista de `eventos` que unem matérias num tema.

| Editoria (tag) | Exemplos de termos |
|---|---|
| BRASIL · POLÍTICA MONETÁRIA | Copom, Selic, ata do Copom, juros futuros, Banco Central, Focus |
| BRASIL · INFLAÇÃO | IPCA, IPCA-15, INPC, IGP-M, IGP-10, IPC-S, inflação |
| BRASIL · ATIVIDADE | PIB, IBC-Br, produção industrial, vendas no varejo, desemprego, PNAD, Caged |
| BRASIL · FISCAL | arcabouço, resultado primário, dívida pública, IFI, Tesouro Nacional, arrecadação |
| BRASIL · CÂMBIO | dólar, câmbio, PTAX |
| BRASIL · BOLSA | Ibovespa, B3, small caps, IPO, dividendos, Petrobras |
| BRASIL · POLÍTICA | eleição, segundo turno, Datafolha, Quaest, AtlasIntel, Congresso, PEC, STF |
| EXTERIOR · POLÍTICA MONETÁRIA | Fed, Fomc, Powell, BCE, Lagarde, Treasuries |
| EXTERIOR · INFLAÇÃO | CPI, PPI, PCE |
| EXTERIOR · ATIVIDADE | payroll, PMI, PIB dos EUA/China, auxílio-desemprego |
| EXTERIOR · BOLSAS | S&P 500, Nasdaq, Dow Jones, Wall Street, Nvidia |
| EXTERIOR · COMMODITIES | petróleo, Brent, WTI, Opep, minério de ferro, ouro |

Pontos observados no primeiro teste:
- Numa semana de eleição, muitas matérias de política entram (é a pauta real da semana).
- "eleições" também pega eleições de outros países: não há editoria EXTERIOR · POLÍTICA.

### 5.5 Busca por palavra-chave e categoria

- **Na aba Pauta, sem internet:** filtros sobre os temas e as `avulsas`: palavra-chave (título, trecho e veículo, sem acento), editoria, grupo (oficial, br, intl) e veículo.
- **Buscar agora:** período e palavra-chave (ex.: "Petrobras").
  - O app dispara o workflow pela API do GitHub e acompanha o `index.json`.
  - A pauta da busca abre sozinha em 3 a 7 minutos.
  - Exige a **chave do GitHub neste aparelho** (*Configurações → Integrações*: token *fine-grained* só deste repositório, com *Actions* e *Contents* em *Read and write*). A chave fica só no navegador.
  - Sem chave, o botão abre o GitHub Actions.
- **IA (opcional, numa fase futura):** um passo do coletor que reescreve título e resumo de cada tema **usando só os trechos coletados**, sem navegar, pela API da Anthropic. A chave ficaria nos *Secrets* do GitHub e o custo é por uso. A validação recusaria frase sem matéria de origem e qualquer link que não esteja na lista coletada.

### 5.6 Regras de confiabilidade (obrigatórias)

- **Nunca inventar notícia ou link:** só citar URLs realmente encontradas.
- Descartar matérias fora do período ou de domínios fora da lista. **O app reaplica o filtro ao abrir a pauta**, com os canais que estiverem valendo naquele momento.
- Cada resumo indica de quais matérias saiu (`resumoDe`, `resumoFrases`).
- Guardar só título, trecho curto (até ~300 caracteres), URL e data. Não copiar matéria inteira, por direitos autorais e espaço.
- Link do Google Notícias nunca vira fonte direto.
- Notícia criada pela Pauta nasce como `rascunho`, com o texto a reescrever.
- Cada dado do texto aponta para a fonte que o contém, nunca para uma fonte genérica do tema.
- **Idioma e formato:** português do Brasil; números no formato brasileiro (`1.234,56`, `+1,74%`, `-25 bps`); datas `AAAA-MM-DD` nos dados e `dd/mm` no texto.

### 5.7 Estado da implementação

1. ✅ **App:** `prioridade` e `coleta` no painel do canal; migração `canaisColeta`; botão **Coleta**.
2. ✅ **Repositório:** `coleta/coletar.mjs`, `coleta/editorias.json`, `coleta/canais.json`, `.github/workflows/pauta.yml` e `pautas/`.
3. ✅ **Primeiro teste:** semana de 19 a 23/10, rodado à mão. Todos os canais conferidos (seção 4).
4. ✅ **App:** aba **Pauta** com "Página | Pauta", 3 colunas, filtros, confirmar e descartar, Usar como fonte, Criar notícia, Buscar agora, Importar.
5. ✅ **Testes:** suíte `tests/suites/pauta.js` (36 verificações, GitHub simulado); total do projeto: 472 verificações.
6. ⏳ **A fazer:** o primeiro sábado automático (31/10/2026, 08h); validar o dicionário de editorias com o professor; decidir os canais extras (seção 8).

---

## 6. Funções já existentes no app (1.4.0-beta)

- **Edição:**
  - edição direta na página A4;
  - verificação antes do PDF (estouro de página, campos vazios, links, números, variáveis);
  - variáveis da edição (número e datas geram cabeçalhos e rodapés).
- **Notícias e cotações:**
  - fontes numeradas com selo `[n] Veículo · data`;
  - **calculadora do Termômetro** (mesma conta da planilha `Controle-de-cotacoes.xlsx`: preço em %, taxa em bps); importa o `.xlsx` ou aceita colar do Excel e atualiza os cards.
- **Pauta da semana:** coleta automática e agrupamento por tema (seção 5).
- **Rotina semanal:**
  - **Próxima edição** (número +1, datas +7 dias);
  - **Backup completo** em JSON (todas as edições, padrão, canais e observações).
- **Consulta:** **Acervo** (F6), busca em todas as edições, com exportação `.csv`.
- **Revisão e colaboração:**
  - **Revisão:** observações do professor só no editor, com marcadores, respostas e status;
  - **Acesso:** lista de editores e revisores; edição simultânea.
- **Personalização:** **Atalhos ajustáveis** (F1) e **Configurações** pessoais (Ctrl+,), incluindo **Integrações** (chave do GitHub).
- **Testes automáticos:** `powershell -ExecutionPolicy Bypass -File tests\run-tests.ps1`, com 472 verificações, incluindo Firebase e GitHub simulados.

---

## 7. Como publicar uma alteração no código

1. Alterar os arquivos e rodar `tests\run-tests.ps1` (tudo deve passar).
2. `git pull --rebase` (o coletor também grava no `main`, na pasta `pautas/`), depois `git commit` e `git push origin main` no repositório `Vt-Iak/Boletimmaker-lmfu`. O GitHub Pages atualiza em cerca de 1 minuto.
3. Opcional: rodar `desktop\build.ps1` para atualizar o `.exe`, e republicar o Artifact do claude.ai.

Os dados (edições) **não** são afetados por publicação de código.

---

## 8. Pendências

**Configuração inicial (o autor confirma):**
- [ ] Firestore criado em modo de produção, região São Paulo.
- [ ] Regras de `firestore.rules` coladas e **publicadas** no console. **Republicar** sempre que o arquivo mudar (a 1.4.1 acrescentou `pedidos`).
- [ ] Domínio autorizado `vt-iak.github.io` em Authentication → Configurações.
- [ ] Em Authentication → Método de login: **E-mail/senha** com **Link do e-mail (login sem senha)** ligado, e **Google** ligado.
- [ ] Primeiro login do dono e importação do **Backup completo** vindo do Artifact.
- [ ] E-mail do professor cadastrado em *Configurações → Acesso*.
- [ ] (Opcional) Chave do GitHub em *Configurações → Integrações*, para "Buscar agora" e "Coleta" direto do app.
- [ ] Validar os canais no app e usar o botão **Coleta**.

**Em aberto:**
- Formato ABNT (NBR 6023) a validar com o professor; hoje o padrão é o formato "simples".
- Fase 6 de tipografia: falta a medição dos temas clássico e novo para o autor decidir.
- **Decidido por padrão (pode mudar):** pasta `pautas/` pública no repositório.
- **Decidir:** incluir Agência Brasil, Federal Reserve e BLS (órgão que divulga CPI e PPI) na lista de canais, ou manter a lista atual.
- **Dicionário de editorias** (5.4): validar com o professor (ex.: criar EXTERIOR · POLÍTICA).
