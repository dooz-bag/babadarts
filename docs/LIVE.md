# Going live (the hidden live page)

`live.html` is a back-pocket page for final night. It is **not** in the nav
and it carries a `noindex` tag, so the only way in is the URL:
`babadarts.com/live.html` (or `…/live.html?x` if you want the line to look
unique in a chat — the page doesn't care).

Everything it needs is in one place: the `live` block at the bottom of
`data/config.js`.

```js
live: {
  enabled: true,
  videoId: "",                       // Cloudflare Stream live input UID
  customer: "",                      // Cloudflare Stream customer code
  youtubeId: "",                     // or a YouTube video id (wins if set)
  kickoff: "2026-12-23T19:00",       // local time, first dart
  title: "The Fall 2026 Final",
  blurb: "…"
}
```

Leave the IDs blank and the page shows a polite "no stream wired up yet"
card — that's the state it ships in.

## What the page does on its own

- **Before `kickoff`** it shows a ticking countdown ("First dart in
  1d 04h") and the status badge reads *First dart*.
- **At `kickoff`** the countdown card swaps itself for the player, and the
  badge flips to a green pulsing *On air*. Nobody has to refresh.
- **After the stream ends** the same player shows the recording (both
  Cloudflare and YouTube keep it), so the page doubles as the replay.
- **`enabled: false`** shows "nothing on the board tonight" instead.

## Cloudflare Stream (the one that has no waiting period)

1. Cloudflare dashboard → **Stream** → subscribe (the storage block is
   $5/month for 1,000 minutes; a 2-hour final costs about $0.60 of it, and
   about $1.20 per 10 viewers watching the whole thing).
2. **Stream → Live inputs → Create live input**. Copy the **RTMPS URL** and
   **stream key** — those go into Larix Broadcaster on the phone, exactly
   like a YouTube key.
3. On the same screen, copy the **live input UID** into `live.videoId`.
4. The **customer code** is the bit after `customer-` in
   `https://customer-<CODE>.cloudflarestream.com/<UID>/iframe` (the Stream
   page shows it). Put it in `live.customer`.
5. Optional but nice: in the live input's settings set **Allowed origins**
   to `babadarts.com`, so the player only plays on the site.
6. Set `live.kickoff` to the start time and push.

The URL the page builds is exactly the official embed:
`https://customer-<CODE>.cloudflarestream.com/<UID>/iframe?autoplay=true`

## YouTube instead

Set `live.youtubeId` to the video id (`watch?v=XXXXXXXXXXX` → `XXXXXXXXXXX`)
of an **unlisted** live stream, and leave `videoId`/`customer` blank. The
page uses `https://www.youtube.com/embed/<id>`. If both are filled in,
YouTube wins.

## Testing before the night

- Easiest: temporarily set `kickoff` to a time a minute from now (or blank
  it) and open `live.html` locally. A blank kickoff shows the player
  immediately.
- With a real Cloudflare input, stream from Larix to the input, open the
  page, and check it plays on a phone.

## What's on the page

A fight-night poster, nothing more: the two finalists (read straight from the
bracket via `D.playoffBracket()` — red corner = the top seed), the video
stage, and a five-line tale of the tape (season record, 01 avg, cricket avg,
ダーツ Index, head-to-head) worked out from the same numbers as the rest of
the site. No buttons, no games, no chat, no extra scripts.

If the finalists aren't decided yet the poster just shows the title and the
countdown — nothing to edit.

Handy URLs to share:

- The page itself: `babadarts.com/live.html`
- A player's card: `babadarts.com/players.html#p-<id>`

## After the final

Set `enabled: false` (or blank the IDs) so the page goes quiet again. The
page can be reused for any future night — it reads the current season's
`live` block, so nothing is hard-coded to this final.
