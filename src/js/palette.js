/* Aggieland Lighting — color playground engine.
   Loaded on every page. Does nothing unless a visitor turned on "Apply to whole site while I browse"
   on /colors/, and never runs on the production host. */
(function () {
  var KEY = "agl_palette";
  var FIELDS = [
    { key: "brand",    label: "Header / brand band" },
    { key: "onBrand",  label: "Text on brand band" },
    { key: "accent",   label: "Accent (buttons and links)" },
    { key: "onAccent", label: "Text on accent buttons" },
    { key: "bg",       label: "Page background" },
    { key: "card",     label: "Card background" },
    { key: "wash",     label: "Section band background" },
    { key: "text",     label: "Body text" },
    { key: "soft",     label: "Soft text" },
    { key: "footer",   label: "Footer background" },
    { key: "onFooter", label: "Footer text" }
  ];

  function hex(c) {
    c = String(c || "").trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(c)) c = c.replace(/(.)/g, "$1$1");
    return /^[0-9a-f]{6}$/i.test(c) ? "#" + c.toLowerCase() : null;
  }
  function rgb(h) { h = hex(h); return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function toHex(a) { return "#" + a.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); }).join(""); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return toHex([0, 1, 2].map(function (i) { return x[i] * (1 - t) + y[i] * t; })); }
  function lum(h) {
    return rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
      .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function worst(fg, bgs) { return Math.min.apply(null, bgs.map(function (b) { return contrast(fg, b); })); }
  function nudge(color, bgs, toward, target) {
    var c = color;
    for (var t = 0; t <= 1.0001 && worst(c, bgs) < target; t += 0.04) c = mix(color, toward, t);
    return c;
  }

  // Everything the stylesheet needs, from the eleven colors she picks.
  function derive(c) {
    var tint = mix(c.wash, c.text, 0.1);
    return {
      "--brand": c.brand, "--on-brand": c.onBrand,
      "--accent": c.accent, "--on-accent": c.onAccent,
      "--bg": c.bg, "--card": c.card, "--bg-wash": c.wash,
      "--text": c.text, "--text-soft": c.soft,
      "--footer": c.footer, "--on-footer": c.onFooter,
      "--bg-hero": mix(c.wash, c.text, 0.05), "--bg-tint": tint, "--line": mix(c.wash, c.text, 0.17),
      "--accent-text": nudge(c.accent, [c.bg, c.card, c.wash, tint], c.text, 4.5),
      "--accent-on-dark": nudge(c.accent, [c.brand, c.footer], "#ffffff", 4.5)
    };
  }
  function applyTo(el, colors) {
    var d = derive(colors);
    for (var k in d) el.style.setProperty(k, d[k]);
  }
  function clearFrom(el) {
    ["--brand", "--on-brand", "--accent", "--on-accent", "--bg", "--card", "--bg-wash", "--text", "--text-soft", "--footer", "--on-footer", "--bg-hero", "--bg-tint", "--line", "--accent-text", "--accent-on-dark"]
      .forEach(function (k) { el.style.removeProperty(k); });
  }

  var prodHosts = window.AGL_PROD_HOSTS || [];
  var isProd = prodHosts.indexOf(location.hostname) !== -1;
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  window.AGLPalette = { FIELDS: FIELDS, hex: hex, contrast: contrast, derive: derive, applyTo: applyTo, clearFrom: clearFrom, load: load, save: save, clear: clear, isProd: isProd };

  var s = load();
  if (s && s.on && s.colors && !isProd) {
    applyTo(document.documentElement, s.colors);
    document.addEventListener("DOMContentLoaded", function () {
      if (document.getElementById("cp-preview")) return;
      var a = document.createElement("a");
      a.className = "palette-pill"; a.href = "/colors/";
      a.textContent = "Your preview colors are on. Change or reset";
      document.body.appendChild(a);
    });
  }
})();
