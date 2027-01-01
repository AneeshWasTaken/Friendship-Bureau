/* ==========================================================================
   Friendship Bureau — data.js
   Copy, questions, exhibits, captcha tiles and small inline illustrations.
   ========================================================================== */

window.FB = window.FB || {};

(function (FB) {
  "use strict";

  FB.esc = function (value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  FB.cleanName = function (value, max) {
    return String(value == null ? "" : value)
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max || 28);
  };

  FB.sealSVG = function (id, opts) {
    opts = opts || {};
    var outer = opts.outer || "#2447ff";
    var inner = opts.inner || "#c8ff3d";
    var center = opts.center || "FB";
    var text = opts.text || "FRIENDSHIP BUREAU ★ OFFICE OF BESTIE COMPLIANCE ★ ";
    var textFill = opts.textFill || "#fffdf8";
    return (
      '<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">' +
      '<defs><path id="' + id + '" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0"/></defs>' +
      '<circle cx="100" cy="100" r="97" fill="' + outer + '" stroke="#15130f" stroke-width="3.5"/>' +
      '<circle cx="100" cy="100" r="91" fill="none" stroke="' + inner + '" stroke-width="1.5" stroke-dasharray="2 5"/>' +
      '<circle cx="100" cy="100" r="56" fill="' + inner + '" stroke="#15130f" stroke-width="3.5"/>' +
      '<text font-family="\'Space Mono\', monospace" font-size="12.5" font-weight="700" fill="' + textFill + '">' +
      '<textPath href="#' + id + '" startOffset="0" textLength="462" lengthAdjust="spacing">' + text + "</textPath>" +
      "</text>" +
      '<text x="100" y="101" text-anchor="middle" dominant-baseline="central" font-family="\'Space Grotesk\', Arial, sans-serif" font-weight="700" font-size="46" letter-spacing="-2" fill="#15130f">' +
      FB.esc(center) +
      "</text></svg>"
    );
  };

  FB.mugshotSVG = function () {
    return (
      '<svg viewBox="0 0 260 270" role="img" aria-label="Cartoon artist’s impression of the suspect">' +
      // height chart
      '<g stroke="#15130f" stroke-width="2" opacity=".35">' +
      '<path d="M214 34h34M214 64h34M214 94h34M214 124h34M214 154h34M214 184h34M214 214h34"/>' +
      '<path d="M228 34v-8M242 94v-8M228 154v-8M242 214v-8"/>' +
      "</g>" +
      // shoulders
      '<path d="M42 266c4-48 34-72 72-78l32 0c39 6 68 30 72 78z" fill="#2447ff" stroke="#15130f" stroke-width="5" stroke-linejoin="round"/>' +
      // collar
      '<path d="M114 190l16 19 16-19" fill="#fffdf8" stroke="#15130f" stroke-width="4" stroke-linejoin="round"/>' +
      // neck
      '<path d="M113 164h34v34h-34z" fill="#e8a47f" stroke="#15130f" stroke-width="5"/>' +
      // ears
      '<circle cx="72" cy="120" r="13" fill="#f1b590" stroke="#15130f" stroke-width="5"/>' +
      '<circle cx="190" cy="120" r="13" fill="#f1b590" stroke="#15130f" stroke-width="5"/>' +
      // head
      '<path d="M130 44c-38 0-62 28-62 68 0 44 27 76 63 76 39 0 62-32 62-76 0-40-25-68-63-68z" fill="#f1b590" stroke="#15130f" stroke-width="5"/>' +
      // hair
      '<path d="M69 104c-6-44 26-64 62-62 34 1 62 24 59 64-12-14-28-24-56-24-26 0-48 8-65 22z" fill="#15130f"/>' +
      '<path d="M94 50c8-15 26-20 42-14" fill="none" stroke="#15130f" stroke-width="5" stroke-linecap="round"/>' +
      // eyebrows
      '<path d="M94 101c8-6 18-6 26-1" fill="none" stroke="#15130f" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M142 96c9-4 18-2 24 4" fill="none" stroke="#15130f" stroke-width="5" stroke-linecap="round"/>' +
      // eyes
      '<circle cx="107" cy="120" r="11" fill="#fffdf8" stroke="#15130f" stroke-width="4"/>' +
      '<circle cx="109" cy="122" r="4.5" fill="#15130f"/>' +
      '<circle cx="154" cy="120" r="11" fill="#fffdf8" stroke="#15130f" stroke-width="4"/>' +
      '<circle cx="152" cy="122" r="4.5" fill="#15130f"/>' +
      // blush
      '<ellipse cx="92" cy="145" rx="11" ry="6" fill="#ff5b2e" opacity=".32"/>' +
      '<ellipse cx="168" cy="145" rx="11" ry="6" fill="#ff5b2e" opacity=".32"/>' +
      // nose
      '<path d="M130 124c2 8-3 14-6 18 5 4 11 4 15 2" fill="none" stroke="#15130f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      // smirk
      '<path d="M112 163c12 10 28 10 40-2" fill="none" stroke="#15130f" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M150 160c4-2 8-2 11 0" fill="none" stroke="#15130f" stroke-width="4" stroke-linecap="round"/>' +
      // sweat / guilt drop
      '<path d="M186 78c5 7 7 11 3 15-4 3-9-1-8-5 0-4 3-7 5-10z" fill="#b9dcff" stroke="#15130f" stroke-width="3"/>' +
      "</svg>"
    );
  };

  FB.icons = {
    chat:
      '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<path d="M28 46h14l9 8v-8h3a7 7 0 0 0 7-7V19a7 7 0 0 0-7-7H25a7 7 0 0 0-7 7v6" fill="#ffc4d6" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M10 17h18a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H19l-9 8v-8a6 6 0 0 1-6-6V23a6 6 0 0 1 6-6z" fill="#fffdf8" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' +
      '<text x="22" y="35" text-anchor="middle" font-family="\'Space Mono\', monospace" font-weight="700" font-size="12" fill="currentColor">hmm</text>' +
      "</svg>",
    fries:
      '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<g fill="none" stroke-linecap="round">' +
      '<path d="M21 28L17 9M29 28l1-21M37 28l1-19M45 28l-2-15M25 28l-3-12M41 28l4-10" stroke="currentColor" stroke-width="9"/>' +
      '<path d="M39 28l6-13" stroke="currentColor" stroke-width="9"/>' +
      '<path d="M21 28L17 9M29 28l1-21M37 28l1-19M45 28l-2-15M25 28l-3-12M41 28l4-10M39 28l6-13" stroke="#ffe27a" stroke-width="4"/>' +
      "</g>" +
      '<path d="M15 26h34l-4 30H19z" fill="#ff5b2e" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M19.5 35h25" stroke="currentColor" stroke-width="3"/>' +
      '<path d="M29 44c2-3 4-3 6 0s4 3 6 0" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' +
      "</svg>",
    clock:
      '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<circle cx="32" cy="34" r="22" fill="#fffdf8" stroke="currentColor" stroke-width="3.2"/>' +
      '<path d="M32 21v14l9 5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M32 6v4M32 58v0M6 34h4M54 34h4M13 15l3 3M51 15l-3 3" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="32" cy="34" r="2.6" fill="currentColor"/>' +
      "</svg>",
    calendar:
      '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<rect x="9" y="13" width="46" height="44" rx="7" fill="#fffdf8" stroke="currentColor" stroke-width="3.2"/>' +
      '<path d="M9 27h46v-7a7 7 0 0 0-7-7H16a7 7 0 0 0-7 7z" fill="#b9dcff" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M21 7v11M43 7v11" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M18 35h6M28 35h6M38 35h6M18 45h6M28 45h6" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M37 42l10 10M47 42L37 52" stroke="#ff5b2e" stroke-width="4.5" stroke-linecap="round"/>' +
      "</svg>",
    receipt:
      '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<path d="M17 6h30v50l-5-4-5 4-5-4-5 4-5-4-5 4z" fill="#fffdf8" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<path d="M24 17h16M24 26h16M24 35h9" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' +
      '<circle cx="39" cy="42" r="6.5" fill="#ff5b2e" stroke="currentColor" stroke-width="2.5"/>' +
      '<path d="M36.5 42l1.8 1.8 3.4-3.6" fill="none" stroke="#fffdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg>",
    phone:
      '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
      '<rect x="17" y="5" width="30" height="54" rx="8" fill="#fffdf8" stroke="currentColor" stroke-width="3.2"/>' +
      '<rect x="22" y="15" width="20" height="32" rx="2.5" fill="#d9cbff" stroke="currentColor" stroke-width="2.4"/>' +
      '<path d="M40 24a8 8 0 1 1-7.6 11.4A6.6 6.6 0 0 0 40 24z" fill="#2447ff"/>' +
      '<path d="M27 9.5h10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="32" cy="52.5" r="2.2" fill="currentColor"/>' +
      '<path d="M42 8l5 4-5 4" fill="none" stroke="#ff5b2e" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg>"
  };

  FB.buildQuestions = function (from) {
    var f = FB.esc(from);
    return [
      {
        id: "q1",
        category: "Loyalty & General Vibes",
        question: "Who is the funniest person in this friendship?",
        exhibit: {
          letter: "A",
          label: "The group chat, probably",
          html:
            '<div class="chat">' +
            '<div class="chat-day">TODAY • 11:42 PM</div>' +
            '<div class="chat-msg chat-msg--them"><span class="chat-name">' + f + '</span><p>ok but who’s actually the funniest in the group</p></div>' +
            '<div class="chat-msg chat-msg--you"><span class="chat-name">You</span><p>hmm</p></div>' +
            '<div class="chat-msg chat-msg--them"><span class="chat-name">' + f + '</span><p>wow. okay.</p></div>' +
            '<div class="chat-typing"><i></i><i></i><i></i></div>' +
            "</div>"
        },
        options: [
          {
            text: f,
            stamp: "CORRECT",
            tone: "okay",
            response: "Correct. Though you clicked it a little too slowly. We’re docking points for hesitation."
          },
          {
            text: f + ", obviously",
            stamp: "NOTED",
            tone: "okay",
            response: "Flattery detected. The Bureau will allow it. You may be a menace, but you’re a loyal menace."
          },
          {
            text: "Me.",
            stamp: "WRONG",
            tone: "bad",
            response: "Wrong. Bold, but wrong. " + f + " has been notified of this betrayal.",
            dodge: {
              // Hover (or tap, on touch screens) cycles through these one at a
              // time. The last label is the only one that counts as an answer.
              labels: [
                "Me.",
                "Me?",
                "Nice try…",
                "Stop hovering.",
                "Nope.",
                "Still no.",
                "You’re persistent. It’s annoying.",
                "Fine, " + f + "."
              ],
              finalStamp: "ACCEPTED",
              finalTone: "okay",
              finalResponse: "A hostage situation, but we’ll accept it. The Bureau notes your commitment to self-preservation."
            }
          }
        ]
      },
      {
        id: "q2",
        category: "Financial Responsibility",
        question: "How much do you owe " + f + " for the last outing?",
        exhibit: {
          letter: "B",
          label: "The receipt in question",
          html:
            '<div class="receipt">' +
            '<div class="receipt-head"><b>THE USUAL SPOT</b><span>TABLE 4 • ONE (1) BILL</span></div>' +
            '<div class="receipt-rule"></div>' +
            '<div class="receipt-row"><span>1 × iced coffee</span><span>you</span></div>' +
            '<div class="receipt-row"><span>1 × pasta</span><span>' + f + "</span></div>" +
            '<div class="receipt-row"><span>1 × garlic bread</span><span>“shared”</span></div>' +
            '<div class="receipt-row"><span>“I’ll get you back”</span><span class="receipt-strike">unpaid</span></div>' +
            '<div class="receipt-rule receipt-rule--dashed"></div>' +
            '<div class="receipt-total"><span>TOTAL DUE</span><span>everything</span></div>' +
            '<div class="receipt-stamp">PAYMENT DECLINED</div>' +
            '<div class="receipt-barcode" aria-hidden="true"></div>' +
            "</div>"
        },
        options: [
          {
            text: "Nothing. It was split evenly.",
            stamp: "INCORRECT",
            tone: "bad",
            response: "It was not. The iced coffee has been accruing interest since last Tuesday."
          },
          {
            text: "One (1) iced coffee. I was going to pay it back.",
            stamp: "CLASSIC",
            tone: "okay",
            response: "“Was going to.” The Bureau has heard this one before. Sentencing will be severe: one (1) sincere apology."
          },
          {
            text: "My entire life savings.",
            stamp: "SUSPICIOUS",
            tone: "okay",
            response: "Finally, a realistic repayment plan. Frankly, the Bureau is suspicious of your generosity."
          }
        ]
      },
      {
        id: "q3",
        category: "Emergency Response",
        question: "A friend sends you a meme at 2:47 AM. What do you do?",
        exhibit: {
          letter: "C",
          label: "Exhibit C: the evidence",
          html:
            '<div class="phone">' +
            '<div class="phone-top"><span>2:47 AM</span><span>•••</span></div>' +
            '<div class="phone-chat">' +
            '<span class="phone-day">TODAY • 2:47 AM</span>' +
            '<div class="phone-bubble phone-bubble--them">sent a meme<small>2:47 AM</small></div>' +
            '<div class="phone-bubble phone-bubble--them">you have to see this<small>2:47 AM</small></div>' +
            '<div class="phone-bubble phone-bubble--them">hello???<small>2:51 AM</small></div>' +
            '<div class="phone-receipt">Seen 11:58 AM</div>' +
            "</div>" +
            '<div class="phone-input"><span>Message…</span><i></i></div>' +
            "</div>"
        },
        options: [
          {
            text: "Reply “LMAOOO” immediately.",
            stamp: "CORRECT",
            tone: "okay",
            response: "Correct. “LMAOOO” is a legally binding expression of support."
          },
          {
            text: "Reply with a worse meme.",
            stamp: "RESPECTABLE",
            tone: "okay",
            response: "Chaotic. Respectable. The Bureau will allow it."
          },
          {
            text: "Leave it on read until morning.",
            stamp: "YOU MONSTER",
            tone: "bad",
            response: "You monster. The meme was time-sensitive."
          }
        ]
      }
    ];
  };

  FB.tiles = [
    { id: "t1", tone: "pink", icon: "chat", label: "Replied “hmm” to a four-paragraph text" },
    { id: "t2", tone: "butter", icon: "fries", label: "Stole fries “just to try one”" },
    { id: "t3", tone: "sky", icon: "clock", label: "Sent “5 min away” 25 minutes ago" },
    { id: "t4", tone: "lime", icon: "calendar", label: "Said “we should hang out soon” — in March" },
    { id: "t5", tone: "peach", icon: "receipt", label: "Split the bill “evenly” (did not)" },
    { id: "t6", tone: "lilac", icon: "phone", label: "Left a 2:47 AM meme on read" }
  ];

  FB.buildScanLines = function (name, from) {
    var n = FB.esc(name);
    var f = FB.esc(from);
    return [
      { type: "ok", text: "Identity confirmed: <b>" + n + "</b>. Unfortunately." },
      { type: "ok", text: "Friendship history retrieved: 1,247 questionable memories." },
      { type: "ok", text: "Fries audit complete: 14 portions unreturned." },
      { type: "warn", text: "Red flags located: 9. All of them." },
      { type: "ok", text: "Complaint filed by <b>" + f + "</b> corroborated." },
      { type: "go", text: "Proceeding to interrogation." }
    ];
  };

  FB.buildVerdictLines = function (from) {
    var f = FB.esc(from);
    return [
      "Reviewing the evidence…",
      "Consulting the group chat…",
      "Asking " + f + " if you’re always like this…",
      "Confirming: yes.",
      "Reaching a verdict…"
    ];
  };

  /* The loyalty test: a rigged, deliberately unfair game of catch-the-button.
     It bolts when the pointer gets close, speeds up, shrinks and throws in
     double-jump feints — but gives up for good after `maxEscapes`. */
  FB.game = {
    maxEscapes: 8,
    proximity: 92,
    jukeEvery: 2,
    escapes: [
      "Too slow.",
      "Missed. Embarrassing.",
      "It’s a button, not a tax form.",
      "We’re starting to feel bad for you.",
      "Swing and a miss.",
      "Your Wi-Fi is fine. It’s you.",
      "Almost. Not really, but almost.",
      "…okay, fine. You win."
    ],
    misses: [
      "That’s the box. The button is the blue thing.",
      "Close. In the way that zero is close to ten.",
      "You clicked empty space. Bold strategy.",
      "The button is over there. No — your other there.",
      "So close. From a certain angle. In the dark."
    ],
    hud: {
      hunting: "Currently evading you",
      tamed: "Out of energy",
      caught: "In custody"
    },
    startMsg: "Your move.",
    tamedLabel: "Fine. Click me.",
    caughtLabel: "Caught ✓",
    tamedNote: "It’s out of energy. Go on — click it.",
    statusLine: "Current status: the button is winning.",
    winMsg: "Loyalty: confirmed. Barely."
  };

  /* The surprise: voice clips, reaction memes, a 5-second countdown and the
     final flash. Audio lives in assets/audio/surprise/, images in
     assets/img/surprise/. `hold` is the fallback duration in ms when sound is
     off or playback is blocked. */
  FB.surprise = {
    steps: [
      {
        audio: "line-1.mp3",
        img: "react-1-excited.jpg",
        alt: "A wide-eyed cat looking absolutely delighted.",
        line: "Wait — before you go… there’s a surprise for you.",
        chip: "for me??",
        hold: 3900
      },
      {
        audio: "line-2.mp3",
        img: "react-2-suspicious.jpg",
        alt: "A fluffy cat squinting with deep suspicion.",
        line: "Close your eyes.",
        chip: "…why?",
        hold: 2400
      },
      {
        audio: "line-3.mp3",
        img: "react-3-doubt.jpg",
        alt: "A small dog tilting its head with a doubtful look.",
        line: "No, seriously. Close your eyes. Are they closed? I’ll know if they’re not.",
        chip: "sure they are.",
        hold: 6700
      },
      {
        audio: "line-4.mp3",
        img: "react-4-unimpressed.jpg",
        alt: "An orange cat with its eyes squeezed shut and a very smug smile.",
        line: "I can see you, you know. You’re not closing them. Unbelievable.",
        chip: "see? totally closed.",
        hold: 4900
      },
      {
        audio: "line-5.mp3",
        img: "react-5-yell.jpg",
        alt: "A fluffy cat yowling at the camera, completely scandalised.",
        line: "Close your eyes, bitch!",
        chip: "she said CLOSE them.",
        hold: 2700,
        tone: "angry"
      }
    ],
    patience: [92, 70, 46, 22, 0],
    countdown: {
      numbers: [5, 4, 3, 2, 1],
      audios: ["count-5.mp3", "count-4.mp3", "count-3.mp3", "count-2.mp3", "count-1.mp3"],
      tickMs: 1000,
      kicker: "Eyes closed? Good.",
      sub: "No peeking. I’ll know.",
      label: "Final countdown"
    },
    flash: {
      img: "gorilla.jpg",
      alt: "A gorilla staring straight at the camera and flipping the middle finger.",
      stamp: "Surprise.",
      kicker: "You can open them now.",
      sub: "You really didn’t close them, did you?",
      voiceLine: "“Okay! You can open them now.”",
      audio: "line-6.mp3",
      voiceDelay: 700,
      revealDelay: 1900
    },
    nextLabel: "File a complaint",
    skipLabel: "Skip to my certificate"
  };

  /* The complaints department: after the gorilla, the victim gets one chance
     to record a voice complaint for the sender. Recording happens entirely in
     the browser (MediaRecorder). Nothing is uploaded unless the upload URL
     below is configured AND the visitor taps "Send to <sender>". */
  FB.complaint = {
    eyebrow: "Complaints department • Form FB-404",
    title: "Have a complaint?",
    titleEm: "Record it.",
    lede: "If you have any complaint about what {from} just put you through, leave them a voice note right here — up to 60 seconds. It stays on your device; nothing is uploaded.",
    img: "complaint-cat.jpg",
    alt: "A heartbroken kitten flinging its own ears across the room in protest.",
    chip: "unacceptable.",
    maxSeconds: 60,
    idleLabel: "Record your complaint",
    idleNote: "Up to 60 seconds. Nothing leaves this page.",
    askingNote: "Allow microphone access if your browser asks…",
    recordingLabel: "Stop recording",
    recordingNote: "Recording… say it like you mean it. Stops by itself at {max}.",
    fileLabel: "File complaint",
    againLabel: "Record again",
    reviewLabel: "Your complaint — {time} recorded",
    reviewHintShort: "Hear it back first — make sure it stings. Nothing leaves this page.",
    reviewHint: "Nothing has been uploaded. Filing it here only stamps it for the joke — save or share the file if they should actually hear it.",
    shareLabel: "Save / share voice note",
    receiptStamp: "Complaint filed",
    receiptNo: "№ FB-0043",
    receiptTitle: "Complaint № FB-0043 received.",
    receiptText: "Your complaint against {from} has been officially stamped, filed, and immediately ignored.",
    nextLabel: "Get my certificate",
    skipLabel: "No complaints — take me to my certificate",

    /* Deliver the voice note to the sender's own Google Drive.
       Leave `url` empty to keep everything on-device (no Send button, and the
       original "nothing is uploaded" copy is used). To switch it on, deploy
       google-apps-script/Code.gs as a web app (see google-apps-script/SETUP.md)
       and paste the URL ending in /exec below. `token` is optional; if you set
       it here, set the same value as the UPLOAD_TOKEN script property in
       Apps Script (Project Settings → Script properties). */
    upload: {
      url: "https://script.google.com/macros/s/AKfycbwhWG695W5qhUJqX0Ljbdyw_jbWnrykT0jQVwuLdLTsFB8dJXqffOGcA_Gzns4XZ495/exec",
      token: "",
      sendLabel: "Send to {from}",
      sendingLabel: "Sending…",
      sendingNote: "Sending the voice note to {from}’s Google Drive…",
      sentLabel: "Sent to {from}",
      sentNote: "Delivered. Your complaint is now in {from}’s Drive — timestamped, filed, and impossible to unhear.",
      hint: "Goes straight to {from}’s Google Drive — only if you tap it.",
      failNote: "Couldn’t send it. Check your connection and try again — or save the voice note and send it to {from} yourself.",
      tooBigNote: "That recording is too long to send. Save it instead and send it to {from} yourself.",
      timeoutMs: 45000,
      maxMB: 4,
      copy: {
        lede: "If you have any complaint about what {from} just put you through, leave them a voice note right here — up to 60 seconds. It stays on your device until you tap Send — then it lands straight in {from}’s Google Drive.",
        idleNote: "Up to 60 seconds. The mic only turns on when you tap Record, and nothing is sent until you tap Send.",
        reviewHintShort: "Hear it back first — make sure it stings. Nothing is sent unless you tap Send.",
        reviewHint: "Filing it here only stamps it for the joke. Tapping Send delivers the voice note to {from}’s Google Drive — nothing is uploaded otherwise.",
        ticker: "Sent only if you tap Send"
      }
    },

    errors: {
      denied: {
        title: "The microphone said no.",
        text: "Allow microphone access in your browser’s address bar and try again — or skip straight to your certificate and complain in the group chat instead."
      },
      nodevice: {
        title: "No microphone found.",
        text: "The Bureau checked twice. Talk to your device, then try again — or skip straight to your certificate."
      },
      unsupported: {
        title: "This browser can’t record voice notes.",
        text: "Consider filing your complaint in a strongly worded text message instead. Your certificate is still waiting below."
      },
      failed: {
        title: "The recording didn’t take.",
        text: "Even the microphone is speechless. Try once more, or skip straight to your certificate."
      },
      empty: {
        title: "That recording came out empty.",
        text: "Try again and actually say something this time. Or skip to your certificate."
      }
    }
  };
})(window.FB);
