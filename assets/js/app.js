/* ==========================================================================
   Friendship Bureau — app.js
   State machine, screens, interactions, sound, confetti, sharing.
   ========================================================================== */

(function () {
  "use strict";

  var FB = window.FB;
  if (!FB) return;
  var esc = FB.esc;

  /* ------------------------------------------------------------------------
     DOM references
     ------------------------------------------------------------------------ */
  var app = document.getElementById("app");
  var footer = document.getElementById("site-footer");
  var tickerTrack = document.getElementById("ticker-track");
  var caseChip = document.getElementById("case-chip");
  var brandLink = document.getElementById("brand-link");
  var soundToggle = document.getElementById("sound-toggle");
  var soundLabel = document.getElementById("sound-label");
  var toastEl = document.getElementById("toast");
  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reduceMotion = !!(motionQuery && motionQuery.matches);
  if (motionQuery) {
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", function (e) { reduceMotion = e.matches; });
    else if (motionQuery.addListener) motionQuery.addListener(function (e) { reduceMotion = e.matches; });
  }

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function loadSoundPref() {
    try {
      var v = window.localStorage.getItem("fb-sound");
      return v === null ? true : v === "1";
    } catch (e) {
      return true;
    }
  }

  function saveSoundPref(on) {
    try { window.localStorage.setItem("fb-sound", on ? "1" : "0"); } catch (e) {}
  }

  function formatElapsed(ms) {
    var total = Math.max(0, Math.round(ms / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    var mm = String(m).padStart(2, "0");
    var ss = String(s).padStart(2, "0");
    return h > 0 ? h + ":" + mm + ":" + ss : mm + ":" + ss;
  }

  function formatDate(date) {
    try {
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    } catch (e) {
      return "today";
    }
  }

  function randomCertId() {
    return "FB-0042-" + String(Math.floor(1000 + Math.random() * 9000));
  }

  function baseUrl() {
    try {
      var u = new URL(window.location.href);
      u.search = "";
      u.hash = "";
      return u.toString();
    } catch (e) {
      return window.location.href.split("#")[0].split("?")[0];
    }
  }

  function buildShareUrl(fromName, toName) {
    try {
      var u = new URL(baseUrl());
      if (fromName) u.searchParams.set("from", fromName);
      if (toName) u.searchParams.set("to", toName);
      return u.toString();
    } catch (e) {
      return baseUrl();
    }
  }

  /* ------------------------------------------------------------------------
     Timers (cleared whenever the screen changes)
     ------------------------------------------------------------------------ */
  var Timers = {
    ids: [],
    set: function (fn, ms) {
      var id = window.setTimeout(function () {
        Timers.ids = Timers.ids.filter(function (x) { return x !== id; });
        fn();
      }, ms);
      Timers.ids.push(id);
      return id;
    },
    clear: function () {
      Timers.ids.forEach(function (id) { window.clearTimeout(id); });
      Timers.ids = [];
    }
  };

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */
  var toastTimer = 0;
  function showToast(message, ms) {
    toastEl.textContent = message;
    toastEl.classList.add("toast--show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("toast--show");
    }, ms || 3400);
  }

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  var params = new URLSearchParams(window.location.search);
  var initialFrom = FB.cleanName(params.get("from"), 28) || "Aneesh";
  var initialTo = FB.cleanName(params.get("to"), 28);

  function newGameState() {
    return { escapes: 0, misses: 0, tamed: false, caught: false };
  }

  var state = {
    from: initialFrom,
    to: initialTo === initialFrom ? "" : initialTo,
    name: "",
    screen: "landing",
    soundOn: loadSoundPref(),
    startedAt: 0,
    elapsed: 0,
    qIndex: 0,
    game: newGameState(),
    captcha: { selected: [], done: false },
    complaint: { recorded: false, filed: false, sent: false, sending: false, seconds: 0 },
    reveal: null
  };
  // Set while the complaints screen is open so leaving it can stop the mic,
  // any in-progress MediaRecorder and revoke object URLs.
  var complaintTeardown = null;

  state.questions = FB.buildQuestions(state.from);

  /* ------------------------------------------------------------------------
     Sound: everything is synthesised with the Web Audio API
     ------------------------------------------------------------------------ */
  var Sound = {
    ctx: null,
    master: null,
    _voice: null,
    _voiceEl: null,
    _unlocked: false,
    ensure: function () {
      if (!state.soundOn) return null;
      try {
        if (!this.ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.72;
          this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === "suspended") this.ctx.resume();
        return this.ctx;
      } catch (e) {
        return null;
      }
    },
    tone: function (freq, offset, dur, type, vol, slideTo) {
      var ctx = this.ensure();
      if (!ctx || !this.master) return;
      try {
        var t0 = ctx.currentTime + (offset || 0);
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.06), t0 + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      } catch (e) {}
    },
    click: function () {
      this.tone(560, 0, 0.055, "triangle", 0.04, 720);
    },
    dodge: function () {
      this.tone(659.25, 0, 0.06, "triangle", 0.05, 880);
      this.tone(392, 0.055, 0.1, "sine", 0.035, 311.13);
    },
    noise: function (offset, dur, vol, filterFreq) {
      var ctx = this.ensure();
      if (!ctx || !this.master) return;
      try {
        var t0 = ctx.currentTime + (offset || 0);
        var frames = Math.floor(ctx.sampleRate * dur);
        var buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
        var src = ctx.createBufferSource();
        src.buffer = buffer;
        var filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(filterFreq || 2400, t0);
        filter.frequency.exponentialRampToValueAtTime(Math.max(80, (filterFreq || 2400) * 0.2), t0 + dur);
        var gain = ctx.createGain();
        gain.gain.setValueAtTime(Math.max(0.0002, vol || 0.12), t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.master);
        src.start(t0);
        src.stop(t0 + dur + 0.03);
      } catch (e) {}
    },
    tick: function (strong) {
      if (strong) {
        this.tone(1318.5, 0, 0.26, "triangle", 0.085);
        this.tone(659.25, 0, 0.26, "sine", 0.05);
      } else {
        this.tone(880, 0, 0.08, "triangle", 0.055);
        this.tone(440, 0, 0.08, "sine", 0.03);
      }
    },
    flash: function () {
      this.noise(0, 0.42, 0.2, 3200);
      this.slam();
      this.tone(196, 0.02, 0.3, "triangle", 0.08, 392);
      this.tone(392, 0.24, 0.16, "triangle", 0.06, 523.25);
    },
    // One persistent <audio> element is reused for every voice clip. Playing
    // it once inside a user gesture (see unlockVoice) lets iOS Safari play the
    // lines later, when they are triggered by timers rather than taps.
    ensureVoice: function () {
      if (!this._voiceEl) {
        try {
          this._voiceEl = new Audio();
          this._voiceEl.preload = "auto";
        } catch (e) {
          return null;
        }
      }
      return this._voiceEl;
    },
    unlockVoice: function () {
      if (!state.soundOn || this._unlocked) return;
      var el = this.ensureVoice();
      if (!el) return;
      this._unlocked = true;
      try {
        el.src = "assets/audio/surprise/line-2.mp3";
        var mine = el.src;
        var p = el.play();
        if (p && p.then) {
          p.then(function () {
            // Only pause if the clip hasn't already been swapped for a real line.
            if (el.src === mine) {
              try { el.pause(); } catch (e) {}
            }
          }).catch(function () {});
        } else if (el.src === mine) {
          el.pause();
        }
      } catch (e) {}
    },
    voice: function (file, base) {
      if (!state.soundOn) return null;
      try {
        var audio = this.ensureVoice();
        if (!audio) return null;
        try { audio.pause(); } catch (e) {}
        audio.onended = null;
        audio.onerror = null;
        audio.src = base + file;
        this._voice = audio;
        try { audio.currentTime = 0; } catch (e) {}
        var p = audio.play();
        if (p && p.catch) p.catch(function () {});
        return audio;
      } catch (e) {
        return null;
      }
    },
    stopVoice: function () {
      if (this._voice) {
        try { this._voice.pause(); } catch (e) {}
        this._voice = null;
      }
      if (this._voiceEl) {
        this._voiceEl.onended = null;
        this._voiceEl.onerror = null;
      }
    },
    stamp: function (ok) {
      if (ok) {
        this.tone(392, 0, 0.1, "triangle", 0.055);
        this.tone(523.25, 0.08, 0.16, "triangle", 0.055);
      } else {
        this.tone(174.61, 0, 0.22, "sawtooth", 0.024, 108);
      }
    },
    slam: function () {
      this.tone(102, 0, 0.26, "sine", 0.2, 48);
      this.tone(51, 0, 0.3, "triangle", 0.07, 40);
    },
    tada: function () {
      var self = this;
      var notes = [
        [523.25, 0, 0.14, "triangle"],
        [659.25, 0.13, 0.14, "triangle"],
        [783.99, 0.26, 0.14, "triangle"],
        [1046.5, 0.4, 0.42, "triangle"]
      ];
      notes.forEach(function (n) {
        self.tone(n[0], n[1], n[2], n[3], 0.082);
        self.tone(n[0] / 2, n[1], n[2], "sine", 0.05);
      });
      // A respectful two-note "womp womp" for the recently trolled.
      self.tone(196, 0.98, 0.22, "triangle", 0.065, 185);
      self.tone(164.81, 1.24, 0.38, "triangle", 0.065, 130.81);
    }
  };

  /* ------------------------------------------------------------------------
     Confetti
     ------------------------------------------------------------------------ */
  var Confetti = (function () {
    var canvas = document.getElementById("confetti");
    var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    if (!ctx) return { burst: function () {}, stop: function () {} };

    var COLORS = ["#c8ff3d", "#ff5b2e", "#ffc4d6", "#ffe27a", "#b9dcff", "#fffdf8", "#15130f"];
    var particles = [];
    var timeouts = [];
    var raf = 0;
    var running = false;
    var last = 0;
    var cw = 1;
    var ch = 1;

    function resize() {
      cw = window.innerWidth;
      ch = window.innerHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function rnd(min, max) {
      return min + Math.random() * (max - min);
    }

    function add(count, xFrac, yFrac, xSpread, ySpread, vxMin, vxMax, vyMin, vyMax, sizeScale) {
      for (var i = 0; i < count; i++) {
        var shapeRoll = Math.random();
        var shape = shapeRoll < 0.55 ? "rect" : shapeRoll < 0.8 ? "strip" : "circle";
        var baseSize = (shape === "circle" ? rnd(5, 10) : rnd(7, 13)) * (sizeScale || 1);
        particles.push({
          x: cw * xFrac + (Math.random() - 0.5) * cw * xSpread,
          y: ch * yFrac + (Math.random() - 0.5) * ch * ySpread,
          vx: rnd(vxMin, vxMax),
          vy: rnd(vyMin, vyMax),
          w: baseSize,
          h: shape === "strip" ? baseSize * rnd(1.7, 2.6) : baseSize * rnd(0.55, 0.9),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rot: rnd(0, Math.PI * 2),
          vr: rnd(-9, 9),
          shape: shape,
          phase: rnd(0, Math.PI * 2),
          flutter: rnd(2, 5),
          wobble: rnd(4, 16),
          delay: 0
        });
      }
    }

    function draw(now) {
      if (!running) return;
      var dt = Math.min((now - last) / 1000, 0.034);
      last = now;
      ctx.clearRect(0, 0, cw, ch);
      var gravity = reduceMotion ? 120 : 1080;
      var alive = [];
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        if (p.delay > 0) {
          p.delay -= dt * 1000;
          alive.push(p);
          continue;
        }
        p.vy += gravity * dt;
        p.vx *= 0.992;
        p.vy *= 0.995;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.phase += p.flutter * dt;
        if (p.y > ch + 50 || p.x < -90 || p.x > cw + 90) continue;
        alive.push(p);

        ctx.save();
        ctx.translate(p.x + Math.sin(p.phase) * p.wobble, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          if (p.shape === "strip") {
            ctx.fillStyle = "rgba(255, 253, 248, 0.6)";
            ctx.fillRect(-1.1, -p.h / 2, 2.2, p.h);
          }
        }
        ctx.restore();
      }
      particles = alive;
      if (!particles.length) {
        running = false;
        raf = 0;
        ctx.clearRect(0, 0, cw, ch);
        return;
      }
      raf = window.requestAnimationFrame(draw);
    }

    function stop() {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      timeouts.forEach(function (id) { window.clearTimeout(id); });
      timeouts = [];
      particles = [];
      if (cw > 0 && ch > 0) ctx.clearRect(0, 0, cw, ch);
    }

    function later(fn, ms) {
      timeouts.push(window.setTimeout(fn, ms));
    }

    function burst() {
      stop();
      resize();
      running = true;
      last = performance.now();
      var f = cw < 640 ? 0.65 : 1;

      if (reduceMotion) {
        add(22, 0.5, -0.04, 1.05, 0.05, -22, 22, 70, 140, 0.8);
      } else {
        add(Math.round(78 * f), 0.5, 0.24, 0.06, 0.03, -520, 520, -980, -380, 1);
        later(function () {
          add(Math.round(56 * f), 0.02, 0.72, 0.03, 0.05, 320, 760, -1020, -430, 1);
          add(Math.round(56 * f), 0.98, 0.72, 0.03, 0.05, -760, -320, -1020, -430, 1);
        }, 110);
        later(function () {
          add(Math.round(66 * f), 0.5, -0.05, 1.05, 0.06, -70, 70, 130, 320, 1);
        }, 440);
        later(function () {
          add(Math.round(44 * f), 0.5, -0.05, 1.05, 0.06, -60, 60, 100, 250, 1);
        }, 1200);
      }
      raf = window.requestAnimationFrame(draw);
    }

    window.addEventListener("resize", function () {
      if (running) resize();
    });

    return { burst: burst, stop: stop };
  })();

  /* ------------------------------------------------------------------------
     Chrome: ticker, case chip, footer, sound button
     ------------------------------------------------------------------------ */
  var CASE_LABELS = {
    landing: "Case № FB-0042",
    scan: "Intake in progress",
    quiz: "Interrogation in progress",
    game: "Loyalty test in progress",
    captcha: "Red flag check",
    verdict: "Deliberating…",
    surprise: "One last thing…",
    complaint: "Complaints department",
    reveal: "Case closed ★"
  };

  // Returns FB.complaint.upload only when an upload endpoint is configured.
  // With no URL the complaints department stays 100% on-device.
  function uploadCfg() {
    var C = FB.complaint || {};
    return C.upload && C.upload.url ? C.upload : null;
  }

  function updateTicker() {
    var reveal = state.screen === "reveal";
    var fromUp = state.from.toUpperCase();
    var up = uploadCfg();
    var complaintTicker = up && up.copy && up.copy.ticker ? up.copy.ticker : "Nothing is uploaded";
    var items = reveal
      ? ["Case closed", "Verdict: got ’em", "Trolled by " + fromUp, "No refunds", "Tell your friends", "Certified menace"]
      : state.screen === "complaint"
      ? ["Complaints department", "Form FB-404", "Your feedback matters (allegedly)", "Record up to 60 seconds", complaintTicker, "No refunds"]
      : [
          "Official notice",
          "Case № FB-0042",
          "Filed by " + fromUp,
          "Allegation: stealing fries “just to try one”",
          "Replying “hmm” to essays",
          "“5 minutes away” (was 25 minutes away)",
          "Response required. Or else."
        ];
    var group = items
      .map(function (item) {
        return '<span class="ticker-item">' + esc(item) + '<span class="ticker-star" aria-hidden="true">✦</span></span>';
      })
      .join("");
    tickerTrack.innerHTML =
      '<div class="ticker-group">' + group + '</div><div class="ticker-group" aria-hidden="true">' + group + "</div>";
  }

  function updateSoundUI() {
    var on = state.soundOn;
    soundToggle.setAttribute("aria-pressed", on ? "true" : "false");
    soundToggle.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
    soundLabel.textContent = on ? "Sound on" : "Sound off";
  }

  function updateChrome() {
    var reveal = state.screen === "reveal";
    document.body.dataset.screen = state.screen;
    caseChip.textContent = CASE_LABELS[state.screen] || "Case № FB-0042";
    footer.hidden = !(state.screen === "landing" || reveal);
    if (!footer.dataset.ready) {
      footer.innerHTML =
        '<div class="footer-brand"><b>Friendship Bureau</b><span>Office of Bestie Compliance</span></div>' +
        '<p class="footer-note">Not a real bureau. Obviously. Everything here happens in your browser — no data leaves this page.</p>' +
        '<span class="footer-case">Case № FB-0042 ★ Est. 2026</span>';
      footer.dataset.ready = "1";
    }
    updateTicker();
    updateSoundUI();
  }

  function setSound(on) {
    state.soundOn = !!on;
    saveSoundPref(state.soundOn);
    updateSoundUI();
    if (state.soundOn) Sound.click();
    else Sound.stopVoice();
  }

  /* ------------------------------------------------------------------------
     Steps indicator
     ------------------------------------------------------------------------ */
  var STEP_DATA = [
    { n: 1, label: "Loyalty" },
    { n: 2, label: "Finances" },
    { n: 3, label: "Meme law" },
    { n: 4, label: "Button" },
    { n: 5, label: "Red flags" }
  ];

  function stepsHTML(active, rightLabel) {
    var steps = STEP_DATA.map(function (s, i) {
      var cls = i < active ? "step--done" : i === active ? "step--active" : "";
      var status = i < active ? "completed" : i === active ? "current" : "upcoming";
      return (
        '<span class="step ' + cls + '" role="listitem" aria-label="Step ' + s.n + ": " + s.label + " — " + status + '"' +
        (i === active ? ' aria-current="step"' : "") +
        '><span class="step-dot" aria-hidden="true">' + (i < active ? "✓" : s.n) + "</span>" +
        '<span class="step-label">' + s.label + "</span></span>"
      );
    }).join("");
    return (
      '<div class="quiz-top"><div class="steps" role="list" aria-label="Audit progress">' +
      steps +
      '</div><span class="quiz-count">' + rightLabel + "</span></div>"
    );
  }

  /* ------------------------------------------------------------------------
     Screen: landing
     ------------------------------------------------------------------------ */
  function renderLanding() {
    var f = esc(state.from);
    app.innerHTML =
      '<section class="screen landing">' +
      '<div class="hero">' +
      '<div class="hero-copy">' +
      '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Mandatory Bestie Compliance Audit</p>' +
      '<h1 class="hero-title">Your friendship is <em>under investigation.</em></h1>' +
      '<p class="hero-lede"><strong>' + f + "</strong> has filed a formal complaint. The allegations are serious: being “kind of a lot,” stealing fries, and replying “hmm” to paragraphs. This is your one chance to clear your name.</p>" +
      '<form class="intake" id="intake-form" novalidate>' +
      '<label class="intake-label" for="intake-name">State your name for the record</label>' +
      '<div class="intake-row">' +
      '<input class="intake-input" id="intake-name" name="name" type="text" placeholder="e.g. Definitely Not Guilty" maxlength="28" autocomplete="off" autocapitalize="words" spellcheck="false" value="' + esc(state.to) + '" aria-describedby="intake-error intake-note">' +
      '<button class="btn btn--primary" type="submit"><span>Open my case file</span><span class="btn-arrow" aria-hidden="true">→</span></button>' +
      "</div>" +
      '<p class="intake-error" id="intake-error" role="alert" aria-live="assertive"></p>' +
      '<p class="intake-note" id="intake-note">Estimated audit time: 90 seconds. Emotional damage: likely.</p>' +
      "</form>" +
      '<ul class="trust-row" aria-label="Important-looking assurances">' +
      '<li><span class="trust-icon" aria-hidden="true">◉</span><span><b>100% official-ish</b><small>Looks very legitimate</small></span></li>' +
      '<li><span class="trust-icon" aria-hidden="true">§</span><span><b>0% legally binding</b><small>We checked</small></span></li>' +
      '<li><span class="trust-icon" aria-hidden="true">☺</span><span><b>Only mildly invasive</b><small>We just judge you</small></span></li>' +
      "</ul>" +
      "</div>" +

      '<div class="hero-art">' +
      '<div class="dossier-scene" aria-hidden="true">' +
      '<div class="scene-sun"></div><div class="scene-dots"></div><div class="scene-asterisk">✳</div>' +
      '<div class="dossier">' +
      '<div class="dossier-tab">Case File № FB-0042</div>' +
      '<div class="dossier-paper">' +
      '<div class="dossier-top"><span>Office of Bestie Compliance</span><span>Confidential-ish</span></div>' +
      '<div class="mugshot-wrap">' +
      '<div class="mugshot">' + FB.mugshotSVG() + '<span class="mugshot-caption">Subject (artist’s impression)</span></div>' +
      '<div class="dossier-facts">' +
      '<div><span>Alias</span><b>“Bro”, “Broski”, “Oi”</b></div>' +
      '<div><span>Known for</span><b>Stealing fries “to test”</b></div>' +
      '<div><span>Reply speed</span><b>2–4 business days</b></div>' +
      '<div><span>Danger level</span><b><span class="danger-tag">Certified menace</span></b></div>' +
      "</div>" +
      "</div>" +
      '<div class="dossier-extra"><span>Officer’s note</span><p>“Claims they were ‘5 minutes away.’ Was still in bed.”</p></div>' +
      '<div class="dossier-foot"><span class="barcode"></span><span>FB-0042-07</span></div>' +
      "</div>" +
      '<div class="stamp stamp--dossier">Person of<br>interest</div>' +
      "</div>" +
      '<div class="sticky-note">We know what you did with the fries.<span>— ' + f + "</span></div>" +
      '<div class="paperclip"><svg viewBox="0 0 40 88" focusable="false"><path d="M26 20v44a8 8 0 0 1-16 0V16a12 12 0 0 1 24 0v50a16 16 0 0 1-32 0V28" fill="none" stroke="#15130f" stroke-width="4.5" stroke-linecap="round"/></svg></div>' +
      '<div class="seal seal--hero">' + FB.sealSVG("seal-hero") + "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +

      '<div class="landing-counts">' +
      '<div class="counts-head"><p class="counts-title">Formal allegations</p><p class="counts-sub">Three counts. Zero alibis.</p></div>' +
      '<div class="counts-grid">' +
      '<article class="count-card"><span class="count-num">Count 01</span><h3>Being “kind of a lot.”</h3><p>Repeatedly. Enthusiastically. With witnesses.</p></article>' +
      '<article class="count-card"><span class="count-num">Count 02</span><h3>Stealing fries “just to try one.”</h3><p>Fourteen separate incidents. Zero remorse.</p></article>' +
      '<article class="count-card"><span class="count-num">Count 03</span><h3>Replying “hmm” to paragraphs.</h3><p>A four-paragraph message. Two syllables back.</p></article>' +
      "</div>" +
      "</div>" +
      "</section>";

    var form = document.getElementById("intake-form");
    var input = document.getElementById("intake-name");
    var error = document.getElementById("intake-error");

    function fail(message) {
      error.textContent = message;
      input.setAttribute("aria-invalid", "true");
      form.classList.remove("intake--shake");
      void form.offsetWidth;
      form.classList.add("intake--shake");
      input.focus();
      Sound.stamp(false);
    }

    input.addEventListener("input", function () {
      input.removeAttribute("aria-invalid");
      error.textContent = "";
      form.classList.remove("intake--shake");
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = FB.cleanName(input.value, 28);

      if (!name) {
        fail("Nice try. The Bureau needs an actual name.");
        return;
      }
      if (name.length < 2) {
        fail("Two letters minimum. We’re not monsters.");
        return;
      }
      if (name.toLowerCase() === state.from.toLowerCase()) {
        fail("Nice try. Use your own name — we know you’re not " + state.from + ".");
        return;
      }
      if (!/[A-Za-z0-9\u00C0-\u024F\u0900-\u097F\u4E00-\u9FFF]/.test(name)) {
        fail("A real name, please. Emojis won’t save you.");
        return;
      }

      state.name = name;
      state.startedAt = Date.now();
      state.qIndex = 0;
      state.game = newGameState();
      state.captcha = { selected: [], done: false };
      state.complaint = { recorded: false, filed: false, sent: false, sending: false, seconds: 0 };
      state.reveal = null;
      Sound.click();
      showScreen("scan");
    });
  }

  /* ------------------------------------------------------------------------
     Screen: intake scan
     ------------------------------------------------------------------------ */
  function renderScan() {
    app.innerHTML =
      '<section class="screen scan-screen">' +
      '<div class="scan-card">' +
      '<div class="scan-head">' +
      '<div><p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Case intake • Please hold</p>' +
      '<h2 class="screen-title">Opening case file for <em>' + esc(state.name) + "</em>.</h2></div>" +
      '<div class="seal seal--scan" aria-hidden="true">' + FB.sealSVG("seal-scan") + "</div>" +
      "</div>" +
      '<div class="terminal" aria-label="Case intake log">' +
      '<div class="terminal-bar" aria-hidden="true"><span></span><span></span><span></span><b>friendship_bureau.exe</b></div>' +
      '<div class="terminal-lines" id="scan-lines" aria-live="polite"><div class="term-cursor" aria-hidden="true"></div></div>' +
      "</div>" +
      '<div class="scan-progress">' +
      '<div class="scan-meta"><span id="scan-status">Booting Bureau mainframe…</span><b id="scan-percent">0%</b></div>' +
      '<div class="progress-track" role="progressbar" aria-label="Case intake progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="scan-progressbar"><div class="progress-fill" id="scan-fill"></div></div>' +
      "</div>" +
      '<div class="scan-actions">' +
      '<span class="scan-hint">This usually takes less time than your “5 minutes away.”</span>' +
      '<button type="button" class="btn btn--ghost btn--small" id="scan-skip">Skip the theatrics <span class="btn-arrow" aria-hidden="true">→</span></button>' +
      '<button type="button" class="btn btn--primary" id="scan-continue" hidden>Proceed to interrogation <span class="btn-arrow" aria-hidden="true">→</span></button>' +
      "</div>" +
      "</div>" +
      "</section>";

    var linesEl = document.getElementById("scan-lines");
    var cursor = linesEl.querySelector(".term-cursor");
    var fill = document.getElementById("scan-fill");
    var percent = document.getElementById("scan-percent");
    var statusEl = document.getElementById("scan-status");
    var progressBar = document.getElementById("scan-progressbar");
    var skipBtn = document.getElementById("scan-skip");
    var continueBtn = document.getElementById("scan-continue");
    var lines = FB.buildScanLines(state.name, state.from);
    var tags = { ok: "OK", warn: "!!", go: "GO" };
    var schedule = [
      { at: 260, p: 12, s: "Booting Bureau mainframe…" },
      { at: 720, p: 29, s: "Checking your alibi…" },
      { at: 1180, p: 51, s: "Auditing questionable memories…" },
      { at: 1660, p: 43, s: "Counting unreturned fries…" },
      { at: 2180, p: 82, s: "Cross-referencing red flags…" },
      { at: 2740, p: 100, s: "Interrogation ready." }
    ];

    function startQuiz() {
      state.qIndex = 0;
      showScreen("quiz");
    }

    function revealLine(i) {
      var line = lines[i];
      var html =
        '<div class="term-line term-line--' + line.type + '">' +
        '<span class="term-tag">' + tags[line.type] + "</span><span>" + line.text + "</span></div>";
      cursor.insertAdjacentHTML("beforebegin", html);
      fill.style.width = schedule[i].p + "%";
      percent.textContent = schedule[i].p + "%";
      statusEl.textContent = schedule[i].s;
      progressBar.setAttribute("aria-valuenow", String(schedule[i].p));
    }

    schedule.forEach(function (step, i) {
      Timers.set(function () {
        revealLine(i);
        if (i === schedule.length - 1) {
          skipBtn.hidden = true;
          continueBtn.hidden = false;
          Timers.set(function () {
            if (document.body.contains(continueBtn)) continueBtn.focus({ preventScroll: true });
          }, 80);
        }
      }, step.at);
    });

    skipBtn.addEventListener("click", function () {
      Sound.click();
      startQuiz();
    });
    continueBtn.addEventListener("click", function () {
      Sound.click();
      startQuiz();
    });
  }

  /* ------------------------------------------------------------------------
     Screen: quiz / interrogation
     ------------------------------------------------------------------------ */
  function renderQuiz() {
    var q = state.questions[state.qIndex];
    var letters = ["A", "B", "C"];
    var optionsHTML = q.options
      .map(function (opt, i) {
        return (
          '<button type="button" class="option" data-index="' + i + '"' +
          (q.id === "q1" && i === 2 ? ' data-dodge="true" data-dodge-step="0"' : "") +
          '><span class="option-key" aria-hidden="true">' + letters[i] + "</span>" +
          '<span class="option-text">' + opt.text + "</span>" +
          '<span class="option-mark" aria-hidden="true">✓</span></button>'
        );
      })
      .join("");

    app.innerHTML =
      '<section class="screen quiz-screen">' +
      '<div class="quiz-wrap">' +
      stepsHTML(state.qIndex, "Question " + (state.qIndex + 1) + " of 3") +
      '<div class="quiz-grid">' +
      '<div class="quiz-main" id="quiz-main">' +
      '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>' + esc(q.category) + "</p>" +
      '<h2 class="question-title" id="question-title">' + q.question + "</h2>" +
      '<div class="options" id="options" role="group" aria-labelledby="question-title">' + optionsHTML + "</div>" +
      '<div class="feedback" id="feedback" role="status" aria-live="polite" hidden></div>' +
      "</div>" +
      '<aside class="exhibit" aria-label="Case exhibit ' + esc(q.exhibit.letter) + '">' +
      '<div class="exhibit-head"><span>Exhibit ' + esc(q.exhibit.letter) + "</span><span>Case № FB-0042</span></div>" +
      '<div class="exhibit-label">' + esc(q.exhibit.label) + "</div>" +
      '<div class="exhibit-body">' + q.exhibit.html + "</div>" +
      '<div class="exhibit-foot"><span>Submitted by ' + esc(state.from) + "</span><span>Apparently</span></div>" +
      "</aside>" +
      "</div>" +
      "</div>" +
      "</section>";

    var optionBtns = Array.prototype.slice.call(document.querySelectorAll(".option"));
    var answered = false;
    var converted = false;
    var dodgeStep = 0;
    var dodgeLabels = q.id === "q1" ? q.options[2].dodge.labels : null;

    function selectOption(index) {
      if (answered) return;
      answered = true;

      var opt = q.options[index];
      var stamp = opt.stamp;
      var tone = opt.tone;
      var response = opt.response;

      if (q.id === "q1" && index === 2 && converted) {
        stamp = opt.dodge.finalStamp;
        tone = opt.dodge.finalTone;
        response = opt.dodge.finalResponse;
      }

      optionBtns.forEach(function (btn, i) {
        btn.disabled = true;
        btn.classList.remove("option--wobble");
        if (i === index) btn.classList.add("option--selected");
        else btn.classList.add("option--dim");
      });

      var feedback = document.getElementById("feedback");
      feedback.className = "feedback " + (tone === "bad" ? "feedback--bad" : "feedback--okay");
      var nextLabel = state.qIndex === 2 ? "Proceed to loyalty test" : "Next question";
      feedback.innerHTML =
        '<span class="feedback-stamp">' + esc(stamp) + "</span>" +
        '<p class="feedback-text">' + response + "</p>" +
        '<button type="button" class="btn btn--primary" id="next-btn">' + nextLabel + ' <span class="btn-arrow" aria-hidden="true">→</span></button>';
      feedback.hidden = false;

      Sound.stamp(tone !== "bad");
      if (tone === "bad" && navigator.vibrate) {
        try { navigator.vibrate(35); } catch (e) {}
      }

      var nextBtn = document.getElementById("next-btn");
      nextBtn.addEventListener("click", function () {
        Sound.click();
        if (state.qIndex < 2) {
          state.qIndex += 1;
          showScreen("quiz");
        } else {
          showScreen("game");
        }
      });
      Timers.set(function () {
        if (document.body.contains(nextBtn)) nextBtn.focus({ preventScroll: true });
      }, 70);
    }

    optionBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.dataset.index, 10);
        // On touch screens there's no hover, so a tap keeps the trolling going
        // instead of instantly locking in a wrong answer.
        if (q.id === "q1" && idx === 2 && !converted && lastPointerType === "touch") {
          lastPointerType = null;
          advanceDodge();
          return;
        }
        lastPointerType = null;
        selectOption(idx);
      });
    });

    // "Me." keeps changing every time the pointer enters it (or, on a touch
    // screen, every time it's tapped) until it finally gives up and becomes
    // "Fine, <sender>." — only that last label counts as an accepted answer.
    var dodgeBtn = document.querySelector('.option[data-dodge="true"]');
    var lastPointerType = null;

    function advanceDodge() {
      if (!dodgeBtn || !dodgeLabels || answered || converted) return false;
      dodgeStep = Math.min(dodgeStep + 1, dodgeLabels.length - 1);
      dodgeBtn.dataset.dodgeStep = String(dodgeStep);
      dodgeBtn.querySelector(".option-text").textContent = dodgeLabels[dodgeStep];
      dodgeBtn.classList.remove("option--wobble");
      void dodgeBtn.offsetWidth;
      dodgeBtn.classList.add("option--wobble");
      if (dodgeStep >= dodgeLabels.length - 1) {
        converted = true;
        dodgeBtn.classList.add("option--converted");
        dodgeBtn.querySelector(".option-key").textContent = "✓";
        Sound.click();
      } else {
        Sound.dodge();
      }
      return true;
    }

    if (dodgeBtn && dodgeLabels) {
      dodgeBtn.addEventListener("pointerenter", function (event) {
        if (event.pointerType && event.pointerType !== "mouse") return;
        advanceDodge();
      });
      dodgeBtn.addEventListener("pointerdown", function (event) {
        lastPointerType = event.pointerType || "mouse";
      });
      dodgeBtn.addEventListener("pointerleave", function () {
        dodgeBtn.classList.remove("option--wobble");
      });
    }
  }

  /* ------------------------------------------------------------------------
     Screen: loyalty test — a rigged game of catch-the-button
     ------------------------------------------------------------------------ */
  var relayoutGame = null;

  function renderGame() {
    state.game = newGameState();
    var G = FB.game;

    app.innerHTML =
      '<section class="screen game-screen">' +
      '<div class="game-wrap">' +
      stepsHTML(3, "Loyalty test") +
      '<div class="game-card" id="game-card">' +
      '<div class="game-head">' +
      '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Loyalty verification • Practical exam</p>' +
      '<h2 class="question-title" id="game-title">Catch the button. <em>If you can.</em></h2>' +
      '<p class="game-sub">Click it to prove your loyalty. It bolts when you get close, speeds up and shrinks as you go. After ' +
      G.maxEscapes +
      " escapes it gives up — we’re petty, not monsters.</p>" +
      "</div>" +
      '<div class="game-field" id="game-field" role="group" aria-labelledby="game-title">' +
      '<div class="game-hud"><span>Escapes <b id="game-escapes">0</b> / ' +
      G.maxEscapes +
      '</span><span class="game-hud-note" id="game-hud-note">' +
      esc(G.hud.hunting) +
      "</span></div>" +
      '<p class="game-msg" id="game-msg" aria-live="polite">' +
      esc(G.startMsg) +
      "</p>" +
      '<button type="button" class="game-btn" id="game-btn" aria-describedby="game-msg">Catch me</button>' +
      '<div class="game-stamp" id="game-stamp" aria-hidden="true">Finally.</div>' +
      "</div>" +
      '<div class="game-foot">' +
      '<p class="game-result" id="game-result" role="status" aria-live="polite">' +
      esc(G.statusLine) +
      "</p>" +
      '<button type="button" class="btn btn--primary" id="game-next" hidden>Final security check <span class="btn-arrow" aria-hidden="true">→</span></button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</section>";

    var field = document.getElementById("game-field");
    var btn = document.getElementById("game-btn");
    var msg = document.getElementById("game-msg");
    var escapesEl = document.getElementById("game-escapes");
    var hudNote = document.getElementById("game-hud-note");
    var result = document.getElementById("game-result");
    var nextBtn = document.getElementById("game-next");
    var stamp = document.getElementById("game-stamp");

    var escapes = 0;
    var misses = 0;
    var caught = false;
    var tamed = false;
    var tamedAt = 0;
    var lastEscapeAt = 0;
    var reloc = null;
    var pos = { fx: 0.5, fy: 0.55 };

    function metrics() {
      var w = field.clientWidth;
      var h = field.clientHeight;
      var bw = btn.offsetWidth;
      var bh = btn.offsetHeight;
      var padX = Math.max(12, Math.round(w * 0.045));
      var minY = msg.offsetTop + msg.offsetHeight + 14;
      var bottom = Math.max(12, Math.round(h * 0.05));
      return {
        w: w,
        h: h,
        bw: bw,
        bh: bh,
        minX: padX,
        maxX: Math.max(padX, w - bw - padX),
        minY: minY,
        maxY: Math.max(minY, h - bh - bottom)
      };
    }

    function place(fx, fy) {
      var m = metrics();
      if (m.w < 10 || m.h < 10) return;
      pos.fx = Math.max(0, Math.min(1, fx));
      pos.fy = Math.max(0, Math.min(1, fy));
      btn.style.left = Math.round(m.minX + (m.maxX - m.minX) * pos.fx) + "px";
      btn.style.top = Math.round(m.minY + (m.maxY - m.minY) * pos.fy) + "px";
    }

    function moveAway(clientX, clientY) {
      var m = metrics();
      var rect = field.getBoundingClientRect();
      var hasPointer =
        typeof clientX === "number" && typeof clientY === "number" && (clientX !== 0 || clientY !== 0);
      var px = hasPointer ? clientX - rect.left : 0;
      var py = hasPointer ? clientY - rect.top : 0;
      var best = { fx: Math.random(), fy: Math.random() };
      var bestD = -1;
      // Corners are the farthest spots from a chasing pointer, so try those
      // first, then sample the rest and keep whichever is farthest away.
      for (var i = 0; i < 28; i++) {
        var fx, fy;
        if (i < 8) {
          fx = i % 2 === 0 ? 0 : 1;
          fy = Math.floor(i / 2) % 2 === 0 ? 0 : 1;
        } else {
          fx = Math.random();
          fy = Math.random();
        }
        var cx = m.minX + (m.maxX - m.minX) * fx + m.bw / 2;
        var cy = m.minY + (m.maxY - m.minY) * fy + m.bh / 2;
        var d = hasPointer ? Math.hypot(cx - px, cy - py) : Math.random() * 100;
        if (d > bestD) {
          bestD = d;
          best = { fx: fx, fy: fy };
        }
      }
      place(best.fx, best.fy);
      reloc = hasPointer ? { x: clientX, y: clientY } : null;
    }

    function applyLevel() {
      btn.classList.toggle("game-btn--fast", escapes >= 3 && escapes < 6);
      btn.classList.toggle("game-btn--faster", escapes >= 6);
      btn.classList.toggle("game-btn--slim", escapes >= 4);
      btn.classList.toggle("game-btn--tiny", escapes >= 6);
    }

    var LEVEL_CLASSES = ["game-btn--fast", "game-btn--faster", "game-btn--slim", "game-btn--tiny"];

    function setMessage(text) {
      msg.textContent = text;
      msg.classList.remove("game-msg--pop");
      void msg.offsetWidth;
      msg.classList.add("game-msg--pop");
    }

    function tame() {
      tamed = true;
      tamedAt = Date.now();
      state.game.tamed = true;
      btn.classList.remove.apply(btn.classList, LEVEL_CLASSES);
      btn.classList.add("game-btn--tame");
      btn.textContent = G.tamedLabel;
      field.classList.add("game-field--tame");
      hudNote.textContent = G.hud.tamed;
      result.textContent = G.tamedNote;
      place(0.5, 0.5);
    }

    function escape(clientX, clientY) {
      if (caught || tamed) return;
      var now = Date.now();
      if (now - lastEscapeAt < 230) return;
      lastEscapeAt = now;

      escapes += 1;
      state.game.escapes = escapes;
      escapesEl.textContent = String(escapes);
      setMessage(G.escapes[Math.min(escapes - 1, G.escapes.length - 1)]);

      btn.classList.remove("game-btn--zip");
      void btn.offsetWidth;
      btn.classList.add("game-btn--zip");

      if (escapes >= G.maxEscapes) {
        tame();
        Sound.stamp(false);
        return;
      }
      applyLevel();
      moveAway(clientX, clientY);
      Sound.dodge();

      // Every `jukeEvery` escapes it feints a second hop. Rude.
      if (G.jukeEvery > 0 && escapes % G.jukeEvery === 0) {
        Timers.set(function () {
          if (caught || tamed) return;
          lastEscapeAt = Date.now();
          btn.classList.remove("game-btn--zip");
          void btn.offsetWidth;
          btn.classList.add("game-btn--zip");
          applyLevel();
          moveAway(clientX, clientY);
          Sound.dodge();
        }, 180);
      }
    }

    function catchIt() {
      if (caught) return;
      caught = true;
      state.game.caught = true;
      btn.classList.remove.apply(btn.classList, LEVEL_CLASSES);
      btn.classList.remove("game-btn--tame", "game-btn--zip");
      btn.classList.add("game-btn--caught");
      btn.textContent = G.caughtLabel;
      btn.disabled = true;
      field.classList.add("game-field--won");
      hudNote.textContent = G.hud.caught;
      setMessage(G.winMsg);
      msg.classList.add("game-msg--win");

      var tries = escapes + misses;
      result.classList.add("game-result--win");
      result.textContent =
        tries > 0
          ? "Caught after " + tries + (tries === 1 ? " attempt" : " attempts") + ". Loyalty confirmed. Dignity pending."
          : "Caught on the first try. Suspiciously efficient. Loyalty confirmed.";
      stamp.classList.add("game-stamp--show");
      Sound.stamp(true);

      nextBtn.hidden = false;
      Timers.set(function () {
        if (document.body.contains(nextBtn)) nextBtn.focus({ preventScroll: true });
      }, 160);
    }

    btn.addEventListener("pointerenter", function (event) {
      escape(event.clientX, event.clientY);
    });

    // Hard mode: it bolts as soon as the pointer gets within `proximity` px of
    // its edge — you never actually have to touch it for it to run.
    field.addEventListener("pointermove", function (event) {
      if (caught || tamed) return;
      if (reloc && Math.hypot(event.clientX - reloc.x, event.clientY - reloc.y) < 12) return;
      var r = btn.getBoundingClientRect();
      var dx = Math.max(r.left - event.clientX, 0, event.clientX - r.right);
      var dy = Math.max(r.top - event.clientY, 0, event.clientY - r.bottom);
      if (Math.hypot(dx, dy) <= G.proximity) escape(event.clientX, event.clientY);
    });

    btn.addEventListener("click", function (event) {
      if (caught) return;
      // Keyboard activation skips the chase — accessibility beats trolling.
      if (event.detail === 0) {
        Sound.click();
        catchIt();
        return;
      }
      if (!tamed) {
        escape(event.clientX, event.clientY);
        return;
      }
      // The button may still be gliding into place under the same finger tap
      // that made it give up. That tap doesn't count as catching it.
      if (Date.now() - tamedAt < 320) return;
      Sound.click();
      catchIt();
    });

    field.addEventListener("click", function (event) {
      if (caught || tamed) return;
      if (event.target === btn) return;
      if (Date.now() - lastEscapeAt < 450) return;
      misses += 1;
      state.game.misses = misses;
      setMessage(G.misses[Math.floor(Math.random() * G.misses.length)]);
      Sound.tone(146.83, 0, 0.12, "triangle", 0.045, 116.54);
    });

    nextBtn.addEventListener("click", function () {
      Sound.click();
      showScreen("captcha");
    });

    place(0.12 + Math.random() * 0.76, 0.06 + Math.random() * 0.72);
    relayoutGame = function () {
      place(pos.fx, pos.fy);
    };
    Timers.set(function () {
      if (!caught && !tamed && escapes === 0) place(pos.fx, pos.fy);
    }, 60);
  }

  /* ------------------------------------------------------------------------
     Screen: red flag check
     ------------------------------------------------------------------------ */
  function renderCaptcha() {
    state.captcha = { selected: [], done: false };
    var tilesHTML = FB.tiles
      .map(function (tile) {
        return (
          '<button type="button" class="tile" data-tile="' + tile.id + '" data-tone="' + tile.tone + '" aria-pressed="false">' +
          '<span class="tile-check" aria-hidden="true">✓</span>' +
          '<span class="tile-art" aria-hidden="true">' + FB.icons[tile.icon] + "</span>" +
          '<span class="tile-label">' + esc(tile.label) + "</span></button>"
        );
      })
      .join("");

    app.innerHTML =
      '<section class="screen captcha-screen">' +
      '<div class="captcha-wrap">' +
      stepsHTML(4, "Final check") +
      '<div class="captcha-card" id="captcha-card">' +
      '<div class="captcha-head">' +
      '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Security check • Not a trap, probably</p>' +
      '<h2 class="question-title" id="captcha-title">Select all squares with a <em>red flag.</em></h2>' +
      '<p class="captcha-sub">Standard security measure. Totally routine. Nothing to see here.</p>' +
      "</div>" +
      '<div class="captcha-grid" id="captcha-grid" role="group" aria-labelledby="captcha-title">' + tilesHTML + "</div>" +
      '<div class="captcha-foot">' +
      '<p class="captcha-msg" id="captcha-msg" role="status" aria-live="polite"></p>' +
      '<button type="button" class="btn btn--primary" id="captcha-verify">Verify I’m a good friend</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</section>";

    var tiles = Array.prototype.slice.call(document.querySelectorAll(".tile"));
    var msg = document.getElementById("captcha-msg");
    var verifyBtn = document.getElementById("captcha-verify");
    var card = document.getElementById("captcha-card");
    var selected = [];

    function updateVerifyLabel() {
      if (state.captcha.done) return;
      verifyBtn.innerHTML = "Verify I’m a good friend";
    }

    function nudgeTiles(list) {
      list.forEach(function (btn) {
        btn.classList.remove("tile--nudge");
        void btn.offsetWidth;
        btn.classList.add("tile--nudge");
      });
    }

    tiles.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.captcha.done) return;
        var id = btn.dataset.tile;
        var isOn = btn.getAttribute("aria-pressed") === "true";
        btn.setAttribute("aria-pressed", isOn ? "false" : "true");
        if (isOn) {
          selected = selected.filter(function (x) { return x !== id; });
        } else {
          selected.push(id);
        }
        state.captcha.selected = selected.slice();
        msg.textContent = "";
        msg.className = "captcha-msg";
        updateVerifyLabel();
        Sound.click();
      });
    });

    verifyBtn.addEventListener("click", function () {
      if (state.captcha.done) {
        Sound.click();
        showScreen("verdict");
        return;
      }

      if (selected.length === 0) {
        msg.className = "captcha-msg";
        msg.textContent = "You have to pick at least one. Come on. Now you’re just being difficult.";
        nudgeTiles(tiles);
        Sound.stamp(false);
        return;
      }

      if (selected.length < FB.tiles.length) {
        var remaining = tiles.filter(function (btn) {
          return btn.getAttribute("aria-pressed") !== "true";
        });
        msg.className = "captcha-msg";
        msg.textContent = "Incorrect. Look closer. There are more red flags than that.";
        nudgeTiles(remaining);
        Sound.stamp(false);
        return;
      }

      state.captcha.done = true;
      tiles.forEach(function (btn) { btn.disabled = true; });
      card.classList.remove("captcha-card--solved");
      void card.offsetWidth;
      card.classList.add("captcha-card--solved");
      msg.className = "captcha-msg captcha-msg--success";
      msg.textContent = "Correct. Every single one. Yikes.";
      verifyBtn.innerHTML = 'Accept my fate <span class="btn-arrow" aria-hidden="true">→</span>';
      Sound.stamp(true);
    });
  }

  /* ------------------------------------------------------------------------
     Screen: deliberation
     ------------------------------------------------------------------------ */
  function renderVerdict() {
    var seal = FB.sealSVG("seal-verdict", { outer: "#15130f", inner: "#c8ff3d", textFill: "#c8ff3d" });
    app.innerHTML =
      '<section class="screen verdict-screen">' +
      '<div class="verdict-card" id="verdict-card">' +
      '<div class="seal seal--verdict" aria-hidden="true">' + seal + "</div>" +
      '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Case № FB-0042 • Deliberation in progress</p>' +
      '<h2 class="screen-title">The Bureau is <em>deliberating.</em></h2>' +
      '<p class="verdict-line" id="verdict-line" aria-live="polite">Reviewing the evidence…</p>' +
      '<div class="progress-track" role="progressbar" aria-label="Deliberation progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="verdict-progress"><div class="progress-fill" id="verdict-fill"></div></div>' +
      '<p class="verdict-hint">Please remain seated. This will all be over soon.</p>' +
      '<div class="verdict-stamp" id="verdict-stamp" aria-hidden="true">Got ’em</div>' +
      "</div>" +
      "</section>";

    var lineEl = document.getElementById("verdict-line");
    var fill = document.getElementById("verdict-fill");
    var stamp = document.getElementById("verdict-stamp");
    var bar = document.getElementById("verdict-progress");
    var lines = FB.buildVerdictLines(state.from);

    Timers.set(function () {
      fill.style.width = "100%";
      bar.setAttribute("aria-valuenow", "100");
    }, 90);

    lines.forEach(function (text, i) {
      if (i === 0) return;
      Timers.set(function () {
        lineEl.textContent = text;
        lineEl.classList.remove("verdict-line--swap");
        void lineEl.offsetWidth;
        lineEl.classList.add("verdict-line--swap");
      }, i * 640);
    });

    Timers.set(function () {
      stamp.classList.add("verdict-stamp--show");
      Sound.slam();
    }, 3320);

    Timers.set(function () {
      showScreen("surprise");
    }, 4080);
  }

  /* ------------------------------------------------------------------------
     Screen: the surprise — voice lines, reaction memes, countdown, gorilla flash
     ------------------------------------------------------------------------ */
  var AUDIO_BASE = "assets/audio/surprise/";
  var IMG_BASE = "assets/img/surprise/";

  function renderSurprise() {
    var S = FB.surprise;
    var token = 0;
    var finished = false;

    app.innerHTML =
      '<section class="screen surprise-screen" id="surprise-screen">' +
      '<div class="surprise-stage" id="surprise-stage" data-view="intro"></div>' +
      '<button type="button" class="surprise-skip" id="surprise-skip">' +
      esc(S.skipLabel) +
      ' <span aria-hidden="true">→</span></button>' +
      "</section>";

    var stage = document.getElementById("surprise-stage");
    var skipBtn = document.getElementById("surprise-skip");

    // Warm the cache so nothing flickers or stalls mid-sequence. References are
    // kept so the preloaded images are not garbage-collected before use.
    var preloads = [];
    S.steps.forEach(function (step) {
      var im = new Image();
      im.src = IMG_BASE + step.img;
      preloads.push(im);
    });
    var gorillaIm = new Image();
    gorillaIm.src = IMG_BASE + S.flash.img;
    preloads.push(gorillaIm);

    function removeFlash() {
      var old = document.getElementById("gorilla-flash");
      if (old && old.parentNode) old.parentNode.removeChild(old);
      document.body.classList.remove("flash-open");
    }

    function leave(destination) {
      if (finished) return;
      finished = true;
      token += 1;
      Sound.stopVoice();
      removeFlash();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      // Skipping jumps straight to the certificate; the flash's button leads to
      // the complaints department first.
      showScreen(destination || "reveal");
    }
    // (removeFlash also clears the body lock; showScreen re-checks on navigation.)

    skipBtn.addEventListener("click", function () {
      Sound.click();
      leave("reveal");
    });

    function later(ms, my, fn) {
      Timers.set(function () {
        if (token === my && !finished) fn();
      }, ms);
    }

    function renderStep(i) {
      var step = S.steps[i];
      var pct = S.patience[i] === undefined ? 0 : S.patience[i];
      stage.dataset.view = "step";
      stage.dataset.step = String(i);
      stage.dataset.tone = step.tone || "calm";
      stage.innerHTML =
        '<div class="surprise-card" id="surprise-card">' +
        '<div class="surprise-copy">' +
        '<div class="patience">' +
        '<div class="patience-head"><span>Patience remaining</span><b>' +
        (pct > 0 ? pct + "%" : "Gone") +
        "</b></div>" +
        '<div class="patience-track" role="progressbar" aria-label="Narrator patience remaining" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        pct +
        '"><span class="patience-fill" style="width:' +
        pct +
        '%"></span></div>' +
        "</div>" +
        '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>One last thing • The surprise</p>' +
        '<p class="surprise-line" id="surprise-line" aria-live="assertive">' +
        esc(step.line) +
        "</p>" +
        (i === 0 ? '<p class="surprise-hint">Sound on for this bit. Yes, there’s a voice.</p>' : "") +
        "</div>" +
        '<figure class="surprise-react">' +
        '<div class="surprise-photo-wrap"><img class="surprise-photo" src="' +
        IMG_BASE +
        step.img +
        '" alt="' +
        esc(step.alt) +
        '" draggable="false"></div>' +
        '<figcaption class="surprise-chip">' +
        esc(step.chip) +
        "</figcaption>" +
        "</figure>" +
        "</div>";
    }

    function showStep(i, alreadyRendered) {
      if (finished) return;
      if (i >= S.steps.length) {
        startCountdown();
        return;
      }
      token += 1;
      var my = token;
      var step = S.steps[i];
      if (!alreadyRendered) renderStep(i);
      var moved = false;
      var advance = function () {
        if (moved || token !== my || finished) return;
        moved = true;
        showStep(i + 1);
      };
      var audio = Sound.voice(step.audio, AUDIO_BASE);
      if (audio) {
        audio.onended = function () {
          if (moved || token !== my || finished) return;
          moved = true;
          later(430, my, function () {
            showStep(i + 1);
          });
        };
        audio.onerror = function () {
          if (moved || token !== my || finished) return;
          moved = true;
          later(step.hold, my, function () {
            showStep(i + 1);
          });
        };
      }
      // Fallback keeps the sequence moving when sound is off, blocked or fails.
      later(step.hold + (audio ? 1600 : 0), my, advance);
    }

    function startCountdown() {
      token += 1;
      var my = token;
      var C = S.countdown;
      stage.dataset.view = "countdown";
      stage.dataset.step = "countdown";
      stage.dataset.tone = "countdown";
      stage.innerHTML =
        '<div class="countdown" id="countdown">' +
        '<p class="countdown-kicker">' +
        esc(C.kicker) +
        "</p>" +
        '<div class="countdown-ring" aria-hidden="true"><span></span></div>' +
        '<div class="countdown-num" id="countdown-num" role="timer" aria-live="assertive"></div>' +
        '<p class="countdown-sub">' +
        esc(C.sub) +
        "</p>" +
        '<div class="countdown-dots" id="countdown-dots" aria-hidden="true">' +
        C.numbers
          .map(function () {
            return "<i></i>";
          })
          .join("") +
        "</div>" +
        "</div>";
      var numEl = document.getElementById("countdown-num");
      var dots = stage.querySelectorAll(".countdown-dots i");
      var idx = 0;

      function tick() {
        if (token !== my || finished) return;
        if (idx >= C.numbers.length) {
          flashGorilla();
          return;
        }
        numEl.textContent = String(C.numbers[idx]);
        numEl.classList.remove("countdown-num--pop");
        void numEl.offsetWidth;
        numEl.classList.add("countdown-num--pop");
        for (var d = 0; d < dots.length; d++) {
          dots[d].className = d < idx ? "done" : d === idx ? "now" : "";
        }
        var isLast = idx === C.numbers.length - 1;
        Sound.tick(isLast);
        Sound.voice(C.audios[idx], AUDIO_BASE);
        idx += 1;
        later(C.tickMs, my, tick);
      }
      tick();
    }

    function flashGorilla() {
      if (finished) return;
      token += 1;
      var my = token;
      var F = S.flash;
      stage.dataset.view = "flash";
      stage.dataset.step = "flash";
      stage.dataset.tone = "flash";
      removeFlash();
      // The overlay lives directly on <body> so no animated ancestor can trap
      // it in a lower stacking context — it has to cover the header too.
      var holder = document.createElement("div");
      holder.innerHTML =
        '<div class="gorilla-flash" id="gorilla-flash" role="dialog" aria-modal="true" aria-labelledby="flash-stamp" tabindex="-1">' +
        '<div class="gorilla-flash-white" aria-hidden="true"></div>' +
        '<div class="gorilla-layout">' +
        '<figure class="gorilla-frame"><img class="gorilla-img" src="' +
        IMG_BASE +
        F.img +
        '" alt="' +
        esc(F.alt) +
        '" draggable="false"></figure>' +
        '<div class="gorilla-copy">' +
        '<p class="gorilla-kicker">' +
        esc(F.kicker) +
        "</p>" +
        '<h2 class="gorilla-stamp" id="flash-stamp">' +
        esc(F.stamp) +
        "</h2>" +
        '<p class="gorilla-sub">' +
        esc(F.sub) +
        "</p>" +
        '<p class="gorilla-voice">' +
        esc(F.voiceLine) +
        "</p>" +
        '<button type="button" class="btn btn--lime gorilla-next" id="flash-next" hidden>' +
        esc(S.nextLabel) +
        ' <span class="btn-arrow" aria-hidden="true">→</span></button>' +
        "</div>" +
        '<p class="sr-only" role="status" aria-live="assertive">Surprise! You should have closed your eyes.</p>' +
        "</div>" +
        "</div>";
      var dialog = holder.firstElementChild;
      document.body.classList.add("flash-open");
      document.body.appendChild(dialog);
      var nextBtn = document.getElementById("flash-next");
      nextBtn.addEventListener("click", function () {
        Sound.click();
        leave("complaint");
      });
      Sound.flash();
      try {
        dialog.focus({ preventScroll: true });
      } catch (e) {}
      later(F.voiceDelay || 0, my, function () {
        Sound.voice(F.audio, AUDIO_BASE);
      });
      later(F.revealDelay, my, function () {
        nextBtn.hidden = false;
        nextBtn.classList.add("gorilla-next--in");
        try {
          nextBtn.focus({ preventScroll: true });
        } catch (e) {}
      });
    }

    // Paint the first reaction card straight away, then bring the voice in
    // once the screen transition has settled.
    renderStep(0);
    later(650, 0, function () {
      if (token === 0 && !finished) showStep(0, true);
    });
  }

  /* ------------------------------------------------------------------------
     Screen: complaints department — record a voice complaint for the sender
     Recording is entirely local (MediaRecorder). If FB.complaint.upload.url is
     configured, the visitor can choose to send the voice note to the sender's
     own Google Drive (via a Google Apps Script web app); nothing is uploaded
     until they tap "Send to <sender>".
     ------------------------------------------------------------------------ */
  function renderComplaint() {
    var C = FB.complaint;
    var U = uploadCfg();
    var UC = U && U.copy ? U.copy : null;
    if (!state.complaint) state.complaint = { recorded: false, filed: false, sent: false, sending: false, seconds: 0 };

    function copyAbout(text) {
      return String(text == null ? "" : text)
        .split("{from}")
        .map(function (part) { return esc(part); })
        .join("<strong>" + esc(state.from) + "</strong>");
    }
    function fmtTime(total) {
      var s = Math.max(0, Math.floor(total || 0));
      var m = Math.floor(s / 60);
      var r = s % 60;
      return m + ":" + (r < 10 ? "0" : "") + r;
    }
    function copyFor(text) {
      var sender = state.from || "";
      return String(text == null ? "" : text)
        .replace(/\{from\}/g, function () { return sender; })
        .replace("{time}", fmtTime(state.complaint.seconds))
        .replace("{max}", fmtTime(C.maxSeconds));
    }

    var waveBars = "";
    for (var b = 0; b < 7; b++) waveBars += "<i></i>";

    app.innerHTML =
      '<section class="screen complaint-screen" id="complaint-screen">' +
      '<div class="complaint-stage" id="complaint-stage">' +
      '<div class="complaint-card" id="complaint-card">' +
      '<div class="complaint-copy">' +
      '<p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>' + esc(C.eyebrow) + "</p>" +
      '<h2 class="complaint-title" id="complaint-title">' + esc(C.title) + " <em>" + esc(C.titleEm) + "</em></h2>" +
      '<p class="complaint-lede">' + copyAbout(UC && UC.lede ? UC.lede : C.lede) + "</p>" +
      '<div class="recorder" id="recorder" data-state="idle"></div>' +
      "</div>" +
      '<figure class="surprise-react complaint-react">' +
      '<div class="surprise-photo-wrap"><img class="surprise-photo" src="' + IMG_BASE + C.img + '" alt="' + esc(C.alt) + '" draggable="false"></div>' +
      '<figcaption class="surprise-chip">' + esc(C.chip) + "</figcaption>" +
      "</figure>" +
      "</div>" +
      "</div>" +
      '<button type="button" class="surprise-skip" id="complaint-skip">' + esc(C.skipLabel) + ' <span aria-hidden="true">→</span></button>' +
      "</section>";

    var recorderEl = document.getElementById("recorder");
    var skipBtn = document.getElementById("complaint-skip");

    var media = null; // active MediaStream
    var recorder = null; // active MediaRecorder
    var chunks = [];
    var blob = null;
    var blobUrl = "";
    var startedAt = 0;
    var stopTimer = 0;
    var tickTimer = 0;
    var uploadAbort = null;
    var active = true;

    function endStream() {
      window.clearTimeout(stopTimer);
      window.clearTimeout(tickTimer);
      if (media) {
        try { media.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        media = null;
      }
    }

    function teardown() {
      active = false;
      endStream();
      if (uploadAbort) {
        try { uploadAbort.abort(); } catch (e) {}
        uploadAbort = null;
      }
      if (recorder) {
        recorder.ondataavailable = null;
        recorder.onstop = null;
        recorder.onerror = null;
        try { if (recorder.state !== "inactive") recorder.stop(); } catch (e) {}
        recorder = null;
      }
      if (blobUrl) {
        try { URL.revokeObjectURL(blobUrl); } catch (e) {}
        blobUrl = "";
      }
      blob = null;
      chunks = [];
    }
    complaintTeardown = teardown;

    function pickMime() {
      var list = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      for (var i = 0; i < list.length; i++) {
        try {
          if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
        } catch (e) {}
      }
      return "";
    }

    function audioTag() {
      return '<audio class="complaint-audio" id="complaint-audio" controls preload="metadata" src="' + esc(blobUrl) + '"></audio>';
    }

    // Chrome reports MediaRecorder WebM blobs as having an infinite duration
    // until it has scanned the file. Nudging currentTime makes it compute the
    // real length so the native player shows 0:03 instead of 0:00.
    function primeDuration() {
      var aud = document.getElementById("complaint-audio");
      if (!aud) return;
      // Keep the "0:02 recorded" label in step with what the player shows.
      function syncSeconds(dur) {
        if (!isFinite(dur) || dur <= 0) return;
        state.complaint.seconds = Math.max(1, Math.min(C.maxSeconds, Math.floor(dur + 0.05)));
        var lb = recorderEl && recorderEl.querySelector(".rec-label");
        if (lb) lb.textContent = copyFor(C.reviewLabel || "Your complaint — {time} recorded");
      }
      function fix() {
        if (!active || !aud.isConnected) return;
        if (aud.duration === Infinity || isNaN(aud.duration)) {
          try {
            aud.currentTime = 1e101;
            aud.ontimeupdate = function () {
              aud.ontimeupdate = null;
              syncSeconds(aud.duration);
              try { aud.currentTime = 0; } catch (e) {}
            };
          } catch (e) {}
        } else {
          syncSeconds(aud.duration);
        }
      }
      if (aud.readyState >= 1) fix();
      else aud.addEventListener("loadedmetadata", fix, { once: true });
    }

    function setRecorder(mode, data) {
      if (!active) return;
      data = data || {};
      recorderEl.dataset.state = mode;
      var html = "";
      if (mode === "idle") {
        html =
          '<button type="button" class="btn btn--orange complaint-record" id="complaint-record"><span class="rec-dot" aria-hidden="true"></span><span>' + esc(C.idleLabel) + "</span></button>" +
          '<p class="complaint-note">' + esc(copyFor(UC && UC.idleNote ? UC.idleNote : C.idleNote)) + "</p>";
      } else if (mode === "requesting") {
        html =
          '<button type="button" class="btn btn--orange complaint-record" disabled><span class="rec-dot" aria-hidden="true"></span><span>Waiting for the microphone…</span></button>' +
          '<p class="complaint-note" role="status">' + esc(C.askingNote) + "</p>";
      } else if (mode === "recording") {
        html =
          '<div class="rec-live">' +
          '<span class="rec-dot rec-dot--live" aria-hidden="true"></span>' +
          '<div class="rec-wave" aria-hidden="true">' + waveBars + "</div>" +
          '<span class="rec-time" id="complaint-time">0:00</span>' +
          '<span class="rec-max">/ ' + esc(fmtTime(C.maxSeconds)) + "</span>" +
          "</div>" +
          '<button type="button" class="btn btn--orange complaint-stop" id="complaint-stop"><span class="rec-stop" aria-hidden="true"></span><span>' + esc(C.recordingLabel) + "</span></button>" +
          '<p class="complaint-note" role="status">' + esc(copyFor(C.recordingNote || "Recording… say it like you mean it. Stops by itself at {max}.")) + "</p>";
      } else if (mode === "review") {
        html =
          '<p class="rec-label">' + esc(copyFor(C.reviewLabel || "Your complaint — {time} recorded")) + "</p>" +
          audioTag() +
          '<div class="rec-actions">' +
          '<button type="button" class="btn btn--lime" id="complaint-file"><span>' + esc(C.fileLabel || "File complaint") + '</span><span class="btn-arrow" aria-hidden="true">→</span></button>' +
          '<button type="button" class="btn btn--paper" id="complaint-again">' + esc(C.againLabel || "Record again") + "</button>" +
          "</div>" +
          '<p class="complaint-note">' + esc(copyFor(UC && UC.reviewHintShort ? UC.reviewHintShort : C.reviewHintShort || "")) + "</p>";
      } else if (mode === "receipt") {
        var sent = !!(state.complaint && state.complaint.sent);
        html =
          '<div class="complaint-receipt" id="complaint-receipt">' +
          '<div class="complaint-receipt-head"><span class="complaint-stamp">' + esc(C.receiptStamp) + '</span><span class="complaint-receipt-no">' + esc(C.receiptNo || "№ FB-0043") + "</span></div>" +
          '<h3 class="complaint-receipt-title">' + esc(C.receiptTitle) + "</h3>" +
          '<p class="complaint-receipt-text">' + copyAbout(C.receiptText || "") + "</p>" +
          audioTag() +
          '<div class="rec-actions">' +
          (U
            ? '<button type="button" class="btn btn--orange complaint-send' + (sent ? " is-sent" : "") + '" id="complaint-send"' + (sent ? " disabled" : "") + ">" +
              '<span class="send-icon" aria-hidden="true">' + (sent ? "✓" : "↗") + "</span>" +
              '<span id="complaint-send-label">' + esc(copyFor(sent ? U.sentLabel || "Sent to {from}" : U.sendLabel || "Send to {from}")) + "</span></button>"
            : "") +
          '<button type="button" class="btn btn--lime" id="complaint-done"><span>' + esc(C.nextLabel) + '</span><span class="btn-arrow" aria-hidden="true">→</span></button>' +
          '<button type="button" class="btn btn--paper" id="complaint-save"><span>' + esc(C.shareLabel) + "</span></button>" +
          "</div>" +
          (U
            ? '<p class="complaint-upload-note' + (sent ? " is-sent" : "") + '" id="complaint-upload-note" role="status">' +
              esc(sent ? copyFor(U.sentNote || "") : copyFor(U.hint || "")) +
              "</p>"
            : "") +
          '<p class="complaint-note">' + esc(copyFor(UC && UC.reviewHint ? UC.reviewHint : C.reviewHint)) + "</p>" +
          "</div>";
      } else if (mode === "error") {
        var err = (C.errors && C.errors[data.code]) || C.errors.failed;
        html =
          '<div class="complaint-error" role="alert">' +
          '<p class="complaint-error-title">' + esc(err.title) + "</p>" +
          '<p class="complaint-error-text">' + esc(err.text) + "</p>" +
          (data.retry ? '<button type="button" class="btn btn--paper" id="complaint-retry"><span>Try again</span></button>' : "") +
          "</div>";
      }
      recorderEl.innerHTML = html;
      bindRecorder(mode);
    }

    function bindRecorder(mode) {
      var el;
      if (mode === "idle") {
        el = document.getElementById("complaint-record");
        if (el) el.addEventListener("click", function () { Sound.click(); startRecording(); });
      } else if (mode === "recording") {
        el = document.getElementById("complaint-stop");
        if (el) el.addEventListener("click", function () { Sound.click(); stopRecording(); });
      } else if (mode === "review") {
        el = document.getElementById("complaint-file");
        if (el) el.addEventListener("click", fileComplaint);
        el = document.getElementById("complaint-again");
        if (el) el.addEventListener("click", function () { Sound.click(); startRecording(); });
      } else if (mode === "receipt") {
        el = document.getElementById("complaint-send");
        if (el) el.addEventListener("click", sendVoice);
        el = document.getElementById("complaint-done");
        if (el) el.addEventListener("click", function () { Sound.click(); showScreen("reveal"); });
        el = document.getElementById("complaint-save");
        if (el) el.addEventListener("click", function () { Sound.click(); shareVoice(); });
      } else if (mode === "error") {
        el = document.getElementById("complaint-retry");
        if (el) el.addEventListener("click", function () { Sound.click(); startRecording(); });
      }
    }

    function showError(code, retry) {
      endStream();
      recorder = null;
      setRecorder("error", { code: code, retry: !!retry });
    }

    function startRecording() {
      if (!active) return;
      if (!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function" && typeof window.MediaRecorder !== "undefined")) {
        showError("unsupported", false);
        return;
      }
      if (blobUrl) {
        try { URL.revokeObjectURL(blobUrl); } catch (e) {}
        blobUrl = "";
      }
      blob = null;
      chunks = [];
      endStream();
      setRecorder("requesting");

      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!active) {
          try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
          return;
        }
        media = stream;
        var mime = pickMime();
        var rec;
        try {
          rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        } catch (e1) {
          try {
            rec = new MediaRecorder(stream);
          } catch (e2) {
            try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e3) {}
            media = null;
            showError("failed", true);
            return;
          }
        }
        recorder = rec;
        chunks = [];
        startedAt = Date.now();
        rec.ondataavailable = function (ev) {
          if (ev.data && ev.data.size) chunks.push(ev.data);
        };
        rec.onerror = function () {
          if (!active) return;
          endStream();
          recorder = null;
          showError("failed", true);
        };
        rec.onstop = function () {
          if (!active) return;
          var elapsed = Date.now() - startedAt;
          var type = (rec.mimeType || mime || "audio/webm").split(";")[0] || "audio/webm";
          var parts = chunks;
          chunks = [];
          recorder = null;
          endStream();
          var out = new Blob(parts, { type: type });
          if (elapsed < 350 || out.size < 200) {
            showError("empty", true);
            return;
          }
          blob = out;
          blobUrl = URL.createObjectURL(out);
          state.complaint.recorded = true;
          state.complaint.seconds = Math.max(1, Math.min(C.maxSeconds, Math.floor(elapsed / 1000)));
          setRecorder("review");
          primeDuration();
        };
        try {
          rec.start(250);
        } catch (e4) {
          recorder = null;
          endStream();
          showError("failed", true);
          return;
        }
        setRecorder("recording");
        stopTimer = window.setTimeout(stopRecording, C.maxSeconds * 1000);
        updateTimer();
      }).catch(function (err) {
        if (!active) return;
        var nm = (err && err.name) || "";
        var code = "failed";
        if (nm === "NotAllowedError" || nm === "PermissionDeniedError" || nm === "SecurityError") code = "denied";
        else if (nm === "NotFoundError" || nm === "DevicesNotFoundError" || nm === "OverconstrainedError") code = "nodevice";
        showError(code, true);
      });
    }

    function stopRecording() {
      window.clearTimeout(stopTimer);
      window.clearTimeout(tickTimer);
      if (recorder && recorder.state !== "inactive") {
        try { recorder.stop(); } catch (e) {}
      }
    }

    function updateTimer() {
      if (!active || !media) return;
      var el = document.getElementById("complaint-time");
      var elapsed = (Date.now() - startedAt) / 1000;
      if (el) el.textContent = fmtTime(Math.min(elapsed, C.maxSeconds));
      if (recorder && recorder.state === "recording") {
        tickTimer = window.setTimeout(updateTimer, 200);
      }
    }

    function fileComplaint() {
      if (!blob) return;
      state.complaint.filed = true;
      Sound.stamp(true);
      setRecorder("receipt");
      primeDuration();
    }

    function extFor(type) {
      if (/mp4/.test(type)) return "m4a";
      if (/ogg/.test(type)) return "ogg";
      if (/mpeg/.test(type)) return "mp3";
      if (/wav/.test(type)) return "wav";
      return "webm";
    }

    function shareVoice() {
      if (!blob) return;
      var type = blob.type || "audio/webm";
      var fileName = "complaint-for-" + String(state.from || "friend").replace(/[^\w-]+/g, "-") + "." + extFor(type);
      var file = null;
      try { file = new File([blob], fileName, { type: type }); } catch (e) {}

      function download() {
        try {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = fileName;
          a.style.display = "none";
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
          showToast("Voice note saved. Send it to " + state.from + " yourself.", 4200);
        } catch (e) {
          showToast("Couldn’t save the voice note. Try screen-recording it instead.", 4200);
        }
      }

      // Touch devices get the native share sheet (which includes "Save to
      // files"); desktop browsers download the clip straight away.
      var coarse = false;
      try { coarse = window.matchMedia("(pointer: coarse)").matches; } catch (e) {}
      if (coarse && file && navigator.canShare && typeof navigator.share === "function") {
        var can = false;
        try { can = navigator.canShare({ files: [file] }); } catch (e) {}
        if (can) {
          navigator
            .share({ files: [file], title: "Complaint for " + state.from, text: "Formal complaint, filed via the Friendship Bureau." })
            .then(function () {
              showToast("Voice note shared. Your complaint is now their problem.", 4200);
            })
            .catch(function (err) {
              if (err && err.name === "AbortError") return;
              download();
            });
          return;
        }
      }
      download();
    }

    // ------------------------------------------------------------------
    // Optional delivery: POST the clip as base64 JSON with a text/plain
    // content type (so the browser skips the CORS preflight that Apps Script
    // can't answer) to the sender's Google Apps Script web app, which files
    // it in their Google Drive. Only runs when the visitor taps Send.
    // ------------------------------------------------------------------
    function setUploadNote(text, cls) {
      var n = document.getElementById("complaint-upload-note");
      if (!n) return;
      n.textContent = text;
      n.className = "complaint-upload-note" + (cls ? " " + cls : "");
    }

    function blobToBase64(b, ok, fail) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || "");
        var i = s.indexOf(",");
        ok(i >= 0 ? s.slice(i + 1) : "");
      };
      fr.onerror = function () { fail(); };
      fr.onabort = function () { fail(); };
      fr.readAsDataURL(b);
    }

    function sendVoice() {
      if (!U || !blob || !active) return;
      if (state.complaint.sending || state.complaint.sent) return;
      var btn = document.getElementById("complaint-send");
      var lbl = document.getElementById("complaint-send-label");
      var icon = btn ? btn.querySelector(".send-icon") : null;
      if (!btn || !lbl) return;
      Sound.click();

      var ext = extFor(blob.type || "audio/webm");
      var fileName = "complaint-for-" + String(state.from || "friend").replace(/[^\w-]+/g, "-") + "." + ext;
      if (blob.size > (U.maxMB || 4) * 1024 * 1024) {
        btn.disabled = true;
        btn.classList.add("is-error");
        setUploadNote(copyFor(U.tooBigNote || ""), "is-error");
        return;
      }

      // Same id on every retry of this recording, so a retry after an
      // ambiguous failure can't leave two copies in the sender's Drive.
      if (!state.complaint.uploadId) {
        state.complaint.uploadId = "u" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      }

      var settled = false;
      state.complaint.sending = true;
      btn.disabled = true;
      btn.classList.add("is-sending");
      if (icon) icon.textContent = "…";
      lbl.textContent = copyFor(U.sendingLabel || "Sending…");
      setUploadNote(copyFor(U.sendingNote || "Sending the voice note to {from}’s Google Drive…"), "");

      function finish(ok) {
        if (settled) return;
        settled = true;
        state.complaint.sending = false;
        uploadAbort = null;
        if (!active) return;
        btn.classList.remove("is-sending", "is-error");
        if (ok) {
          state.complaint.sent = true;
          btn.classList.add("is-sent");
          btn.disabled = true;
          if (icon) icon.textContent = "✓";
          lbl.textContent = copyFor(U.sentLabel || "Sent to {from}");
          setUploadNote(copyFor(U.sentNote || ""), "is-sent");
          Sound.stamp(true);
        } else {
          btn.disabled = false;
          if (icon) icon.textContent = "↗";
          lbl.textContent = copyFor(U.sendLabel || "Send to {from}");
          setUploadNote(copyFor(U.failNote || "Couldn’t send it."), "is-error");
        }
      }

      blobToBase64(
        blob,
        function (b64) {
          if (!active || settled) return;
          var payload = {
            source: "friendship-bureau",
            token: U.token || "",
            uploadId: state.complaint.uploadId,
            from: state.from || "",
            seconds: state.complaint.seconds || 0,
            mime: blob.type || "audio/webm",
            ext: ext,
            fileName: fileName,
            audioBase64: b64
          };
          var ctrl = null;
          try { ctrl = new AbortController(); uploadAbort = ctrl; } catch (e) {}
          var timer = window.setTimeout(function () {
            if (ctrl) { try { ctrl.abort(); } catch (e) {} }
            finish(false);
          }, U.timeoutMs || 45000);
          function clear() { window.clearTimeout(timer); }
          try {
            fetch(U.url, {
              method: "POST",
              body: JSON.stringify(payload),
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              redirect: "follow",
              signal: ctrl ? ctrl.signal : undefined
            })
              .then(function (res) {
                return res.text().then(function (txt) { return { status: res.status, txt: txt }; });
              })
              .then(function (r) {
                clear();
                if (settled) return;
                var ok = false;
                try { ok = !!(r.status >= 200 && r.status < 300 && JSON.parse(r.txt).ok); } catch (e) {}
                finish(ok);
              })
              .catch(function () {
                clear();
                finish(false);
              });
          } catch (e) {
            clear();
            finish(false);
          }
        },
        function () { finish(false); }
      );
    }

    skipBtn.addEventListener("click", function () {
      Sound.click();
      showScreen("reveal");
    });

    setRecorder("idle");
  }

  /* ------------------------------------------------------------------------
     Screen: the reveal
     ------------------------------------------------------------------------ */
  function renderReveal() {
    state.elapsed = state.startedAt ? Math.max(1000, Date.now() - state.startedAt) : 0;
    var elapsedLabel = formatElapsed(state.elapsed);
    var now = new Date();
    var dateLabel = formatDate(now);
    var certId = state.reveal && state.reveal.certId ? state.reveal.certId : randomCertId();
    state.reveal = { dateLabel: dateLabel, certId: certId };

    var name = esc(state.name);
    var from = esc(state.from);
    var seal = FB.sealSVG("seal-cert", { outer: "#2447ff", inner: "#c8ff3d" });
    var tries = state.game && state.game.caught ? (state.game.escapes || 0) + (state.game.misses || 0) : 0;
    var chaseNote =
      tries > 0
        ? " It also took you " + tries + (tries === 1 ? " attempt" : " attempts") + " to catch a single button."
        : "";
    var complaintNote = "";
    if (state.complaint && state.complaint.filed) {
      complaintNote = state.complaint.sent
        ? "recorded an official complaint, sent it straight to " + from + ", "
        : "recorded an official complaint, ";
    }
    var privacyNote = state.complaint && state.complaint.sent
      ? "Only the voice note you chose to send left this page."
      : "0 bytes of your data left this page.";

    var certificateHTML =
      '<div class="certificate" id="certificate" role="img" aria-label="Certificate of Extraordinary Gullibility, awarded to ' + name + ' for being officially trolled by ' + from + '">' +
      '<div class="cert-frame">' +
      '<span class="cert-corner cert-corner--tl" aria-hidden="true">✦</span><span class="cert-corner cert-corner--tr" aria-hidden="true">✦</span><span class="cert-corner cert-corner--bl" aria-hidden="true">✦</span><span class="cert-corner cert-corner--br" aria-hidden="true">✦</span>' +
      '<div class="cert-top"><span>Friendship Bureau</span><span>Office of Bestie Compliance</span></div>' +
      '<p class="cert-kicker">Official-ish document</p>' +
      '<h2 class="cert-title">Certificate of<br><em>Extraordinary Gullibility</em></h2>' +
      '<p class="cert-pre">This is to certify that</p>' +
      '<div class="cert-name-wrap"><span class="cert-name">' + name + "</span></div>" +
      '<p class="cert-body">has been officially trolled by <strong>' + from + "</strong> for diligently completing a completely fake friendship audit, surviving the runaway button, and selecting all six red flags — including their own.</p>" +
      '<div class="cert-bottom">' +
      '<div class="cert-sign"><span class="cert-sign-script">' + from + '</span><span class="cert-line"></span><small>Certified Menace</small></div>' +
      '<div class="seal seal--static cert-seal" aria-hidden="true">' + seal + "</div>" +
      '<div class="cert-meta"><span>Date</span><b>' + esc(dateLabel) + "</b><span>Valid until</span><b>Next time you trust " + from + "</b></div>" +
      "</div>" +
      '<div class="cert-foot"><span>Ref. ' + esc(certId) + '</span><span class="barcode" aria-hidden="true"></span><span>Certified easy target</span></div>' +
      "</div>" +
      '<div class="stamp stamp--trolled" aria-hidden="true">Trolled</div>' +
      "</div>";

    app.innerHTML =
      '<section class="screen reveal-screen">' +
      '<div class="reveal-top">' +
      '<div class="reveal-copy">' +
      '<p class="eyebrow eyebrow--light"><span class="eyebrow-dot" aria-hidden="true"></span>Case closed • Verdict: got ’em</p>' +
      '<h1 class="reveal-title">You’ve been <em>trolled,</em> <span class="reveal-name">' + name + ".</span></h1>" +
      '<p class="reveal-lede">There is no Bureau of Friendship Compliance. There was no real audit. You just answered three fake questions, chased a button around a box, called yourself out on a fake CAPTCHA, got yelled at to close your eyes, ' +
      complaintNote +
      "and spent <b>" +
      elapsedLabel +
      "</b> doing it." +
      chaseNote +
      " <strong>" +
      from +
      "</strong> is going to dine out on this for weeks.</p>" +
      '<dl class="stats">' +
      "<div><dt>Time wasted</dt><dd>" + elapsedLabel + "</dd></div>" +
      '<div><dt>Red flags found</dt><dd>6<span>/6</span></dd></div>' +
      '<div><dt>Gullibility</dt><dd>100<span>/100</span></dd></div>' +
      '<div><dt>Questions survived</dt><dd>3<span>/3</span></dd></div>' +
      '<div><dt>Eyes closed</dt><dd>0<span>/1</span></dd></div>' +
      "</dl>" +
      '<div class="reveal-actions">' +
      '<button class="btn btn--lime" id="download-cert" type="button"><span>Download certificate</span><span class="btn-icon btn-icon--down" aria-hidden="true">↓</span></button>' +
      '<button class="btn btn--paper" id="share-prank" type="button"><span>Share the prank</span><span class="btn-icon btn-icon--up" aria-hidden="true">↗</span></button>' +
      '<button class="btn btn--ghost-light" id="send-back" type="button">Send it back to ' + from + "</button>" +
      '<button class="btn btn--ghost-light" id="replay" type="button">Run it back</button>' +
      "</div>" +
      '<p class="reveal-note">100% of the damage was emotional. ' + esc(privacyNote) + "</p>" +
      "</div>" +
      '<div class="cert-stage">' +
      certificateHTML +
      '<div class="cert-sticker cert-sticker--one" aria-hidden="true">Screenshot this. ' + from + " will want proof.</div>" +
      '<div class="cert-sticker cert-sticker--two" aria-hidden="true">100% certified!</div>' +
      "</div>" +
      "</div>" +
      "</section>";

    var certBtn = document.getElementById("download-cert");
    certBtn.addEventListener("click", function () {
      if (certBtn.dataset.busy === "1" || !FB.downloadCertificate) return;
      certBtn.dataset.busy = "1";
      var original = certBtn.innerHTML;
      certBtn.disabled = true;
      certBtn.innerHTML = '<span>Drawing your shame…</span><span class="btn-icon" aria-hidden="true">✎</span>';
      Sound.click();

      FB.downloadCertificate({
        name: state.name,
        from: state.from,
        dateLabel: state.reveal.dateLabel,
        certId: state.reveal.certId
      })
        .then(function () {
          showToast("Certificate saved. Frame it. Send it. Never let them forget.");
        })
        .catch(function (err) {
          if (window.console && console.error) console.error(err);
          showToast("Couldn’t save the image automatically. Screenshot it instead!", 4200);
        })
        .then(function () {
          certBtn.disabled = false;
          certBtn.dataset.busy = "0";
          certBtn.innerHTML = original;
        });
    });

    document.getElementById("share-prank").addEventListener("click", function () {
      Sound.click();
      sharePrank("prank");
    });
    document.getElementById("send-back").addEventListener("click", function () {
      Sound.click();
      sharePrank("back");
    });
    document.getElementById("replay").addEventListener("click", function () {
      Sound.click();
      resetToLanding();
    });

    Timers.set(function () {
      Sound.tada();
      Confetti.burst();
    }, 280);
  }

  /* ------------------------------------------------------------------------
     Sharing
     ------------------------------------------------------------------------ */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  function sharePrank(mode) {
    var isBack = mode === "back";
    var url = isBack ? buildShareUrl(state.name, state.from) : buildShareUrl(state.name);
    var title = isBack ? "Your turn, " + state.from : "You’ve been officially trolled";
    var text = isBack
      ? "Your turn, " + state.from + ". Open this and state your name for the record:"
      : "I just got officially trolled by " + state.from + ". Your turn — open this and state your name for the record:";
    var payload = text + " " + url;

    var coarse = false;
    try { coarse = window.matchMedia("(pointer: coarse)").matches; } catch (e) {}

    var finishCopy = function () {
      return copyText(payload).then(function (ok) {
        if (ok) {
          showToast(isBack ? "Copied! Send it right back to " + state.from + "." : "Copied! Go ruin someone else’s day.");
        } else {
          showToast("Couldn’t copy automatically. Copy this link: " + url, 5200);
        }
      });
    };

    if (coarse && typeof navigator.share === "function") {
      navigator.share({ title: title, text: text, url: url }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        finishCopy();
      });
    } else {
      finishCopy();
    }
  }

  /* ------------------------------------------------------------------------
     Navigation
     ------------------------------------------------------------------------ */
  function resetToLanding() {
    state.name = "";
    state.to = "";
    state.qIndex = 0;
    state.startedAt = 0;
    state.elapsed = 0;
    state.game = newGameState();
    state.captcha = { selected: [], done: false };
    state.complaint = { recorded: false, filed: false, sent: false, sending: false, seconds: 0 };
    state.reveal = null;
    showScreen("landing");
  }

  function showScreen(name, opts) {
    opts = opts || {};
    if (complaintTeardown) {
      var td = complaintTeardown;
      complaintTeardown = null;
      try { td(); } catch (e) {}
    }
    Timers.clear();
    Sound.stopVoice();
    var staleFlash = document.getElementById("gorilla-flash");
    if (staleFlash && staleFlash.parentNode) staleFlash.parentNode.removeChild(staleFlash);
    document.body.classList.remove("flash-open");
    relayoutGame = null;
    if (name !== "reveal") Confetti.stop();
    state.screen = name;
    updateChrome();

    if (name === "landing") renderLanding();
    else if (name === "scan") renderScan();
    else if (name === "quiz") renderQuiz();
    else if (name === "game") renderGame();
    else if (name === "captcha") renderCaptcha();
    else if (name === "verdict") renderVerdict();
    else if (name === "surprise") renderSurprise();
    else if (name === "complaint") renderComplaint();
    else if (name === "reveal") renderReveal();

    if (!opts.initial) {
      window.scrollTo(0, 0);
      try { app.focus({ preventScroll: true }); } catch (e) { app.focus(); }
    }
  }

  /* ------------------------------------------------------------------------
     Global listeners + boot
     ------------------------------------------------------------------------ */
  soundToggle.addEventListener("click", function () {
    setSound(!state.soundOn);
    if (state.soundOn) Sound.unlockVoice();
  });

  // Unlock voice playback during the first real gesture so the surprise lines
  // can autoplay from timers later (iOS Safari is strict about this).
  document.addEventListener("pointerdown", function () { Sound.unlockVoice(); }, true);
  document.addEventListener("keydown", function () { Sound.unlockVoice(); }, true);

  window.addEventListener("resize", function () {
    if (relayoutGame) relayoutGame();
  });

  brandLink.addEventListener("click", function (event) {
    event.preventDefault();
    Sound.click();
    if (state.screen === "landing") {
      var input = document.getElementById("intake-name");
      if (input) input.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
    resetToLanding();
  });

  updateChrome();
  showScreen("landing", { initial: true });
})();
