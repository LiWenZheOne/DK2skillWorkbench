"""tools/vfxlib.py — 工具脚本共用的小函数（只用 Python 3 标准库）。core 维护。"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL_DIRS = ['skills', 'samples']
FOLDER_RE = re.compile(r'^(\d{6})_(.+)$')
WORK_STATUS = ['待领取', '进行中', '待评审', '需修改', '已通过', '暂停', '无需特效', '样例']
VFX_STATUS = ['none', 'framework', 'draft', 'reviewed', 'approved', 'reference']
NEEDS_FX = {'待评审', '已通过'}          # 这些状态必须已有 <id>.js
NEEDS_OWNER = {'进行中', '待评审', '需修改', '已通过', '暂停'}

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

def rel(*p):
    return os.path.join(ROOT, *p)

def read_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)

def scan():
    """-> list of dict(root, folder (相对仓库根, 用 /), dir (绝对路径), json 或 None, error)"""
    out = []
    for root in SKILL_DIRS:
        base = rel(root)
        if not os.path.isdir(base):
            continue
        for n in sorted(os.listdir(base)):
            d = os.path.join(base, n)
            if n.startswith(('_', '.')) or not os.path.isdir(d):
                continue
            item = {'root': root, 'name': n, 'folder': root + '/' + n, 'dir': d, 'json': None, 'error': None}
            p = os.path.join(d, 'skill.json')
            if os.path.isfile(p):
                try:
                    item['json'] = read_json(p)
                except Exception as e:
                    item['error'] = 'skill.json 不是合法 JSON：%s' % e
            else:
                item['error'] = '缺少 skill.json'
            out.append(item)
    return out

def flatten(j, folder):
    """skill.json -> 预览器注册表条目。与 core/src/patch4.py 里的 flattenSkill() 保持一致。"""
    b = dict(j.get('brief') or {}); m = j.get('meta') or {}
    o = {'targeting': [], 'mechanics': {}, 'areas': [], 'playerSees': '', 'focus': '', 'reuse': [], 'exclusiveGroup': None, 'openQuestions': [], 'notes': ''}
    o.update(b); o.pop('gameStatus', None); o.pop('tierNote', None)
    o.update({'id': j['id'], 'name': j['name'], 'class': j.get('class'), 'status': b.get('gameStatus', ''), 'workStatus': m.get('status', ''),
              'owner': m.get('owner', ''), 'branch': m.get('branch', ''), 'vfxStatus': m.get('vfxStatus', 'none'),
              'tier': {'proposal': m['tier'], 'note': b.get('tierNote') or '提案'} if m.get('tier') else None, 'folder': folder})
    return o

def build_index_text(items=None):
    items = items if items is not None else scan()
    fac = read_json(rel('core', 'faction.json'))
    skills, manifest = [], []
    for it in items:
        j = it['json']
        if not j or 'id' not in j:
            continue
        if j.get('kind') != 'sample':
            skills.append(flatten(j, it['folder']))
        if os.path.isfile(os.path.join(it['dir'], j['id'] + '.js')):
            manifest.append({'id': j['id'], 'name': j.get('name', j['id']), 'file': it['folder'] + '/' + j['id'] + '.js',
                             'category': j.get('category') or j.get('class') or '', 'folder': it['folder']})
    skills.sort(key=lambda s: str(s['id']))
    reg = dict(fac); reg['skills'] = skills
    dump = lambda x: json.dumps(x, ensure_ascii=False, indent=1)
    return ('// skills/_index.js — 生成文件（tools/build_index.py），不要手改，也不进 git。\n'
            '// 来源：core/faction.json + skills/*/skill.json + samples/*/skill.json；有 <id>.js 的进 manifest。\n'
            '// 合并 / 切分支 / 改了任何 skill.json 后重新运行：python tools/build_index.py\n'
            'VFX.registerSkills(' + dump(reg) + ');\n'
            'VFX.manifest(' + dump(manifest) + ');\n')

# ---------------- STATUS.md
STATUS_COLS = ['id', '名称', '职业', '负责人', '状态', '分支', '备注']
ROW_RE = re.compile(r'^\|\s*([0-9A-Za-z_]+)\s*\|')

def parse_status(path=None):
    path = path or rel('STATUS.md'); rows = {}
    if not os.path.isfile(path):
        return rows
    with open(path, encoding='utf-8') as f:
        for i, line in enumerate(f, 1):
            m = ROW_RE.match(line)
            if not m or m.group(1) == 'id':
                continue
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            cells += [''] * (len(STATUS_COLS) - len(cells))
            rows.setdefault(m.group(1), []).append(dict(zip(STATUS_COLS, cells), line=i))
    return rows

def status_row(j):
    m = j.get('meta') or {}
    cell = lambda s: str(s or '').replace('|', '／').replace('\n', ' ')
    return '| %s | %s | %s | %s | %s | %s | %s |' % (j['id'], cell(j.get('name')), cell(j.get('class')), cell(m.get('owner')) or '—',
                                                   cell(m.get('status')), cell(m.get('branch')) or '—', cell(m.get('note')))

def shared_tiers():
    try:
        s = open(rel('core', 'shared.js'), encoding='utf-8').read()
        a = s.index('VFX.registerShared(') + len('VFX.registerShared('); b = s.rindex(');')
        return list(json.loads(s[a:b]).get('tiers', {}).keys())
    except Exception:
        return ['normal', 'advanced', 'ultimate']

# ---------------- headless Chrome（可选：tools/check.py --browser、tools/storyboard.py）
import shutil, subprocess, pathlib

def find_chrome():
    c = os.environ.get('CHROME')
    if c and os.path.exists(c):
        return c
    for n in ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome', 'msedge']:
        p = shutil.which(n)
        if p:
            return p
    for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
              os.path.expandvars(r'%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe'),
              r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
              '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']:
        if os.path.exists(p):
            return p
    return None

def page_url(query=''):
    return pathlib.Path(rel('core', 'index.html')).as_uri() + (('?' + query) if query else '')

def chrome(args, timeout=300):
    exe = find_chrome()
    if not exe:
        raise RuntimeError('找不到 Chrome / Edge（可以设置环境变量 CHROME=浏览器路径）')
    base = [exe, '--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--mute-audio',
            '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files']
    if os.name != 'nt':
        base.append('--no-sandbox')
    r = subprocess.run(base + args, capture_output=True, timeout=timeout)
    return r.stdout.decode('utf-8', 'replace'), r.stderr.decode('utf-8', 'replace')
