function skillById(id) { return SKILLS.skills.find(s => s.id === id); }
function selectEffect(id, done) {
  const hasFile = manifest.find(m => m.id === id); const sk = skillById(id);
  const finish = (d) => {
    if (currentId && def) working[currentId] = def;
    currentId = id; fxSelect.value = id;
    try { localStorage.setItem('vfx.lastFx', id); } catch (e) { /* file:// may block storage */ }
    try { const u = new URL(location.href); u.searchParams.set('fx', id); history.replaceState(null, '', u.href); } catch (e) { /* ignore on file:// */ }
    loadDef(d); done && done(true);
  };
  if (!hasFile && sk) { finish(working[id] || buildPlaceholderDef(sk)); return; }
  loadEffectScript(id, (ok) => { if (!ok) { done && done(false); return; } finish(working[id] || JSON.parse(registry[id])); });
}
fxSelect.onchange = () => selectEffect(fxSelect.value);
document.getElementById('btnReset').onclick = () => { delete working[currentId]; const sk = skillById(currentId); if (registry[currentId]) loadDef(JSON.parse(registry[currentId])); else if (sk) loadDef(buildPlaceholderDef(sk)); };
function populateSelect() {
  fxSelect.innerHTML = ''; const add = (parent, value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; parent.appendChild(o); };
  const samples = manifest.filter(m => !skillById(m.id));
  if (samples.length) { const g = document.createElement('optgroup'); g.label = '样例 samples'; samples.forEach(m => add(g, m.id, `${m.name}${m.category ? '  (' + m.category + ')' : ''}`)); fxSelect.appendChild(g); }
  for (const c of SKILLS.classes) { const list = SKILLS.skills.filter(s => s.class === c.key); if (!list.length) continue;
    const g = document.createElement('optgroup'); g.label = `${c.label}（${list.length}）`;
    list.forEach(s => add(g, s.id, `${s.id} ${s.name}  〔${s.status}｜${s.vfxStatus}${manifest.find(m => m.id === s.id) ? '｜有特效文件' : ''}〕`)); fxSelect.appendChild(g); }
}
// toolbar preview toggles
const chkCrowd = document.getElementById('chkCrowd'), selInst = document.getElementById('selInst'), chkGrid = document.getElementById('chkGrid'), selCam = document.getElementById('selCam');
chkCrowd.onchange = () => { preview.crowd = chkCrowd.checked; buildCrowd(); };
selInst.onchange = () => { preview.instances = parseInt(selInst.value, 10); buildEffect(); budget.prev = {}; };
chkGrid.onchange = () => { preview.grid = chkGrid.checked; };
selCam.onchange = () => { orbit.el = parseFloat(selCam.value) * DEG; orbit.az = 0; };

// ---------------------------------------------------------------- boot (after effects/_shared.js, skills registry and manifest have run)
function boot() {
  try {
    onResize(); orbit.el = preview.camEl * DEG;
    if (!manifest.length && !SKILLS.skills.length) { reportError('effects/manifest.js / skills 注册表没有加载：请确认 index.html 旁边有 effects/ 文件夹。'); return; }
    populateSelect();
    const qs = new URLSearchParams(location.search);
    if (qs.has('crowd')) { preview.crowd = chkCrowd.checked = true; }
    if (qs.has('inst')) { preview.instances = parseInt(qs.get('inst'), 10) || 1; selInst.value = String(preview.instances); }
    let last = null; try { last = localStorage.getItem('vfx.lastFx'); } catch (e) { }
    const known = (x) => x && (manifest.find(m => m.id === x) || skillById(x));
    let id = qs.get('fx'); if (!known(id)) id = known(last) ? last : (manifest[0] ? manifest[0].id : SKILLS.skills[0].id);
    window.__vfx = { seek, replay, get def() { return def; }, setPaused: (p) => { paused = p; }, renderFrame, loadDef, selectEffect, exportJSONText, effectFileText, buildPlaceholderDef, get emitters() { return emitters; }, get skills() { return SKILLS; }, get shared() { return SHARED; }, preview, ready: false,
      textureDataURL: (n) => { const { img, S } = textureImages[n]; const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img), S, S), 0, 0); return c.toDataURL('image/png'); } };
    selectEffect(id, (ok) => {
      if (ok) { if (qs.has('t')) { seek(parseFloat(qs.get('t'))); if (qs.has('pause')) { paused = true; btnPause.textContent = '▶ Play'; } }
        if (qs.has('nogui') && gui) gui.hide(); renderFrame(); }
      window.__vfx.ready = true;
    });
    requestAnimationFrame(loop);
  } catch (err) { reportError(err.stack || err); }
}
