# CONTRIBUTING（简版）

完整规则见 [AGENTS.md](AGENTS.md)。这里是 git 流程速查。

## 技能负责人
```bash
git switch main && git pull
git switch -c skill/220203                      # 或：git worktree add ../DK2-220203 -b skill/220203 main
# 改 skills/220203_地狱火海/skill.json 的 meta + STATUS.md 这一行
git add skills/220203_地狱火海 STATUS.md && git commit -m "[220203] claim: 领取"
# …做特效…
python tools/build_index.py && python tools/check.py 220203 --browser && python tools/check.py --scope
git add skills/220203_地狱火海 STATUS.md && git commit -m "[220203] feat: 初版"
# 完成：meta/STATUS → 待评审 + draft
git commit -am "[220203] status: 提交评审"     # 然后推分支 / 通知用户
```
提交格式：`[<id>] <claim|feat|fix|doc|img|status|review>: 中文说明`；core：`[core] …`。

## 合并（用户 / core 负责人）
```bash
git switch main && git merge --no-ff skill/220203 -m "[220203] review: 合并 地狱火海"
python tools/build_index.py --sync-status   # STATUS.md 冲突时：先接受任一边再运行
python tools/check.py
```
评审通过：meta `status=已通过`、`vfxStatus=approved`，STATUS.md 同步，`[220203] review: 通过`。

## core 变更
只有 core 负责人改 `core/`、`samples/`、`tools/`、根目录文档。申请写在 `core/CHANGE_REQUESTS.md`。
改完：`python core/src/build_core.py`（重新生成 `core/index.html`、`core/shared.js`；生成 shared.js 需要 node），然后 `python tools/check.py --browser`，提交 `[core] …`。
