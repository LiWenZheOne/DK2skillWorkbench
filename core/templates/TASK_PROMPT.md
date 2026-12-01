# 派活提示词模板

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

（与 AGENTS.md §9 相同；改模板时两处一起改。）
