# GA4 analytics

**Disabled pending configuration and privacy review.** The empty
`data-measurement-id` on the `analytics.js` script in `index.html` means no
Google script is loaded and no analytics request is made. Measurement IDs
are public configuration, not secrets; do not insert an example or fake ID.

## Activation checklist

1. Obtain the real `G-...` measurement ID for this project's GA4 **web stream**
   with website URL `https://ujjwaljoshi.com/`. Confirm the property/stream,
   not a numeric property ID or the obsolete Universal Analytics ID.
2. In GA4 Admin > Data streams > this web stream, turn **Enhanced measurement
   off entirely**, including page changes/history, scrolls, outbound clicks,
   site search, video, downloads, and form interactions. Client configuration
   cannot reliably turn off account-enabled enhanced measurement.
3. Keep Google Signals, user-provided data collection, User-ID, advertising
   integrations, and any custom events/tags disabled. Review existing
   event-creation rules and Google tag destinations; this stream/tag must not
   forward data to additional destinations.
4. Review the privacy limitations below and confirm an appropriate consent/
   notice basis before activation. If explicit consent is required, add a
   consent gate before loading the tag; this change adds no consent banner
   and does not infer consent from the absence of a browser opt-out.
5. Only after these checks, replace the empty `data-measurement-id=""` in
   `index.html` with the verified ID. Run `node --test tests/analytics.test.cjs`
   after adjusting the disabled-configuration assertion to the verified ID.
   Review that the ID belongs to this project before marking the PR ready.
6. Merge/deploy only through the usual approval process. After deployment,
   an authorized real visit can be checked in GA4 Realtime. Local tests do
   not contact Google, prove ingestion, or imply tracking is live.

## Scope and privacy

The loader runs only on HTTPS at exactly `ujjwaljoshi.com`, on `/` or
`/index.html`. Local files, localhost, GitHub Pages project URLs, `www`,
previews, and other paths do not initialize it. An empty ID disables it;
malformed IDs fail closed with a console warning.

Do Not Track (`1` or `yes`), Global Privacy Control, and the standard
`window['ga-disable-' + measurementId] = true` opt-out prevent loading Google
or queuing events. Set that flag before `analytics.js` runs. There was no
existing site consent UI or stored analytics preference to migrate. Browser
privacy settings are checked on each page load.

The only application-authored event is one `page_view` per document load.
Automatic config page views are disabled; no click, filter, search, form,
or other interaction handlers are added. Both configuration and the explicit
event use a fixed canonical page URL and fixed title, with an empty referrer.
No URL query/hash, free text, DOM content, user ID, email, or other
user-supplied values are passed. Advertising consent is denied and Google
Signals/ad personalization are disabled in the tag configuration.

**GA4 is not anonymous or literally page-view-only.** Even with Enhanced
measurement off, Google's tag can generate automatic lifecycle events such
as `session_start`, `first_visit`, and `user_engagement`, and uses analytics
cookies/pseudonymous identifiers and technical request metadata (including
the visitor's IP address at Google's endpoint). This loader does not remove
those platform behaviors. If the requirement means no personal data in the
legal sense, no identifiers, or absolutely no event other than `page_view`,
**leave the ID empty**: standard client-side GA4 cannot meet that strict
requirement. Account settings and these privacy limitations remain activation
blockers until explicitly reviewed.

Google documents [automatically collected events](https://support.google.com/analytics/answer/9234069)
separately from [Enhanced measurement controls](https://support.google.com/analytics/answer/9216061).

## Offline validation

Run `node --test tests/analytics.test.cjs` with Node.js 22 or later. Tests use
a fake DOM and a clearly marked fixture ID only inside the test process;
they never load Google's library or send test traffic. They cover disabled/
invalid IDs, host/path restrictions, browser opt-outs, one sanitized queued
page view, denied advertising consent, and duplicate initialization.
