// ---------------------------------------------------------------- buttons / skill library
const btnPause = document.getElementById('btnPause');
const fxSelect = document.getElementById('fxSelect');
document.getElementById('btnReplay').onclick = () => { replay(); paused = false; btnPause.textContent = '❚❚ Pause'; };
btnPause.onclick = () => { paused = !paused; btnPause.textContent = paused ? '▶ Play' : '❚❚ Pause'; };
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

// shader chunks referenced by this effect (recursively), taken from the effect itself or effects/_shared.js
function usedIncludes(d) {
  const out = {}; const lib = (n) => (d.shaderLibrary && d.shaderLibrary[n]) || SHARED.shaderLibrary[n];
  const scan = (lines) => { for (const l of lines || []) { const m = /^\s*#include\s+"([^"]+)"/.exec(l); if (m && !out[m[1]] && lib(m[1])) { out[m[1]] = lib(m[1]); scan(out[m[1]]); } } };
  for (const m of Object.values(d.materials)) { scan(m.glsl.vertex); scan(m.glsl.fragment); }
  return out;
}
// Pure, self-contained JSON (shared chunks inlined) — this is what you hand to the AI for the Unity port.
function exportJSONText() { const d = JSON.parse(JSON.stringify(def)); d.shaderLibrary = Object.assign(usedIncludes(def), def.shaderLibrary || {}); if (SHARED.tiers[d.tier]) d.tierBudget = SHARED.tiers[d.tier]; return JSON.stringify(d, null, 2); }
// effects/<id>.js wrapper — chunks identical to effects/_shared.js are dropped so the shared file stays the single source.
function effectFileText() {
  const d = JSON.parse(JSON.stringify(def)); delete d.tierBudget; const own = {};
  for (const [k, v] of Object.entries(d.shaderLibrary || {})) if (JSON.stringify(v) !== JSON.stringify(SHARED.shaderLibrary[k])) own[k] = v;
  d.shaderLibrary = own;
  const me = manifest.find(m => m.id === d.id);
  return `// effects/${d.id}.js — ${me ? me.name : d.name}\n// 由 VFX 预览器 "Export effect file" 生成，可直接覆盖保存回 effects/ 目录。\n// 新技能：同时在 effects/manifest.js 里加一行 { id: '${d.id}', name: '…', file: '${d.id}.js' }\nVFX.register(\n${JSON.stringify(d, null, 2)}\n);\n`;
}
document.getElementById('btnExport').onclick = () => download((def.id || 'effect') + '.json', new Blob([exportJSONText()], { type: 'application/json' }));
document.getElementById('btnExportFx').onclick = () => download((def.id || 'effect') + '.js', new Blob([effectFileText()], { type: 'text/javascript' }));
const fileInput = document.getElementById('fileInput');
document.getElementById('btnImport').onclick = () => fileInput.click();
function parseEffectText(txt) { txt = txt.trim(); if (!txt.startsWith('{')) { const r = txt.indexOf('VFX.register('); const a = txt.indexOf('{', r >= 0 ? r : 0), b = txt.lastIndexOf('}'); txt = txt.slice(a, b + 1); } return JSON.parse(txt); }
fileInput.onchange = () => { const f = fileInput.files[0]; if (!f) return;
  f.text().then(txt => { const d = parseEffectText(txt); if (!d.id) d.id = f.name.replace(/\.(json|js)$/i, '');
    if (!manifest.find(m => m.id === d.id) && !fxSelect.querySelector(`option[value="${d.id}"]`)) { const o = document.createElement('option'); o.value = d.id; o.textContent = '(导入) ' + (d.name || d.id); fxSelect.appendChild(o); }
    if (currentId && def) working[currentId] = def; currentId = d.id; working[d.id] = d; fxSelect.value = d.id; loadDef(d); })
    .catch(e => reportError('Import failed: ' + e.message)); fileInput.value = ''; };
document.getElementById('btnReset').onclick = () => { if (registry[currentId]) { delete working[currentId]; loadDef(JSON.parse(registry[currentId])); } };
document.getElementById('btnTex').onclick = () => { Object.entries(textureImages).forEach(([n, { img, S }], i) => setTimeout(() => { const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img), S, S), 0, 0); c.toBlob(b => download(n + '.png', b)); }, i * 300)); };
function loadDef(d) {
  if (!d || !Array.isArray(d.emitters) || !d.materials) { reportError('Invalid effect JSON: needs emitters[] and materials{}'); return; }
  def = d; d.shaderLibrary = d.shaderLibrary || {}; d.previewOptions = d.previewOptions || { fireParticleSource: 'Flipbook', showCharacters: true, timeScale: 1 };
  d.postProcess = d.postProcess || { bloom: { threshold: 0.9, intensity: 0.85, scatter: 0.7 }, exposure: 1, vignette: 0.4 }; d.lights = d.lights || []; d.textures = d.textures || {};
  d.tier = d.tier || 'normal'; colorCache.clear(); errBox.textContent = ''; window.__vfxErrors.length = 0; buildTextures(); buildEffect(); buildGUI(); budget.prev = {}; budgetHeader(); budgetUI(true);
}
const loadedScripts = {};
window.__parseEffectText = parseEffectText;
function loadEffectScript(id, cb) {
  if (registry[id]) return cb(true);
  const entry = manifest.find(m => m.id === id); const file = (entry && entry.file) || id + '.js';
  if (loadedScripts[file]) { reportError(`effects/${file} 已加载，但里面没有注册 id "${id}"（检查 VFX.register 的 id 是否与 manifest 一致）`); return cb(false); }
  const s = document.createElement('script'); s.src = 'effects/' + file; loadedScripts[file] = true;
  s.onload = () => { if (!registry[id]) reportError(`effects/${file} 已加载，但里面没有注册 id "${id}"（检查 VFX.register 的 id 是否与 manifest 一致）`); cb(!!registry[id]); };
  s.onerror = () => { reportError(`无法加载 effects/${file}（文件不存在或有语法错误）`); cb(false); };
  document.head.appendChild(s);
}
function selectEffect(id, done) {
  loadEffectScript(id, (ok) => {
    if (!ok) { done && done(false); return; }
    if (currentId && def) working[currentId] = def;
    currentId = id; fxSelect.value = id;
    try { localStorage.setItem('vfx.lastFx', id); } catch (e) { /* file:// may block storage */ }
    try { const u = new URL(location.href); u.searchParams.set('fx', id); history.replaceState(null, '', u.href); } catch (e) { /* ignore on file:// */ }
    loadDef(working[id] || JSON.parse(registry[id]));
    done && done(true);
  });
}
fxSelect.onchange = () => selectEffect(fxSelect.value);

// ---------------------------------------------------------------- boot (after effects/_shared.js + effects/manifest.js have run)
function boot() {
  try {
    onResize();
    if (!manifest.length) { reportError('effects/manifest.js 没有加载或为空：请确认 index.html 旁边有 effects/ 文件夹。'); return; }
    fxSelect.innerHTML = ''; for (const m of manifest) { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name + (m.category ? `  (${m.category})` : ''); fxSelect.appendChild(o); }
    const qs = new URLSearchParams(location.search);
    let last = null; try { last = localStorage.getItem('vfx.lastFx'); } catch (e) { }
    let id = qs.get('fx') || last || manifest[0].id; if (!manifest.find(m => m.id === id)) id = manifest[0].id;
    window.__vfx = { seek, replay, get def() { return def; }, setPaused: (p) => { paused = p; }, renderFrame, loadDef, selectEffect, exportJSONText, effectFileText, get emitters() { return emitters; }, ready: false,
      textureDataURL: (n) => { const { img, S } = textureImages[n]; const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img), S, S), 0, 0); return c.toDataURL('image/png'); } };
    selectEffect(id, (ok) => {
      if (ok) { if (qs.has('t')) { seek(parseFloat(qs.get('t'))); if (qs.has('pause')) { paused = true; btnPause.textContent = '▶ Play'; } }
        if (qs.has('nogui') && gui) gui.hide(); renderFrame(); }
      window.__vfx.ready = true;
    });
    requestAnimationFrame(loop);
  } catch (err) { reportError(err.stack || err); }
}
if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
