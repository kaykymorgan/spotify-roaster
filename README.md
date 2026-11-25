# Roastify

Digite seu username do Last.fm e receba um roast irônico (e dolorosamente preciso) do seu gosto musical.

O app analisa seus últimos 6 meses de scrobbles: artistas e músicas mais ouvidos, faixas recentes e gêneros dominantes. Com isso, uma IA gera:

- um roast curto que cita seus artistas, músicas e números reais;
- três notas de humor de 0 a 100 (como "índice de sofrência" e "nível de basiquice");
- um veredito final de uma linha.

A página de resultado mostra também um painel de evidências e tem botões para copiar o roast e baixar o card como imagem.

Não precisa de login: a API do Last.fm é pública por username. Quem usa Spotify pode conectá-lo ao Last.fm em [Configurações → Aplicativos](https://www.last.fm/settings/applications) para registrar o que ouve.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- [API do Last.fm](https://www.last.fm/api) para os dados
- [Groq](https://console.groq.com) (API compatível com OpenAI) para gerar o roast (`qwen/qwen3.8-27b`) e revisar os fatos dele (`openai/gpt-oss-120b`), ambos configuráveis

## Variáveis de ambiente

| Variável         | Descrição                       |
| ---------------- | ------------------------------- |
| `LASTFM_API_KEY` | Chave da API do Last.fm         |
| `GROQ_API_KEY`   | Chave da API da Groq            |
| `GROQ_MODEL`     | Opcional. Modelo que escreve o roast (padrão: `qwen/qwen3.8-27b`) |
| `GROQ_REVIEW_MODEL` | Opcional. Modelo que revisa os fatos do roast (padrão: `openai/gpt-oss-120b`) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Recomendadas em produção. Cache dos roasts e rate limit compartilhados entre instâncias ([Upstash](https://upstash.com), plano grátis). Também aceita `KV_REST_API_URL` e `KV_REST_API_TOKEN`, criadas pela integração da Vercel. Sem elas, tudo fica na memória do servidor. |

As chaves são usadas só no servidor (os módulos em `lib/` importam `server-only`) e nunca chegam ao navegador.

### Como conseguir a chave do Last.fm

1. Entre (ou crie uma conta) em [last.fm](https://www.last.fm).
2. Acesse [last.fm/api/account/create](https://www.last.fm/api/account/create) e preencha o nome e a descrição do app. O callback URL pode ficar vazio.
3. Copie a **API key** exibida. O "shared secret" não é necessário.

### Como conseguir a chave da Groq

Crie uma conta em [console.groq.com](https://console.groq.com) e gere uma chave em [API Keys](https://console.groq.com/keys). O plano gratuito é suficiente.

## Rodando localmente

Requer Node.js 20 ou superior.

```bash
npm install
cp .env.example .env.local   # preencha LASTFM_API_KEY e GROQ_API_KEY
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

Outros scripts: `npm run build`, `npm start` e `npm run lint`.

## Como funciona por dentro

- `GET /api/lastfm?user=<username>`: busca em paralelo `user.getinfo`, `user.gettopartists`, `user.gettoptracks` (6 meses, 15 itens), `user.getrecenttracks` (30 itens; histórico privado vira lista vazia) e `artist.gettoptags` dos 5 artistas mais ouvidos. As respostas ficam em cache por 10 minutos.
- `POST /api/roast` com `{ "user": "<username>" }`: devolve o roast do cache, se houver (6 horas por username, para um link compartilhado mostrar sempre o mesmo roast). Senão, busca o perfil no servidor e pede o roast à IA, com rate limit de 5 roasts novos a cada 10 minutos por IP. Cache e limite usam o Upstash quando configurado, e a memória do servidor caso contrário.
- O roast é feito em duas chamadas: o gerador escreve e o revisor corrige só afirmações falsas em relação aos dados (gêneros, números, anos, músicas). Se o revisor falhar ou der 429, o texto do gerador é usado sem revisão.
- O provedor de IA fica isolado em `lib/ai.ts`. Para trocar de provedor, basta alterar esse arquivo.

## Last.fm: termos de uso

A [API do Last.fm](https://www.last.fm/api/tos) é só para uso não comercial e exige crédito ("powered by AudioScrobbler", com link para o Last.fm), que o app mostra no card e no rodapé. Imagens ficam fora da licença, por isso o app não mostra a foto de perfil. Os termos também pedem aprovação prévia por escrito do Last.fm para páginas públicas que usam a API: antes de divulgar o app, escreva para partners@last.fm.

## Estrutura

```
app/
  (public)/Hero.tsx        home: formulário e "Como funciona?"
  roast/[user]/page.tsx    página de resultado
  api/lastfm/route.ts      dados do Last.fm
  api/roast/route.ts       geração do roast (com rate limit)
components/                formulário, card de resultado, painel de evidências, logo
lib/
  lastfm.ts                cliente do Last.fm e normalização
  ai.ts                    provedor de IA (Groq)
  roast.ts                 prompt e validação da resposta
  kv.ts                    armazenamento (Upstash ou memória) para cache e rate limit
  rate-limit.ts            rate limit por IP
```
