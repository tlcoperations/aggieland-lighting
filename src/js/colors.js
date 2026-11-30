/* /colors/ playground UI: presets, pickers, live preview, readability badges, site-wide toggle, "Lock these in". */
(function () {
  var P = window.AGLPalette, presets = (window.AGL_PRESETS || {}).presets || [];
  if (!P || !presets.length) return;
  var defId = (window.AGL_PRESETS || {}).default || presets[0].id;
  function byId(id) { return presets.filter(function (p) { return p.id === id; })[0]; }
  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var saved = P.load();
  var state = (saved && saved.colors) ? { preset: saved.presetName || byId(defId).name, colors: saved.colors, on: !!saved.on } : { preset: byId(defId).name, colors: clone(byId(defId).colors), on: false };
  var inputs = {}, badges = {};

  var presetBox = $("cp-presets"), preview = $("cp-preview"), fields = $("cp-fields"), toggle = $("cp-toggle");

  function persist() { P.save({ on: state.on, presetName: state.preset, colors: state.colors }); }

  // Presets
  presets.forEach(function (p) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "cp-preset"; b.dataset.id = p.id; b.setAttribute("aria-pressed", "false");
    var sw = ["brand", "accent", "wash", "text"].map(function (k) { return '<i style="background:' + p.colors[k] + '"></i>'; }).join("");
    b.innerHTML = '<span class="cp-sw" aria-hidden="true">' + sw + "</span><span>" + p.name + (p.id === defId ? " <small>(default)</small>" : "") + "</span>";
    b.addEventListener("click", function () { state.preset = p.name; state.colors = clone(p.colors); syncInputs(); render(); });
    presetBox.appendChild(b);
  });

  // Pickers with readability badges
  var PAIRS = { onBrand: "brand", onAccent: "accent", text: "bg", soft: "bg", onFooter: "footer" };
  P.FIELDS.forEach(function (f) {
    var wrap = document.createElement("div"); wrap.className = "cp-field";
    var id = "cp-" + f.key;
    wrap.innerHTML = '<label for="' + id + '-hex">' + f.label + '</label><div class="cp-field-row">' +
      '<input type="color" id="' + id + '" aria-label="' + f.label + ' color picker">' +
      '<input type="text" id="' + id + '-hex" inputmode="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="' + f.label + ' hex value">' +
      (PAIRS[f.key] ? '<span class="cp-badge" id="' + id + '-badge"></span>' : "") + "</div>";
    fields.appendChild(wrap);
    var picker = wrap.querySelector('input[type=color]'), text = wrap.querySelector('input[type=text]');
    inputs[f.key] = { picker: picker, text: text };
    picker.addEventListener("input", function () { state.colors[f.key] = picker.value; text.value = picker.value; text.removeAttribute("aria-invalid"); render(); });
    text.addEventListener("input", function () {
      var h = P.hex(text.value);
      if (h) { state.colors[f.key] = h; picker.value = h; text.removeAttribute("aria-invalid"); render(); } else { text.setAttribute("aria-invalid", "true"); }
    });
    text.addEventListener("blur", function () { text.value = state.colors[f.key]; text.removeAttribute("aria-invalid"); });
    badges[f.key] = wrap.querySelector(".cp-badge");
  });
  function syncInputs() { P.FIELDS.forEach(function (f) { var h = state.colors[f.key]; inputs[f.key].picker.value = h; inputs[f.key].text.value = h; inputs[f.key].text.removeAttribute("aria-invalid"); }); }

  function badge(el, fg, bg) {
    var r = P.contrast(fg, bg), ok = r >= 4.5;
    el.className = "cp-badge " + (ok ? "cp-good" : "cp-hard");
    el.textContent = (ok ? "Good" : "Hard to read") + " · " + r.toFixed(1) + ":1";
  }

  function render() {
    P.applyTo(preview, state.colors);
    Object.keys(PAIRS).forEach(function (k) { badge(badges[k], state.colors[k], state.colors[PAIRS[k]]); });
    [].forEach.call(presetBox.children, function (b) { b.setAttribute("aria-pressed", String(byId(b.dataset.id).name === state.preset)); });
    if (state.on && !P.isProd) P.applyTo(document.documentElement, state.colors);
    persist();
    fillHidden();
  }

  // Site-wide toggle (preview only)
  if (P.isProd) {
    toggle.disabled = true;
    $("cp-toggle-note").textContent = "The whole-site preview is only available on the preview site, not on the live site.";
    state.on = false;
  }
  toggle.checked = state.on;
  toggle.addEventListener("change", function () {
    state.on = toggle.checked;
    if (state.on) P.applyTo(document.documentElement, state.colors); else P.clearFrom(document.documentElement);
    persist();
  });
  $("cp-reset").addEventListener("click", function () {
    var d = byId(defId); state.preset = d.name; state.colors = clone(d.colors); state.on = false; toggle.checked = false;
    P.clearFrom(document.documentElement); syncInputs(); render(); P.clear();
  });

  // "Lock these in" form + copy
  var form = $("cp-form"), hidden = $("cp-hidden");
  var LABEL = {}; P.FIELDS.forEach(function (f) { LABEL[f.key] = f.label; });
  function snake(k) { return k.replace(/[A-Z]/g, function (m) { return "_" + m.toLowerCase(); }); }
  function pairs() {
    var d = P.derive(state.colors), list = P.FIELDS.map(function (f) { return [LABEL[f.key], state.colors[f.key], snake(f.key)]; });
    list.push(["Link color on light backgrounds (automatic)", d["--accent-text"], "link_color_auto"], ["Accent text on dark bands (automatic)", d["--accent-on-dark"], "accent_on_dark_auto"]);
    return list;
  }
  function fillHidden() {
    hidden.innerHTML = "";
    pairs().forEach(function (p) { var i = document.createElement("input"); i.type = "hidden"; i.name = p[2]; i.value = p[1]; hidden.appendChild(i); });
    form.elements.started_from_preset.value = state.preset;
  }
  function summary() {
    return "Started from: " + state.preset + "\n" + pairs().map(function (p) { return p[0] + ": " + p[1]; }).join("\n");
  }
  $("cp-copy").addEventListener("click", function () {
    var note = $("cp-copy-note"), txt = summary();
    function done(ok) { note.textContent = ok ? "Copied. Paste it anywhere." : "Couldn't copy automatically. Select and copy this instead:\n" + txt; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); });
    else { var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta); done(ok); }
  });
  form.addEventListener("submit", function () {
    fillHidden();
    try { localStorage.setItem("agl_palette_sent", JSON.stringify({ name: form.elements.name.value, preset: state.preset, pairs: pairs() })); } catch (e) {}
  }, true);

  // Thank-you view
  if (/[?&]sent=1(&|$)/.test(location.search)) {
    var box = $("cp-sent"), sent = null;
    try { sent = JSON.parse(localStorage.getItem("agl_palette_sent") || "null"); } catch (e) {}
    box.hidden = false;
    if (sent) {
      $("cp-sent-name").textContent = "Started from " + sent.preset + (sent.name ? " · from " + sent.name : "");
      $("cp-sent-list").innerHTML = sent.pairs.map(function (p) { return '<li><i style="background:' + p[1] + '"></i>' + p[0] + ": <code>" + p[1] + "</code></li>"; }).join("");
    }
    box.scrollIntoView({ block: "center" }); box.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, "", location.pathname);
  }

  // Preview links are decorative
  [].forEach.call(document.querySelectorAll("[data-cp-noop]"), function (a) { a.addEventListener("click", function (e) { e.preventDefault(); }); });

  syncInputs(); render();
})();
