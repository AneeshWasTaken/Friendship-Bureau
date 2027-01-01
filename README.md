# Friendship Bureau — Official Bestie Compliance Portal

A shareable prank website. Send a friend a link to a very serious-looking
"Mandatory Bestie Compliance Audit." They enter their name, sit through a dramatic
case-file scan, answer three fake questions, chase a runaway button around a box
in a rigged "loyalty test," tick every square on a rigged "select all red flags"
CAPTCHA, get told there's one last surprise, get nagged (loudly) into closing
their eyes, sit through a 5-second countdown, get flashed by a gorilla flipping
the middle finger, get invited to record an official voice complaint — and then
find out the whole thing was fake, plus they get a downloadable
**Certificate of Extraordinary Gullibility** with their name on it.

> **Heads-up before you send it:** the surprise includes a voice line that says
> "Close your eyes, bitch!" and a photo of a gorilla showing the middle finger.
> It's mild, it's over in about 25 seconds, and there's a skip button on screen
> the whole time. The complaints step asks for microphone access only if they
> choose to record, and a recording stays on their device unless they tap
> **Send to Aneesh** — which only exists once you switch on Google Drive
> delivery (see [Receiving the complaint voice note](#receiving-the-complaint-voice-note-google-drive)).
> If your friend (or you) would not enjoy that, swap the assets described under
> [Customizing the prank](#customizing-the-prank).

The flow, in order:

1. **Intake** — the visitor types their own name (empty names, single letters,
   and the sender's name are rejected).
2. **Case-file scan** — a fake terminal scrolls through the "evidence."
3. **Interrogation** — three multiple-choice questions. The third option on
   question one ("Me.") keeps changing every time the cursor lands on it (or
   every time it is tapped on a touch screen) — "Me?", "Nice try…", "Stop
   hovering.", "Nope.", "Still no." — until it finally gives up and becomes
   "Fine, <sender>." (e.g. "Fine, Aneesh."). Only that last version counts as an
   accepted answer.
4. **Loyalty test** — "Catch the button. *If you can.*" A blue button in hard mode:
   it bolts as soon as your pointer gets close, speeds up, shrinks, and throws in
   double-jump feints. After eight escapes it gives up, turns lime, and lets
   itself be caught. The number of escapes + misses is remembered and teased on
   the reveal screen. Keyboard users can catch it immediately with Enter/Space —
   accessibility beats trolling.
5. **Red flag check** — a "select all red flags" CAPTCHA where all six tiles
   (including "You") have to be ticked.
6. **The surprise** — after the verdict: the voice (pre-recorded, bundled)
   announces a surprise and tells them to close their eyes. They obviously
   don't, so it confirms once, then catches them at it, then snaps: "Close your
   eyes, bitch!" Each line is paired with a reaction meme and a visible caption.
   A 5-4-3-2-1 countdown follows, then the full-screen gorilla flash and the
   voice says "Okay! You can open them now." The flash's button ("File a
   complaint") leads to the complaints department; there's a "Skip to my
   certificate" link under every step that jumps straight to the reveal.
7. **Complaints department** — a mock "Form FB-404" with a heartbroken cat meme
   that asks if they have any complaint about the sender and offers a big
   **Record your complaint** button. Recording is completely in-browser
   (MediaRecorder, up to 60 seconds): record, stop, play it back, re-record, then
   **File complaint** to get a stamped receipt ("Complaint № FB-0043 received.
   …stamped, filed, and immediately ignored."). From the receipt the voice note
   can be sent straight to the sender's Google Drive with **Send to Aneesh**
   (only when upload delivery is configured — see
   [Receiving the complaint voice note](#receiving-the-complaint-voice-note-google-drive)),
   saved (desktop download) or shared via the native share sheet (touch
   devices), or skipped with "No complaints — take me to my certificate".
   Permission denial, missing microphones, empty recordings and unsupported
   browsers all show a friendly in-page message with a retry/skip option.
8. **Deliberation + reveal** — a short fake verdict, then the troll reveal: none
   of it was real, here's how long you spent (and how many times you missed the
   button), here's your certificate, share it or send it back. If they filed a
   complaint (and if they sent it), the reveal says so.

Everything runs in the browser. No backend, no analytics, no accounts, no data
collection. Fonts, scripts, audio and images are all bundled, so the page makes
no network requests at runtime - the only exception is the complaints screen's
optional **Send to Aneesh** button (only present once you configure Google Drive
delivery, see below), which uploads the voice note to the sender's own Google
Drive, and only when the visitor taps it.

## Live (GitHub Pages)

- **Site:** https://aneeshwastaken.github.io/Friendship-Bureau/
- **Repo:** https://github.com/AneeshWasTaken/Friendship-Bureau
- **Send it to a friend:** `https://aneeshwastaken.github.io/Friendship-Bureau/?from=Aneesh&to=Rahul`
  (omit `to` and they type their own name; URL-encode spaces in names, e.g.
  `from=Aneesh%20Rawat`).

It is published straight from the `main` branch with GitHub Pages (no build
step, `.nojekyll`). To update the site, commit and push to `main`; Pages
rebuilds in about a minute.

## Run it locally

It's a plain static site — no build step.

- **Easiest:** double-click `index.html`.
- **Or serve the folder** (recommended, matches production):

  ```powershell
  cd friendship-bureau
  python -m http.server 4173
  # open http://127.0.0.1:4173
  ```

## Customizing the prank

Add URL parameters to pre-fill who "filed the complaint":

| URL | What it does |
| --- | --- |
| `index.html` | Defaults to `Aneesh` as the complainant. |
| `index.html?from=Aneesh` | Sets the sender's name (shown as the accuser / signer). |
| `index.html?from=Aneesh&to=Rahul` | Also pre-fills the target's name in the intake field. |

Names are cleaned and capped at 28 characters, and every name is HTML-escaped
before it touches the page. The friend's own name is whatever they type on the
landing page (they can't submit an empty name, a single character, or the
sender's name).

On the final reveal screen:

- **Download certificate** — saves a 1600×1120 PNG certificate.
- **Share the prank** — copies/shares a link with `?from=<their name>`, so the
  next victim sees *them* as the accuser.
- **Send it back to \<sender\>** — copies/shares a link with
  `?from=<their name>&to=<original sender>`, so the original sender gets a taste
  of their own medicine.
- **Run it back** — replays the audit from the start.

## Deploying

Drag the whole `friendship-bureau` folder onto any static host:

- **Netlify Drop** — go to <https://app.netlify.com/drop>, drag the folder in.
- **Vercel** — `npx vercel` from inside this folder, or import the repo.
- **GitHub Pages** — push the folder contents to a repo, then Settings → Pages →
  Source: Deploy from a branch → `main` / `/ (root)`. On free accounts Pages only
  works for **public** repositories; a private repo needs a paid plan, so either
  make the repo public or use one of the other hosts.
- **Cloudflare Pages** — direct upload, or connect the repo with no build command
  and output directory `friendship-bureau`.

After you have a real URL, update the `og:image` (and `og:url` / `twitter:image`)
meta tags in `index.html` to absolute URLs (`https://your-site.example/assets/og-image.png`)
so link previews on WhatsApp, iMessage, Discord, etc. show the landing-page art.
Relative paths work fine for the site itself, just not always for social preview
cards.

## Receiving the complaint voice note (Google Drive)

The complaints department can deliver the recorded voice note to **your own
Google Drive** (and email you a play link) through a small Google Apps Script
web app — no server to run and no third-party service. Full click-by-click
instructions are in [`google-apps-script/SETUP.md`](google-apps-script/SETUP.md);
the short version:

1. Open <https://script.google.com> → **New project**, paste the contents of
   [`google-apps-script/Code.gs`](google-apps-script/Code.gs) over the default
   file, save.
2. **Deploy → New deployment → Web app**, *Execute as: Me*, *Who has access:
   Anyone*, authorise it, and copy the URL ending in `/exec`.
3. Open the `/exec` URL once — it should print
   `{"ok":true,"service":"friendship-bureau-complaints","ready":true}`.
4. Paste that URL into `assets/js/data.js` → `FB.complaint.upload.url` (and
   optionally set `upload.token` to the same value as the `UPLOAD_TOKEN` script
   property), then commit and push.

Once `upload.url` is set, the receipt shows a full-width **Send to Aneesh**
button. Tapping it uploads the clip and the button turns into **Sent to
Aneesh ✓**; failing sends show a retry message and keep the record. Clips land
in the `Friendship Bureau Complaints` folder in your Drive, named like
`complaint-2027-01-01-101500-a1b2-for-Aneesh-12s.webm`, and (unless you set
`NOTIFY_EMAIL: false` in `Code.gs`) arrive by email with a "Listen in Google
Drive" button. The script only accepts audio payloads (up to 6 MB), allows 40
uploads per hour, dedupes retries of the same recording by `uploadId`, and
stores nothing but the file, the sender's `?from=` name, the clip length and a
timestamp. The `/exec` URL is visible in the site's
JavaScript, so treat the optional token as a speed bump rather than real
security — to shut delivery off, set `upload.url` back to `""` and push, and
archive the deployment in Apps Script.

## Sharing tips

- Send the link with `?from=YourName`, e.g. `https://your.site/?from=Aneesh`.
- WhatsApp / iMessage / Discord previews read `og:title`, `og:description` and
  `og:image`.
- The reveal screen is designed to be screenshotted on mobile (the certificate
  is centred and the stats are big).

## Project structure

```
friendship-bureau/
├─ index.html                 page shell (ticker, header, #app, footer, confetti canvas)
├─ README.md
├─ .nojekyll                  tells GitHub Pages to serve the files as-is
├─ google-apps-script/
│  ├─ Code.gs                 Apps Script receiver: saves voice notes to the sender's Google Drive
│  └─ SETUP.md                click-by-click setup for Google Drive delivery
└─ assets/
   ├─ favicon.svg
   ├─ og-image.png            1600×900 social preview image
   ├─ fonts/                  6 bundled woff2 fonts (Instrument Serif, Space Grotesk,
   │                          Space Mono, Caveat) — offline-safe
   ├─ audio/surprise/         11 bundled MP3 voice clips (lines 1–6, countdown 5–1)
   ├─ img/surprise/           reaction memes (react-1…5), complaint-cat.jpg, gorilla flash image
   ├─ css/
   │  ├─ base.css             tokens, reset, grain, ticker, header, footer, buttons, seals, stamps, toast
   │  ├─ landing.css          hero, intake form, dossier illustration, counts strip
   │  ├─ flow.css             scan screen, progress steps, quiz, exhibits, button game, CAPTCHA, deliberation
   │  ├─ surprise.css         surprise reaction cards, patience bar, countdown, gorilla flash, responsive/reduced-motion
   │  ├─ complaint.css        complaints department card, recorder, waveform, receipt, errors, responsive/reduced-motion
   │  └─ reveal.css           reveal screen, stats, certificate, stickers
   └─ js/
      ├─ data.js              helpers (esc/cleanName), SVG art, questions, exhibits, game taunts, surprise + complaint script, CAPTCHA tiles, copy
      ├─ certificate.js       canvas PNG certificate generator (download + preview)
      └─ app.js               state machine, screen rendering, hard-mode button game, surprise sequencer + voice, complaint recorder (MediaRecorder), Web Audio sound, confetti, sharing
```

## Customizing content

- **Questions, exhibits, CAPTCHA tiles, scan lines, verdict lines:** edit
  `assets/js/data.js` (`FB.buildQuestions`, `FB.tiles`, `FB.buildScanLines`,
  `FB.buildVerdictLines`).
- **Button game copy and difficulty:** edit `FB.game` in `assets/js/data.js` —
  `maxEscapes` (8) is how many times the button dodges before giving up,
  `proximity` (92 px) is how close the pointer can get before it bolts,
  `jukeEvery` (2) controls how often it does a double-jump feint, and `escapes`,
  `misses`, `tamedLabel`, `winMsg`, etc. hold all the taunts. Speed/size levels
  live in `applyLevel()` / the `.game-btn--fast`, `--faster`, `--slim`, `--tiny`
  rules in `assets/css/flow.css`.
- **The surprise sequence:** edit `FB.surprise` in `assets/js/data.js` — the five
  `steps` (audio file, reaction image, alt text, caption, chip, fallback duration
  `hold` in ms, optional `tone: "angry"`), `patience` percentages, `countdown`,
  and the `flash` copy/paths. The audio and image base paths are `AUDIO_BASE` /
  `IMG_BASE` in `assets/js/app.js` and point at `assets/audio/surprise/` and
  `assets/img/surprise/`.
- **Swapping the voice or the gorilla:** replace the MP3s in
  `assets/audio/surprise/` (`line-1.mp3` … `line-6.mp3`, `count-5.mp3` …
  `count-1.mp3`; the current set was generated with edge-tts, voice
  `en-US-AvaMultilingualNeural`) keeping the same filenames, and update the
  captions in `FB.surprise.steps` / `FB.surprise.flash` so they still match.
  Replace `assets/img/surprise/gorilla.jpg` (currently 736×886) with your own
  reaction image, or point `FB.surprise.flash.img` at a different file. If you
  change a voice clip's length, adjust the step's `hold` to roughly clip length
  + 0.5 s (it's only the fallback when sound is off or playback fails; with
  sound on the next step starts from the audio `ended` event).
- **Reaction images:** `react-1-excited.jpg` … `react-5-yell.jpg` in
  `assets/img/surprise/` (768×716, ~40 KB each). Swap in your own memes and
  update `img` + `alt` in `FB.surprise.steps`.
- **The complaints department:** edit `FB.complaint` in `assets/js/data.js` —
  heading (`title`, `titleEm`), `lede` and `receiptText` (use `{from}` for the
  sender's name), `img` + `alt` + `chip` for the cat picture, `maxSeconds` (60),
  all button/note labels, the receipt copy, and the five error messages under
  `errors` (`denied`, `nodevice`, `unsupported`, `failed`, `empty`). The image
  is `assets/img/surprise/complaint-cat.jpg` (736×570) — replace it or point
  `FB.complaint.img` somewhere else. `FB.complaint.upload` controls delivery to
  the sender's Google Drive: paste the Apps Script `/exec` URL into
  `upload.url` to switch the **Send to Aneesh** button on, adjust the button and
  status copy there, and see
  [Receiving the complaint voice note](#receiving-the-complaint-voice-note-google-drive).
  With `upload.url` empty, the screen stays on-device and uses the original
  "nothing is uploaded" copy.
- **Default sender name:** change the fallback `"Aneesh"` in `assets/js/app.js`
  (`var initialFrom = ... || "Aneesh"`) and the fallback in `index.html` if you
  want a different default.
- **Colors / fonts:** CSS custom properties at the top of `assets/css/base.css`.
- **Social preview image:** replace `assets/og-image.png` (1600×900).

## Good to know

- **Sound** is Web Audio synthesised (clicks, stamps, countdown ticks, flash
  boom, a little fanfare at the reveal) plus the bundled voice clips for the
  surprise. It is on by default and can be muted from the header; the preference
  is stored in `localStorage` under `fb-sound`. Nothing plays before the visitor
  interacts with the page. One persistent `<audio>` element is reused for every
  voice clip and unlocked on the first tap/key press, which keeps iOS Safari
  happy when the lines are triggered by timers. Turning sound off pauses the
  current line; the surprise then advances on its fallback timers and the
  captions carry it.
- **The surprise, when muted / blocked:** every voice line is captioned on
  screen, the countdown is a huge on-screen number with ticking dots, and the
  sequence advances on per-step timers (`hold`) instead of audio events. The
  flash arrives about 26 seconds after the verdict, with sound on or off, and
  the certificate button appears about 2 seconds later. The "Skip to my
  certificate" button under the stage jumps straight to the
  reveal from any step; the reveal's `Eyes closed 0/1` stat is a joke, not a
  measurement.
- **The gorilla flash** is a `position: fixed` overlay appended directly to
  `<body>` (above the sticky header and ticker) with a short white flash and
  shake, the bundled gorilla image, a "Surprise." stamp, the "Okay! You can open
  them now." voice line, and a "File a complaint" button that appears after
  about 1.9 s and receives focus, leading to the complaints department. Leaving
  the flash or navigating to another screen removes the overlay and clears the
  body scroll lock. Under `prefers-reduced-motion` the white flash, shake and
  zoom animations are turned off; the overlay and content still appear.
- **The complaints department (voice note):** fully optional.
  The **Record your complaint** button asks for microphone permission via
  `getUserMedia`, records with `MediaRecorder` (auto-stops at 60 seconds, with a
  live timer and animated level bars), lets the visitor play it back in a native
  `<audio>` player, record again, and then "file" it to see the stamped receipt.
  Clips are kept in memory as a Blob (WebM/Opus, or MP4/AAC on iOS Safari) and
  stay on the device until the visitor chooses otherwise; leaving the screen
  stops the recorder and microphone tracks, aborts any upload in flight and
  revokes the object URL. From the receipt they can:
  - **Send to \<sender\>** (only when `FB.complaint.upload.url` is set) — uploads
    the clip as base64 JSON (`text/plain`, so there is no CORS preflight) to the
    Google Apps Script web app, which stores it in the sender's Google Drive and
    emails a play link. The button shows *Sending…*, then turns lime and reads
    *Sent to \<sender\> ✓*, and the receipt gets a "Delivered…" status line. A
    failed send shows a retryable error and keeps the recording (each retry
    carries the same random `uploadId`, and the Apps Script dedupes on it, so a
    retry whose first attempt actually landed doesn't leave two files); clips
    over `upload.maxMB` (4 MB) are refused with a "save it instead" message;
    requests time out after `upload.timeoutMs` (45 s). Leaving the screen aborts
    the request. The upload-aware copy (`upload.copy.lede`, `idleNote`,
    `reviewHintShort`, `reviewHint`, `ticker`) replaces the "nothing is uploaded"
    wording, and the reveal's lede and privacy note mention that the voice note
    was sent.
  - **Save / share voice note** — downloads `complaint-for-<sender>.webm` on
    desktop and opens the native file share sheet on touch devices (falling back
    to a download).
  - **Get my certificate** — moves on; the recording is discarded.

  If permission is denied, no microphone exists, the browser can't record, or
  the clip comes out empty, an in-page card explains what happened and offers a
  retry (or the skip link). Under `prefers-reduced-motion` the pulsing dot,
  waveform bars and send-icon bounce are static. `file://` works too — on
  browsers that restrict microphone access on `file://` it falls back to the
  "can't record" message and the skip link. With `upload.url` empty (the
  default in the repo) the Send button is not rendered at all and the screen is
  100% local.
- **Confetti** is drawn on a full-screen canvas and skips most particles when
  `prefers-reduced-motion` is set.
- **The button game (hard mode)** is still always winnable: after
  `FB.game.maxEscapes` (8) escapes the button settles in the middle, turns lime
  and waits to be clicked. It bolts when the pointer comes within
  `FB.game.proximity` px without even being touched, glides faster from escape 3,
  shrinks from escape 4 and 6 (never below a 44 px tap target), and double-jumps
  at escapes 2, 4 and 6. Tapping/clicking the empty box (or the button before it
  tires) gets a taunt and bumps the "attempts" count teased on the reveal screen.
  With keyboard focus on the button, Enter or Space catches it straight away.
  Under `prefers-reduced-motion` it still dodges, it just teleports instead of
  gliding. On phones the button escapes on tap; tap the tamed button to catch
  it.
- **Sharing** uses the Web Share API on touch devices when available, otherwise
  copies to the clipboard (with a legacy fallback for non-secure contexts and
  `file://`).
- **Privacy:** this repo has no server code of its own. Nothing typed into the
  form is transmitted or stored anywhere, and a recorded complaint stays on the
  device unless the visitor chooses to save/share it or taps **Send to
  \<sender\>** (which only exists when you have configured Google Drive
  delivery). In that case the audio, the sender's name (from `?from=`) and the
  clip length are sent to your Apps Script, which stores the file in your Drive
  and emails you. The visitor's own name and anything else on the page are
  never sent. Refreshing the page (or leaving the complaints screen) forgets the
  recording.

## Tone / boundaries

This is a friendly prank. It does not claim the visitor's device is infected,
does not ask for passwords or payment, does not pretend to be a real government
or company, and does not collect any visitor data. The surprise stage is
deliberately a bit rude — one mild swear ("bitch") in the voice line, a
middle-finger gorilla photo and five AI-generated reaction-meme animals — so only
send it to a friend who enjoys that kind of joke, and keep the skip button and
captions in place. The complaints step only asks for the microphone if the
visitor clicks record, and a recording is only uploaded if they tap **Send to
\<sender\>** — the button and the on-page copy make that explicit. If you want
it tamer, swap the gorilla image and the `line-5.mp3` clip as described above,
or leave `FB.complaint.upload.url` empty so nothing can be uploaded at all. Keep
it that way if you edit the copy — the joke is the fake bureaucracy and the
certificate, not fear.
