/* ==========================================================================
   Friendship Bureau — certificate.js
   Draws the "Certificate of Extraordinary Gullibility" to a canvas and
   downloads it as a PNG. No external libraries.
   ========================================================================== */

window.FB = window.FB || {};

(function (FB) {
  "use strict";

  var W = 1600;
  var H = 1120;
  var INK = "#15130f";
  var PAPER = "#fffdf8";
  var BLUE = "#2447ff";
  var LIME = "#c8ff3d";
  var RED = "#d43a0d";
  var SOFT = "#5a5348";
  var SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';
  var SANS = '"Space Grotesk", "Segoe UI", Arial, sans-serif';
  var MONO = '"Space Mono", Consolas, monospace';
  var HAND = '"Caveat", "Segoe Script", cursive';

  function roundRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function setFont(ctx, style, weight, size, family) {
    ctx.font = (style ? style + " " : "") + weight + " " + size + "px " + family;
  }

  function fitFont(ctx, text, maxWidth, style, weight, family, startSize, minSize) {
    var size = startSize;
    while (size > minSize) {
      setFont(ctx, style, weight, size, family);
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    setFont(ctx, style, weight, size, family);
    return size;
  }

  function wrapLines(ctx, text, maxWidth) {
    var words = String(text).split(/\s+/);
    var lines = [];
    var line = "";
    words.forEach(function (word) {
      var test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function spacedText(ctx, text, x, y, spacing, align) {
    var chars = String(text).split("");
    var widths = chars.map(function (ch) {
      return ctx.measureText(ch).width + spacing;
    });
    var total = widths.reduce(function (a, b) {
      return a + b;
    }, 0) - spacing;
    var startX = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    var cursor = startX;
    ctx.save();
    ctx.textAlign = "left";
    chars.forEach(function (ch, i) {
      ctx.fillText(ch, cursor, y);
      cursor += widths[i];
    });
    ctx.restore();
    return total;
  }

  function drawBarcode(ctx, x, y, w, h, seed) {
    var hash = 2166136261;
    var text = String(seed || "FB-0042");
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    ctx.save();
    ctx.fillStyle = INK;
    var cursor = x;
    var toggle = true;
    var guard = 0;
    while (cursor < x + w - 3 && guard < 200) {
      hash ^= hash << 13;
      hash ^= hash >>> 17;
      hash ^= hash << 5;
      var unit = (Math.abs(hash) % 4) + 1;
      var barW = toggle ? Math.max(2, unit * 1.5) : Math.max(2, unit * 1.9);
      barW = Math.min(barW, x + w - cursor);
      if (toggle) ctx.fillRect(cursor, y, barW, h);
      cursor += barW;
      toggle = !toggle;
      guard++;
    }
    ctx.restore();
  }

  function drawSeal(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);

    // outer disc
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = BLUE;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // dashed ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.87, 0, Math.PI * 2);
    ctx.setLineDash([3, 9]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = LIME;
    ctx.stroke();
    ctx.restore();

    // circular text
    var message = "FRIENDSHIP BUREAU ★ OFFICE OF BESTIE COMPLIANCE ★ ";
    var ringR = r * 0.7;
    setFont(ctx, "", 700, 100, MONO);
    var baseW = ctx.measureText(message).width;
    var fontSize = Math.min(18, 100 * ((2 * Math.PI * ringR - 8) / baseW));
    setFont(ctx, "", 700, fontSize, MONO);

    var advances = [];
    var total = 0;
    message.split("").forEach(function (ch) {
      var w = ctx.measureText(ch).width;
      advances.push({ ch: ch, w: w });
      total += w;
    });
    // distribute remaining arc as spacing between characters
    var gap = (2 * Math.PI * ringR - total) / advances.length;
    var cursor = -Math.PI / 2;
    ctx.fillStyle = PAPER;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    advances.forEach(function (item) {
      var a = cursor + (item.w / 2) / ringR;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -ringR);
      ctx.fillText(item.ch, 0, 0);
      ctx.restore();
      cursor += (item.w + gap) / ringR;
    });

    // center disc
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.49, 0, Math.PI * 2);
    ctx.fillStyle = LIME;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();

    setFont(ctx, "", 700, r * 0.46, SANS);
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FB", 0, r * 0.02);

    ctx.restore();
  }

  function drawStamp(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((9 * Math.PI) / 180);
    var w = 258;
    var h = 84;
    ctx.fillStyle = "rgba(255, 253, 248, 0.86)";
    roundRect(ctx, -w / 2, -h / 2, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 5;
    roundRect(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 8);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    roundRect(ctx, -w / 2, -h / 2, w, h, 10);
    ctx.stroke();
    setFont(ctx, "", 700, 42, MONO);
    ctx.fillStyle = RED;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    spacedText(ctx, "TROLLED", 0, 2, 4, "center");
    ctx.restore();
  }

  function draw(ctx, data) {
    var name = data.name || "Bestie";
    var from = data.from || "Aneesh";
    var dateLabel = data.dateLabel || "";
    var certId = data.certId || "FB-0042-0000";

    // background
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);

    // soft lime glow, top centre
    var glow = ctx.createRadialGradient(W / 2, 0, 20, W / 2, 0, 680);
    glow.addColorStop(0, "rgba(200, 255, 61, 0.38)");
    glow.addColorStop(1, "rgba(200, 255, 61, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, 640);

    // faint dot grid
    ctx.save();
    ctx.fillStyle = "rgba(21, 19, 15, 0.075)";
    for (var gy = 90; gy < 1050; gy += 34) {
      for (var gx = 96; gx < 1520; gx += 34) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // borders
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(60, 60, W - 120, H - 120);

    // corner stars
    ctx.fillStyle = INK;
    setFont(ctx, "", 400, 30, SERIF);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    [
      [84, 84],
      [W - 84, 84],
      [84, H - 84],
      [W - 84, H - 84]
    ].forEach(function (p) {
      ctx.fillText("✦", p[0], p[1]);
    });

    // top bar
    setFont(ctx, "", 700, 19, MONO);
    ctx.fillStyle = INK;
    ctx.textBaseline = "alphabetic";
    spacedText(ctx, "FRIENDSHIP BUREAU", 128, 116, 3.2, "left");
    spacedText(ctx, "OFFICE OF BESTIE COMPLIANCE", W - 128, 116, 3.2, "right");
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 138);
    ctx.lineTo(W - 128, 138);
    ctx.stroke();

    ctx.textAlign = "center";

    // kicker
    setFont(ctx, "", 700, 19, MONO);
    ctx.fillStyle = SOFT;
    spacedText(ctx, "OFFICIAL-ISH DOCUMENT", W / 2, 190, 4, "center");

    // title
    setFont(ctx, "", 400, 104, SERIF);
    ctx.fillStyle = INK;
    ctx.fillText("Certificate of", W / 2, 300);
    fitFont(ctx, "Extraordinary Gullibility", 1280, "italic", 400, SERIF, 110, 72);
    ctx.fillStyle = BLUE;
    ctx.fillText("Extraordinary Gullibility", W / 2, 410);

    // pre line
    setFont(ctx, "", 700, 19, MONO);
    ctx.fillStyle = SOFT;
    ctx.textAlign = "center";
    spacedText(ctx, "THIS IS TO CERTIFY THAT", W / 2, 452, 4, "center");

    // name with lime highlighter
    setFont(ctx, "italic", 400, 108, SERIF);
    var nameSize = fitFont(ctx, name, 1240, "italic", 400, SERIF, 108, 50);
    var nameW = ctx.measureText(name).width;
    ctx.fillStyle = LIME;
    roundRect(ctx, W / 2 - nameW / 2 - 18, 570 - nameSize * 0.27, nameW + 36, nameSize * 0.34, 6);
    ctx.fill();
    ctx.fillStyle = BLUE;
    ctx.textAlign = "center";
    ctx.fillText(name, W / 2, 570);

    // body copy
    var body =
      "has been officially trolled by " +
      from +
      " for diligently completing a completely fake friendship audit, surviving the runaway button, and selecting all six red flags — including their own.";
    setFont(ctx, "", 500, 31, SANS);
    ctx.fillStyle = "#3d372e";
    var lines = wrapLines(ctx, body, 1180);
    var bodyY = 644;
    ctx.textAlign = "center";
    lines.forEach(function (line) {
      ctx.fillText(line, W / 2, bodyY);
      bodyY += 44;
    });

    // bottom blocks
    var baseY = 890;

    // signature (left)
    ctx.textAlign = "left";
    setFont(ctx, "", 700, 15, MONO);
    ctx.fillStyle = SOFT;
    spacedText(ctx, "SIGNED & SEALED", 142, baseY - 106, 2.2, "left");

    fitFont(ctx, from, 340, "normal", 700, HAND, 76, 30);
    ctx.fillStyle = INK;
    ctx.fillText(from, 146, baseY - 12);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(140, baseY + 8);
    ctx.lineTo(492, baseY + 8);
    ctx.stroke();

    setFont(ctx, "", 700, 15, MONO);
    ctx.fillStyle = SOFT;
    spacedText(ctx, "CERTIFIED MENACE", 142, baseY + 38, 2.2, "left");
    spacedText(ctx, "DATE: " + dateLabel.toUpperCase(), 142, baseY + 74, 1.4, "left");

    // seal (centre)
    drawSeal(ctx, W / 2, baseY - 14, 98);

    // meta (right)
    ctx.textAlign = "right";
    setFont(ctx, "", 700, 15, MONO);
    ctx.fillStyle = SOFT;
    spacedText(ctx, "VALID UNTIL", W - 142, baseY - 106, 2.2, "right");

    fitFont(ctx, "Next time you trust", 330, "", 700, SANS, 24, 16);
    ctx.fillStyle = INK;
    ctx.textAlign = "right";
    ctx.fillText("Next time you trust", W - 142, baseY - 72);
    fitFont(ctx, from, 330, "", 700, SANS, 24, 16);
    ctx.fillText(from, W - 142, baseY - 44);

    setFont(ctx, "", 700, 16, MONO);
    ctx.fillStyle = INK;
    spacedText(ctx, "REF. " + certId, W - 142, baseY + 10, 1.6, "right");

    drawBarcode(ctx, W - 142 - 250, baseY + 28, 250, 44, certId);

    // footer strip
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(140, 1016);
    ctx.lineTo(W - 140, 1016);
    ctx.stroke();
    setFont(ctx, "", 700, 13.5, MONO);
    ctx.fillStyle = SOFT;
    ctx.textAlign = "center";
    spacedText(ctx, "NOT A REAL BUREAU. OBVIOUSLY.  ★  CERTIFIED EASY TARGET", W / 2, 1044, 2.2, "center");

    // stamp overlay
    drawStamp(ctx, 1344, 252);
  }

  FB.downloadCertificate = function (data) {
    var loads = [];
    try {
      loads = [
        document.fonts.load('400 104px "Instrument Serif"', "Certificate"),
        document.fonts.load('italic 400 104px "Instrument Serif"', "Extraordinary"),
        document.fonts.load('500 31px "Space Grotesk"', "Friendship"),
        document.fonts.load('700 31px "Space Grotesk"', "Friendship"),
        document.fonts.load('700 19px "Space Mono"', "FRIENDSHIP"),
        document.fonts.load('700 76px "Caveat"', "Aneesh")
      ];
    } catch (e) {
      loads = [];
    }

    return Promise.all(loads.map(function (p) { return p.catch(function () { return null; }); }))
      .then(function () { return document.fonts.ready; })
      .then(function () {
        var canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        var ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas is not available");
        draw(ctx, data);
        return new Promise(function (resolve, reject) {
          canvas.toBlob(function (blob) {
            if (!blob) {
              reject(new Error("Could not create the image"));
              return;
            }
            var slug = String(data.name || "bestie")
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "")
              .slice(0, 24) || "bestie";
            var url = URL.createObjectURL(blob);
            var link = document.createElement("a");
            link.href = url;
            link.download = "trolled-certificate-" + slug + ".png";
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
            resolve();
          }, "image/png");
        });
      });
  };

  // Exposed for quick visual checks / previews
  FB._drawCertificate = draw;
})(window.FB);
