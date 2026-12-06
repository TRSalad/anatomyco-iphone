"use strict";
// =====================================================================================================================
//  Anatomyco (iPhone) — version petit écran. Mêmes données, même modèle et mêmes fichiers .amy que les versions PC et iPad.
//  Seuls les critères observables principaux sont proposés, et chaque critère EST son illustration : flèches ou balayage
//  pour passer d'une valeur à l'autre, appui sur l'image pour voir toutes les valeurs d'un coup.
//  Logique (identification, modèle, base locale, partage) : fichiers communs avec l'iPad (core.js, db.js, draw.js, ui-base.js, ui-form.js).
// =====================================================================================================================

// ---- Critères retenus (les « critères clés » de l'application, plus l'allure générale et le milieu) ----
const SECTIONS = [
  ["chapeau", "Chapeau", "b2", ["chap_forme", "chap_couleur", "chap_taille", "chap_decor", "chap_voile"]],
  ["dessous", "Sous le chapeau", "b3", ["hym_type", "hym_attache", "hym_pores", "sporee"]],
  ["pied", "Pied", "b4", ["pied_geometrie", "pied_decor", "anneau", "volve"]],
  ["chair", "Chair & milieu", "b6", ["chair_changement", "latex", "odeur", "biotope", "saison"]],
];
const PHONE_KEYS = new Set(SECTIONS.flatMap(s => s[3]).concat(["anneau_forme", "volve_forme"]));   // critères modifiés par cette version
const CAP_KEYS = ["chap_forme", "chap_couleur", "chap_decor", "chap_voile"];
const STIPE_KEYS = ["pied_hauteur", "pied_diametre", "pied_geometrie", "pied_decor", "pied_couleur", "pied_gradient"];
const LABELS = { chap_forme: "Forme du chapeau", chap_couleur: "Couleur du chapeau", chap_taille: "Diamètre du chapeau", chap_decor: "Surface du chapeau", chap_voile: "Restes de voile sur le chapeau",
  hym_type: "Dessous du chapeau", hym_attache: "Attache des lames au pied", hym_pores: "Forme des pores", sporee: "Couleur de la sporée",
  pied_geometrie: "Forme du pied", pied_decor: "Surface du pied", anneau: "Anneau", volve: "Volve (à la base)",
  chair_changement: "La chair change à la coupe", latex: "Lait (latex) à la cassure", odeur: "Odeur", biotope: "Milieu", saison: "Période de l'année" };
const SIZES = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 25, 30];
const BIOTOPE_EMOJI = { "Forêt de feuillus": "🌳", "Forêt de conifères": "🌲", "Forêt mixte": "🌳🌲", "Forêt dense": "🌲🌲🌲", "Lisière": "🌳🌾", "Clairière": "🌤🌳", "Bord de chemin": "🛤", "Haie/Bosquet": "🌿",
  "Parc/Jardin": "🏡", "Prairie": "🌼", "Pelouse": "🌱", "Pâturage": "🐄", "Tourbière": "🌾💧", "Zone humide/Berge": "💧", "Dunes": "🏖", "Friche": "🌾", "Place à feu": "🔥" };
const ODEUR_EMOJI = { "Aucune": "🚫", "Fongique": "🍄", "De farine": "🌾", "Anisée": "⭐", "Amande amère": "🌰", "Fruitée": "🍎", "Miel": "🍯", "Noix de coco": "🥥", "Rave/Radis": "🥕",
  "Pomme de terre crue": "🥔", "Terreuse": "🪨", "Ail": "🧄", "Iode/Phénol": "🧪", "Javel/Chlore": "🧴", "Savon": "🧼", "Gaz d'éclairage": "💨", "Spermatique": "🌸", "Poisson/Crustacés": "🐟", "Fétide": "🤢", "Cadavérique": "💀" };
const fmtNum = v => String(+(+v).toFixed(1)).replace(".", ",");
const blockOf = key => BLOCK_OF[key];

// ---- Description d'un critère illustré : liste des valeurs (chacune peut fixer plusieurs critères), type d'illustration ----
function specOf(key) {
  const f = FIELDS[key], label = LABELS[key] || f[1];
  if (key === "anneau" || key === "volve") {
    const fk = key + "_forme", yes = key === "anneau" ? "Présent" : "Présente", no = key === "anneau" ? "Absent" : "Absente";
    return { key, label, keys: [key, fk], art: "veil", opts: [{ label: no, vals: { [key]: no, [fk]: "" } }, { label: yes, sub: "forme non précisée", vals: { [key]: yes, [fk]: "" } }]
      .concat(FIELDS[fk][3].map(o => ({ label: o, sub: yes, vals: { [key]: yes, [fk]: o } }))) };
  }
  if (key === "chap_couleur") return { key, label, keys: [key], art: "cap", opts: Object.entries(D.NAMED_COLORS).map(([n, hx]) => ({ label: n, vals: { [key]: hx } })) };
  if (key === "chap_taille") return { key, label, keys: [key], art: "size", opts: SIZES.map(v => ({ label: `${fmtNum(v)} cm`, vals: { [key]: v } })) };
  const art = CAP_KEYS.includes(key) ? "cap" : STIPE_KEYS.includes(key) ? "stipe" : (D.IMAGES[blockOf(key)] || []).some(z => z[0] === key) ? "asset" : "custom";
  return { key, label, keys: [key], art, opts: f[3].map(o => ({ label: o, vals: { [key]: o } })) };
}
const optMatches = (o, st) => Object.entries(o.vals).every(([k, v]) => typeof v === "number" ? +st[k] === v : String(st[k] || "").toUpperCase() === String(v).toUpperCase());

// ---- Illustrations : les mêmes dessins et images que sur PC/iPad, et quelques dessins propres à cette version ----
function fitCanvas(cv, W, H, maxW = 240, maxH = 230) { const s = Math.min(1, maxW / W, maxH / H); Object.assign(cv.style, { width: Math.round(W * s) + "px", height: "auto", maxWidth: "100%", aspectRatio: `${W} / ${H}` }); return cv; }
function zoneFor(spec) { const z = _zoneFor(spec); if (z) z.editable = () => false; return z; }        // pas d'image personnelle depuis l'iPhone : l'appui ouvre la liste des valeurs
function _zoneFor(spec) {
  const k = spec.key;
  if (spec.art === "cap") return new ImageZone("b2", CAP_KEYS, "cap", null, "cap");
  if (spec.art === "stipe") return new ImageZone("b4", STIPE_KEYS, "b4_geom", null, "stipe");
  if (spec.art === "veil") return new ImageZone("b5", [k, k + "_forme"], "veil", null, k);
  if (spec.art === "asset") { const z = D.IMAGES[blockOf(k)].find(z => z[0] === k); return new ImageZone(blockOf(k), k, z[1], null, null); }
  return null;
}
const pick = (st, keys) => Object.fromEntries(keys.filter(k => st[k] !== undefined && st[k] !== "").map(k => [k, st[k]]));
function drawArt(spec, st, z = null, small = false) {                                // -> canvas pour l'état st (critères de l'observation, valeur essayée comprise)
  const k = spec.key, mw = small ? 120 : 240, mh = small ? 92 : 230;
  if (z || (z = zoneFor(spec))) {
    if (spec.art === "cap") z.showScene(pick(st, CAP_KEYS)); else if (spec.art === "stipe") z.showScene(pick(st, STIPE_KEYS));
    else if (spec.art === "veil") z.showScene(pick(st, [k, k + "_forme"])); else z.showValue(st[k] || null);
    return fitCanvas(z.cv, z.W, z.H, mw, mh);
  }
  const W = 280, H = 200, v = st[k] || "";
  const cv = canvasOf(W, H, (p, W, H) => paintCustom(p.c, k, v, st, W, H)); return fitCanvas(cv, W, H, mw, mh);
}
function emojiCard(c, W, H, bg, emoji, text) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(bg, "#FFFFFF", .55)); g.addColorStop(1, mix(bg, "#FFFFFF", .25)); c.fillStyle = g; rr(c, 0, 0, W, H, 16); c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.font = `${emoji.length > 3 ? 58 : 78}px -apple-system, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; c.fillText(emoji, W / 2, H * .44);
  if (text) { c.font = `600 14px ${getComputedStyle(document.body).fontFamily}`; c.fillStyle = mix(bg, "#000000", .55); c.fillText(text, W / 2, H * .86, W - 20); }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function ghost(c, W, H, text) { c.fillStyle = "#FBF7EC"; rr(c, 0, 0, W, H, 16); c.fill(); c.setLineDash([4, 4]); c.strokeStyle = "#DDD3BC"; c.lineWidth = 1.5; rr(c, .75, .75, W - 1.5, H - 1.5, 16); c.stroke(); c.setLineDash([]);
  drawGhost(new Painter(c), W / 2, H * .38, Math.min(W, H) * .16); c.fillStyle = D.MUTED; c.font = `13px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = "center"; c.fillText(text, W / 2, H * .8, W - 24); }
function paintCustom(c, k, v, st, W, H) {
  if (!v && k !== "chap_taille") return ghost(c, W, H, "Glissez ou touchez ›");
  if (k === "sporee") {                                                                // sporée : empreinte rayonnante sur papier (fond sombre pour les sporées claires)
    const col = D.DOT_COLORS.sporee[v] || "#999999", light = lightness(col) > 170; c.fillStyle = light ? "#3A3530" : "#FBF8F0"; rr(c, 0, 0, W, H, 16); c.fill();
    const cx = W / 2, cy = H / 2, R = H * .4; for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2, r0 = R * (.18 + .08 * ((i * 7) % 3)); c.strokeStyle = rgbaCss(col, .55); c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke(); }
    const g = c.createRadialGradient(cx, cy, R * .1, cx, cy, R); g.addColorStop(0, rgbaCss(col, .2)); g.addColorStop(.85, rgbaCss(col, .55)); g.addColorStop(1, rgbaCss(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    c.fillStyle = light ? "#3A3530" : "#FBF8F0"; c.beginPath(); c.arc(cx, cy, R * .14, 0, 7); c.fill(); return;
  }
  if (k === "chair_changement") {                                                      // champignon coupé en deux : chair, et la couleur qu'elle prend
    const col = D.DOT_COLORS.chair_changement[v] || "#D8D0BC"; c.fillStyle = "#FBF7EC"; rr(c, 0, 0, W, H, 16); c.fill();
    const cx = W / 2, top = 30, capH = 62, capW = 170, stW = 44, base = H - 22; c.lineWidth = 2; c.strokeStyle = INK;
    const flesh = new Path2D(); flesh.moveTo(cx - capW / 2, top + capH); flesh.bezierCurveTo(cx - capW / 2, top - 6, cx + capW / 2, top - 6, cx + capW / 2, top + capH); flesh.lineTo(cx + stW / 2, top + capH);
    flesh.lineTo(cx + stW / 2 + 4, base); flesh.lineTo(cx - stW / 2 - 4, base); flesh.lineTo(cx - stW / 2, top + capH); flesh.closePath(); c.fillStyle = "#F3EAD3"; c.fill(flesh);
    if (v !== "Aucun") { c.save(); c.clip(flesh); const g = c.createRadialGradient(cx, top + capH * .8, 6, cx, top + capH * .8, 110); g.addColorStop(0, rgbaCss(col, .95)); g.addColorStop(.6, rgbaCss(col, .55)); g.addColorStop(1, rgbaCss(col, .1));
      c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); }
    c.stroke(flesh); c.strokeStyle = rgbaCss(INK, .35); c.lineWidth = 1; for (let x = cx - capW / 2 + 12; x < cx + capW / 2 - 8; x += 7) { c.beginPath(); c.moveTo(x, top + capH); c.lineTo(x + (x < cx ? 3 : -3), top + capH - 9); c.stroke(); }
    return;
  }
  if (k === "latex") {                                                                 // lames cassées : avec ou sans gouttes de lait
    c.fillStyle = "#FBF7EC"; rr(c, 0, 0, W, H, 16); c.fill(); c.fillStyle = "#E9D5B0"; c.strokeStyle = INK; c.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) { const x = 40 + i * 25; c.beginPath(); c.moveTo(x, 30); c.lineTo(x + 12, 30); c.lineTo(x + 9, 120); c.lineTo(x + 3, 120); c.closePath(); c.fill(); c.stroke(); }
    if (v === "Présent") for (const [x, y, s] of [[73, 140, 1], [148, 150, 1.25], [198, 136, .9]]) { c.fillStyle = "#FFFFFF"; c.strokeStyle = "#A89F8A"; c.beginPath(); c.moveTo(x, y - 18 * s);
      c.bezierCurveTo(x + 12 * s, y - 2 * s, x + 10 * s, y + 10 * s, x, y + 10 * s); c.bezierCurveTo(x - 10 * s, y + 10 * s, x - 12 * s, y - 2 * s, x, y - 18 * s); c.fill(); c.stroke(); }
    else { c.fillStyle = D.MUTED; c.font = `600 14px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = "center"; c.fillText("cassure sèche", W / 2, 160); }
    return;
  }
  if (k === "saison") { const i = seasonIndex(v), [, em, col] = D.SEASON_UI[Math.max(0, Math.floor(i / 3))]; return emojiCard(c, W, H, col, em, `${v} · vers ${monthsOf(i)}`); }
  if (k === "biotope") return emojiCard(c, W, H, "#8DBE5B", BIOTOPE_EMOJI[v] || "🍄", v);
  if (k === "odeur") return emojiCard(c, W, H, "#C9A8D8", ODEUR_EMOJI[v] || "👃", v);
  if (k === "chap_taille") {                                                           // chapeau à l'échelle sur une règle
    c.fillStyle = "#FBF7EC"; rr(c, 0, 0, W, H, 16); c.fill(); const x0 = 18, x1 = W - 18, cm = (x1 - x0) / 30, y = H - 46;
    c.fillStyle = "#F2DFA9"; c.strokeStyle = "#B99C52"; c.lineWidth = 1; rr(c, x0 - 6, y, x1 - x0 + 12, 30, 5); c.fill(); c.stroke(); c.strokeStyle = "#6F5A26"; c.fillStyle = "#6F5A26"; c.font = "9px sans-serif"; c.textAlign = "center";
    for (let i = 0; i <= 30; i++) { const x = x0 + i * cm, L = i % 5 === 0 ? 11 : 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + L); c.stroke(); if (i % 5 === 0) c.fillText(String(i), x, y + 22); }
    const val = +v || 0; if (!val) { c.fillStyle = D.MUTED; c.font = `13px ${getComputedStyle(document.body).fontFamily}`; c.fillText("Glissez ou touchez ›", W / 2, 60); return; }
    const w = Math.max(10, val * cm), cap = canvasOf(250, 250, (p, W2, H2) => SCENES.cap(p, W2, H2, Object.assign({ chap_forme: "Convexe" }, pick(st, ["chap_forme", "chap_couleur"])))), s = w / 250 * 1.25;
    c.drawImage(cap, x0 + w / 2 - 125 * s, y - 250 * s * .92, 250 * s, 250 * s); c.strokeStyle = D.ACCENT; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y - 4); c.lineTo(x0 + w, y - 4); c.stroke();
    c.fillStyle = D.ACCENT_D; c.font = `700 15px ${getComputedStyle(document.body).fontFamily}`; c.fillText(`${fmtNum(val)} cm`, Math.min(x1 - 20, Math.max(x0 + 24, x0 + w / 2)), 22); return;
  }
  const dot = (D.DOT_COLORS[k] || {})[v]; return emojiCard(c, W, H, dot || "#D8CDB1", (D.EMOJI[k] || {})[v] || "•", v);
}
const rgbaCss = (hex, a) => { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; };
const monthsOf = i => D.MONTHS[i];                                                     // D.MONTHS commence en mars (début du printemps), comme les périodes

// ---- Feuille du bas (grille de choix, résultats, fiche, détail d'une entrée) ----
function sheet(title, body, actions = null) {
  return new Promise(ok => {
    const close = v => { bg.remove(); ok(v); }, bg = h("div", { class: "sheet-bg", onclick: e => { if (e.target === bg) close(null); } });
    const s = h("div", { class: "sheet" }, h("div", { class: "grab" }), h("div", { class: "sh" }, h("h3", {}, title), actions, h("button", { class: "btn mini", onclick: () => close(null) }, "Fermer")), h("div", { class: "sb" }, body));
    let y0 = null; s.querySelector(".grab").parentNode.addEventListener("touchstart", e => { if (e.target.closest(".sb")) return; y0 = e.touches[0].clientY; }, { passive: true });
    s.addEventListener("touchend", e => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) close(null); y0 = null; }, { passive: true });
    bg.append(s); document.body.append(bg); bg._close = close;
  });
}
const closeSheets = () => document.querySelectorAll(".sheet-bg").forEach(b => b._close && b._close(null));

// ---- Un critère illustré ----
class PCard {
  constructor(form, key, sec) {
    this.form = form; this.spec = specOf(key); this.key = key; const bc = blockColors(sec[2]);
    this.zone = zoneFor(this.spec); this.img = h("div", { class: "pimg", onclick: () => this.chooser() });
    this.prev = h("button", { class: "parr l", type: "button", "aria-label": "Valeur précédente", onclick: () => this.step(-1) }, "‹");
    this.next = h("button", { class: "parr r", type: "button", "aria-label": "Valeur suivante", onclick: () => this.step(1) }, "›");
    this.val = h("b"); this.sub = h("span", { class: "sub" }); this.idx = h("span", { class: "idx" }); this.clr = h("button", { class: "clr hidden", type: "button", onclick: () => this.set(-1, true) }, "Effacer");
    const help = (D.FIELD_HELP[key] || D.HELP[key]) ? h("button", { class: "qbtn", type: "button", onclick: () => helpSheet(key) }, "?") : null;
    this.el = h("div", { class: "card pcard", id: "c-" + form.id + "-" + key, style: { "--bc": bc.c } }, h("div", { class: "phead" }, h("span", { class: "plabel" }, this.spec.label), this.clr, help),
      h("div", { class: "pstage" }, this.prev, this.img, this.next), h("div", { class: "pval" }, this.val, this.sub, this.idx));
    let x0 = null, y0 = null; this.img.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });   // balayage horizontal
    this.img.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { e.preventDefault(); this._swiped = Date.now(); this.step(dx < 0 ? 1 : -1); } });
  }
  cur() { const st = this.form.st, i = this.spec.opts.findIndex(o => optMatches(o, st)); return i; }
  has() { return this.spec.keys.some(k => this.form.st[k] !== undefined && this.form.st[k] !== ""); }
  step(d) { const n = this.spec.opts.length; let i = this.cur();
    if (i < 0 && this.has() && this.key === "chap_taille") { const v = +this.form.st.chap_taille; i = d > 0 ? SIZES.findIndex(s => s > v) : SIZES.length - 1 - [...SIZES].reverse().findIndex(s => s < v); i = Math.max(0, Math.min(n - 1, i)); return this.set(i, true, d); }
    const j = Math.max(-1, Math.min(n - 1, i + d)); if (j !== i) this.set(j, true, d); }
  set(i, user = false, dir = 0) { const vals = i < 0 ? Object.fromEntries(this.spec.keys.map(k => [k, ""])) : this.spec.opts[i].vals; this.form.put(vals, user, this.key);
    if (dir) { this.img.classList.add(dir > 0 ? "slide-l" : "slide-r"); requestAnimationFrame(() => requestAnimationFrame(() => this.img.classList.remove("slide-l", "slide-r"))); } }
  render() {
    const st = this.form.st, i = this.cur(), n = this.spec.opts.length, has = this.has();
    this.img.replaceChildren(drawArt(this.spec, st, this.zone)); this.el.classList.toggle("set", has); this.clr.classList.toggle("hidden", !has);
    if (i >= 0) { const o = this.spec.opts[i]; this.val.textContent = o.label; this.sub.textContent = o.sub || ""; this.idx.textContent = `${i + 1} / ${n}`; }
    else if (has) { const v = this.spec.keys.map(k => st[k]).filter(Boolean)[0]; this.val.textContent = this.key === "chap_taille" ? `${fmtNum(v)} cm` : FIELDS[this.key][2] === "col" ? colorName(colorHex(v)) : String(v); this.sub.textContent = "valeur saisie ailleurs"; this.idx.textContent = ""; }
    else { this.val.textContent = "Non renseigné"; this.sub.textContent = ""; this.idx.textContent = `${n} choix`; }
    this.prev.disabled = i < 0 && !has; this.next.disabled = i === n - 1;
  }
  async chooser() {                                                                     // toutes les valeurs d'un coup, chacune avec son illustration
    if (this._swiped && Date.now() - this._swiped < 400) return; const st = this.form.st, cur = this.cur(), grid = h("div", { class: "ogrid" });
    grid.append(h("button", { class: "opt none" + (!this.has() ? " on" : ""), onclick: () => { this.set(-1, true); closeSheets(); } }, "Non renseigné"));
    const items = this.spec.opts.map((o, i) => { const b = h("button", { class: "opt" + (i === cur ? " on" : ""), onclick: () => { this.set(i, true); closeSheets(); } }, h("div", { style: { height: "70px" } }), h("span", {}, o.label)); grid.append(b); return [b, o]; });
    sheet(this.spec.label, grid);
    let k = 0; const paint = () => { const t0 = performance.now(); while (k < items.length && performance.now() - t0 < 30) { const [b, o] = items[k++]; b.firstChild.replaceWith(drawArt(this.spec, Object.assign({}, st, o.vals), null, true)); }
      if (k < items.length) requestAnimationFrame(paint); }; requestAnimationFrame(paint);
  }
}

// ---- Formulaire de la version iPhone : état des critères, cartes illustrées regroupées par section ----
class PForm {
  constructor(id) {
    this.id = id; this.st = {}; this.listeners = []; this.cards = {}; this.secEls = []; this.el = h("div", { class: "pform" }); this.secs = h("div", { class: "secs" });
    for (const sec of SECTIONS) {
      const [sid, title, bid, keys] = sec, ic = blockIcon(bid), head = h("div", { class: "sechead", id: `s-${id}-${sid}` }, ic ? h("img", { src: ic, alt: "" }) : null, h("b", {}, title));
      const chipN = h("span", { class: "n" }), chip = h("button", { class: "sec", onclick: () => head.scrollIntoView({ behavior: "smooth", block: "start" }) }, ic ? h("img", { src: ic, alt: "" }) : null, title, chipN);
      this.secs.append(chip); this.secEls.push([sec, chip, chipN]); this.el.append(head);
      for (const k of keys) { const c = this.cards[k] = new PCard(this, k, sec); this.el.append(c.el); }
    }
    this.renderAll();
  }
  on(f) { this.listeners.push(f); }
  put(vals, user = true, from = null) { for (const [k, v] of Object.entries(vals)) { if (v === "" || v === null || v === undefined) delete this.st[k]; else this.st[k] = v; }
    this._rules(); this.renderAll(from); if (user) this.listeners.forEach(f => f()); }
  _rules() { for (const [ctrl, pred, deps] of RULES) if (!pred(String(this.st[ctrl] || ""))) for (const d of deps) if (PHONE_KEYS.has(d)) delete this.st[d]; }
  visible(k) { for (const [ctrl, pred, deps] of RULES) if (deps.includes(k) && !pred(String(this.st[ctrl] || ""))) return false; return true; }
  renderAll() { for (const [k, c] of Object.entries(this.cards)) { const vis = this.visible(k); c.el.classList.toggle("hidden", !vis); if (vis) c.render(); }
    for (const [sec, chip, n] of this.secEls) { const ks = sec[3].filter(k => this.visible(k)), d = ks.filter(k => this.cards[k].has()).length; n.textContent = `${d}/${ks.length}`; chip.classList.toggle("done", d > 0); } }
  count() { return Object.values(this.cards).filter(c => !c.el.classList.contains("hidden") && c.has()).length; }
  get() { const out = {}; for (const [k, v] of Object.entries(this.st)) if (v !== "" && v !== undefined && FIELDS[k]) out[k] = FIELDS[k][2] === "n" ? Number(v) : FIELDS[k][2] === "col" ? String(v).toUpperCase() : v; return out; }
  load(traits) { this.st = {}; for (const k of PHONE_KEYS) if (traits[k] !== undefined && traits[k] !== "") this.st[k] = FIELDS[k][2] === "col" ? (colorHexLoose(String(traits[k])) || traits[k]) : traits[k]; this._rules(); this.renderAll(); }
  clear() { this.st = {}; this.renderAll(); }
}

// ---- Photos (visionneuse plein écran) ----
const Viewer = {
  async open(items, i, openObs = null) {
    let k = i; const img = h("img", { alt: "" }), cap = h("div", { class: "cap" }), sub = h("div", { class: "sub" });
    const prev = h("button", { class: "btn ghost", onclick: () => go(-1) }, "◀"), next = h("button", { class: "btn ghost", onclick: () => go(1) }, "▶");
    const goObs = openObs ? h("button", { class: "btn ghost", onclick: () => { close(); openObs(items[k][1]); } }, "Voir l'entrée") : null;
    const v = h("div", { class: "viewer" }, img, cap, sub, h("div", { class: "vb" }, prev, goObs, h("button", { class: "btn ghost", onclick: () => close() }, "Fermer"), next));
    const close = () => v.remove();
    const show = async () => { const [name, oid, sp, date, cert] = items[k]; img.src = await Store.photoURL(name) || ""; cap.textContent = sp;
      sub.textContent = oid === null ? `image ${k + 1} / ${items.length}` : `${localDate(date)}  ·  ${cert ? "✔ référence" : "🔎 à confirmer"}  ·  ${k + 1} / ${items.length}`; prev.disabled = k <= 0; next.disabled = k >= items.length - 1; };
    const go = d => { if (0 <= k + d && k + d < items.length) { k += d; show(); } };
    let x0 = null; v.addEventListener("touchstart", e => x0 = e.touches[0].clientX, { passive: true }); v.addEventListener("touchend", e => { if (x0 !== null && Math.abs(e.changedTouches[0].clientX - x0) > 60) go(e.changedTouches[0].clientX < x0 ? 1 : -1); x0 = null; });
    document.body.append(v); show();
  },
};

// ---- Application ----
const App = { cur: null, screens: {}, tabs: {} };
const TABS = [["identifier", "Identifier", "search"], ["enregistrer", "Enregistrer", "edit"], ["collection", "Collection", "medal"], ["base", "Base", "data"]];
App.go = id => { App.cur = id; for (const [k, s] of Object.entries(App.screens)) s.el.classList.toggle("off", k !== id); for (const [k, t] of Object.entries(App.tabs)) t.classList.toggle("on", k === id);
  const s = App.screens[id]; if (s.show) s.show(); };
App.refreshAll = () => { MM.refresh(); for (const s of Object.values(App.screens)) if (s.changed) s.changed(); $("#species-list").replaceChildren(...Store.speciesNames().map(n => h("option", { value: n }))); App.collAnnounce(); };

// ---- État des formulaires gardé sur l'iPhone (l'application peut être fermée à tout moment) ----
const STATE_KEY = "anatomyco_iphone_etat";
const Saved = { load() { try { return JSON.parse(localStorage.getItem(STATE_KEY) || "{}"); } catch (e) { return {}; } },
  save: (() => { let t = null; return () => { clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(STATE_KEY, JSON.stringify({ id: App.screens.identifier.state(), reg: App.screens.enregistrer.state() })); } catch (e) {} }, 500); }; })() };

function fabFor(screen, ...btns) { const f = h("div", { class: "fab" }, btns); screen.append(f); return f; }
function topBar(title, right = null) { return h("div", { class: "top" }, h("img", { src: logoURL(), alt: "" }), h("h1", {}, title), right); }

// ---- Identifier ----
function buildIdentify() {
  const form = new PForm("id"), cnt = h("span", { class: "cnt" }), clr = h("button", { class: "link", onclick: () => { form.clear(); upd(); Saved.save(); } }, "Effacer");
  const el = h("div", { class: "screen off" }, topBar("Identifier", h("div", {}, cnt, " ", clr)), form.secs, form.el);
  const go = h("button", { class: "btn", onclick: () => run() }, "🔍  Identifier"); fabFor(el, go);
  const upd = () => { const n = form.count(); cnt.textContent = `${n} critère${plural(n)}`; go.textContent = n ? `🔍  Identifier · ${n} critère${plural(n)}` : "🔍  Identifier"; go.disabled = !n; clr.disabled = !n; };
  form.on(() => { upd(); Saved.save(); });
  function worstOf(data, nm) { const ed = (data[nm] && data[nm].comestibilite || []).map(String).filter(v => EDIBLE.includes(v)); return ed.length ? ed.reduce((a, b) => EDIBLE.indexOf(b) > EDIBLE.indexOf(a) ? b : a) : null; }
  function run() {
    const q = informative(form.get()); if (!Object.keys(q).length) return info("Identifier", "Renseignez au moins un critère.");
    const data = Store.traitsBySpecies(), sim = Object.fromEntries(identify(q, data).map(([s, n, c]) => [n, [s, c]])); MM.refresh(); const probs = MM.predict(q), body = h("div");
    let items; if (probs) { items = probs.filter(([, p]) => p >= .05).slice(0, 6); if (!items.length) items = probs.slice(0, 1);
      body.append(h("div", { class: "note" }, "🧠 Probabilités estimées par le modèle, parmi les seules espèces de référence de votre base (jamais une certitude). ⚠ À faire valider par un expert avant toute consommation.")); }
    else { items = Object.entries(sim).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([n, [s]]) => [n, s / 100]);
      body.append(h("div", { class: "note" }, `Classement par ressemblance (modèle inactif : ${MM.status === "nodata" ? "il faut au moins 2 espèces de référence" : "critères insuffisants"}). ⚠ Indicatif : à faire valider par un expert.`)); }
    if (!items.length) body.append(h("div", { class: "empty" }, "Aucune espèce de référence comparable dans la base.\nImportez ou enregistrez des références (onglet Base)."));
    items.forEach(([name, p], r) => { const score = Math.round(100 * p), col = score >= (probs ? 50 : 70) ? D.ACCENT : score >= (probs ? 20 : 40) ? "#D9A441" : "#C98A7A", th = h("img", { src: ghostURL(54, 60), alt: "" });
      const files = (data[name] && data[name].images || []).flatMap(v => galleryList(String(v))).filter(f => Store.photoNames.has(f)); if (files.length) Store.thumbURL(files[0], 54).then(u => { if (u) th.src = u; });
      const worst = worstOf(data, name), danger = worst && DANGER[worst] ? h("span", { class: "pill", style: { background: DANGER[worst][1], color: DANGER[worst][2], marginLeft: "6px" } }, `${DANGER[worst][0]} ${worst}`) : null;
      body.append(h("div", { class: "card res", onclick: () => fiche(name, q) }, h("div", { class: "rk", style: { background: r < 3 ? ["#D9A441", "#A7AEB5", "#B9794A"][r] : "#CFC6AE" } }, r + 1), th,
        h("div", { class: "grow" }, h("div", { class: "nm" }, name, danger), h("div", { class: "bar" }, h("i", { style: { width: score + "%", background: col } }))), h("div", { class: "p", style: { color: mix(col, "#000000", .25) } }, score + " %"))); });
    const cands = (probs ? probs.slice(0, 4).filter(([, pp]) => pp >= .03) : items.slice(0, 3));
    if (cands.length >= 2) { const bq = bestQuestion(q, cands, data, probs ? MM.model : null); if (bq && PHONE_KEYS.has(bq[0])) { const k = bq[0], warn = cands.some(([n]) => DANGER[worstOf(data, n)]);
      body.append(h("div", { class: "hint", style: { background: warn ? "#FBF1D6" : D.SOFT, border: `1px solid ${warn ? "#EBD597" : "#BFDCC9"}` } }, `${warn ? "⚠" : "💡"} Pour départager les premières espèces, observez « ${LABELS[k] || FIELDS[k][1]} ». `,
        h("button", { class: "link", onclick: () => { closeSheets(); setTimeout(() => $(`#c-id-${k.replace(/_forme$/, "")}`).scrollIntoView({ behavior: "smooth", block: "center" }), 250); } }, "Y aller ›"))); } }
    const nameIn = h("input", { class: "txt", placeholder: "Identité supposée (facultatif)", list: "species-list" });
    body.append(h("div", { class: "lbl" }, "Garder cette observation"), h("div", { class: "card regbox" }, nameIn, h("button", { class: "btn ghost", onclick: async () => {
      const n = nameIn.value.trim() ? await resolveName(nameIn.value) : UNKNOWN; if (n === null) return; await Store.save(n, form.get(), false); closeSheets(); form.clear(); upd(); Saved.save(); App.refreshAll(); MM.autoLater();
      info("Observation conservée", `« ${n} » est rangée dans Base › À confirmer. Elle ne sert pas de référence tant que son identité n'est pas confirmée.`); } }, "📌  Conserver (à confirmer)")));
    sheet("Résultats", body);
  }
  upd(); return { el, form, upd, state: () => ({ st: form.st }), restore: s => { if (s && s.st) { form.load(s.st); upd(); } } };
}

// ---- Fiche d'une espèce (synthèse de ses références, pour les critères de cette version) ----
function fiche(name, q = null) {
  const s = Store.summary(name); if (!s) return; const body = h("div"), imgs = Store.images(true, nameKey(name));
  body.append(h("div", { class: "muted" }, `${s.n} référence${plural(s.n)}` + (s.n_unc ? ` · ${s.n_unc} à confirmer` : "") + (s.first ? ` · depuis le ${localDate(s.first)}` : "")));
  if (imgs.length) { const g = h("div", { class: "photos" }); imgs.slice(0, 9).forEach((it, i) => { const im = h("img", { alt: "", onclick: () => Viewer.open(imgs, i) }); Store.thumbURL(it[0], 120).then(u => { if (u) im.src = u; }); g.append(im); }); body.append(g); }
  const rows = h("div", { class: "card", style: { padding: "2px 12px", marginTop: "10px" } });
  for (const [, , , keys] of SECTIONS) for (const k of keys.flatMap(k => k === "anneau" || k === "volve" ? [k, k + "_forme"] : [k])) { const f = s.fields[k]; if (!f || !f.counts) continue;
    const tot = Object.values(f.counts).reduce((a, [, c]) => a + c, 0), top = Object.values(f.counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const txt = top.map(([v, c]) => `${FIELDS[k][2] === "col" ? colorName(v) : v}${tot > 1 ? ` (${Math.round(100 * c / tot)}\u00a0%)` : ""}`).join(", ");
    const mine = q && q[k] !== undefined ? (top.some(([v]) => cf(String(v)) === cf(String(q[k]))) ? " ✓" : "") : "";
    rows.append(h("div", { class: "frow" }, h("div", { class: "k" }, LABELS[k] || FIELDS[k][1]), h("div", { class: "v" }, txt + mine))); }
  for (const k of ["chap_taille"]) { const f = s.fields[k]; if (f && f.n) { const [n, m, sd] = numStats(f); rows.append(h("div", { class: "frow" }, h("div", { class: "k" }, LABELS[k]), h("div", { class: "v" }, `≈ ${fmtNum(m)} cm` + (n > 1 ? ` (${fmtNum(f.min)} à ${fmtNum(f.max)})` : "")))); } }
  const ed = s.fields.comestibilite && s.fields.comestibilite.counts ? Object.values(s.fields.comestibilite.counts).map(x => x[0]) : [];
  if (ed.length) rows.append(h("div", { class: "frow" }, h("div", { class: "k" }, "Qualité"), h("div", { class: "v" }, ed.join(", "))));
  body.append(rows); sheet(s.name, body);
}

// ---- Enregistrer (ou modifier une entrée de la base) ----
function buildRegister() {
  const form = new PForm("reg"); let certain = true, photos = [], edit = null;
  const name = h("input", { class: "txt", placeholder: "Nom du champignon (ex. Cèpe de Bordeaux)", list: "species-list", autocapitalize: "sentences", oninput: () => { upd(); Saved.save(); } });
  const bRef = h("button", { onclick: () => { certain = true; upd(); Saved.save(); } }, "✔  Référence certaine"), bUnc = h("button", { onclick: () => { certain = false; upd(); Saved.save(); } }, "🔎  À confirmer");
  const thumbs = h("div", { class: "thumbs" }), notes = h("textarea", { class: "txt", rows: 3, placeholder: "Notes (lieu, particularités…)", oninput: () => Saved.save() });
  const addPh = h("button", { class: "btn mini", onclick: async () => { const fs = await pickFile("image/*", true); if (!fs.length) return; toast(`Ajout de ${fs.length} photo${plural(fs.length)}…`, 1500);
    for (const f of fs) { const n = await Store.importImage(f); if (n) photos.push(n); } drawThumbs(); Saved.save(); } }, "📷  Photos");
  const editBar = h("div", { class: "editbar hidden" }), statusRow = h("div", { class: "seg2" }, bRef, bUnc);
  const box = h("div", { class: "card regbox" }, editBar, name, statusRow, h("div", { style: { display: "flex", gap: "8px", alignItems: "center" } }, addPh, h("span", { class: "muted" }, "appareil photo ou photothèque")), thumbs, notes);
  const cnt = h("span", { class: "cnt" }), el = h("div", { class: "screen off" }, topBar("Enregistrer", cnt), box, form.secs, form.el);
  const save = h("button", { class: "btn", onclick: () => doSave() }, "💾  Enregistrer"), cancel = h("button", { class: "btn ghost hidden", onclick: () => stopEdit() }, "Annuler"); fabFor(el, cancel, save);
  function drawThumbs() { thumbs.replaceChildren(...photos.map(n => { const im = h("img", { alt: "" }); Store.thumbURL(n, 74).then(u => { if (u) im.src = u; });
    return h("div", { class: "thumb", onclick: () => Viewer.open(photos.map(f => [f, null, "Photo de l'observation", "", true]), photos.indexOf(n)) }, im, h("button", { class: "x", onclick: e => { e.stopPropagation(); photos = photos.filter(f => f !== n); drawThumbs(); Saved.save(); } }, "✕")); })); }
  function upd() { const n = form.count(); cnt.textContent = `${n} critère${plural(n)}`; bRef.classList.toggle("on", certain); bUnc.classList.toggle("on", !certain); statusRow.classList.toggle("hidden", !!edit);
    save.disabled = !name.value.trim() || !n; save.textContent = "💾  Enregistrer"; cancel.classList.toggle("hidden", !edit);
    App.tabs.enregistrer && App.tabs.enregistrer.classList.toggle("dirty", !!(name.value.trim() || n || photos.length)); }
  form.on(() => { upd(); Saved.save(); });
  function reset() { form.clear(); name.value = ""; photos = []; notes.value = ""; certain = true; edit = null; editBar.classList.add("hidden"); drawThumbs(); upd(); Saved.save(); }
  function stopEdit() { reset(); App.go("base"); }
  async function doSave() {
    let n = name.value.trim(); if (!n) return info("Nom manquant", "Indiquez le nom du champignon."); const t = form.get(); if (!Object.keys(t).length) return info("Rien à enregistrer", "Renseignez au moins un critère.");
    const keep = edit ? Object.fromEntries(Object.entries(Store.obs.get(edit).traits).filter(([k]) => !PHONE_KEYS.has(k) && k !== "images" && k !== "notes")) : {};   // les critères des autres versions sont gardés
    const traits = Object.assign(keep, t); if (photos.length) traits.images = JSON.stringify(photos); if (notes.value.trim()) traits.notes = notes.value.trim();
    for (const [ctrl, pred, deps] of RULES) if (!pred(String(traits[ctrl] || ""))) deps.forEach(d => delete traits[d]);
    if (!edit || nameKey(n) !== nameKey(Store.obs.get(edit).sp)) { n = await resolveName(n); if (n === null) return; }
    if (edit) { await Store.update(edit, n, traits); toast(`« ${n} » modifié.`); const back = edit; reset(); App.refreshAll(); MM.autoLater(); App.go("base"); App.screens.base.open(back); return; }
    await Store.save(n, traits, certain); toast(certain ? `« ${n} » ajouté aux références.` : `« ${n} » ajouté aux observations à confirmer.`); reset(); App.refreshAll(); MM.autoLater();
  }
  function startEdit(id) { const o = Store.obs.get(id); if (!o) return; reset(); edit = id; name.value = o.sp; form.load(o.traits); photos = galleryList(o.traits.images).filter(f => Store.photoNames.has(f)); notes.value = o.traits.notes || "";
    const others = Object.keys(o.traits).filter(k => !PHONE_KEYS.has(k) && !["images", "notes"].includes(k)).length;
    editBar.replaceChildren(h("span", { class: "grow" }, `✏️ Modification de l'entrée n°${id}` + (others ? ` · ${others} autre${plural(others)} critère${plural(others)} (saisis sur PC ou iPad) conservé${plural(others)}` : "")));
    editBar.classList.remove("hidden"); drawThumbs(); upd(); App.go("enregistrer"); el.scrollTop = 0; }
  return { el, form, upd, startEdit, state: () => edit ? {} : { st: form.st, name: name.value, certain, photos, notes: notes.value },
    restore: s => { if (!s) return; if (s.st) form.load(s.st); name.value = s.name || ""; certain = s.certain !== false; photos = (s.photos || []).filter(f => Store.photoNames.has(f)); notes.value = s.notes || ""; drawThumbs(); upd(); },
    photos: () => photos };
}

// ---- Collection ----
const frInt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const rankOf = n => { let i = 0; D.RANKS.forEach((r, k) => { if (n >= r[0]) i = k; }); return [D.RANKS[i], D.RANKS[i + 1] || null]; };
const badgesWon = st => new Set(D.BADGES.filter(b => st[b[4]] >= b[5]).map(b => b[0]));
function buildCollection() {
  const tiles = h("div", { class: "ctiles" }), rank = h("div", { class: "card crank" }), medals = h("div", { class: "card medals" }), gal = h("div", { class: "gal" }), blbl = h("span"), glbl = h("span", { class: "grow" });
  const impC = h("input", { type: "checkbox", onchange: () => show() }), impL = h("label", { class: "check", style: { padding: 0, fontSize: "12px", textTransform: "none", letterSpacing: 0, fontWeight: 600 } }, impC, "Bases importées");
  const empty = h("div", { class: "empty" }, h("img", { src: ghostURL(90, 70), alt: "" }), "Aucune photo dans la collection pour l'instant.\nAjoutez-en en enregistrant une observation.");
  const el = h("div", { class: "screen off" }, topBar("Collection"), tiles, rank, h("div", { class: "lbl" }, blbl), medals, h("div", { class: "lbl" }, glbl, impL), gal, empty);
  const tile = (emo, label, n, s, big = false, bar = null, tip = "") => { const t = h("div", { class: "ctile" + (big ? " big" : ""), onclick: () => tip && bubble(t, tip) }, h("div", { class: "l" }, `${emo}  ${label.toUpperCase()}`), h("div", { class: "n" }, n), bar, h("div", { class: "s" }, s)); return t; };
  function show() {
    const st = Store.collectionStats(), n = st.species, [[lo, title, emo], nxt] = rankOf(n), won = badgesWon(st);
    tiles.replaceChildren(
      tile("🍄", "Espèces trouvées", [frInt(n), h("small", {}, `  / ≈ ${frInt(D.KNOWN_SPECIES)}`)], `espèces à chapeau décrites dans le monde · ${(100 * n / D.KNOWN_SPECIES).toFixed(2).replace(".", ",")} %`, true,
        h("div", { class: "pbar" }, h("i", { style: { width: Math.max(n ? 1.2 : 0, 100 * n / D.KNOWN_SPECIES) + "%" } })), `Espèces différentes parmi vos références. Environ ${frInt(D.KNOWN_SPECIES)} espèces de champignons à chapeau sont décrites dans le monde.` + (st.latest ? ` Dernière nouvelle espèce : ${st.latest[0]}.` : "")),
      tile("📒", "Observations", frInt(st.obs), `${frInt(st.ref)} réf. · ${frInt(st.unc)} à confirmer` + (st.imported ? ` · + ${frInt(st.imported)} importées` : ""), false, null, "Vos entrées. Les bases importées ne comptent pas dans votre collection."),
      tile("📷", "Photos", frInt(st.photos), st.photos ? "jointes à vos observations" : "aucune pour l'instant"),
      tile("📅", "Sorties", frInt(st.days), `jour${plural(st.days)} · ${st.seasons}/4 saisons`, true));
    rank.replaceChildren(h("div", { class: "cemb" }, emo), h("div", { class: "grow" }, h("div", { class: "rn" }, title), h("div", { class: "pbar" }, h("i", { style: { width: (nxt ? 100 * (n - lo) / (nxt[0] - lo) : 100) + "%" } })),
      h("div", { class: "muted" }, nxt ? `Encore ${frInt(nxt[0] - n)} espèce${plural(nxt[0] - n)} avant « ${nxt[1]} » ${nxt[2]}` : "Rang le plus haut atteint : bravo !")));
    rank.onclick = () => bubble(rank, "Rangs : " + D.RANKS.map(([m, t, e]) => `${e} ${t} (${frInt(m)})`).join(" · "));
    blbl.textContent = `Succès · ${won.size} / ${D.BADGES.length}`;
    medals.replaceChildren(...D.BADGES.map(([key, e, ttl, cond, stat, goal]) => { const v = st[stat], ok = v >= goal, m = h("button", { class: "medal" + (ok ? " won" : ""), style: { "--p": Math.min(1, v / goal) }, "aria-label": ttl }, h("span", {}, e));
      m.onclick = () => bubble(m, `${e} ${ttl} — ${cond}. ` + (ok ? "✔ Obtenu" : `Progression : ${Math.min(v, goal)} / ${goal}`)); return m; }));
    impL.classList.toggle("hidden", !st.imported); const items = Store.images(false, null, st.imported && impC.checked ? ALL_SRC : MINE_SRC); glbl.textContent = `Photos · ${items.length}`;
    gal.replaceChildren(...items.slice(0, 300).map((it, i) => { const im = h("img", { alt: "", loading: "lazy" }); Store.thumbURL(it[0], 120).then(u => { if (u) im.src = u; });
      return h("div", { class: "g", onclick: () => Viewer.open(items, i, id => { App.go("base"); App.screens.base.open(id); }) }, im, h("span", {}, it[2])); }));
    empty.classList.toggle("hidden", items.length > 0);
  }
  return { el, show, changed: () => App.cur === "collection" && show() };
}
App.collAnnounce = () => {                                                              // nouvelle espèce, succès, rang : bandeau en haut (vos observations seulement)
  const st = Store.collectionStats(), snap = [new Set(st.names.keys()), badgesWon(st), rankOf(st.species)[0]], prev = App._coll; App._coll = snap; if (!prev) return;
  const lines = [], nw = [...snap[0]].filter(k => !prev[0].has(k)), nb = D.BADGES.filter(b => snap[1].has(b[0]) && !prev[1].has(b[0]));
  if (nw.length && snap[0].size > prev[0].size) lines.push(["🍄  ", h("b", {}, nw.length === 1 ? "Nouvelle espèce" : `${nw.length} nouvelles espèces`), nw.length === 1 ? ` : ${st.names.get(nw[0])}` : "", `  ·  ${frInt(st.species)} / ≈ ${frInt(D.KNOWN_SPECIES)}`]);
  if (nb.length > 2) lines.push(["🏅  ", h("b", {}, `${nb.length} succès obtenus`)]); else for (const b of nb) lines.push([b[1] + "  ", h("b", {}, "Succès : " + b[2])]);
  if (snap[2][0] > prev[2][0]) lines.push([snap[2][2] + "  ", h("b", {}, "Nouveau rang : " + snap[2][1])]);
  if (!lines.length) return; document.querySelectorAll(".ctoast").forEach(t => t.remove()); clearTimeout(App._collT);
  const t = h("div", { class: "ctoast", onclick: () => t.remove() }, lines.map(l => h("div", {}, l))); document.body.append(t); App._collT = setTimeout(() => t.remove(), 8000);
};

// ---- Base : entrées, partage (.amy), bases importées, modèle ----
function buildBase() {
  const S = { mode: 1, src: ALL_SRC };
  const bRef = h("button", { onclick: () => { S.mode = 1; show(); } }), bUnc = h("button", { onclick: () => { S.mode = 0; show(); } }), seg = h("div", { class: "seg2" }, bRef, bUnc);
  const srcSel = h("select", { class: "txt", onchange: () => { S.src = srcSel.value === "*" ? ALL_SRC : srcSel.value === "~" ? MINE_SRC : srcSel.value; show(); } });
  const search = h("input", { class: "txt", placeholder: "Rechercher une espèce…", oninput: () => show() }), list = h("div", { class: "card list" }), more = h("div", { class: "muted", style: { margin: "8px 4px" } });
  const mtxt = h("div", { class: "t" }), mbtn = h("button", { class: "btn mini", onclick: () => { if (MM.worker) MM.cancel(); else MM.start(); } }, "Calibrer");
  const bSrc = h("button", { class: "btn mini", onclick: () => manageSources() }, "Bases importées…");
  const el = h("div", { class: "screen off" }, topBar("Base"), h("div", { class: "acts" }, h("button", { class: "btn mini", onclick: () => importDb() }, icon("import"), "Importer…"), h("button", { class: "btn mini", onclick: () => exportDb() }, icon("export"), "Exporter…"), bSrc),
    h("div", { class: "card mstat" }, icon("net"), mtxt, mbtn), seg, h("div", { class: "row" }, srcSel), h("div", { class: "row" }, search), list, more);
  Bus.on("model", () => { const [st, txt] = MM.ui(); mtxt.textContent = txt; mbtn.textContent = MM.worker ? "Arrêter" : "Calibrer"; mbtn.disabled = !MM.worker && new Set(MM.rows.map(r => r[0])).size < 2; });
  function fillSources() { const srcs = Store.sources(); if (S.src !== ALL_SRC && S.src !== MINE_SRC && !srcs.some(([n]) => n === S.src)) S.src = ALL_SRC; const [r0, u0] = Store.counts(MINE_SRC);
    srcSel.replaceChildren(h("option", { value: "*" }, "Toutes les bases"), h("option", { value: "~" }, `Ma base · ${r0 + u0}`), ...srcs.map(([n, c]) => h("option", { value: n }, `📥 ${n} · ${c}`)));
    srcSel.value = S.src === ALL_SRC ? "*" : S.src === MINE_SRC ? "~" : S.src; srcSel.parentNode && srcSel.parentNode.classList.toggle("hidden", !srcs.length); bSrc.classList.toggle("hidden", !srcs.length); }
  function show() {
    fillSources(); const [ref, unc] = Store.counts(S.src); bRef.textContent = `📚 Références · ${ref}`; bUnc.textContent = `🔎 À confirmer · ${unc}`; bRef.classList.toggle("on", S.mode === 1); bUnc.classList.toggle("on", S.mode === 0);
    const txt = cf(search.value.trim()), rows = Store.observations(S.mode, S.src).filter(o => !txt || cf(o.sp).includes(txt)), lim = rows.slice(0, 200);
    list.replaceChildren(...lim.map(o => { const c = Store.nCrit(o); return h("div", { class: "li", onclick: () => open(o.id) }, h("div", { class: "a" }, o.sp), h("div", { class: "b" }, `${localDate(o.created_at)} · ${c} critère${plural(c)}` + (o.src && S.src === ALL_SRC ? ` · 📥 ${o.src}` : ""))); }));
    list.classList.toggle("hidden", !lim.length); more.textContent = rows.length > lim.length ? `${lim.length} premières entrées sur ${rows.length} : précisez la recherche.` : rows.length ? `${rows.length} entrée${plural(rows.length)}` : "Aucune entrée."; }
  async function open(id) {                                                            // détail d'une entrée : critères, photos, actions
    const o = Store.obs.get(id); if (!o) return; const body = h("div"), imgs = galleryList(o.traits.images).filter(f => Store.photoNames.has(f)).map(f => [f, o.id, o.sp, o.created_at, !!o.certain]);
    body.append(h("div", { class: "muted" }, `n°${id} · ${localDate(o.created_at)} · ${o.certain ? "✔ référence" : "🔎 à confirmer"} · ` + (o.src ? `📥 base importée « ${o.src} »` : "votre observation")));
    if (imgs.length) { const g = h("div", { class: "photos" }); imgs.forEach((it, i) => { const im = h("img", { alt: "", onclick: () => Viewer.open(imgs, i) }); Store.thumbURL(it[0], 120).then(u => { if (u) im.src = u; }); g.append(im); }); body.append(g); }
    const rows = h("div", { class: "card", style: { padding: "2px 12px", marginTop: "10px" } });
    for (const [b, t, fl] of D.BLOCKS) for (const f of fl) { const v = o.traits[f[0]]; if (v === undefined || v === "" || ["img"].includes(f[2])) continue;
      rows.append(h("div", { class: "frow" }, h("div", { class: "k" }, (LABELS[f[0]] || f[1]) + (PHONE_KEYS.has(f[0]) ? "" : " ·")), h("div", { class: "v" }, f[2] === "col" ? colorName(colorHex(String(v))) : f[2] === "n" ? fmtNum(v) : String(v)))); }
    body.append(rows, h("div", { class: "muted small", style: { margin: "6px 2px" } }, "· : critère saisi sur PC ou iPad (non modifiable sur iPhone, il est conservé)."));
    const acts = h("div", { class: "row", style: { flexWrap: "wrap" } },
      h("button", { class: "btn", onclick: () => { closeSheets(); App.screens.enregistrer.startEdit(id); } }, "✏️  Modifier"),
      h("button", { class: "btn ghost", onclick: async () => { const c = !o.certain; if (c && (!o.sp || cf(o.sp) === cf(UNKNOWN))) return info("Nom manquant", "Donnez d'abord le nom exact de l'espèce (Modifier).");
        if (!(await confirmBox(c ? "Confirmer l'identité" : "Remettre à confirmer", c ? `« ${o.sp} » deviendra une RÉFÉRENCE : son identité est-elle certaine à 100 % ?` : `« ${o.sp} » ne servira plus de référence. Continuer ?`))) return;
        await Store.setCertain(id, c); closeSheets(); App.refreshAll(); MM.autoLater(); show(); } }, o.certain ? "↩  À confirmer" : "✔  Confirmer"),
      h("button", { class: "btn danger", onclick: async () => { if (!(await confirmBox("Supprimer", `Supprimer définitivement cette entrée (${o.sp}) ?`, "Supprimer", "Annuler"))) return; await Store.remove(id); closeSheets(); App.refreshAll(); MM.autoLater(); show(); } }, "🗑"),
      Store.speciesCounts()[nameKey(o.sp)] ? h("button", { class: "btn ghost", onclick: () => { closeSheets(); setTimeout(() => fiche(o.sp), 200); } }, "Fiche") : null);
    body.append(acts); sheet(o.sp, body);
  }
  async function exportDb() {
    const [ref, unc] = Store.counts(); if (!(ref + unc)) return info("Base vide", "Il n'y a encore aucune entrée à exporter.");
    const [r0, u0] = Store.counts(MINE_SRC), imp = ref + unc - r0 - u0, cb = h("input", { type: "checkbox", checked: true }), cbi = h("input", { type: "checkbox", checked: true });
    const opts = h("div", { class: "opts" }, h("label", { class: "check" }, cb, "Inclure les photos jointes"), imp ? h("label", { class: "check" }, cbi, h("span", {}, `Inclure les bases importées (${imp})`, h("small", {}, "Elles restent séparées des vôtres à l'import."))) : null);
    const i = await ask("Exporter la base", `Votre base : ${r0} référence${plural(r0)} et ${u0} à confirmer.` + (imp ? `\nBases importées : ${imp} entrée${plural(imp)}.` : ""), [{ text: "Annuler", ghost: true }, { text: "Références", ghost: true }, { text: "Tout" }], opts);
    if (i < 1) return; const src = imp && !cbi.checked ? MINE_SRC : ALL_SRC, [rs, us] = Store.counts(src); if (!(i === 1 ? rs : rs + us)) return info("Rien à exporter", "Aucune entrée ne correspond à ce choix.");
    toast("Préparation du fichier…", 1500); const [blob, n, sp, im] = await Store.exportBundle(i === 1 ? 1 : null, cb.checked, src);
    const fname = `anatomyco-${i === 1 ? "references" : "base"}-${new Date().toISOString().slice(0, 10)}.${D.BUNDLE_EXT}`; if (await saveBlob(blob, fname)) toast(`${n} entrée${plural(n)} et ${im} photo${plural(im)} exportées.`, 4000); }
  async function importDb() {
    const [f] = await pickFile(""); if (!f) return; let buf, obs, rej;
    try { buf = await f.arrayBuffer(); [obs, rej] = Store.readBundle(buf); } catch (e) { return info("Import impossible", e.message || String(e)); }
    if (!obs.length) return info("Rien à importer", "Ce fichier ne contient aucune entrée valide.");
    const ref = obs.filter(o => o[1]).length, sp = new Set(obs.map(o => cf(o[0]))).size, srcs = Store.sources().map(([n]) => n);
    const nameIn = h("input", { class: "txt", value: defaultSourceName(f.name), maxlength: 80, list: "src-list" });
    const form = h("div", { class: "opts" }, h("div", { class: "flabel" }, "À qui sont ces observations ?"),
      radio("own", "ext", "À quelqu'un d'autre", "Base externe, gardée à part : elle aide à identifier mais ne compte pas dans votre Collection.", true),
      h("div", { class: "indent" }, nameIn, h("datalist", { id: "src-list" }, srcs.map(n => h("option", { value: n }))), h("small", { class: "muted" }, srcs.length ? "Même nom qu'une base déjà importée : elle est complétée, sans doublons." : "Nom de cette base importée.")),
      radio("own", "mine", "À moi", "Sauvegarde, ou mes observations d'un autre appareil : elles comptent dans ma Collection."),
      h("div", { class: "flabel", style: { marginTop: "8px" } }, "Statut"), radio("st", "keep", "Garder leur statut", null, true), radio("st", "unc", "Tout mettre « à confirmer »"));
    form.addEventListener("change", () => nameIn.disabled = radioVal(form, "own") !== "ext");
    const i = await ask("Importer", `${f.name}\n${obs.length} entrée${plural(obs.length)} · ${sp} espèce${plural(sp)}, dont ${ref} référence${plural(ref)}.` + (rej.length ? `\n⚠ ${rej.length} entrée${plural(rej.length)} invalide${plural(rej.length)} ignorée${plural(rej.length)}.` : ""),
      [{ text: "Annuler", ghost: true }, { text: "Importer" }], form); if (i < 1) return;
    const source = radioVal(form, "own") === "ext" ? (cleanSource(nameIn.value) || defaultSourceName(f.name)) : null, keep = radioVal(form, "st") === "keep";
    toast("Import en cours…", 2000); let r; try { r = await Store.importBundle(buf, keep ? null : false, source); } catch (e) { return info("Import impossible", "L'import a échoué :\n" + (e.message || e)); }
    const [added, dup, copied] = r; App.refreshAll(); MM.autoLater(); show();
    info("Base importée", `${added} entrée${plural(added)} ajoutée${plural(added)}${source ? ` à « ${source} »` : ""}, ${copied} photo${plural(copied)}.` + (dup ? `\n${dup} déjà présente${plural(dup)}, ignorée${plural(dup)}.` : "")); }
  async function manageSources() {
    for (;;) { const srcs = Store.sources(); if (!srcs.length) break; let act = null;
      const rows = h("div", { class: "srclist" }, srcs.map(([n, c]) => h("div", { class: "srow" }, h("div", { class: "grow" }, h("b", {}, n), h("div", { class: "muted" }, `${c} entrée${plural(c)}`)),
        h("button", { class: "btn mini", onclick: () => { act = ["ren", n]; rows.closest(".modal-bg").click(); } }, "Renommer"), h("button", { class: "btn mini", onclick: () => { act = ["adopt", n]; rows.closest(".modal-bg").click(); } }, "À moi"),
        h("button", { class: "btn mini danger", onclick: () => { act = ["del", n, c]; rows.closest(".modal-bg").click(); } }, "Supprimer"))));
      await ask("Bases importées", "Elles servent à identifier mais ne comptent pas dans votre Collection.", [{ text: "Fermer" }], rows); if (!act) break; const [k, n, c] = act;
      if (k === "ren") { const nw = cleanSource(await askText("Renommer la base", "Nouveau nom (un nom existant réunit les deux bases) :", n, "Renommer")); if (nw && nw !== n) { await Store.renameSource(n, nw); if (S.src === n) S.src = nw; } }
      else if (k === "adopt") { if (await confirmBox("Intégrer à ma base", `Les entrées de « ${n} » deviendront vos observations et compteront dans votre Collection. Continuer ?`)) await Store.adoptSource(n); }
      else if (await confirmBox("Supprimer la base", `Supprimer définitivement les ${c} entrée${plural(c)} de « ${n} » ?`, "Supprimer", "Annuler")) await Store.deleteSource(n);
      App.refreshAll(); MM.autoLater(); show(); } }
  return { el, show, open, changed: () => App.cur === "base" && show() };
}

// ---- Démarrage ----
async function boot() {
  const app = $("#app");
  try { await Store.open(); await Store.loadPhotoNames(); await UserImg.load(); } catch (e) { app.innerHTML = `<div class="empty">Impossible d'ouvrir la base de l'iPhone.<br>${esc(e.message || e)}<br><br>Vérifiez que Safari n'est pas en navigation privée.</div>`; return; }
  const saved = Saved.load(), keepPh = new Set([...(saved.reg && saved.reg.photos || [])]); await Store.purgePhotos(keepPh); await MM.init();
  const main = h("main"), bar = h("nav", { class: "tabbar" }); app.append(main, bar, h("datalist", { id: "species-list" }));
  App.screens = { identifier: buildIdentify(), enregistrer: buildRegister(), collection: buildCollection(), base: buildBase() };
  for (const s of Object.values(App.screens)) main.append(s.el);
  for (const [id, label, ic] of TABS) { const b = App.tabs[id] = h("button", { onclick: () => App.go(id) }, icon(ic), label, h("span", { class: "dot" })); bar.append(b); }
  App.screens.identifier.restore(saved.id); App.screens.enregistrer.restore(saved.reg);
  $("#species-list").replaceChildren(...Store.speciesNames().map(n => h("option", { value: n }))); Bus.emit("model");
  App.go("identifier"); App.collAnnounce(); MM.autoLater();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") Saved.save(); });
  if (!Store.persisted && Store.obs.size) setTimeout(() => toast("Astuce : ajoutez Anatomyco à l'écran d'accueil (Partager › Sur l'écran d'accueil) pour que l'iPhone conserve vos données.", 6000), 1500);
}
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
boot();
