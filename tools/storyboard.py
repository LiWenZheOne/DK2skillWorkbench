#!/usr/bin/env python3
"""tools/storyboard.py — 用 headless Chrome 给自己的技能拍分镜（只用 Python 标准库 + 本机 Chrome/Edge）。

  python tools/storyboard.py 220001 --times 0.35,0.75,1.2,1.6,1.87,2.15 --caps "施放|升腾|牵引|加速|坍缩|回蓝"
  可选：--cols 3  --size 960x540（单帧分辨率）  --name storyboard  --prefix f

输出（都在你自己的技能文件夹里）：
  skills/<id>_<名称>/img/<id>_f1.png …   单帧（文档分镜表里引用）
  skills/<id>_<名称>/img/<id>_storyboard.png   拼好的分镜总图
"""
import argparse, html, os, sys, tempfile, pathlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vfxlib import *

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('id'); ap.add_argument('--times', required=True); ap.add_argument('--caps', default='')
    ap.add_argument('--cols', type=int, default=3); ap.add_argument('--size', default='960x540'); ap.add_argument('--name', default='storyboard')
    ap.add_argument('--prefix', default='f', help='单帧文件名前缀：<id>_<prefix><n>.png'); ap.add_argument('--title', default='')
    a = ap.parse_args()
    it = next((x for x in scan() if x['json'] and x['json'].get('id') == a.id), None)
    if not it:
        sys.exit('找不到技能 %s 的文件夹' % a.id)
    W, H = map(int, a.size.lower().split('x'))
    times = [float(t) for t in a.times.split(',')]; caps = a.caps.split('|') if a.caps else []
    img = os.path.join(it['dir'], 'img'); os.makedirs(img, exist_ok=True)
    files = []
    for i, t in enumerate(times, 1):
        f = os.path.join(img, '%s_%s%d.png' % (a.id, a.prefix, i))
        chrome(['--window-size=%d,%d' % (W, H), '--virtual-time-budget=20000', '--screenshot=' + f, page_url('fx=%s&clean=1&nogui=1&pause=1&t=%s' % (a.id, t))])
        if not os.path.isfile(f):
            sys.exit('截图失败：' + f)
        files.append(f); print('frame', t, '->', os.path.relpath(f, ROOT))
    cols = min(a.cols, len(files)); rows = (len(files) + cols - 1) // cols
    fw = W // 2; fh = H // 2; capH = 26; pad = 6; head = 34
    title = a.title or '%s %s · 分镜（预览器实拍，俯视镜头，真实比例）' % (a.id, it['json'].get('name', ''))
    cells = ''.join('<div><div class="c">%s</div><img src="%s"></div>' % (html.escape('%.2f s  %s' % (t, caps[i] if i < len(caps) else '')), pathlib.Path(f).as_uri())
                    for i, (t, f) in enumerate(zip(times, files)))
    page = ('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#0e0d0c;color:#eee;font:15px sans-serif}'
            '.h{height:%dpx;line-height:%dpx;padding-left:8px;color:#e6c88c}.g{display:grid;grid-template-columns:repeat(%d,%dpx);gap:%dpx;padding:0 %dpx}'
            '.c{height:%dpx;line-height:%dpx;padding-left:4px}img{width:%dpx;height:%dpx;display:block}</style><div class="h">%s</div><div class="g">%s</div>'
            % (head, head, cols, fw, pad, pad, capH, capH, fw, fh, html.escape(title), cells))
    with tempfile.NamedTemporaryFile('w', suffix='.html', delete=False, encoding='utf-8') as tf:
        tf.write(page); tmp = tf.name
    out = os.path.join(img, '%s_%s.png' % (a.id, a.name))
    chrome(['--window-size=%d,%d' % (cols * (fw + pad) + pad, head + rows * (fh + capH + pad) + pad), '--virtual-time-budget=5000', '--screenshot=' + out, pathlib.Path(tmp).as_uri()])
    os.unlink(tmp); print('storyboard ->', os.path.relpath(out, ROOT))

if __name__ == '__main__':
    main()
