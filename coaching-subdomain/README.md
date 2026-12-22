# Tim ADHD standalone coaching site
Live: https://coaching.timadhd.com/
Cloudflare Worker: timadhd-coaching-site. Static assets only; deployment must not change apex timadhd.com or Late Diagnosed.
The public site links to the 20-minute free intro and $40/45-minute appointment preparation sessions in Cal.com. Both links use Google Meet via the separate booking integration. Scholarship email / tipping are visible but not active until their respective integrations are tested. Articles are intentionally absent.
Deploy: run `wrangler deploy --dry-run`, then `wrangler deploy` from this directory with approved Cloudflare credentials.
No secrets belong in this repository.
