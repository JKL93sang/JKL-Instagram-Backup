# JKL Instagram Backup

## Official release v1.5.120 — HTML-first Story SOLO, real Instagram compatibility UNVERIFIED

**Official Tampermonkey installer / automatic updates:** [JKL Instagram Backup v1.5.120](https://raw.githubusercontent.com/JKL93sang/JKL-Instagram-Backup/main/JKL_Instagram_Backup.user.js). `@updateURL` and `@downloadURL` both use GitHub `main`; maintain **one enabled installation** with unchanged `@name` and `@namespace`. If no JKL userscript is installed, this is a one-time installation, not an update to a deleted copy.

**v1.5.120 user-approved release:**
- A user-clicked Story SOLO attempts **already-observed first-party Story response**, then **reels_media metadata preloaded in the page's inline HTML**, then — if absent and unambiguous — one visible HTTPS CDN media file. It does **not** make a new Story GraphQL/media-info request. Native/HTML owner identity and displayed media must match, including for a blob-backed video when its authentic native poster and MP4 URL are present in preloaded metadata.
- If only a visible CDN URL is known, the filename explicitly says `STORY VISIBLE NON INDEXEE`: this does **not** prove the original Instagram media ID/date or complete a Story archive. Ambiguous assets, unknown/foreign owners, nonrecoverable blob videos and challenges fail closed.
- The script includes **local numeric-only diagnostic counts on a SOLO failure**, without logging raw Story JSON, cookies, account identifiers, CDN URLs or private media paths. No extra network requests are created by this diagnostic.
- **Evidence boundary:** latest [GitHub CI #52985538936](https://github.com/JKL93sang/JKL-Instagram-Backup/actions/runs/52985538936) passed **64/64 offline checks** on the experimental source. The release PR and post-merge CI must also pass. **Actual current Instagram/Firefox functionality has NOT been verified** by these checks. This release was expressly authorized for a narrowly limited real user test, after the v1.5.119 SOLO attempt failed.
- **Account protection:** two suspensions have occurred. Avoid full SCAN, repeated SOLO attempts, API/HAR experiments or bypassing challenges. Stop immediately at any CAPTCHA/feedback_required/429/restriction. An account recovery does not guarantee Instagram will accept another test. Never confuse a successful browser download callback with a verified complete archive.
- PROFILE discrepancy (122 expected vs 121 proved) and missing sixth carousel child are separate, still `INCOMPLETE`; 170 eligible PARTIAL media do not prove their existence on disk. No RESET or migration is performed by upgrading.

[Story issue #34](https://github.com/JKL93sang/JKL-Instagram-Backup/issues/34) · [Experimental development PR #37](https://github.com/JKL93sang/JKL-Instagram-Backup/pull/37) · [canonical Notion MASTER](https://www.notion.so/3da2dbf192c581adb562fc7396e748f7)

---

## Previous release v1.5.119 — offline-qualified, real Instagram compatibility UNVERIFIED

**Historical v1.5.119 documentation (do not reinstall an older release):** [Use the current GitHub main userscript](https://raw.githubusercontent.com/JKL93sang/JKL-Instagram-Backup/main/JKL_Instagram_Backup.user.js). Both `@updateURL` and `@downloadURL` point to the same `main` source. **Never install a DRAFT/test branch as a second script.** If the user removed both earlier copies, this is a fresh single installation, not an update to a nonexistent script.

**Release scope and known limitations:**
- The native Story viewer routes `/stories/<username>/` and `/stories/<username>/<mediaId>/`, Story scans and Highlights now use only exact, recent, identity-verified responses that Instagram itself loaded in the browser. The script no longer issues the previously failing synthetic standalone Story/Highlight GraphQL request. If no verified native data is present, the function **fails closed with `INCOMPLETE`** rather than guessing or silently declaring completion.
- Partial authenticated profile/carousel recovery includes earlier v1.5.110–1.5.118 fixes; the historic example **121 verified PROFILE parent posts vs Instagram's 122 counter** remains **INCOMPLETE**. Five individually verified accessible children of one six-count carousel can be eligible for **PARTIAL**; 170 eligible units are **not** proof that 170 files exist on disk or that the sixth child has been found.
- **Verification boundary:** GitHub CI [#530](https://github.com/JKL93sang/JKL-Instagram-Backup/actions/runs/52884657846) passed 62/62 checks on the v1.5.119 experimental source, with wholly offline synthetic browser responses. Live Firefox behavior of this newer native Story flow **is not verified**, and CI success does **not** establish that the account is safe from an Instagram restriction.
- The owner reported two prior account suspensions and a 2026-11-13 appeal. Real-account testing must remain minimal, avoid any repeated full scans/HAR/API experimentation, and stop at any restriction, CAPTCHA, challenge or unusual warning. Publishing to `main` is **not** authorization for uncontrolled live testing.
- No reset/migration of Tampermonkey local data or downloaded folders is performed by upgrading. Removing scripts before this release may affect extension-local data; installation or CI cannot prove the old local ledger was preserved.

[Source and prior development PR #35](https://github.com/JKL93sang/JKL-Instagram-Backup/pull/35) · [Story incident #34](https://github.com/JKL93sang/JKL-Instagram-Backup/issues/34) · [v1.5.118 PROFILE recovery PR #32](https://github.com/JKL93sang/JKL-Instagram-Backup/pull/32)

---

## Previous stable v1.5.109 — Firefox-verified historical release

**Historical v1.5.109 source (review only):** [commit 624e7f8d](https://github.com/JKL93sang/JKL-Instagram-Backup/blob/624e7f8d1fd4eab545a3f8f64b54b9fd5e5e280d/JKL_Instagram_Backup.user.js). For installation use v1.5.119 above, not the historical snapshot.

- **Story SOLO:** Instagram may open the real Story viewer as `/stories/<username>/`, without a numeric media ID. The floating download button now appears there; on click, the script retrieves authenticated same-account Story data and identifies the actual visible item. It refuses ambiguous choices or a changed viewer rather than downloading a guessed Story.
- **Real Firefox acceptance:** the user verified the floating button and successful one-click Story download on v1.5.107. Stable v1.5.109 ships the same verified Story logic with the official `main` update/download URLs. Full [Userscript CI #445](https://github.com/JKL93sang/JKL-Instagram-Backup/actions/runs/43357865982) passed.
- **Known limitations remain visible:** a private account may have a main PROFILE proof gap (example: 110/122) and a TAGGED carousel with one unavailable child (76/77). Those scans remain `INCOMPLETE`. No source identities, media IDs or file presence are invented; historical ledger receipts do not prove physical file existence.
- **No failed experiments:** the bounded PROFILE viewport sweep and carousel-fragment union tested in v1.5.108 produced no new media and were **not merged into stable**. See [evidence issue #22](https://github.com/JKL93sang/JKL-Instagram-Backup/issues/22).
- **Updates and duplicates:** both `@updateURL` and `@downloadURL` point to `main`. Disable any older TEST-branch copy and keep **only one JKL Instagram Backup userscript enabled**. Do not reset the local media database or delete folders when upgrading.

[Full v1.5.109 release notes](docs/RELEASE_V1_5_109.md) · [Merged release PR #21](https://github.com/JKL93sang/JKL-Instagram-Backup/pull/21) · [Previous stable v1.5.105 backup](https://github.com/JKL93sang/JKL-Instagram-Backup/tree/backup/main-v1.5.105-2026-11-13)

---

## Previous stable v1.5.105 — historical release notes

**Historical v1.5.105 source:** [Review the preserved pre-release snapshot](https://github.com/JKL93sang/JKL-Instagram-Backup/tree/backup/main-v1.5.105-2026-11-13). **For installation use the current v1.5.109 stable link above**, not the historical version.

Historical note: v1.5.105 already used the stable `@name` and `@namespace`. The current official `main` now reports **v1.5.109**. Do not run this historical code alongside the current stable script.

### Main changes since stable v1.5.78

- **PROFILE completion without fabricated pagination:** A public or native PROFILE timeline must independently establish its real server-end and account identity. When the authenticated main grid still has a small gap, only **individually verified, same-account, same-ID, same-shortcode, complete POST media-info responses** may supplement that gap. Missing/contradictory evidence keeps the scan `INCOMPLETE`; independent REELS never fill a main PROFILE gap. A partially virtualized DOM cannot invalidate otherwise proven PUBLIC/native roots.
- **Verified SOLO on individual media:** Single POST, multi-photo carousel, accessible REEL and STORY downloads have been checked in real Firefox use. Per-media floating/panel actions and normal folder naming are kept. Age-gated or inaccessible content is **not** bypassed.
- **Folder index vs successful download callback:** `GM_download.onload` is a *session receipt*, **not evidence that a file exists in the chosen folder**. `Files`, `IDs` and indexed-disk matches are rebuilt from the files actually selected through `SCAN LOCAL FOLDER`. The historical batch ledger and SOLO receipts have different scopes; SOLO does not append to the batch ledger.
- **Expanded diagnostics and archive interface:** Scrollable UI, displayed log capacity 2,000 and exportable archive up to 50,000 entries, source evidence in the JSON manifest, useful scan and download progress. Distinct POSTS / REELS / HIDDEN / FAN CLUB / HIGHLIGHTS folders and media identity rules remain protected.
- **Safer incomplete archives:** Partial download controls require exact evidence for each eligible media unit; a counter, a DOM link or the presence/absence of an independent REELS tab never authorizes an unsupported `COMPLETE`.

### Real-world verification and remaining limitation

**Verified in Firefox on 12 November 2026:** `@petit._tigre` PROFILE main 117/117, 115 roots from completed PUBLIC/native timelines plus two independently verified POST carousels, REELS 361, OWNED hydration 426/426, **789 media units**, all selected coverage guards true and `SCAN FINISHED — COMPLETE`. Both extra carousels were successfully saved with SOLO; the user reported a local folder-index total of 789. Full automated GitHub Actions regression suite also passed on the release branch.

**Not yet separately browser-accepted:** the exact new UI `Session callbacks` behavior for a genuinely missing **batch `DOWNLOAD MISSING`** file. Synthetic tests pass, but this one count/index distinction still deserves an ordinary small real-batch check when useful new media appears. It does **not** warrant re-downloading an existing archive. Scan `COMPLETE` confirms the *available source inventory* under its configured guards, **not cryptographic integrity of local file bytes**.

Detailed notes: [v1.5.105 stable release notes](docs/RELEASE_1_5_105.md).

---

## Previous stable v1.5.78 — PROFILE/REELS proofs and highlight archive layout

**Historical note:** the official `main` installer now serves **v1.5.109**, not this old v1.5.78 snapshot.

The userscript retains its existing Tampermonkey `@name` and `@namespace`. Both `@updateURL` and `@downloadURL` now point to the **official `main` branch**, not an experimental branch. Existing installations following `main` should now be offered **v1.5.109** at the next update check. If an older test installation still follows a branch, open the official URL once, verify the `main` URLs in Tampermonkey and leave only one enabled script.

### Changes from v1.5.70

- **Public PROFILE first:** An identity-matched, completed public timeline may establish the main PROFILE grid when its exact media count and hydrated roots reconcile. Native authenticated capture remains the fallback for ambiguous, private or incomplete timelines.
- **Independent REELS proof:** Completion of PROFILE does not imply completion of REELS. When the REELS navigation is absent, an empty feed is accepted *only* if the authenticated profile API explicitly reports zero clips, the verified public timeline and all owned/hidden/reel evidence agree, and no contradictory signal exists. Missing/ambiguous data still leaves the archive `INCOMPLETE`.
- **HIGHLIGHTS:** Each reel collection is identified by its Instagram ID; folders use `title [reel ID]`. Repeated titles get separate destinations; renaming the Instagram highlight does not create a second collection in the archive index. Firefox cannot automatically rename an existing local folder selected via a read-only directory scan.
- **Download integrity:** Common authorization policies for complete and evidence-bounded partial downloads, per-file provenance, and directory-aware local archive indexing. A `GM_download` callback alone cannot guarantee that Firefox actually created the requested nested folders.
- **Safety:** No guessed static GraphQL fallback, no automatic bypass of private content, and no assumption that an absent REELS tab means zero clips.

**Validation status:** Automated GitHub Actions regression and orchestration tests passed before publication. Real-browser compatibility of the v1.5.78 PROFILE/REELS completion path is **not yet verified**. Review actual server metadata and the final scan outcome before trusting `COMPLETE`.

## Previous stable v1.5.70 — one file per media, FAN CLUB / HIDDEN routing

This release combines the v1.5.68 verified subscriber-partial backup (successfully tested on a real authenticated session) with the new single-file archive layout. **The new routing is covered by CI tests; it has not yet been verified on a new live browser download.**

- `subscription_media_visibility=fan_club` confirmed by authenticated media-info → `<profile> - FAN CLUB/`.
- Other authenticated `CONNECTED_HIDDEN_AUTHORIZED` candidates → `<profile> - HIDDEN/` (flat, no extra subfolders).
- Public posts / reels → `<profile> - POSTS/`, `<profile> - REELS/` respectively. Public-shadow discovery alone does not make content HIDDEN.
- **One physical file per media ID in the selected folder**. Media type, visibility, provenance, and archive category remain in the ledger and manifest.
- **No deletion or automatic migration** of earlier duplicates. An existing old copy in POSTS or HIDDEN does not count as a file already in FAN CLUB; the local-folder index checks the actual target folder. Check and consolidate historical duplicates manually only after the correctly classified file exists.
- Profile `COMPLETE` safeguards are unchanged. The separate **DOWNLOAD SUBSCRIBER VERIFIED (PARTIAL)** control permits only authenticated media already validated at scan completion and keeps the overall verdict `INCOMPLETE`.
- Verified browser baseline from v1.5.68: **65 verified fan-club roots**, **178 downloadable media**, **356/356 writes** (main + legacy duplicate HIDDEN copies) succeeded and files were confirmed readable. The new v1.5.70 policy writes **one** file instead of two; this layout has only automated-test coverage so far.

### Install and automatic updates

Official stable script: https://raw.githubusercontent.com/JKL93sang/JKL-Instagram-Backup/main/JKL_Instagram_Backup.user.js

Stable installs retain the same `@name` and `@namespace`, with both `@updateURL` and `@downloadURL` bound to `main`. Use **Tampermonkey → Check for userscript updates** or open the official URL. Older experimental branch installs may require a one-time channel transition; confirm exactly one enabled script with the **current stable v1.5.109**.

A Tampermonkey userscript for backing up Instagram media that is **already accessible to the signed-in browser session**.

Current public version: **1.5.109** (stable, `main`).

## Install or update

Open the official stable userscript URL with Tampermonkey enabled:

https://raw.githubusercontent.com/JKL93sang/JKL-Instagram-Backup/main/JKL_Instagram_Backup.user.js

Existing stable users can also use **Tampermonkey → Check for userscript updates**. Both `@updateURL` and `@downloadURL` point to this `main` version.

**If you installed the PR #8 experimental build (v1.5.62–1.5.64):** the stable script has a higher version number, and the test branch also exposes this release metadata. Open the official `main` Raw link once if Tampermonkey does not automatically switch channels. Confirm that exactly one enabled copy remains and that its version is **1.5.109**.

## Public PROFILE completeness

The PROFILE native network hook can occasionally miss a first-page response. This release retains strict incomplete status unless one of two independent, identity-scoped evidence paths passes:

- The anonymous PUBLIC SHADOW ends with explicit `page_info.has_next_page=false`; its unique POST/REEL IDs match the verified authenticated profile count and every ID is present in the owned sets; selected REELS, CONNECTED hidden and hydration are complete. Public-grid roots provisionally labelled POST may later be authenticated as REEL, provided their exact IDs are accounted for by completed owned REELS coverage; explicit public REEL roots must remain owned REEL.
- The PUBLIC SHADOW ends with fewer roots than the verified counter, but an independently captured native PROFILE continuation also ends. Their overlapping root-ID union must match the verified count exactly, with every ID validated as owned.

These checks apply only to verified public profiles without exclusive content and with both POST and REEL scan selection, completed REELS and hydration, and a verified empty CONNECTED hidden scan. Other cases remain INCOMPLETE unless native PROFILE coverage is separately proven. No extra API calls are made to force either result.

**Validation:** browser tests confirmed the prior public/native union and the v1.5.67 POST-to-REEL reconciliation path, including a completed PROFILE scan with 124 public roots and 14 subsequently confirmed REELS. Automated regression tests cover incomplete pagination, mismatched IDs, hidden content and other unsafe paths. **A completed scan is not proof that every physical file downloaded:** the latter browser test had one `GM_download` failure out of 129 main media jobs; that downloader issue is tracked separately. This is not a guarantee of universal compatibility or access to private material. Stop scans if Instagram issues an account warning or rate-limit notice.

## Profile identity resilience (v1.5.60+)

Profile resolution first checks the open profile page, then makes at most **one normal authenticated page request** to obtain profile-specific metadata. A single legacy topsearch request is retained as a last resort. The feed/user endpoint that returned redirected HTML is no longer used for identity resolution.

The script **never bypasses login, private content or platform restrictions**. HTTP 429, `feedback_required`, HTTP 401/403 and login/checkpoint redirects still stop the attempt. If Instagram's current page no longer exposes the ID, the scan stops rather than guessing. The entire scan engine remains unchanged.

**PROFILE pagination update:** the candidate now uses only a successful, profile-matched native Instagram Relay query to paginate the profile, preserving its observed document ID, variables and request envelope. It refuses to guess when the capture is missing and still requires explicit `page_info.has_next_page === false` for a complete scan. JSON GraphQL errors also stop safely. No additional fallback retries or unauthorized access are introduced.

**Validation caution:** automated tests pass, but full compatibility with Instagram's live Relay interface still requires a real browser/profile smoke test. Stop if Instagram displays login, checkpoint or account-limitation notices. If a GraphQL profile-completion request still returns HTTP 200 non-JSON, the log will now show only safe diagnostics (response MIME, HTML classification, destination category, redirect yes/no, and whether the native captured query ID differs from the fixed fallback). It does **not** log response bodies, sensitive URLs, cookies or tokens; it makes no additional retry requests. The profile scan remains incomplete and stops.

## What it backs up

Depending on what Instagram exposes to the current authenticated session, the script can archive:

- profile posts;
- reels;
- stories;
- highlights;
- tagged media;
- avatar;
- accessible hidden/preview candidates;
- carousel children;
- individual opened posts/reels/stories through the standalone download button.

The archive is cumulative: media already present locally is preserved and verified instead of being deleted because it later disappears from Instagram.

## Safety model

The script is deliberately fail-safe.

A scan is not considered complete when required pagination or hydration proof is missing. It also stops rather than continuing blindly after conditions such as:

- Instagram `feedback_required`;
- HTTP 429 / rate limiting;
- unhealthy media-info responses;
- repeated or invalid pagination cursors;
- unresolved structural hydration beyond configured safety limits.

The global Instagram publication counter is treated as an informational signal, not as a completeness proof.

## Large accounts

The current safeguards include:

- PROFILE pagination cap: 200 pages (~2,400 edges at 12/page);
- REELS pagination cap: 5,000 pages;
- TAGGED pagination cap: 5,000 pages;
- bulk hydration from 100 unresolved roots;
- bulk batches of 20;
- reduced hydration workers on large sets;
- bounded single-item fallback after bulk hydration.

If a safety cap is reached without a valid end proof, the scan remains **INCOMPLETE** instead of silently declaring success.

## Local archive verification

Use **SCAN LOCAL FOLDER** before relying on historical archive state. Persisted ledger history is advisory until the selected local archive has been indexed and its canonical media IDs verified.

## Media-anchored solo download button

On an opened post, Reel or Story, the single download button is anchored to the **visible media** (top-right overlay) rather than Instagram's changing native action bar or the browser's top-right corner. If a reliable bounded media container is not available, the button is hidden until the viewer is rendered. Grid thumbnail download buttons are unchanged.

## Standalone media download

The injected download button supports:

- `/p/<shortcode>/`;
- `/reel/<shortcode>/`;
- `/tv/<shortcode>/`;
- `/stories/<username>/<media_id>/`.

Highlights are not treated as a single story media ID because their URL identifies a highlight reel rather than an individual media item.

## Automatic updates

The userscript metadata points to:

- homepage: https://github.com/JKL93sang/JKL-Instagram-Backup
- source: https://github.com/JKL93sang/JKL-Instagram-Backup/blob/main/JKL_Instagram_Backup.user.js
- updates/downloads: https://raw.githubusercontent.com/JKL93sang/JKL-Instagram-Backup/main/JKL_Instagram_Backup.user.js
- support: https://github.com/JKL93sang/JKL-Instagram-Backup/issues

Every published release must increment both `@version` and `APP.VERSION`. CI checks that they stay identical.

## Development and CI

The public repository contains regression coverage for:

1. permalink/media identity;
2. UI geometry;
3. UI intrinsic-width isolation;
4. OWNED discovery semantics;
5. PROFILE completion proof;
6. large-account safety;
7. standalone download controller;
8. public distribution metadata;
9. JavaScript syntax.

Pull requests are expected to pass the complete GitHub Actions workflow before merging to `main`.

## Privacy

Do not include private account names, session cookies, authentication tokens, personal archive paths, or other sensitive data in public issues.

When reporting a bug, redact usernames and media IDs unless they are intentionally public test fixtures.

## Limitations

This project depends on Instagram's web application and internal interfaces. Instagram can change those interfaces without notice.

The script does **not** bypass account permissions or make inaccessible content accessible. It only works with media exposed to the current browser session.

## License

MIT — see [LICENSE](LICENSE).

## Disclaimer

This project is not affiliated with, endorsed by, or sponsored by Instagram or Meta.
