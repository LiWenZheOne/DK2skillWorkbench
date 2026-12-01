#!/usr/bin/env python3
"""tools/build_index.py — 扫描 skills/*/ 和 samples/*/，生成 skills/_index.js（预览器的技能清单）。

  python tools/build_index.py                 生成 skills/_index.js，并提示 STATUS.md 和 skill.json meta 不一致的地方
  python tools/build_index.py --sync-status   另外按各技能 skill.json 的 meta 重写 STATUS.md 的表格行（解决 STATUS.md 合并冲突用）
  python tools/build_index.py --quiet         只在出错时输出（git hook 用）

skills/_index.js 是生成文件：不要手改，不进 git（.gitignore）。合并、切分支、改 skill.json、新增 <id>.js 后都重新运行一次。
用 http 打开预览器（python -m http.server）时，即使没有或过期，预览器也会直接扫描文件夹。
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vfxlib import *

def main(argv):
    quiet = '--quiet' in argv
    items = scan()
    errs = [f"{it['folder']}: {it['error']}" for it in items if it['error']]
    text = build_index_text(items)
    out = rel('skills', '_index.js')
    old = open(out, encoding='utf-8').read() if os.path.isfile(out) else None
    if old != text:
        with open(out, 'w', encoding='utf-8', newline='\n') as f:
            f.write(text)
    n_sk = sum(1 for it in items if it['json'] and it['json'].get('kind') != 'sample')
    n_fx = sum(1 for it in items if it['json'] and os.path.isfile(os.path.join(it['dir'], it['json'].get('id', '?') + '.js')))
    if not quiet:
        print(f"skills/_index.js {'已更新' if old != text else '无变化'}：{n_sk} 个技能，{n_fx} 个有特效文件（含样例）")
    for e in errs:
        print('✗', e)
    skills = [it['json'] for it in items if it['json'] and it['json'].get('kind') != 'sample']
    if '--sync-status' in argv:
        sync_status(skills); print('STATUS.md 已按 skill.json meta 重写')
    warns = status_diff(skills)
    for w in warns:
        print('!', w)
    return 1 if errs else 0

def status_diff(skills):
    rows = parse_status(); w = []
    for j in skills:
        r = rows.get(j['id']); m = j.get('meta') or {}
        if not r:
            w.append(f"STATUS.md 缺少 {j['id']} 这一行（python tools/build_index.py --sync-status 可补上）"); continue
        if len(r) > 1:
            w.append(f"STATUS.md 里 {j['id']} 出现 {len(r)} 次（第 {', '.join(str(x['line']) for x in r)} 行）"); continue
        r = r[0]
        for col, key in [('负责人', 'owner'), ('状态', 'status'), ('分支', 'branch')]:
            a = (r[col] if r[col] not in ('—', '-') else ''); b = str(m.get(key) or '')
            if a != b:
                w.append(f"{j['id']} {col}：STATUS.md「{a or '—'}」≠ skill.json meta.{key}「{b or '—'}」")
    ids = {j['id'] for j in skills}
    for k in rows:
        if k not in ids:
            w.append(f"STATUS.md 第 {rows[k][0]['line']} 行的 {k} 没有对应文件夹")
    return w

def sync_status(skills):
    p = rel('STATUS.md'); lines = open(p, encoding='utf-8').read().split('\n') if os.path.isfile(p) else []
    head = []
    for line in lines:
        if ROW_RE.match(line) and not line.startswith('| id '):
            break
        head.append(line)
    if not any(l.startswith('| id ') for l in head):
        head += ['| ' + ' | '.join(STATUS_COLS) + ' |', '|' + '---|' * len(STATUS_COLS)]
    while head and head[-1] == '':
        head.pop()
    body = [status_row(j) for j in sorted(skills, key=lambda j: j['id'])]
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(head + body) + '\n')

if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
