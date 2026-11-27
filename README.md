# Teeny Arcade

A small, account-free Go Fish table for two to four friends. Create a room, copy its invite, and open it in another browser profile. The host chooses Go Fish and deals. Keep the same room for the next round.

## Run locally

Install mise; mise.toml pins Node and pnpm. From the repository root:

```sh
mise trust
mise install
eval "$(mise activate bash)"
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:8787. Vite with Cloudflare’s plugin runs the Worker, static assets, WebSockets and SQLite-backed room objects locally. Local state lives under .wrangler/state. Vite refreshes the browser after client changes.

```sh
pnpm check
pnpm test
pnpm exec playwright install --with-deps chromium
pnpm e2e
pnpm build
pnpm exec wrangler deploy --dry-run
```

Browser tests start a separate Vite/workerd server on port 8791. Set CHROMIUM_PATH to an installed Chromium executable to use it instead of the Playwright download.

## Deploy manually with GitHub Actions

1. In Cloudflare, select the intended account. In Workers & Pages, copy **Account ID** from Account Details. Configure the account's workers.dev subdomain if this is its first Worker.
2. Open **Account API tokens → Create Token → Permission policies → Edit Cloudflare Workers**. Restrict Account Resources to the deployment account. This app uses workers.dev and SQLite Durable Objects and has no zone route. Review the permissions and create the token. [Cloudflare’s Wrangler authentication guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)
3. In this repository open **Settings → Secrets and variables → Actions**. Under **Secrets**, create repository secret `CLOUDFLARE_API_TOKEN`. Under **Variables**, create repository variable `CLOUDFLARE_ACCOUNT_ID`. The deployment workflow reads those exact locations.
4. Open **Actions → Deploy to Cloudflare → Run workflow**, choose **main** as the revision, and confirm **Run workflow**. The deploy step prints the Worker URL. With an authenticated GitHub CLI, the equivalent is `gh workflow run deploy.yml --repo samwightt/teeny-arcade --ref main`.
5. GitHub requires deploy.yml to exist on the repository's **default branch** for manual dispatch. The first push made feature/go-fish the default and included this workflow. Selecting main in the run dialog deploys the reviewed main revision. If moving to a different default branch later, include .github/workflows/deploy.yml there. [GitHub workflow dispatch reference](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onworkflow_dispatch)

Pushes and pull requests run CI. Only a manual dispatch runs the deployment workflow. The Worker name is teeny-arcade. Wrangler applies the v1 SQLite Durable Object migration on the first deployment.

## Deploy manually from your computer

From the revision you intend to release, run `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm test`, and `pnpm build`. Preview packaging with `pnpm exec wrangler deploy --dry-run`. When ready to publish, run `pnpm exec wrangler login`, confirm the target account with `pnpm exec wrangler whoami`, then run `pnpm run deploy`. For a non-interactive shell Wrangler also accepts CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment.

## Play

Two players receive seven cards each. Three or four receive five. Ask one opponent for a rank you hold. Take every match and ask again, or fish one card from the pond. Drawing the requested rank gives you another turn. A set of four becomes a book immediately. On an empty-hand turn, draw one card if available. Skip empty seats when the pond runs out. If a player has nobody to ask, the next seat draws a card if available. The round ends with all 13 books collected. Highest book count wins, including shared wins.

The invite identifies a room. A separate, room-specific HttpOnly cookie reclaims a browser’s seat for up to 30 days. Clearing cookies loses that seat. A disconnected player can return to take their turn. The Durable Object persists the table and validates the revision, sender, target, and rank before committing a move. Each connected seat receives its own hand, public counts and books. React holds the latest snapshot and the current form selections.

To exercise the packaged build locally, run `pnpm build` followed by `pnpm exec wrangler dev --local --config dist/teeny_arcade/wrangler.json --port 8793`. Open http://localhost:8793. To repeat the four-seat completion test against that server, run `TEST_BASE_URL=http://127.0.0.1:8793 pnpm e2e -t "play a complete"` in another shell.
