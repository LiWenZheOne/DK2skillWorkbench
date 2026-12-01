#!/usr/bin/env python3
"""tools/install_hooks.py — 启用仓库自带的 git hooks（.githooks/）：
   pre-commit   → python tools/check.py --staged（结构 / meta / 越界检查，不开浏览器）
   post-merge / post-checkout → python tools/build_index.py --quiet（自动重建 skills/_index.js）
每个 clone / worktree 运行一次即可：python tools/install_hooks.py"""
import os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
subprocess.run(['git', 'config', 'core.hooksPath', '.githooks'], cwd=ROOT, check=True)
subprocess.run(['git', 'config', 'core.quotepath', 'false'], cwd=ROOT, check=True)
if os.name != 'nt':
    for n in os.listdir(os.path.join(ROOT, '.githooks')):
        p = os.path.join(ROOT, '.githooks', n); os.chmod(p, 0o755)
print('已启用 .githooks（core.hooksPath=.githooks），core.quotepath=false')
