# MarketSpace

An interactive historical observatory for the S&P 500 and Nasdaq Composite. Explore 245 astrological conditions and two annual top-ten baskets, compare active and inactive days, and inspect macro releases and company filings. The archive ends on December 18, 2026. There is no live feed.

![MarketSpace artwork](public/apollo.webp)

## Run and deploy

Use a current browser with DecompressionStream. From the repository root, run `python -m http.server 8000 --directory public` and visit http://localhost:8000. Run `node test.mjs` with Node 22.12 or newer to verify the archived results and model eligibility checks.

Deploy from a machine authenticated to a Cloudflare Workers Free account with `npx wrangler@4 deploy`. The included wrangler.jsonc serves public/ as static assets on workers.dev. No build, server script, database, paid AI binding, custom domain, scheduled job or project secret is required. Keep the free plan, avoid paid add-ons and review [static asset pricing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) if service terms change. For updates repeat the deployment after pulling main.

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
