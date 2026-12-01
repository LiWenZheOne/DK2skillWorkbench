#!/usr/bin/env python3
"""tools/check.py — 技能库自检（只用 Python 3 标准库；--browser 需要本机 Chrome / Edge）。

  python tools/check.py                    全部技能：文件夹结构、skill.json meta、id 唯一、特效文件、文档图片链接、STATUS.md 一致性
  python tools/check.py 220203             只严格检查这个技能（其他技能只报错误不报提示）
  python tools/check.py --browser [ids]    另外用 headless Chrome 真实加载（file://），报告 JS 错误和等级预算超标
  python tools/check.py --scope [--base main]   改动范围检查：在 skill/<id> 分支上，只允许改 skills/<id>_*/ 和 STATUS.md
  python tools/check.py --staged           pre-commit 用：只检查暂存区涉及的技能 + 范围检查
退出码：0 = 通过（可能有 ! 提示），1 = 有 ✗ 错误。
"""
import json, os, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vfxlib import *

ERR, WARN = [], []
def err(m): ERR.append(m)
def warn(m): WARN.append(m)

def effect_json(path):
    s = open(path, encoding='utf-8').read()
    a = s.find('VFX.register(')
    if a < 0:
        raise ValueError('里面没有 VFX.register(')
    b = s.rfind(');')
    return json.loads(s[a + len('VFX.register('):b])

IMG_RE = re.compile(r'!\[[^\]]*\]\(([^)\s]+)\)|`(img/[^`]+\.png)`')

def check_item(it, tiers, strict):
    f = it['folder']; j = it['json']
    if it['error']:
        err(f'{f}: {it["error"]}'); return
    sample = j.get('kind') == 'sample'
    for k in ['id', 'name', 'meta'] + ([] if sample else ['class', 'brief']):
        if k not in j:
            err(f'{f}/skill.json 缺少字段 "{k}"')
    if 'id' not in j:
        return
    sid = j['id']
    if not sample:
        m = FOLDER_RE.match(it['name'])
        if not m:
            err(f'{f}: 文件夹名必须是 <6位id>_<名称>')
        else:
            if m.group(1) != sid: err(f'{f}: 文件夹 id {m.group(1)} ≠ skill.json id {sid}')
            if m.group(2) != j.get('name'): err(f'{f}: 文件夹名称「{m.group(2)}」≠ skill.json name「{j.get("name")}」')
    elif it['name'] != sid:
        err(f'{f}: 样例文件夹名必须等于 id')
    meta = j.get('meta') or {}
    for k in ['status', 'owner', 'branch', 'tier', 'vfxStatus']:
        if k not in meta:
            err(f'{f}/skill.json meta 缺少 "{k}"')
    st = meta.get('status')
    if st not in WORK_STATUS: err(f'{f}: meta.status「{st}」不在 {WORK_STATUS}')
    if meta.get('vfxStatus') not in VFX_STATUS: err(f'{f}: meta.vfxStatus「{meta.get("vfxStatus")}」不在 {VFX_STATUS}')
    if meta.get('tier') is not None and meta.get('tier') not in tiers: err(f'{f}: meta.tier「{meta.get("tier")}」不在 core/shared.js 的 tiers {tiers}')
    if st in NEEDS_OWNER and not meta.get('tier'): err(f'{f}: 状态「{st}」必须填 meta.tier（normal / advanced / ultimate）')
    if st in NEEDS_OWNER and not str(meta.get('owner') or '').strip(): err(f'{f}: 状态「{st}」必须填 meta.owner')
    if st in ('进行中', '待评审', '需修改') and not meta.get('branch'): (err if strict else warn)(f'{f}: 状态「{st}」请填 meta.branch（skill/{sid}）')
    for need in ['README.md']:
        if not os.path.isfile(os.path.join(it['dir'], need)): err(f'{f}: 缺少 {need}')
    if not os.path.isdir(os.path.join(it['dir'], 'img')): err(f'{f}: 缺少 img/ 文件夹')
    # effect file
    fx = os.path.join(it['dir'], sid + '.js')
    if os.path.isfile(fx):
        try:
            d = effect_json(fx)
            if d.get('id') != sid: err(f'{f}/{sid}.js: VFX.register 的 id「{d.get("id")}」≠ {sid}')
            if d.get('tier') and meta.get('tier') and d['tier'] != meta['tier']: (err if strict else warn)(f'{f}/{sid}.js: tier「{d["tier"]}」≠ meta.tier「{meta["tier"]}」')
            if not sample and d.get('skill') not in (None, sid): err(f'{f}/{sid}.js: "skill" 字段应为 {sid}')
        except Exception as e:
            err(f'{f}/{sid}.js 解析失败：{e}')
    elif st in NEEDS_FX:
        err(f'{f}: 状态「{st}」但没有特效文件 {sid}.js')
    others = [n for n in os.listdir(it['dir']) if n.endswith('.js') and n != sid + '.js']
    for n in others:
        warn(f'{f}/{n}: 技能文件夹里只认 {sid}.js（预览器不会加载 {n}）')
    # doc
    rd = os.path.join(it['dir'], 'README.md')
    if os.path.isfile(rd):
        t = open(rd, encoding='utf-8').read()
        for a, b in IMG_RE.findall(t):
            p = (a or b).split('#')[0]
            if p.startswith(('http:', 'https:')) or '*' in p: continue
            if not os.path.isfile(os.path.normpath(os.path.join(it['dir'], p))):
                err(f'{f}/README.md 引用的图片不存在：{p}')
        if st in NEEDS_FX:
            if not re.search(r'img/[^)\s`]*storyboard[^)\s`]*\.png', t): err(f'{f}/README.md: 待评审/已通过需要分镜总图（img/{sid}_storyboard.png，用 tools/storyboard.py 拍）')
            if re.search(r'^\| 1 \| 施放 \| \| \|', t, re.M) or re.search(r'^\| 0\.00 s \|( \|)+\s*$', t, re.M): err(f'{f}/README.md: 分镜表 / 动效时间轴还是空模板')

def scope_check(base, files):
    br = subprocess.run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    m = re.match(r'^skill/(\w+)', br)
    if not m:
        return br, None
    sid = m.group(1)
    hit = [it for it in scan() if it['json'] and it['json'].get('id') == sid]
    own = hit[0]['folder'] + '/' if hit else None
    if not own:
        prefix = 'skills/%s_' % sid
    for p in files:
        p = p.strip().strip('"')
        if not p: continue
        if p == 'STATUS.md': continue
        if own and p.startswith(own): continue
        if not own and p.startswith(prefix): continue
        err(f'范围：分支 {br} 只能改 {own or prefix + "*/"} 和 STATUS.md，但改了 {p}（core / 别人的技能改动请走 core/CHANGE_REQUESTS.md）')
    return br, sid

def git_lines(args):
    r = subprocess.run(['git', '-c', 'core.quotepath=false'] + args, cwd=ROOT, capture_output=True)
    return r.stdout.decode('utf-8', 'replace').splitlines() if r.returncode == 0 else []

def browser(ids):
    with open(rel('skills', '_index.js'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(build_index_text())
    q = 'selftest=' + (','.join(ids) if ids else 'all')
    try:
        out, _ = chrome(['--window-size=1280,720', '--virtual-time-budget=600000', '--run-all-compositor-stages-before-draw', '--dump-dom', page_url(q)], timeout=900)
    except Exception as e:
        warn(f'浏览器测试跳过：{e}'); return
    m = re.search(r'<pre id="selftestResult">(.*?)</pre>', out, re.S)
    if not m:
        err('浏览器测试：页面没有输出结果（预览器启动失败？用浏览器打开 core/index.html 看左下角报错）'); return
    import html as H
    data = json.loads(H.unescape(m.group(1)))
    for n in data.get('notices', []): warn('预览器提示：' + n)
    bad = 0
    for r in data['results']:
        tag = '特效' if r['hasFile'] else '占位'
        line = f"  {r['id']:<18} {tag} tier={r['tier']:<9} 发射器={r['emitters']:<3} 粒子峰值={r['peakParticles']:<4}"
        if r['errors'] or not r['ok']:
            bad += 1; err(f"浏览器：{r['id']} 加载出错：{' | '.join(r['errors'])[:400] or '加载失败'}"); line += ' ✗ 错误'
        elif r['over']:
            bad += 1; err(f"浏览器：{r['id']} 超出 {r['tier']} 预算：{', '.join(r['over'])}"); line += ' ✗ 超预算'
        else:
            line += ' ✓'
        print(line)
    print(f"浏览器测试：{len(data['results'])} 个，{bad} 个有问题")

def main(argv):
    ids = [a for a in argv if not a.startswith('--') and re.match(r'^[\w]+$', a)]
    base = 'main'
    if '--base' in argv: base = argv[argv.index('--base') + 1]; ids = [i for i in ids if i != base]
    items = scan(); tiers = shared_tiers()
    staged = '--staged' in argv
    if staged:
        files = git_lines(['diff', '--cached', '--name-only'])
        ids = sorted({re.match(r'^(?:skills|samples)/(\d{6}|[\w]+?)(?:_[^/]*)?/', p).group(1) for p in files if re.match(r'^(?:skills|samples)/[^/]+/', p)})
    # 1. ids unique
    seen = {}
    for it in items:
        if it['json'] and 'id' in it['json']:
            seen.setdefault(it['json']['id'], []).append(it['folder'])
    for k, v in seen.items():
        if len(v) > 1: err(f'id {k} 重复：{", ".join(v)}')
    # 2. per folder
    for it in items:
        sid = (it['json'] or {}).get('id')
        if ids and sid not in ids:   # 其他技能：只保留错误，不显示提示
            w = len(WARN); check_item(it, tiers, False); del WARN[w:]
            continue
        check_item(it, tiers, bool(ids))
    # 3. STATUS.md
    from build_index import status_diff
    for w in status_diff([it['json'] for it in items if it['json'] and it['json'].get('kind') != 'sample' and 'id' in it['json']]):
        if not ids or any(w.startswith(i) or (' ' + i + ' ') in w for i in ids): (err if ids else warn)(w)
    # 4. generated index fresh?
    p = rel('skills', '_index.js')
    if not os.path.isfile(p) or open(p, encoding='utf-8').read() != build_index_text(items):
        warn('skills/_index.js 不存在或过期：运行 python tools/build_index.py（file:// 预览依赖它）')
    # 5. scope (git)
    if '--scope' in argv or staged:
        files = git_lines(['diff', '--cached', '--name-only']) if staged else \
            sorted(set(git_lines(['diff', '--name-only', base + '...HEAD']) + [l[3:] for l in git_lines(['status', '--porcelain', '-uall'])]))
        br, sid = scope_check(base, files)
        if sid is None: print(f'(范围检查：当前分支 {br} 不是 skill/<id>，跳过)')
    # 6. browser
    if '--browser' in argv:
        browser(ids)
    for w in WARN: print('!', w)
    for e in ERR: print('✗', e)
    print(f"检查完成：{len(items)} 个文件夹，{len(ERR)} 个错误，{len(WARN)} 个提示" + ('' if ERR else '  ✓'))
    return 1 if ERR else 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
