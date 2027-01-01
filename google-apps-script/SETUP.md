# Receiving complaint voice notes in your Google Drive

The complaints department on the site can send a recorded voice note to **your
own Google Drive** — no server, no third-party service, just a small Google
Apps Script web app that lives in your Google account. This is optional: with
no URL configured in `assets/js/data.js`, the site stays 100% on-device and
nothing is uploaded.

One-time setup, about 3 minutes:

## 1. Create the script

1. Go to <https://script.google.com> and sign in with the Google account whose
   Drive should receive the complaints.
2. Click **New project** (top left). If prompted, click **Blank project**.
3. Rename the project to `Friendship Bureau Complaints` (click the project
   name at the top).
4. Open [`Code.gs`](Code.gs) from this folder, copy everything in it, and paste
   it over the default `function myFunction() {}` in the editor.
5. Click **Save** (the floppy icon, or `Ctrl+S`).

## 2. Optional: a shared secret

Anyone who views the website's JavaScript can see the web-app URL, so the
script already limits abuse (audio only, max 6 MB, 40 uploads per hour). For
one extra speed bump you can add a token:

1. In the Apps Script editor, open **Project Settings** (the gear icon, left).
2. Under **Script properties**, click **Add script property**.
3. Property: `UPLOAD_TOKEN` — Value: any random string (e.g. 20+ letters and
   numbers). Click **Save script properties**.
4. After deploying, put the same string in `assets/js/data.js` as
   `upload.token`. If you leave the property out, leave `token: ""` too.

This is a speed bump, not real security: the token travels in the page's
source as well. If the URL ever gets abused, see *Shutting it off* below.

## 3. Deploy it as a web app

1. Click **Deploy** (top right) → **New deployment**.
2. Click the gear next to **Select type** and choose **Web app**.
3. Fill in:
   - **Description:** `Friendship Bureau complaints`
   - **Execute as:** `Me` (your account — this is whose Drive stores the files)
   - **Who has access:** `Anyone`
     (it must be **Anyone**, not "Anyone with a Google account" — your friends
     shouldn't need to sign in to Google to send a complaint. If "Anyone" isn't
     in the list, the deployment can't accept anonymous uploads.)
4. Click **Deploy**.
5. Google asks you to authorise the script:
   - **Authorize access** → pick your Google account.
   - You will see "Google hasn't verified this app" — click **Advanced** →
     **Go to Friendship Bureau Complaints (unsafe)** → **Allow**.
     (It is your own script and asks only for Drive file access and permission
     to send email as you, so it can notify you.)
6. Copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfycb…/exec`.
7. Open that URL in a browser tab — you should see
   `{"ok":true,"service":"friendship-bureau-complaints","ready":true}`.

If you change the code later, use **Deploy → Manage deployments → pencil icon →
Version: New version → Deploy** so the `/exec` URL stays the same.

## 4. Switch the site's Send button on

Edit `assets/js/data.js`, find `FB.complaint.upload` and paste the URL:

```js
upload: {
  url: "https://script.google.com/macros/s/AKfycb…/exec",
  token: "",            // or the same value as UPLOAD_TOKEN
  ...
```

Commit and push (the site is published from `main`, so GitHub Pages rebuilds in
about a minute):

```powershell
cd "E:\Aneesh Rawat\friendship-bureau"
git add assets/js/data.js
git commit -m "Enable Send-to-Google-Drive for complaint voice notes"
git push
```

That's it. On the live site the complaints receipt now shows a **Send to
Aneesh** button: tapping it uploads the voice note to your Drive, the button
turns into **Sent to Aneesh ✓**, and you get an email with a play link (unless
you set `NOTIFY_EMAIL = false`).

## Where the voice note shows up

- **Drive folder:** `My Drive → Friendship Bureau Complaints` (created on the
  first complaint). Files are named like
  `complaint-2027-01-01-101500-a1b2-for-Aneesh-12s.webm` and are private to
  your account.
- **Email:** a message to yourself, subject
  `New complaint filed: Aneesh (0:12)`, with a **Listen in Google Drive**
  button. Set `NOTIFY_EMAIL: false` in `Code.gs` (then redeploy a new version)
  if you'd rather only get the Drive folder.
- **Format:** `webm` (Chrome / Edge / Firefox / Android), `m4a` (iPhone Safari),
  whichever the visitor's browser records. Drive and the Gmail/Drive mobile
  apps play both.
- **Retries:** the site tags each recording with a random `uploadId` and sends
  the same id again if the visitor taps Send a second time, so a retry whose
  first attempt actually reached Drive returns the existing file instead of
  creating a duplicate.

## What the script does and does not keep

- Stores: the audio file, the sender's name (the `?from=` name, e.g. Aneesh),
  the clip length and a timestamp, in the filename / file description.
- Does not store or log the visitor's name, IP address or anything else.
- The page only uploads when the visitor taps **Send to Aneesh**; before that
  (and if they only save/share the file or skip ahead) nothing leaves their
  device.

## Testing it

- Open the `/exec` URL in a browser: it should print the `ok` JSON above.
- On the site: finish the flow to the complaints screen, record something, tap
  **File complaint**, then **Send to Aneesh**. The button should flip to
  **Sent to Aneesh ✓** and the email + Drive file should appear within a few
  seconds.
- If the button says "Couldn't send it": check that the deployment is exactly
  `Execute as: Me`, `Who has access: Anyone`, that the URL ends in `/exec`,
  and that `token` (if used) matches `UPLOAD_TOKEN`.

## Shutting it off or rotating the URL

- **Turn it off on the site:** set `upload.url` back to `""` in
  `assets/js/data.js` and push. The Send button and the upload wording
  disappear; the site goes back to "nothing is uploaded".
- **Revoke the endpoint:** Apps Script → **Deploy → Manage deployments** →
  archive the deployment (or delete the project). Optionally delete the
  script's access at <https://myaccount.google.com/permissions>.
- **Rotate the URL after abuse:** Deploy → **New deployment** (new URL), paste
  the new URL into `data.js`, and archive the old deployment.
