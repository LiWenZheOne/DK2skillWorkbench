#!/usr/bin/env python3
"""core/src/build_core.py — 重新生成 core/index.html（预览器，内联 three.js + lil-gui + runtime）和 core/shared.js。

只有 core 负责人运行（技能负责人不需要）。只用 Python 3 标准库；生成 shared.js 需要 node（没有 node 就跳过，保留现有 shared.js）。
步骤：app.js（基础预览器）→ patch1..4.py 依次打补丁 → runtime.js（中间文件，不进 git）→ 套 template.html → core/index.html
用法：python core/src/build_core.py
"""
import os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
CORE = os.path.dirname(HERE)

def main():
    os.chdir(HERE)
    shutil.copyfile('app.js', 'runtime.js')
    for p in ['patch1.py', 'patch2.py', 'patch3.py', 'patch4.py']:
        subprocess.run([sys.executable, p], check=True)
    node = shutil.which('node')
    if node:
        subprocess.run([node, 'gen_shared.mjs'], check=True)
    else:
        print('! 没有 node：跳过 shared.js（保留现有 core/shared.js）')
    rd = lambda f: open(f, encoding='utf-8').read()
    safe = lambda s: s.replace('</script', '<\\/script').replace('</SCRIPT', '<\\/SCRIPT')
    html = rd('template.html')
    for mark, f in [('/*__THREE__*/', 'vendor/three.min.js'), ('/*__LILGUI__*/', 'vendor/lil-gui.umd.min.js'), ('/*__APP__*/', 'runtime.js')]:
        assert mark in html, mark
        html = html.replace(mark, safe(rd(f)), 1)
    with open(os.path.join(CORE, 'index.html'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(html)
    print('wrote core/index.html', len(html), 'chars')

if __name__ == '__main__':
    main()
