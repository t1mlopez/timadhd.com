# timadhd.com NAS migration

`public/` contains the static site from the supplied NAS export. Deploy it on Cloudflare Pages from `main`, with **no build command** and **`public` as the output directory**. The existing homepage and `/coaching/`, `/dashboard/`, `/host/`, `/host/dashboard/`, `/overlay/`, and `/tv/` paths are included.

The archived root `index.html` is copied without modification. The coaching page contains the existing external Koalendar booking link. Embedded TikTok, Twitch, Discord, YouTube, and TikFinity content remains externally hosted.

The NAS PHP endpoints are deliberately excluded. `live-toggle.php` contains a hardcoded secret and a LAN-only check, and it writes `assets/live.svg` and `live.json`. The current homepage and coaching page do not reference those files. If the old live badge is still needed, implement it with a deliberate authenticated mechanism and rotate the NAS secret before enabling a replacement. Cloudflare Pages does not execute PHP.

Old nested ZIP archives, an embedded `.git` directory, developer backups, diagnostic endpoints, and test tooling are not published. The original NAS ZIP remains the source for rollback. The host dashboard includes distinct nightly and beta versions: review their intended public accessibility before production cutover.

**Production:** Cloudflare Pages serves `timadhd.com` from `timadhd-com.pages.dev`. `www.timadhd.com` redirects to the apex with its path and query string retained. The web CNAMEs point to Pages; Microsoft 365 mail and verification records were preserved. Commits to `main` trigger deployments. PHP endpoints and the NAS WebSocket service were not migrated; test those features separately. Workers Paid and extra logging were not enabled.
