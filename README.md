# Bicho da Vez

Jogo de avistamentos para viagens de mergulho. Em cada mergulho, o divemaster
escolhe 3 cartas (comum, possível e rara), e quem avistar uma delas com a dupla
marca no celular e soma pontos.

> **Status:** MVP completo (etapas 1 a 4): painel do master, participante, ranking e encerramento, PDF das cartas.

---

## Colocar no ar (passo a passo, sem precisar programar)

Você vai usar três contas gratuitas: **GitHub** (guarda o código), **Vercel**
(hospeda o app) e **Neon** (banco de dados, criado de dentro da Vercel).

1. **GitHub:** crie uma conta em github.com, se ainda não tiver, e um repositório
   vazio e privado chamado `bicho-da-vez`. O código vai para lá.
2. **Vercel:** entre em vercel.com com **"Continue with GitHub"**. Escolha o plano
   **Hobby** (gratuito).
3. Na Vercel, clique em **Add New… → Project**, escolha o repositório
   `bicho-da-vez` e clique em **Import**. **Ainda não clique em Deploy.**
4. Abra **Environment Variables** e adicione:
   - `MASTER_PASSWORD`: a senha que você vai usar para entrar no painel.
5. Clique em **Deploy**. A primeira tentativa **vai falhar** por falta do banco.
   Isso é esperado.
6. No projeto, vá em **Storage → Create Database → Neon (Serverless Postgres)**.
   Escolha a região **São Paulo (sa-east-1)** e o plano **Free**. Em seguida,
   conecte o banco ao projeto, marcando todos os ambientes. A Vercel cria a
   variável `DATABASE_URL` sozinha.
7. Vá em **Deployments**, abra o menu `⋯` do último deploy e clique em
   **Redeploy**. Agora o build cria as tabelas e carrega o catálogo inicial
   (21 criaturas).
8. O endereço do app aparece em **Domains**, algo como
   `bicho-da-vez.vercel.app`. O painel fica em `/master`.

### Atualizar o app depois

Toda mudança enviada ao GitHub é publicada pela Vercel automaticamente, em cerca
de 1 minuto. Se o banco tiver mudado, as migrações rodam sozinhas no build.

### Trocar a senha do master

Na Vercel, abra **Settings → Environment Variables**, edite `MASTER_PASSWORD` e
faça um **Redeploy**. Todos os aparelhos conectados ao painel são desconectados.

### Custos

Os planos gratuitos sobram para o volume previsto: dezenas de pessoas por
viagem e poucas viagens por mês. As fotos ficam no próprio banco, reduzidas no
celular para cerca de 250 KB cada, e 30 fotos ocupam menos de 10 MB dos 500 MB
gratuitos. O plano Hobby da Vercel é para uso pessoal e não comercial.

---

## Guia rápido do master

| Quando | O que fazer |
|---|---|
| Para testar | **Viagens → Criar viagem de demonstração**: 3 mergulhos e 9 participantes fictícios. Entre pelo QR para jogar junto. Depois, **Excluir viagem** no painel. |
| Uma vez | **Catálogo:** toque em cada criatura e envie sua foto. Arraste a foto na moldura (e use o zoom) para escolher o enquadramento que sai na carta impressa. Revise os nomes científicos e o texto "Sobre o bicho". |
| Para imprimir | **Catálogo → Imprimir cartas** (todas ou por categoria), ou **Imprimir cartas** no painel da viagem (só as cartas dos mergulhos dela). |
| Antes da viagem | **Viagens → Nova viagem:** digite só o nome (ex.: "Angra · Janeiro"). |
| No início da viagem | Abra a viagem → **Mostrar QR**. Cada participante aponta a câmera, digita nome e sobrenome e já está jogando. |
| No barco, antes do briefing | Abra a viagem → **Adicionar mergulho** → escolha o ponto e as 3 cartas → **Salvar e liberar cartas**. |
| Errou uma carta? | **Editar** no mergulho. Só dá enquanto ninguém marcou nada nele. Depois da primeira marcação, o mergulho fica fixo. |
| Criou um mergulho por engano? | **Editar → Excluir mergulho**, também só enquanto ninguém marcou nada. Os seguintes são renumerados. |
| Alguém sem celular? | **Participantes → Adicionar quem está sem celular**. Toque na pessoa para marcar os avistamentos por ela. |
| Dois com o mesmo nome? | **Participantes →** toque em um deles → **Renomear** (ex.: "Ana Pereira S."). |
| No ônibus de volta | **Encerrar viagem**. O ranking congela e todos veem o pódio final. Abra **Resultado final** no painel para anunciar. Dá para **Reabrir** para corrigir algo. |

- A mesma criatura pode aparecer em vários mergulhos da viagem. A etiqueta
  "Usado no Mergulho N" é só um lembrete.
- Desempate: mais pontos; depois, mais raros. Persistindo o empate, os
  empatados dividem a posição (e o degrau do pódio) e todos vencem.
- Os participantes não precisam recarregar a tela: as cartas novas e o ranking
  aparecem sozinhos em até ~15 segundos (ou na hora, ao voltar para o app).
- Trocou de celular? O participante entra de novo com o mesmo nome e sobrenome
  (maiúsculas e acentos não importam) e os pontos voltam.
- Uma criatura já usada em algum mergulho não pode ser excluída, só
  **desativada**. Desativada, ela some da escolha de cartas e continua nos
  mergulhos antigos.

### Imprimir as cartas

- O PDF sai em A4, com 4 cartas de 92 × 128 mm por folha e marcas de corte
  nas margens. A foto vai de ponta a ponta no topo da carta.
- A foto e a faixa colorida de baixo passam 3 mm da linha de corte, de
  propósito: assim o corte nunca deixa filete branco. Corte exatamente nas
  marcas.
- Na janela de impressão, escolha **tamanho real / 100%**. Não use "ajustar à
  página", senão as cartas saem menores.
- Corte nas marcas (um refilador de papel ajuda), plastifique e, se quiser,
  arredonde os cantos com um cortador de cantos.
- Fotos e o texto "Sobre o bicho" entram nas cartas: atualize o catálogo antes
  de imprimir. Os textos iniciais das 21 criaturas foram escritos como ponto de
  partida e devem ser revisados.

---

## Para desenvolvedores

Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4, Postgres com Drizzle
ORM, testes com Vitest.

```bash
cp .env.example .env          # ajuste DATABASE_URL e MASTER_PASSWORD
npm install
npm run dev                   # roda migrações + seed e sobe em localhost:3000
npm test                      # regras do jogo (pontuação, desempate, nomes)
```

- Mudou `src/db/schema.ts`? Rode `npm run db:generate` e faça commit da pasta `drizzle/`.
- Regras do jogo: `src/lib/game.ts`. Nome do app: `src/lib/config.ts`.
- O acesso do master é feito em `src/proxy.ts` e em `requireMaster()` (`src/lib/auth.ts`).
- PDF das cartas: `src/lib/cards-pdf.ts` (pdf-lib). Fontes Roboto em
  `assets/fonts/` (SIL Open Font License, ver `assets/fonts/OFL.txt`).
- Avatares: DiceBear Thumbs (arte CC0 1.0, código MIT).
- Toda gravação passa por Server Actions. O navegador nunca fala direto com o banco.
