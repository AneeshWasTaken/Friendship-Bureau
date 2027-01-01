/**
 * Friendship Bureau — complaint voice-note receiver
 * =================================================
 * A tiny Google Apps Script web app that receives a recorded "complaint"
 * voice note from the Friendship Bureau prank site and files it in a folder
 * in YOUR Google Drive. Optionally emails you a link to each new one.
 *
 * Setup: follow SETUP.md in this folder (about 3 minutes, one-time). Short version:
 *   1. script.google.com  →  New project  →  paste this file over Code.gs  →  Save
 *   2. (optional) Project Settings  →  Script properties  →  add UPLOAD_TOKEN = <secret>
 *   3. Deploy  →  New deployment  →  Web app
 *        Execute as:       Me
 *        Who has access:   Anyone
 *   4. Authorise, copy the Web app URL (it ends in /exec)
 *   5. Paste it into assets/js/data.js → FB.complaint.upload.url
 *
 * What it stores: only the audio file (plus the sender's first name, the clip
 * length and the time in the filename / file description). No cookies, no IP
 * logging, no visitor names.
 *
 * The web app URL is not secret once it is in the site's JavaScript, so this
 * script also enforces a size cap, an audio-only payload and an hourly rate
 * limit. Set UPLOAD_TOKEN for one more speed bump (it is not real security).
 */

var CONFIG = {
  FOLDER_NAME: 'Friendship Bureau Complaints',
  NOTIFY_EMAIL: true,          // email the script owner on every new complaint
  MAX_BYTES: 6 * 1024 * 1024,  // decoded audio cap (the site caps recordings at 4 MB)
  MAX_PER_HOUR: 40,            // soft rate limit so a leaked URL can't flood Drive
  EXT: {
    webm: 'audio/webm',
    m4a: 'audio/mp4',
    mp4: 'audio/mp4',
    ogg: 'audio/ogg',
    opus: 'audio/ogg',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    aac: 'audio/aac'
  }
};

/** Opening the /exec URL in a browser should show that the endpoint is alive. */
function doGet() {
  return json({ ok: true, service: 'friendship-bureau-complaints', ready: true });
}

/** Receives { token, uploadId, from, seconds, mime, ext, fileName, audioBase64 } as JSON text. */
function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw) return json({ ok: false, error: 'Empty request' });

    var data;
    try {
      data = JSON.parse(raw);
    } catch (err) {
      return json({ ok: false, error: 'Bad JSON' });
    }
    if (!data || typeof data !== 'object') return json({ ok: false, error: 'Bad request' });

    // 1. Optional shared secret. Script property UPLOAD_TOKEN must match the
    //    token in assets/js/data.js → FB.complaint.upload.token.
    var expected = PropertiesService.getScriptProperties().getProperty('UPLOAD_TOKEN');
    if (expected && String(data.token || '') !== expected) {
      return json({ ok: false, error: 'Forbidden' });
    }

    // 2. Validate the payload.
    var b64 = String(data.audioBase64 || '');
    if (b64.length < 100) return json({ ok: false, error: 'No audio' });
    if (b64.length > Math.ceil(CONFIG.MAX_BYTES / 3) * 4 + 16) {
      return json({ ok: false, error: 'Audio too large' });
    }

    var ext = String(data.ext || 'webm').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!CONFIG.EXT[ext]) ext = 'webm';
    var mime = String(data.mime || CONFIG.EXT[ext]).split(';')[0].trim().toLowerCase();
    if (mime.indexOf('audio/') !== 0) mime = CONFIG.EXT[ext];

    var bytes;
    try {
      bytes = Utilities.base64Decode(b64);
    } catch (err2) {
      return json({ ok: false, error: 'Bad audio encoding' });
    }
    if (!bytes || bytes.length < 200) return json({ ok: false, error: 'No audio' });
    if (bytes.length > CONFIG.MAX_BYTES) return json({ ok: false, error: 'Audio too large' });

    // 3. Idempotency: the site sends the same uploadId when the visitor retries
    //    the same recording, so a retry whose first attempt actually landed
    //    returns the existing file instead of creating a duplicate.
    var cache = null;
    try { cache = CacheService.getScriptCache(); } catch (errC) {}
    var uploadId = String(data.uploadId || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    if (cache && uploadId.length >= 6) {
      var seen = cache.get('fb-up-' + uploadId);
      if (seen) {
        try {
          var prev = JSON.parse(seen);
          return json({ ok: true, duplicate: true, id: prev.id, name: prev.name });
        } catch (errS) {}
      }
    }

    // 4. Soft rate limit (CacheService resets on its own).
    if (!allowUpload()) return json({ ok: false, error: 'Too many uploads, try again later' });

    // 5. Save the clip in the Drive folder.
    var folder = getInboxFolder();
    var stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd-HHmmss');
    var safeFrom = String(data.from || 'friend').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'friend';
    var seconds = Math.max(0, Math.round(Number(data.seconds) || 0));
    var shortId = String(Utilities.getUuid()).replace(/-/g, '').slice(0, 4);
    var fileName = 'complaint-' + stamp + '-' + shortId + '-for-' + safeFrom + '-' + seconds + 's.' + ext;

    var blob = Utilities.newBlob(bytes, mime, fileName);
    var file = folder.createFile(blob);
    try {
      file.setDescription('Friendship Bureau voice complaint for ' + safeFrom + ' (' + seconds + 's, ' + bytes.length + ' bytes).');
    } catch (err3) {}

    if (cache && uploadId.length >= 6) {
      try { cache.put('fb-up-' + uploadId, JSON.stringify({ id: file.getId(), name: fileName }), 21600); } catch (errS2) {}
    }

    // 6. Tell the owner (best effort; never fails the upload).
    if (CONFIG.NOTIFY_EMAIL) notifyOwner(file, safeFrom, seconds);

    return json({ ok: true, id: file.getId(), name: fileName });
  } catch (err) {
    console.error('doPost failed: ' + (err && err.stack ? err.stack : err));
    return json({ ok: false, error: 'Server error' });
  }
}

/** The Drive folder that collects complaints (created the first time it is needed). */
function getInboxFolder() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('FOLDER_ID');
  if (id) {
    try {
      var existing = DriveApp.getFolderById(id);
      if (!existing.isTrashed()) return existing;
    } catch (err) {}
  }
  var it = DriveApp.getFoldersByName(CONFIG.FOLDER_NAME);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.FOLDER_NAME);
  props.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

/** Counts uploads per clock hour; returns false once MAX_PER_HOUR is exceeded. */
function allowUpload() {
  try {
    var cache = CacheService.getScriptCache();
    var key = 'fb-rate-' + Math.floor(Date.now() / 3600000);
    var n = Number(cache.get(key) || 0) + 1;
    cache.put(key, String(n), 3700);
    return n <= CONFIG.MAX_PER_HOUR;
  } catch (err) {
    return true; // never block uploads because the cache misbehaved
  }
}

/** Emails the script owner a link to the new complaint. */
function notifyOwner(file, fromName, seconds) {
  try {
    var me = Session.getEffectiveUser().getEmail();
    if (!me) return;
    var when = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMM d, yyyy, HH:mm');
    var mins = Math.floor(seconds / 60) + ':' + ('0' + (seconds % 60)).slice(-2);
    MailApp.sendEmail({
      to: me,
      subject: 'New complaint filed: ' + fromName + ' (' + mins + ')',
      htmlBody:
        '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#15130f">' +
        '<p><strong>Someone just filed a voice complaint</strong> through your Friendship Bureau link.</p>' +
        '<p>Length: <strong>' + mins + '</strong><br>Received: ' + when + '<br>Saved as: ' + escapeHtml(file.getName()) + '</p>' +
        '<p><a href="' + file.getUrl() + '" style="display:inline-block;padding:10px 16px;background:#2447ff;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">Listen in Google Drive</a></p>' +
        '<p style="color:#5a5348;font-size:12px">The file is also in the folder &ldquo;' + escapeHtml(CONFIG.FOLDER_NAME) + '&rdquo; in your Drive. ' +
        'To stop these emails, set NOTIFY_EMAIL = false in the script and redeploy.</p>' +
        '</div>'
    });
  } catch (err) {
    console.warn('Email notification failed: ' + err);
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
