# patch4: per-skill folder layout (skills/<id>_<名称>/, samples/<id>/), generated skills/_index.js,
# http fallback discovery, ?selftest= (tools/check.py) and ?clean= (tools/storyboard.py) modes.
p='runtime.js'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:80], s.count(a)); s=s.replace(a,b)
rep("// ---- skill library registry: effects/_shared.js, effects/manifest.js and effects/<id>.js call these ----",
"""// ---- skill library registry: core/shared.js, skills/_index.js (generated) and skills/<folder>/<id>.js call these ----
const VFX_ROOT = (window.VFX_ROOT != null) ? window.VFX_ROOT : '';   // repo root relative to this page (core/index.html -> '../')
const noticeBox = (() => { const d = document.createElement('div'); d.id = 'notice'; d.style.cssText = 'position:fixed;left:8px;bottom:64px;max-width:46vw;z-index:50;font:12px/1.45 sans-serif;color:#ffd98a;background:rgba(40,30,10,.85);padding:4px 8px;border-radius:4px;display:none;white-space:pre-wrap'; document.body.appendChild(d); return d; })();
window.__vfxNotices = [];
function notice(msg) { window.__vfxNotices.push(String(msg)); noticeBox.textContent = window.__vfxNotices.slice(-4).join('\\n'); noticeBox.style.display = 'block'; console.warn(msg); }""")
rep("const registry = {};            // id -> pristine JSON text (as shipped in effects/<id>.js)", "const registry = {};            // id -> pristine JSON text (as shipped in skills/<folder>/<id>.js)")
rep("// Budgets live in effects/_shared.js (VFX.registerShared({ tiers }))", "// Budgets live in core/shared.js (VFX.registerShared({ tiers }))")
rep("（在 effects/_shared.js 的 tiers 里定义）", "（在 core/shared.js 的 tiers 里定义）")
rep("taken from the effect itself or effects/_shared.js", "taken from the effect itself or core/shared.js")
rep("// effects/<id>.js wrapper — chunks identical to effects/_shared.js are dropped", "// skills/<folder>/<id>.js wrapper — chunks identical to core/shared.js are dropped")
i = s.index("  return `// effects/${d.id}.js — "); j = s.index("\n", i)
line = s[i:j]
k = line.index("\\nVFX.register(") if "\\nVFX.register(" in line else None
assert k is not None, line[:300]
s = s[:i] + "  const fol = (me && me.folder) || ('skills/' + d.id + '_' + (me ? me.name : d.name));\n  return `// ${fol}/${d.id}.js — ${me ? me.name : d.name}\\n// 由 VFX 预览器 \"Export effect file\" 生成：直接覆盖保存到你自己的技能文件夹 ${fol}/（文件名 ${d.id}.js），然后运行 python tools/build_index.py。" + line[k:] + s[j:]
rep("""  if (loadedScripts[file]) { reportError(`effects/${file} 已加载，但里面没有注册 id "${id}"（检查 VFX.register 的 id 是否与 manifest 一致）`); return cb(false); }
  const s = document.createElement('script'); s.src = 'effects/' + file; loadedScripts[file] = true;
  s.onload = () => { if (!registry[id]) reportError(`effects/${file} 已加载，但里面没有注册 id "${id}"（检查 VFX.register 的 id 是否与 manifest 一致）`); cb(!!registry[id]); };
  s.onerror = () => { reportError(`无法加载 effects/${file}（文件不存在或有语法错误）`); cb(false); };""",
"""  if (loadedScripts[file]) { reportError(`${file} 已加载，但里面没有注册 id "${id}"（检查 VFX.register 的 id 是否与文件夹 / skill.json 的 id 一致）`); return cb(false); }
  const s = document.createElement('script'); s.src = VFX_ROOT + encodeURI(file) + (location.protocol.startsWith('http') ? '?v=' + Date.now() : ''); loadedScripts[file] = true;
  s.onload = () => { if (!registry[id]) reportError(`${file} 已加载，但里面没有注册 id "${id}"（检查 VFX.register 的 id 是否与文件夹 / skill.json 的 id 一致）`); cb(!!registry[id]); };
  s.onerror = () => { reportError(`无法加载 ${file}（文件不存在或有语法错误；改过文件夹后运行 python tools/build_index.py）`); cb(false); };""")
rep("list.forEach(s => add(g, s.id, `${s.id} ${s.name}  〔${s.status}｜${s.vfxStatus}${manifest.find(m => m.id === s.id) ? '｜有特效文件' : ''}〕`));",
    "list.forEach(s => add(g, s.id, `${s.id} ${s.name}  〔${s.workStatus || s.status}｜${s.vfxStatus}｜${s.owner || '未领取'}${manifest.find(m => m.id === s.id) ? '｜有特效' : ''}〕`));")
rep("// ---------------------------------------------------------------- boot (after effects/_shared.js, skills registry and manifest have run)\nfunction boot() {",
    "// ---------------------------------------------------------------- boot (after core/shared.js and the generated skills/_index.js have run)\nfunction bootMain() {")
rep("reportError('effects/manifest.js / skills 注册表没有加载：请确认 index.html 旁边有 effects/ 文件夹。'); return;",
    "reportError('skills/_index.js 没有加载：先运行 python tools/build_index.py（Windows 可双击 tools\\\\build_index.bat），或用 http 方式打开（python -m http.server，预览器会自动扫描 skills/）。'); return;")
rep("""        if (qs.has('nogui') && gui) gui.hide(); renderFrame(); }
      window.__vfx.ready = true;""", """        if (qs.has('nogui') && gui) gui.hide(); renderFrame(); }
      window.__vfx.ready = true;
      if (qs.has('selftest')) runSelftest(qs.get('selftest'));""")
rep("if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);", r"""
// ---------------------------------------------------------------- skill discovery (mirrors tools/build_index.py — keep both in sync)
function flattenSkill(j, folder) {
  const b = j.brief || {}, m = j.meta || {};
  const o = Object.assign({ targeting: [], mechanics: {}, areas: [], playerSees: '', focus: '', reuse: [], exclusiveGroup: null, openQuestions: [], notes: '' }, b);
  delete o.gameStatus; delete o.tierNote;
  return Object.assign(o, { id: j.id, name: j.name, class: j.class, status: b.gameStatus || '', workStatus: m.status || '', owner: m.owner || '', branch: m.branch || '',
    vfxStatus: m.vfxStatus || 'none', tier: m.tier ? { proposal: m.tier, note: b.tierNote || '提案' } : null, folder });
}
async function listDir(url) {   // python -m http.server style directory listing -> sub-folder / file names
  const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(url + ' ' + r.status);
  const html = await r.text(); const out = [];
  html.replace(/href="([^"?#]+)"/g, (_, h) => { if (/^(\.|\/|https?:)/.test(h)) return; out.push(decodeURIComponent(h)); }); return out;
}
async function discoverHttp(haveIndex) {
  if (!SKILLS.classes.length) { try { const f = await (await fetch(VFX_ROOT + 'core/faction.json', { cache: 'no-store' })).json(); Object.assign(SKILLS, f); } catch (e) { } }
  const found = []; let stale = [];
  for (const root of ['skills', 'samples']) {
    let names; try { names = await listDir(VFX_ROOT + root + '/'); } catch (e) { if (!haveIndex) throw e; return; }
    for (const n of names.filter(n => n.endsWith('/') && !n.startsWith('_'))) {
      const folder = root + '/' + n.slice(0, -1);
      try {
        const [j, files] = await Promise.all([fetch(VFX_ROOT + encodeURI(folder) + '/skill.json', { cache: 'no-store' }).then(r => r.json()), listDir(VFX_ROOT + encodeURI(folder) + '/')]);
        found.push({ j, folder, hasFx: files.includes(j.id + '.js') });
      } catch (e) { notice(`${folder}/skill.json 读不到或不是合法 JSON：${e.message || e}`); }
    }
  }
  for (const { j, folder, hasFx } of found) {
    const sample = j.kind === 'sample';
    if (!sample) { const fl = flattenSkill(j, folder); const i = SKILLS.skills.findIndex(s => s.id === j.id);
      if (i < 0) { SKILLS.skills.push(fl); stale.push(j.id + ' 新文件夹'); }
      else { const o = SKILLS.skills[i]; if (o.folder !== fl.folder || o.workStatus !== fl.workStatus || o.owner !== fl.owner || o.vfxStatus !== fl.vfxStatus) stale.push(j.id); SKILLS.skills[i] = fl; } }
    const mi = manifest.findIndex(m => m.id === j.id);
    if (hasFx && mi < 0) { manifest.push({ id: j.id, name: j.name, file: folder + '/' + j.id + '.js', category: j.category || j.class || '', folder }); stale.push(j.id + ' 新特效文件'); }
    if (!hasFx && mi >= 0) { manifest.splice(mi, 1); stale.push(j.id + ' 特效文件已删'); }
  }
  SKILLS.skills.sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (haveIndex && stale.length) notice(`skills/_index.js 已过期（${[...new Set(stale)].slice(0, 6).join('、')}${stale.length > 6 ? '…' : ''}）：http 模式已按文件夹实时读取。双击打开（file://）前请运行 python tools/build_index.py`);
}
function boot() {
  const http = /^https?:$/.test(location.protocol);
  const haveIndex = manifest.length > 0 || SKILLS.skills.length > 0;
  if (!http) { bootMain(); return; }
  if (!haveIndex) notice('没有找到 skills/_index.js（生成文件，不进 git）：http 模式下直接扫描 skills/ 和 samples/ 文件夹。file:// 打开前请运行 python tools/build_index.py');
  discoverHttp(haveIndex).catch(e => { if (!haveIndex) reportError('扫描 skills/ 失败：' + (e.message || e)); }).finally(bootMain);
}
// ---------------------------------------------------------------- ?selftest=all|id,id  (used by tools/check.py --browser)
async function runSelftest(spec) {
  const ids = (!spec || spec === '1' || spec === 'all') ? SKILLS.skills.map(s => s.id).concat(manifest.filter(m => !skillById(m.id)).map(m => m.id)) : spec.split(',');
  const res = []; paused = true;
  for (const id of ids) {
    let ok = false; const errs = [];
    try { ok = await new Promise(r => selectEffect(id, r)); } catch (e) { errs.push(String(e.stack || e)); }
    let over = [], peak = 0, emN = 0;
    try { if (ok && def) { const T = totalTime(); for (const f of [0.3, 0.6, 0.97]) { seek(T * f); renderFrame(); }
        const r = budgetReport(); over = r ? r.over.map(x => x[0].split(' ')[0] + '=' + (+x[1]).toFixed(2) + '>' + x[2]) : ['未知 tier ' + def.tier];
        peak = Math.round(r ? r.rows[1][1] : 0); emN = def.emitters.filter(e => e.enabled && e.role !== 'area').length; } } catch (e) { errs.push(String(e.stack || e)); }
    res.push({ id, ok, hasFile: !!manifest.find(m => m.id === id), placeholder: !!(def && def.placeholder), tier: def && def.tier, emitters: emN, peakParticles: peak, over, errors: errs.concat(window.__vfxErrors) });
  }
  const pre = document.createElement('pre'); pre.id = 'selftestResult'; pre.textContent = JSON.stringify({ notices: window.__vfxNotices, results: res }); document.body.appendChild(pre);
  window.__selftest = res; document.title = 'SELFTEST_DONE';
}
if (new URLSearchParams(location.search).has('clean')) { const st = document.createElement('style'); st.textContent = '#left,#toolbar,.lil-gui,#hud,#scrub,#err,#notice,#card,#title,#budget{display:none!important}'; document.head.appendChild(st); }
if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);""")
open(p,'w').write(s); print('patch4 ok')
