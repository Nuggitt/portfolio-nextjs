# Ask Philip AI

Ask Philip AI is a portfolio guide, not Philip. It answers in Danish or English, grounds answers in the public portfolio, and can compare a supplied job description with documented experience. It does not evaluate applicants or make hiring recommendations. The assistant is disabled unless configured; the CV, projects, and contact links work independently.

## Architecture

```mermaid
flowchart LR
  CV[Both public CV PDFs] --> Build[Build-time PDF.js extraction]
  Data[Typed portfolio data] --> Build
  Build --> KB[Server-only knowledge JSON]
  Hero[Homepage chat] -->|POST question and recent turns| API[Vercel Next.js route]
  API -->|Atomic expiring counters and leases| Redis[Upstash Redis Free]
  KB --> API
  API --> Order[Ordered inference with failover]
  Order -->|1 optional| Tunnel[Signed HTTPS gateway or Access, then Cloudflare Tunnel]
  Tunnel --> Ollama[Desktop Ollama on loopback]
  Order -->|2 default| Groq[Groq Free]
  Order -->|3 default| CF[Cloudflare Workers AI Free]
  API -->|NDJSON text, answering model and verified links| Hero
```

Web Streams and small `fetch` adapters handle Ollama NDJSON and the two OpenAI-compatible SSE APIs. No additional inference service, vector database, NAS process, external browsing, or agent tools. A gateway Worker is needed only for the optional DNS-independent Ollama connection. Nothing calls inference until the visitor submits an in-scope question.

The chat starts with one-click portfolio topics and a free-text composer. The topic cards submit full questions, and answer source links are separate from the model’s text. The welcome panel and scrollable transcript use the same responsive height so the composer does not move when a conversation starts.

The API streams text as NDJSON. The browser progressively reveals large bursts without slowing inference or waiting for the whole answer. Stop cancels the stream and leaves only the text already shown. With reduced motion enabled, incoming text is shown without added pacing.

### Knowledge and updates

- `npm run ai:knowledge` extracts both public CV PDFs and projects explicit fields from `src/data/experience.ts`, `education.ts`, `projects.ts`, `skills.ts`, and `certificates.ts`. References reuse real portfolio pages and public GitHub links from the Projects data. No repository contents are fetched.
- Build, development startup, and typecheck regenerate `src/lib/ai/knowledge/knowledge-base.generated.json`. It is ignored by Git and only the server route imports it. No CV extraction or PDF reads at request time. Direct `next build` skips generation; use `npm run build` in Vercel.
- The extractor uses the current bilingual PDF headings and columns, admits professional sections only, and strips exposed contact details, private sidebars, URLs, and unrelated personal content. It fails on missing headings, empty dated sections, unreadable PDFs, or ambiguous joins. After changing a CV layout, run `npm test` and review the generated excerpts locally before deployment; scanned/image-only PDFs need a text layer. Preserve the two filenames or update the shared `PORTFOLIO_LINKS` used by the résumé menu, knowledge build, and chat.
- Structured data normally supplies category and status; CV wording is preferred when the visitor asks about a CV. The bilingual CV entries are paired; one language variant is retrieved per entry, with the other eligible when it adds distinctly matching evidence. No second copy of the entire CV is sent to the model. The pipeline marks source dates that disagree for the same entry. For example, EK starts August 2026 on `/education` but September 2026 in both CVs. UCC ends August 2016 on `/education` but June 2016 in both CVs. The assistant must state the disagreement rather than select or infer a date. Update the source documents to correct a conflict, not the generated file.
- Lexical retrieval and bilingual topic hints select bounded excerpts. The model receives at most 4,600 characters of serialized excerpts, 2,600 characters of recent paired history, and a 2,500-character question. The API accepts up to ten prior messages and at most 48,000 request bytes. Only IDs from retrieved evidence resolve to links; model output is rendered as plain text, never as HTML or generated links. If a model omits valid citations, the chat labels up to three server-selected links as **Related portfolio sources**, not as citations. AI-generated claims are not independently fact-checked; use the linked sources for decisions.
- Portfolio topics, short evidence-backed keywords, and contextual follow-ups do not require Philip’s name. Follow-ups inherit their topic from previous user questions, not assistant text. Unclear or unrelated questions receive a brief guide without invoking a model.
- Future RAG: replace the retrieval implementation behind `createRetriever`, preserving the approved-source IDs, context budget, provenance, source conflict rules, and tests. Consider an offline chunk/index build or [Cloudflare Vectorize Free](https://developers.cloudflare.com/vectorize/platform/pricing/) only if real data growth makes lexical retrieval insufficient. No caching or vector infrastructure is provisioned.

### Live model selection

The chat's **Preferred model** menu defaults to **Auto**, which uses `AI_PROVIDER_ORDER` and each provider's default model. An explicit choice tries that model first, then the defaults of the other providers in their configured order if it fails before returning text. The answer displays the model that actually responded. Switching models does not clear the conversation or trigger inference on its own.

Direct model identity questions report the last answering model when available and distinguish it from the next model preference. The server resolves model labels from its configured catalog and answers without using inference quota.

`GET /api/chat` lists only configured model IDs and labels; it makes no provider or Redis requests. This is a configuration list, not a health check. When credentials are set and the provider is in `AI_PROVIDER_ORDER`, Groq lists both GPT-OSS variants and Workers AI lists GPT-OSS 20B and Qwen 3.8 27B. The cloud `*_MODEL` variables select the respective **Auto** defaults.

For extra local models, first confirm they are installed and fast enough on the desktop. Add their comma-separated tags to `OLLAMA_SELECTABLE_MODELS` (e.g. `qwen3.6:27b`); the default `OLLAMA_MODEL` is already listed. If using the signed gateway, also add the same tags under `vars` as `"OLLAMA_GATEWAY_MODELS": "qwen3.6:27b"` in `cloudflare/wrangler.local.jsonc`; keep the two default tags aligned. Deploy the updated Worker configuration before enabling extras on Vercel. Use the same settings locally in `.env.local` and restart the dev server to try them on localhost. A model that is not installed or does not respond before the deadline can trigger fallback.

### Failover and abuse controls

Default order is `ollama,groq,cloudflare`; unset or invalid providers are skipped. Ollama requires an explicit opt-in, an HTTPS origin, and either a Worker signing key or Access credentials. The local response-headers deadline is 1.5 s by default; first local text has a separate 6 s ceiling, including model startup. Groq and Cloudflare get 5 s and 6.5 s to first text respectively. All generation, including fallback, shares a 25 s deadline; the route has a 35 s Vercel cap. A client disconnect or Stop cancels upstream fetches. Warm instances cool down Ollama for at least 30 s after failure, and cloud providers respect bounded `Retry-After` or a quota cooldown. Cooldowns are per instance, not global. A cold instance can attempt Ollama again. No provider is tried after partial output: the UI keeps the partial answer and offers Retry. Retries take a new quota reservation.

A Redis Lua script atomically limits attempts to six per visitor per ten-minute fixed window, six globally per minute, and 48 globally per UTC day. It permits one generation per visitor and three globally across Vercel instances. Leases release after the response or expire after 40 s. Vercel's ingress IP (IPv6 grouped by /64) is HMACed; Redis sees the pseudonymous key, timestamps, counters, and random lease IDs, never messages or raw IP addresses. Use the same namespace for deployments that share a provider quota, and keep the demo disabled on public previews. Local development shares a single visitor bucket; do not host the API on another public runtime with that behavior. If Redis is missing or fails, chat fails closed and the rest of the site is unaffected.

The API validates JSON, roles and lengths, rejects cross-origin browser POSTs, handles obvious unrelated or injection prompts without inference, and accepts only known model IDs from the server's catalog. Visitors cannot supply endpoints, arbitrary model names, or tools. The signed gateway independently checks its model allowlist before forwarding. No heuristic or system prompt is a guarantee against misuse or hallucinations. For additional protection against floods of otherwise valid requests, use a [Vercel Firewall rate-limit rule](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) for `POST /api/chat` by source IP. Counters there are per region; this does not replace the Redis daily budget. [Turnstile Free](https://developers.cloudflare.com/turnstile/plans/) is viable if WAF plus quotas prove insufficient. It is not enabled; adding it requires server-side token verification and appropriate privacy notice.

## Free plans and terms

Official documentation reviewed 6 December 2026. Recheck account limits at activation; free plans have no guaranteed capacity or uptime. Do not enter a payment method, enable overage billing, or use a paid trial for this feature.

| Service | Free limit / restriction | Selection |
| --- | --- | --- |
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Shared project/account metrics; 300 s max Node function duration with Fluid Compute. [Fair use](https://vercel.com/docs/limits/fair-use-guidelines) limits Hobby to personal, non-commercial use; confirm the portfolio's use remains eligible. | Existing project and domain, Node 24.x. No hosting change. |
| [Upstash Redis Free](https://upstash.com/docs/redis/overall/billing) | One database, 250 MB, 500,000 commands/month, 10 GB bandwidth. Lua calls count individually. Adding a payment method moves free resources to paid plans. | Choose a Free EU region near the Vercel function where available; no replication needed. Redis failure disables chat inference. |
| [Groq Free](https://console.groq.com/docs/rate-limits) | Both GPT-OSS models list 30 requests/min, 1,000/day, 8,000 tokens/min, and 200,000 tokens/day per organization. Account-specific limits and rate headers control. | `openai/gpt-oss-20b`, or `openai/gpt-oss-120b`. [OpenAI-compatible streaming](https://console.groq.com/docs/openai), [model catalog](https://console.groq.com/docs/models). |
| [Cloudflare Workers AI Free](https://developers.cloudflare.com/workers-ai/platform/pricing/) | 10,000 Neurons/day across models, reset at 00:00 UTC. On Free, calls fail above allocation; Workers Paid bills excess. | [`@cf/openai/gpt-oss-20b`](https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/) (18,182 input / 27,273 output Neurons per million tokens). [`@cf/qwen/qwen3.8-27b`](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/) is available but consumes more. Direct streaming Chat Completions, not the non-streaming GPT-OSS Responses endpoint. |
| [Cloudflare Zero Trust Free](https://www.cloudflare.com/plans/sase-zero-trust/) | Intended for up to 50 users; subject to [Zero Trust terms](https://www.cloudflare.com/service-specific-terms-zero-trust-services). | One outbound desktop connector and a machine-to-machine Access service token; requires an existing domain/zone routed through Cloudflare. No router/NAS changes. |

Groq's [Services Agreement](https://console.groq.com/docs/legal/services-agreement) §3.1 permits integrating the API into a customer application for its end users; it does not permit reselling the account or passing the key to visitors. Check its eligibility, export, privacy, and [acceptable use](https://console.groq.com/docs/legal/ai-policy) terms. The EEA is covered in the agreement; this is not a Danish/EU-only processing guarantee. Cloudflare Workers AI is a globally served API subject to the [Self-Serve Agreement](https://www.cloudflare.com/terms/), applicable export restrictions and model terms. Neither service's docs establishes an EU-only free inference region or universal country availability. Verify account signup and lawful use from your location; never circumvent access restrictions. The [GPT-OSS multilingual evaluations](https://deploymentsafety.openai.com/gpt-oss/multilingual-performance) do not benchmark this Danish portfolio use case. Test representative Danish and English questions after configuring your keys; mocked tests do not measure model quality.

### Privacy

Chat is held in React memory and is lost on reload or clear. The application does not persist or log transcripts. The selected provider receives the question, bounded history, and selected public professional excerpts; if a request falls back, more than one provider may process the same input. Do not paste private candidate data, unreleased job ads, credentials, or contact details. Basic contact redaction is not a full data-loss prevention system. [Groq data controls](https://console.groq.com/docs/your-data) describe operational metadata and cases where content can be retained; enable zero data retention only if available on your plan and verify the setting before promising it. [Cloudflare Workers AI data usage](https://developers.cloudflare.com/workers-ai/platform/data-usage/) describes zero retention for standard stateless inference, subject to security and legal exceptions. Vercel and Cloudflare Access may retain infrastructure/security metadata. Do not enable body logging, an AI Gateway log/cache, or verbose Ollama/cloudflared debug logging for public traffic. Publish any privacy notice your use case requires.

Direct age questions can be answered without model inference when `AI_PHILIP_BIRTH_DATE` is set. The server calculates the age using the Europe/Copenhagen calendar and returns only the age. Keep the date out of Git and out of the knowledge base; do not put it in `NEXT_PUBLIC_` variables.

## Cloud-only setup

1. Keep the existing Vercel project on an eligible plan. Confirm the runtime and build use Node 24.x (the root `engines.node` also pins it).
2. In [Upstash](https://console.upstash.com/redis), create a **Free** Redis database; choose an appropriate primary region (e.g. Frankfurt if available). Copy the HTTPS REST URL and the standard read/write REST token, not a read-only token. Run `openssl rand -hex 32` and use the output as `AI_RATE_LIMIT_SECRET`. Do not add a payment method.
3. In [Groq Console](https://console.groq.com/keys), confirm the organization is on Free and create a key. Set `GROQ_API_KEY` and optionally `GROQ_MODEL`. Leave these unset if you cannot use Groq on Free under its terms. Cloudflare alone works.
4. In Cloudflare, remain on **Workers Free**. On **Workers AI → Use REST API**, copy the Account ID and create the scoped Workers AI token. The [REST instructions](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) specify Workers AI Read and Edit for a custom token, restricted to this account. Set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, and optionally `CLOUDFLARE_MODEL`. No Worker or AI Gateway is needed.
5. Set `OLLAMA_ENABLED=false`, `AI_PROVIDER_ORDER=groq,cloudflare`, and `AI_ENABLED=true` once Redis and at least one cloud provider are configured. The site builds without any keys, and defaults to the friendly unavailable state if no provider or limiter is configured.

### Environment variables

All are server-only. Never use `NEXT_PUBLIC_` for these or commit values.

| Variable | Required / default |
| --- | --- |
| `AI_ENABLED` | Explicit `true` to serve chat (otherwise disabled) |
| `AI_PHILIP_BIRTH_DATE` | Optional server-only `YYYY-MM-DD` value. Enable it only if the computed age may be published. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Required when enabled |
| `AI_RATE_LIMIT_SECRET` | Required, at least 32 characters of random secret; use the same value across instances |
| `AI_LIMIT_NAMESPACE` | `portfolio-ai`; same namespace for deployments sharing the quota, change only to intentionally isolate budgets |
| `AI_PROVIDER_ORDER` | `ollama,groq,cloudflare`; list only providers you want to use |
| `AI_MAX_OUTPUT_TOKENS` | `600`; allowed 150–600, includes upstream reasoning where metered |
| `GROQ_API_KEY`, `GROQ_MODEL` | Optional Groq; defaults to `openai/gpt-oss-20b` |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_MODEL` | Optional Workers AI; defaults to `@cf/openai/gpt-oss-20b` |
| `OLLAMA_ENABLED`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Optional; `false` by default, HTTPS origin only, model defaults to `qwen3.5:9b` |
| `OLLAMA_SELECTABLE_MODELS` | Optional comma-separated extra local model tags; up to five. For the signed Worker, mirror them in its `OLLAMA_GATEWAY_MODELS` binding. |
| `OLLAMA_GATEWAY_SECRET` | 32 random bytes, encoded as 64 lowercase hex characters; set on both the backend and the signed Worker. Takes precedence over Access credentials. |
| `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET` | Both needed only when using Access instead of the signed Worker; different from the Workers AI API token |
| `AI_LOCAL_CONNECT_TIMEOUT_MS` | `1500`; 250–5000 ms, deadline to upstream response headers |

### Optional desktop Ollama (Bazzite/Fedora, x86-64)

The existing Ollama API answered on loopback during repository inspection; `qwen3.5:9b` was present and `qwen3.6:35b-a3b` was not. There was also an existing Tailscale listener; this change does not touch it or use it for the portfolio. No changes were made to Ollama, the desktop network, or Cloudflare. Start with the installed 9B model. [Qwen3.6 35B-A3B](https://ollama.com/library/qwen3.6:35b-a3b) is a ~23 GB download; it will not fit entirely in 16 GB of VRAM. RAM offload or cold model load can cause fallback. Only download it if you want to test the trade-off; no model is pulled or desktop woken automatically.

1. On the desktop, check loopback and confirm the model without changing the Ollama installation:

   ```bash
   curl --fail --silent --show-error http://127.0.0.1:11434/api/version
   curl --fail --silent --show-error http://127.0.0.1:11434/api/tags
   ss -ltn '( sport = :11434 )'
   # Optional, only if the existing Ollama CLI is installed on the host:
   # ollama pull qwen3.6:35b-a3b
   ```

2. In Cloudflare Zero Trust Free, under **Access controls → Service credentials → Service Tokens**, create a dedicated expiring service token for Vercel. Under **Access controls → Applications**, add a **Self-hosted public** application for the **entire** dedicated hostname, e.g. `portfolio-inference.nuggit.dk`, **before** publishing DNS/tunnel ingress. Add a **Service Auth** policy that includes only this token. No Bypass, broad Allow, reusable desktop token, or API key in browsers. Keep the Access Client ID and Secret for Vercel only. See [service tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) and [self-hosted applications](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/).
3. In **Networks → Connectors → Cloudflare Tunnels**, create a [remotely managed Cloudflared tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/) on the Free plan. Add a published application route for the dedicated hostname, with path `^/api/chat$`, service type **HTTP**, and URL `127.0.0.1:11434`. Configure **Protect with Access** / origin Access JWT validation for the application audience as documented for the route. Do not add a catch-all origin or expose `/api/tags`, `/api/pull`, or any other route. Optionally add a Cloudflare WAF block for non-POST requests to the inference hostname. Existing DNS must be eligible for Cloudflare-hosted tunnel routing; don't move the portfolio's deployment or change incoming router ports. If the hostname cannot be authenticated first, leave Ollama disabled.
4. Install the [official Linux AMD64 standalone binary](https://developers.cloudflare.com/tunnel/downloads/) in your home directory (no rpm-ostree layering or desktop container). Store the **tunnel connector token** separately from the Access credentials. Run the connector in the foreground first:

   ```bash
   install -d -m 700 "$HOME/.local/bin" "$HOME/.config/cloudflared"
   curl --fail --location --show-error \
     https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
     -o "$HOME/.local/bin/cloudflared"
   chmod 755 "$HOME/.local/bin/cloudflared"
   "$HOME/.local/bin/cloudflared" --version
   read -rs -p 'Tunnel connector token: ' TUNNEL_TOKEN; printf '\n'
   (umask 077; printf '%s\n' "$TUNNEL_TOKEN" > "$HOME/.config/cloudflared/portfolio.token")
   unset TUNNEL_TOKEN
   "$HOME/.local/bin/cloudflared" tunnel --no-autoupdate run --token-file "$HOME/.config/cloudflared/portfolio.token"
   ```

   To run it while logged in, save `~/.config/systemd/user/portfolio-cloudflared.service` with the following content (create the directory with `mkdir -p ~/.config/systemd/user`). Stop the foreground instance, then run `systemctl --user daemon-reload && systemctl --user enable --now portfolio-cloudflared.service`. Do not enable wake-on-LAN or login persistence just for the assistant.

   ```ini
   [Unit]
   Description=Portfolio Cloudflare Tunnel
   [Service]
   ExecStart=%h/.local/bin/cloudflared tunnel --no-autoupdate run --token-file %h/.config/cloudflared/portfolio.token
   Restart=on-failure
   RestartSec=5
   [Install]
   WantedBy=default.target
   ```

5. Before enabling Ollama in Vercel, verify an unauthenticated POST cannot reach Ollama (expect Access 403 or an Access redirect, not an Ollama answer). Verify `/api/tags` does not reach the origin even with the service token. Then run one authorized streaming test with the service credentials held in your shell; do not paste them into shell history or screenshots:

   ```bash
   endpoint=https://portfolio-inference.nuggit.dk
   curl -sS -o /dev/null -w '%{http_code}\n' -X POST "$endpoint/api/chat"
   read -rs -p 'Access Client ID: ' CF_ACCESS_CLIENT_ID; printf '\n'
   read -rs -p 'Access Client Secret: ' CF_ACCESS_CLIENT_SECRET; printf '\n'
   access=(-H "CF-Access-Client-Id: $CF_ACCESS_CLIENT_ID" -H "CF-Access-Client-Secret: $CF_ACCESS_CLIENT_SECRET")
   curl -sS -o /dev/null -w '%{http_code}\n' "${access[@]}" "$endpoint/api/tags"
   curl --fail --show-error --no-buffer --max-time 25 "${access[@]}" -H 'Content-Type: application/json' \
     -d '{"model":"qwen3.5:9b","messages":[{"role":"user","content":"Say hello briefly."}],"stream":true,"think":false,"options":{"num_predict":30}}' \
     "$endpoint/api/chat"
   unset access CF_ACCESS_CLIENT_ID CF_ACCESS_CLIENT_SECRET
   ```

6. Set `OLLAMA_ENABLED=true`, `OLLAMA_BASE_URL=https://portfolio-inference.nuggit.dk`, the configured model tag, and both Access variables. Set `AI_PROVIDER_ORDER=ollama,groq,cloudflare`. Redeploy the preview, test both languages, then stop only your new connector with `systemctl --user stop portfolio-cloudflared.service` to check cloud fallback. Bring it back with `systemctl --user start portfolio-cloudflared.service`. A warm Vercel instance may keep the local provider in cooldown for another 30 s. Rotate/revoke both credential types if exposed. If the tunnel is not configured, leave Ollama out of precedence entirely.

### Optional Ollama connection without changing DNS (Workers VPC)

`nuggit.dk` uses Simply.com DNS. A direct Tunnel on a custom hostname normally requires a Cloudflare-managed zone; a [partial DNS setup](https://developers.cloudflare.com/dns/zone-setups/partial-setup/setup/) is not on Free. This alternative uses a dedicated `workers.dev` HTTPS gateway and a private VPC service connected over the desktop tunnel. It does not publish Ollama or change web, email, DNS, routers, or Tailscale. [Workers VPC is free during open beta](https://developers.cloudflare.com/workers-vpc/platform/pricing/). Stay on Workers Free and turn off the local provider rather than upgrade if pricing changes.

1. In Cloudflare, activate **Workers Free** without adding billing. Set up your account's `workers.dev` subdomain under **Workers & Pages**. In [Workers VPC → Tunnels](https://dash.cloudflare.com/?to=/:account/workers/vpc/tunnels), create a remotely managed tunnel named `portfolio-ollama`. Copy its **connector token**, but do not add a public hostname or a subnet route. The signed gateway does not require Zero Trust Access or a payment profile.
2. On the desktop, install the connector and user unit from the previous section if they do not already exist. Save the connector token in the file the unit expects and start the unit:

   ```bash
   install -d -m 700 ~/.config/cloudflared
   read -rs -p 'Tunnel connector token: ' TUNNEL_TOKEN; printf '\n'
   (umask 077; printf '%s\n' "$TUNNEL_TOKEN" > ~/.config/cloudflared/portfolio.token)
   unset TUNNEL_TOKEN
   systemctl --user daemon-reload
   systemctl --user enable --now portfolio-cloudflared.service
   ```

3. In **Workers VPC → VPC Services → Create**, use name `portfolio-ollama`, that tunnel, IPv4 `127.0.0.1`, service type **HTTP**, custom HTTP port `11434` and no HTTPS port. Copy the **VPC Service ID**, not the tunnel ID. Only the VPC binding uses this origin. Cloudflare selects the upstream host and port from the binding, not the incoming HTTP request.
4. Copy the Worker configuration and set `service_id` to the VPC Service ID. Leave `workers_dev` and `preview_urls` false and the audience empty for the first deployment, which creates the Worker without publishing a public endpoint:

   ```bash
   cp -n cloudflare/wrangler.example.jsonc cloudflare/wrangler.local.jsonc
   npx --yes wrangler@4.171.0 login
   npx --yes wrangler@4.171.0 deploy --config cloudflare/wrangler.local.jsonc
   ```

   These commands deploy the separate Worker only, not the Vercel portfolio. Use the same Cloudflare account as the VPC service. For accounts with multiple selections, add its `account_id` to the local Worker configuration.
5. Generate a separate signing key and set it as a Worker secret **before** enabling `workers.dev`. This writes a new ignored `.env.development.local` without overwriting an existing file:

   ```bash
   (set -o noclobber; umask 077; printf 'OLLAMA_GATEWAY_SECRET=%s\n' "$(openssl rand -hex 32)" > .env.development.local)
   node --env-file=.env.development.local -p 'process.env.OLLAMA_GATEWAY_SECRET' \
     | npx --yes wrangler@4.171.0 secret put OLLAMA_GATEWAY_SECRET --config cloudflare/wrangler.local.jsonc
   ```

   If `.env.development.local` already exists, add the key to it in your editor instead of overwriting it. Do not copy the key into `wrangler.local.jsonc`, a `NEXT_PUBLIC_` variable, the repo, or any logs. The Worker verifies HMAC-SHA-256 of the fixed method/path, timestamp and exact UTF-8 request body using Web Crypto. It rejects unsigned, modified, and more than 30-second-skewed requests before contacting Ollama. TLS protects signatures in transit; they are not one-time nonces. The key stays server-side and is never sent as a header or forwarded to Ollama.
6. Keep `OLLAMA_GATEWAY_MODEL` at `qwen3.5:9b` for the first live test, leave `OLLAMA_ACCESS_AUDIENCE` empty, and enable `workers_dev`. Keep preview URLs disabled. Deploy the Worker, and verify that unauthenticated `POST /api/chat` returns `403`:

   ```bash
   npx --yes wrangler@4.171.0 deploy --config cloudflare/wrangler.local.jsonc
   curl -sS -o /dev/null -w '%{http_code}\n' -X POST "https://<worker-hostname>/api/chat"
   ```

7. Set `OLLAMA_BASE_URL` to the Worker's HTTPS origin (without `/api/chat`), `OLLAMA_ENABLED=true`, `OLLAMA_MODEL=qwen3.5:9b`, and `AI_PROVIDER_ORDER=ollama,groq,cloudflare` in `.env.local` or protected Vercel Preview. Set the same `OLLAMA_GATEWAY_SECRET` in Vercel Preview as a server-only secret. Upstash is still required by the portfolio route. Hold off on deploying the portfolio to Production until you've verified an authenticated stream and cloud fallback when the new desktop unit is stopped.

   If you already have a Zero Trust subscription, you can optionally use an [Access-protected Worker](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) instead. Protect all traffic with only the dedicated Service Auth token, set `OLLAMA_ACCESS_AUDIENCE` to that application's AUD tag, and use the two `CF_ACCESS_CLIENT_*` values on the backend instead of setting `OLLAMA_GATEWAY_SECRET`. [Cloudflare's onboarding](https://developers.cloudflare.com/cloudflare-one/setup/) asks for payment details even when the Zero Trust plan is Free. The signed mode above avoids that step.

## Local development and verification

```bash
npm ci
cp .env.example .env.local  # Only on first setup; do not overwrite existing credentials.
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

If Chrome is already installed on Bazzite, use `PLAYWRIGHT_CHROME_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e` instead of downloading Chromium. Unit tests use the real public PDFs and mocked provider/Redis transports. Browser tests use the built portfolio and mock chat responses, including split chunks, error, and abort paths. None needs real vendor credentials or consumes inference quota.

## Deploy on Vercel without triggering production early

1. In **Project → Settings → Build and Deployment**, keep Next.js selected and set Build Command to `npm run build` if an override is in use. In **Functions**, choose a region near your Redis primary when appropriate; this controls Vercel execution, not vendor inference location. `vercel.json` enables client cancellation only for the chat route.
2. In **Project → Settings → Environment Variables**, add the secrets and settings first to a protected Preview scope. Avoid syncing secrets to a public demo or enabling verbose request logging. Push a **feature branch** after review and use its preview URL. No production deployment is needed for review.
3. In the preview, verify Danish and English answers against the cited sources, a junior-role job comparison, source links, mobile layout, and interruption with Stop. Check usage in the provider and Upstash dashboards. To validate the no-desktop path, keep `OLLAMA_ENABLED=false` in Preview or stop the new connector while a cloud provider is configured. Live vendor integration and account limits require this manual step.
4. After approval, mirror the required values into Production and merge through the repository's existing GitHub deployment process. Vercel environment changes take effect on a new deployment. Emergency disable: set `AI_ENABLED=false` and redeploy or roll back. Never turn on paid billing to fix an exhausted quota.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| `CV extraction failed` | Read the nested error for the particular file/section. Verify both documents contain selectable text and the expected professional column headings. Update the parser and tests if the template changed. |
| `503` before any stream | `AI_ENABLED`, Redis URL/write token/secret, recognized configured model IDs, provider API tokens, and Vercel IP header trust. Verify the environment was redeployed. |
| `429` from `/api/chat` | Visitor or global quota/concurrency limit; the `Retry-After` header reports a wait in seconds. UTC-day quota resets at midnight UTC. |
| Ollama skipped or consistently falls back | Endpoint must be HTTPS, Access service token must be active, `/api/chat` must be allowed, installed local model tag must match. Cold models may miss the response-headers deadline; start with 9B, or prefer cloud first. |
| Response interrupted | Try again; another provider is not substituted mid-answer. Provider transport errors, timeouts, disabled credentials, and output limits are separate from site availability. |
| Date differences or weak citations | Check both CVs and the linked portfolio page first. Correct the underlying documented facts and rebuild. Validate Danish usage with a live model after setup. |
