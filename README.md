# DK2 · 《炼狱 Online》魔灵技能特效库（VFX Previewer）

浏览器里预览技能特效（three.js），导出结构化 JSON + GLSL，交给 AI 转成 Unity URP 粒子和 shader。
**多个 AI / 多个人并行做技能**：每个技能一个文件夹，各做各的，只在 `STATUS.md` 里改自己那一行。

- 协作规则（所有 AI 必读）：[AGENTS.md](AGENTS.md)
- 技能状态板：[STATUS.md](STATUS.md)
- 预览器用法 / 转 Unity 提示词：[core/docs/预览器使用说明.md](core/docs/预览器使用说明.md)
- 视觉规范：[core/docs/魔灵视觉规范.md](core/docs/魔灵视觉规范.md) · 共享资源：[core/docs/共享资源库.md](core/docs/共享资源库.md)

## 打开预览器
1. 第一次（以及每次 `git pull` / 合并 / 切分支之后）：`python tools/build_index.py`（Windows 可双击 `tools\build_index.bat`）。它生成 `skills/_index.js`（生成文件，不进 git）。
2. 双击 `index.html`（Chrome / Edge），会跳到 `core/index.html`。不用联网，也不用起服务器。
   - 或者用 http：`python -m http.server 8765`（Windows：双击 `tools\serve.bat`），打开 http://127.0.0.1:8765 。http 模式下即使没生成 `_index.js`，预览器也会直接扫描文件夹（左下角会提示）。
3. 网址可以带 `?fx=220203` 直接打开某个技能。

## 目录
```
DK2/
├─ index.html          入口（跳转到 core/index.html）
├─ STATUS.md           技能状态板（唯一的共享可写文件：每人只改自己那一行）
├─ AGENTS.md           协作规则 + 派活提示词模板（中文）
├─ CONTRIBUTING.md     git 流程 / 提交格式 / core 变更流程（简版）
├─ core/               共享核心（只有 core 负责人改）
│  ├─ index.html       预览器（生成文件：three.js、lil-gui、runtime 已内嵌）
│  ├─ shared.js        共享 shader / 等级预算 tiers / 材质 / 贴图 / 发射器预设（生成文件）
│  ├─ faction.json     阵营、职业分组、通用待确认、首批建议
│  ├─ CHANGE_REQUESTS.md  对 core 的修改申请
│  ├─ docs/            视觉规范、共享资源库、预览器使用说明
│  ├─ templates/       新技能文档模板、skill.json 说明、派活提示词
│  └─ src/             预览器和共享库的源码 + build_core.py（vendor/ 里是 three.js r149、lil-gui 0.19）
├─ skills/             每个技能一个文件夹（40 个）
│  ├─ _index.js        生成文件（tools/build_index.py），不进 git
│  └─ 220001_灵魂吸收/  skill.json（brief 数据 + meta 状态）· 220001.js（特效）· README.md（设计文档）· img/ · src/（可选）
├─ samples/            参考样例（fireball、fireball_ultimate），core 维护
└─ tools/              build_index.py · check.py · storyboard.py · install_hooks.py（只用 Python 3 标准库）
```

## 常用命令
| 命令 | 作用 |
|---|---|
| `python tools/build_index.py` | 扫描 skills/ samples/ → 生成 `skills/_index.js`；提示 STATUS.md 与 meta 不一致 |
| `python tools/build_index.py --sync-status` | 按各技能 meta 重写 STATUS.md 表格（解决合并冲突） |
| `python tools/check.py [id]` | 结构 / meta / 文档图片 / STATUS 一致性检查 |
| `python tools/check.py <id> --browser` | 另外用 headless Chrome 真实加载，报 JS 错误和预算超标 |
| `python tools/check.py --scope` | 在 `skill/<id>` 分支上检查有没有改到自己文件夹以外的文件 |
| `python tools/storyboard.py <id> --times 0.3,0.8,1.5 --caps "施放|飞行|命中"` | 拍分镜单帧 + 总图到自己的 img/ |
| `python tools/install_hooks.py` | 启用 git hooks（提交前自检、合并后自动重建索引） |

## 已完成的技能
| ID | 名称 | 状态 | 文件夹 |
|---|---|---|---|
| 220001 | 灵魂吸收 | ✅ 已通过（2026-12-01） | [skills/220001_灵魂吸收](skills/220001_灵魂吸收/README.md) |
