# MarketSpace

An interactive historical observatory for the S&P 500 and Nasdaq Composite. Explore 245 astrological conditions and two annual top-ten baskets, compare active and inactive days, and inspect macro releases and company filings. The archive ends on December 18, 2026. A separate forward test can be refreshed manually.

![MarketSpace artwork](public/atlas.webp)

## Run and deploy

Use a current browser with DecompressionStream. From the repository root, run `python -m http.server 8000 --directory public` and visit http://localhost:8000. Run `node test.mjs` with Node 22.12 or newer to verify the archived results and model eligibility checks.

Deploy from a machine authenticated to a Cloudflare Workers Free account with `npx wrangler@4 deploy`. The included wrangler.jsonc serves public/ as static assets on workers.dev. No build, server script, database, paid AI binding, custom domain, scheduled job or project secret is required. Keep the free plan, avoid paid add-ons and review [static asset pricing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) if service terms change. For automatic deployment, use the GitHub Actions workflow below.

### GitHub to Cloudflare

1. Use a Cloudflare Workers Free account with a workers.dev subdomain enabled. Create an [Edit Cloudflare Workers token](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/) scoped to the intended account.
2. Save CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID as [repository Actions secrets](https://github.com/amiddlebrook/MarketSpace/settings/secrets/actions). Never commit a token.
3. Run [Test and deploy MarketSpace](https://github.com/amiddlebrook/MarketSpace/actions/workflows/deploy.yml) on main. Its summary shows the verified workers.dev URL and commit, or an explicit no-deployment message when credentials are absent. No second Cloudflare Git integration is needed.

The workflow also runs after pushes to main and successful manual forward updates. It tests the current main revision using Node, Python and Chrome at 390 and 1440 pixels. Only the tested revision is published. Production runs are serialized. The public-repository check skips private repositories to avoid metered private runner minutes. Keep the repository public and use standard GitHub-hosted runners. Wrangler checks the static bundle in dry-run mode. A separate connection job reports missing credentials by name and marks deployment as skipped. A green check alone does not establish that a site is live.

## Try the study

1. Select 50Y and Mars direct. Compare its exposure with the index and the inactive-day gap.
2. Choose the accuracy or combined basket and compare compounded active returns against holding the index during the covered period.
3. Open Event Atlas and run the April 2025 replay. The same Venus–Mars aspect was active during selloffs and the rebound. Select an event overlay, then choose Overlay events only in Patterns to compare conditions on those dates.
4. Import optional UTF-8 CSV rows headed `date,event` with one unique trading date per line, no embedded commas, ISO dates and labels up to 120 characters. The layer clears on navigation away or reload. Export the current chart as CSV for session flags and daily price returns.

The local archive is gzip-compressed JSON. dates are session endpoints, m contains daily percentage returns, g contains zero-based active indices and events maps dates to releases, filings and basket flags. Inputs are the prior Cumulative Market Charts and Market Timing and World Events studies. The original close indices were shifted by one to associate each return with its ending close. See [sources](public/sources.csv) and [original research notes](public/method.txt). The notes describe the wider research package. Only the data required for this app is included.

Macro coverage begins in 2002. Company filing dates start in 2007 or 2016 for Alphabet. Event comparisons use index returns. For individual stocks only full-sample filing averages are included. Multiple events are counted once. Epoch windows overlap and end at the chosen date. Ranking quarters are equal-count slices of the sample, not calendar quarters. Small groups, selection bias and serial dependence can dominate apparent patterns. No causal or predictive inference is implied.

## Optional analysts

The app works without AI. On an HTTPS deployment, connect through [OpenRouter OAuth PKCE](https://openrouter.ai/docs/guides/overview/auth/oauth). Approval returns a user key to this tab. Disconnect clears the local copy. Revoke the key in OpenRouter to invalidate it. Use a free account with no funded balance or automatic top-ups for an independent cost guard. Never commit credentials.

The browser queries the catalog at dialog open and before inference. Only text-capable IDs ending in :free with explicit zero input and output costs and no nonzero price fields qualify. The preferred list is Nemotron 3.5 Super VL, Intellect 4 and Raven 1, followed by context length. This is a preference order, not a quality benchmark. Requests cap provider prices at zero. The app tries at most five candidates, excludes failed IDs until refresh or reload, and stops on account errors. No paid fallback. Service availability and quotas can change.

The three roles are prompt presets. Only an aggregate study summary goes to OpenRouter and its selected provider on demand. Imported event names and raw rows are not sent. The app has no analytics or server-side key storage.

## Symbol Lab

The Enneagram, Tree of Life and seven chakras are interactive diagrams for 9-, 10- and 7-session cycles. The first return date (December 20, 1976) is position one. The position is the zero-based session index modulo the number of points, plus one. This is an experimental indexing choice. The cyclic order does not encode a religious assertion or follow the connecting paths. Switching markets, changing windows and filtering events preserve the index. The early and late halves are both exploratory. A shared direction can occur by chance.

## Forward test (manual only)

The historical chart is frozen. Forward test uses a separate public/forward.json ledger. To start, run Refresh forward test from GitHub Actions on public main, or use Python 3.12 in a virtual environment and run these commands at the repository root.

```sh
python -m pip install -r requirements.txt
python -B test_refresh.py
python -B refresh.py
node test.mjs
```

Publish the updated ledger before the prior close of any counted return and redeploy the static assets. A local run requires committing public/forward.json. The manual workflow commits the file and its successful completion triggers the deployment workflow. Repeat to settle published outcomes and record subsequent dates. No scheduled refresh or SEC requests are enabled.

The script checks the calculated conditions against December 8–18, 2026, then precomputes future XNYS closes over roughly two weeks. Conditions use Swiss Ephemeris Moshier positions at the scheduled close. The two top-ten baskets retain their 2026 members. Cycle positions advance by exchange sessions since the archive. Keep the calendar current and check unexpected exchange closures before interpreting results.

Calls are hypothetical up-day tests for every active condition, cycle position and their intersections. The recorded timestamp must precede the prior close. Check the Git commit timestamp independently before treating a result as prospective. Choosing a winner after seeing outcomes is still exploratory. Pick a primary rule and evaluation horizon in advance. The hit rate counts strictly positive returns among called sessions and tracks the all-session base rate separately. No-call sessions are excluded from hits. Only direction and 1% movement flags are saved from FRED SP500 and NASDAQCOM. Missing prices stay pending. Previously scored results remain unchanged. CPI, jobs and Fed dates use published archive links and may lag or be incomplete. Event subsets can change. No live corporate filing data is fetched.


## Further cycle experiments

In Symbol Lab, the inner path follows 1 → 4 → 2 → 8 → 5 → 7 → 1, and the triangle follows 9 → 3 → 6 → 9. One trading session advances one edge. These are six- and three-session periodic tests. Relabeling nodes would preserve the statistics. The separate octave covers twelve trading sessions with step sizes 2, 2, 1, 2, 2, 2, 1. The golden phase is the fractional part of the zero-based trading index divided by φ, grouped into eight equal sectors. Each position can be selected alone or intersected with the astrological condition in Forward test.

Fibonacci and rounded powers of φ define two historical lag lists. For each eligible endpoint, compare the return direction with that many sessions earlier. The earlier date may precede the selected window but must be in the archive. Flat reference days are excluded. Expected agreement is the product of the two up frequencies plus the product of the two down frequencies. Reported gaps are observed agreement minus expected agreement in percentage points. The overlapping pairs and multiple hypotheses make this exploratory. These are experimental mappings, not established financial implications of the traditions.
