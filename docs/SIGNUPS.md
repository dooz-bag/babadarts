# Sign-ups

A page for prospective players to put their hand up. It is **deliberately not
in the nav** — nothing on the site links to it. Reach it at:

```
signup.html
```

Share that link with whoever needs it. It carries `<meta name="robots"
content="noindex, nofollow">`, so search engines skip it too.

If you decide to make it public later, add it to `navItems` in
`assets/js/app.js` and drop the robots tag from `signup.html`.

---

## What it asks for

| Field | Required | Notes |
|---|---|---|
| Name | yes | Whatever they want to be called |
| Country you want to represent | no | Worded that way on purpose — several players have more than one passport |
| DARTSLIVE name | no | The name on the machine |
| Current DARTSLIVE rating | no | Free text, so "8.5" and "about 9" both work |
| A photo of you | no | Optional avatar, shrunk to 400px in the browser |
| Photos of you on the website | **yes** | Three fixed answers, see below |
| Anything else? | no | Free text, 500 characters |

### The photo question

Three radio options, stored as one of three fixed values so the admin page can
act on the answer without anyone reading prose:

| Stored as | Shown as | What it means |
|---|---|---|
| `ok` | "Yeah, that's okay" | Happy to appear on the site |
| `blur` | "That's okay, but blur my face" | Fine to post, but blur the face |
| `none` | "Please don't post any picture of me" | No photos of them at all |

`blur` and `none` are commitments, not preferences. If someone picks `blur`,
their face gets blurred or the photo doesn't go up. The admin page colours
`none` red so it's hard to miss.

---

## Setup

### 1. Add a `Signups` tab

In the same spreadsheet as Matches / History / Photos, add a tab called
**Signups** with this header row:

```
date  name  country  dartslive  rating  avatarurl  photoconsent  notes  status
```

All lowercase, no capitals. The script normalises the header before matching
it, so `avatarUrl` and `avatarurl` both work — but lowercase is what the
script writes if it has to create the header itself.

You don't strictly have to create it: the script writes the header on the
first sign-up if the tab exists but is empty. It just needs the tab to exist.

### 2. Make an avatar folder (optional)

Avatars go in their own Drive folder so they don't get mixed in with the
league-night photos.

1. Create a folder in Drive.
2. Copy the id out of its URL: `drive.google.com/drive/folders/`**`THIS_BIT`**
3. Paste it into `AVATAR_FOLDER_ID` in the Apps Script.

Leave it as `PASTE_YOUR_AVATAR_FOLDER_ID_HERE` and sign-ups still work — the
avatar is just skipped and the row records that none was uploaded. Same if the
folder id is wrong or the upload fails: **the sign-up always goes through**.
Losing a prospective player's details because their picture didn't save would
be silly.

### 3. Redeploy the Apps Script

The sign-up actions are new, so the deployment needs updating. See
[APPS-SCRIPT.md](./APPS-SCRIPT.md).

### 4. Point the site at it

`data/config.js`:

```js
signup: {
  submitUrl: "https://script.google.com/macros/s/…/exec",
  maxUploadMb: 8
}
```

Leave `submitUrl` blank and `signup.html` shows a friendly "not open just yet"
card pointing at the join page, instead of a form that can't submit.

---

## Reviewing sign-ups

`admin.html` → **Review sign-ups**. Type the league passcode, hit **Load
sign-ups**, and you get a card per person:

- their avatar (or their initials if they didn't send one)
- name and country
- DARTSLIVE name and rating
- **the photo-consent answer, colour-coded**
- their free-text note
- buttons to move them along

Statuses are `new` → `contacted` → `joined`, or `declined`. Nothing is ever
deleted, so a "no" stays on record and you don't get the same person asking
twice without knowing.

---

## Security note

This is the **only** action in the Apps Script that doesn't require the
passcode, because someone who isn't in the league yet doesn't have one. That
means a stranger who finds the URL can add rows.

What limits the damage:

- It only ever appends to the `Signups` tab — it can't touch Matches, History
  or Photos.
- It refuses anything without a name and a valid consent value.
- Every field is length-capped and trimmed.
- The worst case is a junk row you delete.

If that ever becomes a problem, the fix is a simple rate limit (count rows
added today, refuse past N) or a honeypot field. Neither is in place yet
because the page isn't linked from anywhere.
