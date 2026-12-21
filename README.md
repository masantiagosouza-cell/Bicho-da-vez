# Bicho da Vez

Jogo de avistamentos para viagens de mergulho. Quem avistar um bicho com a
dupla marca no celular e soma pontos (comum 1, possível 2, raro 3). Cada viagem
tem um de dois modos:

- **Viagem toda** (padrão): todos os bichos ativos do catálogo valem a viagem
  inteira, e cada um conta uma vez. Ideal para viagens curtas.
- **Por mergulho**: em cada mergulho, o staff escolhe 6 cartas (3 comuns, 2
  possíveis e 1 rara, todas de bichos diferentes). Para viagens longas.

> **Status:** MVP completo (etapas 1 a 4): painel do master, participante, ranking e encerramento. As cartas impressas são feitas fora do app.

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
| Para testar | **Catálogo → Criar viagem de demonstração**: viagem toda, com 9 participantes fictícios. Entre pelo QR para jogar junto. Depois, **Excluir viagem** no painel. |
| Uma vez | **Catálogo:** toque em cada criatura e envie sua foto. Revise os nomes científicos, o **tipo de animal** (peixe, raia, molusco…) e o texto "Sobre o bicho". |
| Entrar no painel | Em `/master`, digite **seu nome** e a senha. O nome fica registrado em tudo o que você fizer. |
| Quem fez o quê? | **Viagens → Atividade**: quem está conectado (nome, aparelho, último acesso) e as ações recentes. No painel de cada viagem, **Atividade recente** mostra só as daquela viagem. |
| Antes da viagem | **Viagens → Nova viagem:** digite o nome (ex.: "Angra · Janeiro") e escolha **Viagem toda** ou **Por mergulho**. |
| No início da viagem | Abra a viagem → **Mostrar QR**. Cada participante aponta a câmera, digita nome e sobrenome e já está jogando. |
| No barco, antes do briefing (só no modo por mergulho) | Abra a viagem → **Adicionar mergulho** → escolha o ponto e as 6 cartas → **Salvar e liberar cartas**. |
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
- No modo viagem toda, os bichos aparecem numa grade de fotos, separados por
  tipo de animal, com busca, abas por categoria e o filtro "Só os que faltam".
  Tocar na foto abre a ficha do bicho (foto inteira, descrição e "Visto?");
  na ficha, "Tela cheia" amplia a foto com zoom de pinça.
- Trocou de celular? O participante entra de novo com o mesmo nome e sobrenome
  (maiúsculas e acentos não importam) e os pontos voltam.
- Uma criatura já usada em alguma viagem não pode ser excluída, só
  **desativada**. Desativada, ela some da escolha de cartas e da lista de
  bichos, mas continua valendo para quem já a marcou.
- Viagens criadas antes do modo "viagem toda" que já tinham mergulhos
  continuam no modo por mergulho.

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
- Avatares: DiceBear Thumbs (arte CC0 1.0, código MIT).
- Toda gravação passa por Server Actions. O navegador nunca fala direto com o banco.
