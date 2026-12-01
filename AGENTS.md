# AGENTS.md — 多 AI 协作做技能特效（所有 AI / 协作者必读）

项目：《炼狱 Online》（Unity + ET）魔灵阵营 40 个技能的特效。浏览器预览器（three.js）做出效果，导出 JSON + GLSL，再转 Unity URP。
**一个技能 = 一个文件夹 = 一个负责人 = 一个分支。** 大家互不干扰，最后只在 `STATUS.md` 改自己那一行。

---

## 1. 你能改什么（最重要）
| 路径 | 谁能改 |
|---|---|
| `skills/<你的id>_<名称>/**` | ✅ 你（只有你） |
| `STATUS.md` 里**你那一行** | ✅ 你（只改那一行，别动表头和别人的行） |
| `skills/` 下别人的文件夹 | ❌ |
| `core/**`、`samples/**`、`tools/**`、根目录其它文件 | ❌ 只有 core 负责人。需要改 → 写申请（§7） |
| `skills/_index.js` | ❌ 生成文件，运行 `python tools/build_index.py` 自动生成，不进 git |

`python tools/check.py --scope` 会检查你的分支有没有越界。

## 2. 领取技能
1. 用户会指定你做哪个技能（例如 `220203 地狱火海`）。先看 `STATUS.md`：状态必须是「待领取」或已经写着你的名字。
2. 建分支（见 §3），然后改两处，写成一个提交 `[220203] claim: 领取`：
   - `skills/220203_地狱火海/skill.json` → `meta`：`"owner": "你的名字"`、`"status": "进行中"`、`"branch": "skill/220203"`
   - `STATUS.md` 里 220203 那一行：负责人 / 状态 / 分支 填成一样的
3. 负责人名字用固定的短名，例如 `Claude-A`、`Cursor-2`、`GPT-1`、`GrokBot`、真人名字，全程不变。

## 3. 分支、工作目录、提交
- 分支名：`skill/<id>`，从最新的 `main` 拉：`git switch main && git pull && git switch -c skill/220203`
- **同一台电脑上多个 AI 同时做**：每个 AI 用自己的工作目录，别共用一个文件夹：
  `git worktree add ../DK2-220203 -b skill/220203 main`，然后在 `../DK2-220203` 里工作。
- 提交信息：`[<id>] <类型>: <中文说明>`，类型 = `claim` / `feat` / `fix` / `doc` / `img` / `status` / `review`。
  例：`[220203] feat: 地狱火海 低位火舌 + 焦地`、`[220203] status: 提交评审`。core 的提交用 `[core] ...`。
- 只 `git add` 自己文件夹和 STATUS.md。不要提交 `skills/_index.js`、根目录截图、zip。
- 做完推分支（或交给用户），**由用户 / core 负责人合并到 main**，你不要自己合并 main。
- 建议执行一次 `python tools/install_hooks.py`：提交前自动 `check.py --staged`，合并 / 切分支后自动重建索引。

## 4. 技能文件夹里有什么
```
skills/220203_地狱火海/
├─ skill.json    brief 数据（策划给的机制，不能改数）+ meta（你的状态）
├─ 220203.js     特效文件：VFX.register({...vfx-def JSON...})。没有它时预览器显示占位
├─ README.md     设计文档（模板已经生成好，往里填）
├─ img/          分镜图、截图（文件名用 <id>_ 开头）
└─ src/          （可选）你自己的生成脚本、草稿、参考，例如 220001 的 src/build.mjs
```
`skill.json`：
- `meta.status`：`待领取 → 进行中 → 待评审 → 已通过`；评审打回是 `需修改`；也可以是 `暂停`。被动技能是 `无需特效`。
- `meta.vfxStatus`：`none → draft`（第一次能看）`→ reviewed`（评审过、要小改）`→ approved`（用户通过，只有用户 / core 负责人能改成 approved）。
- `meta.tier`：`normal / advanced / ultimate`，要和 `<id>.js` 里的 `"tier"` 一致。brief 写的是「提案」，想换等级写进 README 的待确认。
- `meta.note`：一句话备注，和 STATUS.md 的「备注」列一样。
- `brief.*`：机制、范围、待确认等，**来自策划 brief，不许改数字，也不许编 brief 里没有的机制数值**。brief 没给的写成「待确认」放进 `brief.openQuestions` 和 README。你可以往 `brief.openQuestions`、`brief.notes` 里加内容。

## 5. 怎么做一个技能
1. **看占位**：`python tools/build_index.py`，打开 `index.html?fx=220203`。占位按真实米数画了逻辑范围和 1.8 m 胶囊人。
2. **起特效文件**：预览器里点 **Export effect file** → 得到 `220203.js`（已经带了范围和共用受击），保存到你的文件夹 → 再运行 `build_index.py` → 刷新。现在加载的就是你的文件。
3. **做效果**：直接编辑 `220203.js`（JSON 结构 = Unity ParticleSystem 模块），或者在右侧面板调好后再 Export 覆盖。参考 `samples/fireball/fireball.js`（normal 的克制做法）和 `skills/220001_灵魂吸收/`（已通过的完整例子：技能参数、打断分支、文档、分镜）。
4. **用共享资源**（`core/shared.js`，清单见 `core/docs/共享资源库.md`）：
   - 材质 / 贴图直接写名字：`"material": "SM_Glow"`、`"texture": "ST_Spark"`。
   - 预设发射器：`{ "preset": "Hit_Common", "name": "Impact_Hit", "parent": "ImpactPoint", "playOn": "Impact", "override": { "main": { "startSize": [0.2, 0.3] } } }`。只能用 `override` 改，不能改共享库本身。
   - 需要新东西：先在**你自己的文件里**做（`materials` / `shaderLibrary` / `textures` 里加，名字加技能前缀，如 `M_220203_Lava`），觉得别的技能也能用，就在 §7 申请升级成共享资源。
5. **规则**：`core/docs/魔灵视觉规范.md`（阵营语言、色板、范围语言、亮度上限、时序、挂点、20 人叠放、交付模板）。等级预算看预览器左上角，必须全绿。
6. **拍分镜**：`python tools/storyboard.py 220203 --times 0.2,0.6,1.5,3,5.2 --caps "施放|落地|燃烧|持续|熄灭"`，输出 `img/220203_f1.png…` 和 `img/220203_storyboard.png`。打断等特殊分支可以用网址参数 `&t=…&pause=1&clean=1` 手动截图。
7. **写文档** `README.md`：一句话、分镜（3–6 格，带图）、动效时间轴、专属 / 共用 / 叠放、参考、待确认，最上面放分镜总图 `![](img/220203_storyboard.png)`。
8. **自检**：`python tools/check.py 220203 --browser` 和 `python tools/check.py --scope`，都要 0 错误。
9. **提交评审**：meta `status` → `待评审`、`vfxStatus` → `draft`，STATUS.md 你那一行同步，提交 `[220203] status: 提交评审`，然后告诉用户。

## 6. 完成标准（Definition of Done，提交评审前全部满足）
- [ ] `skills/<id>_<名称>/<id>.js` 存在，`id` / `skill` = 技能 id，`tier` = meta.tier
- [ ] `python tools/check.py <id> --browser`：加载 0 个 JS 错误，等级预算全部在内（✓）
- [ ] 预览器里「叠放 5」+「20人同屏」看过，不超预算、不糊成一片（结论写进 README 的叠放一节）
- [ ] README 填完：一句话 / 分镜（带图）/ 动效时间轴 / 专属·共用·叠放 / 待确认；分镜总图 `img/<id>_storyboard.png`
- [ ] 机制数字和 brief 一致，没编新数字；不确定的都在「待确认」
- [ ] `python tools/check.py --scope` 0 错误（只改了自己文件夹 + STATUS.md 自己那一行）
- [ ] meta 和 STATUS.md：`待评审` / `draft` / owner / branch 一致

## 7. 需要改 core（共享库、预览器、工具、规范）
不要直接改。在你的分支里**不要**碰 core；而是：
1. 在你的 README「待确认」里写一句「需要 core：……」，并告诉用户；
2. 由用户 / core 负责人在 `main` 上把申请追加到 `core/CHANGE_REQUESTS.md`（格式见该文件），处理后在 `core/` 里改、`python core/src/build_core.py` 重新生成、`[core]` 提交；
3. 你 `git merge main`（或 rebase）后再用。等待期间先用你自己文件里的本地版本。

## 8. 常见问题
- **预览器下拉框里没有我的特效 / 还是占位**：运行 `python tools/build_index.py` 后刷新。http 模式（`python -m http.server`）会自动扫描。
- **STATUS.md 合并冲突**：接受任意一边，然后 `python tools/build_index.py --sync-status`（按各技能 meta 重写表格），再提交。
- **Windows**：用 `python`（不是 `python3`）；`tools\*.bat` 可以双击。中文路径没问题，建议 `git config core.quotepath false`。行尾由 `.gitattributes` 统一成 LF。
- **file:// 打开报 “skills/_index.js 没有加载”**：同上，先运行 `build_index.py`。

---

## 9. 派活提示词模板（用户复制给另一个 AI，改掉 <> 里的内容）
```
你负责《炼狱 Online》魔灵技能 <220203 地狱火海> 的特效，负责人名字用 <Claude-A>。
仓库：<DK2 的路径或 git 地址>。开始前先完整读一遍仓库根目录的 AGENTS.md，严格照做：
- 建分支 skill/<220203>（同一台电脑上有别的 AI 时用 git worktree 建自己的工作目录）。
- 第一个提交是领取：skills/<220203_地狱火海>/skill.json 的 meta（owner/status=进行中/branch）+ STATUS.md 里这一行。
- 只改 skills/<220203_地狱火海>/ 和 STATUS.md 里这一行。core/、samples/、tools/、别人的技能一律不碰；需要改共享库就写进 README 的待确认并告诉我。
- 机制数字只用 skill.json 里的 brief，不编新数字；不确定的写「待确认」。
- 视觉按 core/docs/魔灵视觉规范.md，等级 <normal>，预算必须全绿；尽量用 core/shared.js 的共享预设。
- 参考已通过的 skills/220001_灵魂吸收/（完整例子）和 samples/fireball/。
- 完成标准见 AGENTS.md §6：python tools/check.py <220203> --browser 和 python tools/check.py --scope 都 0 错误，README 填完，有分镜总图（tools/storyboard.py）。
- 完成后把 meta 和 STATUS.md 改成「待评审」/draft，提交 [<220203>] status: 提交评审，然后告诉我：做了什么、时间轴、预算实测、待确认问题。不要合并到 main。
补充要求：<这个技能的美术想法 / 参考 / 用户的话>
```
同一份模板也在 `core/templates/TASK_PROMPT.md`。
