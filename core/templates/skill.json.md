# skill.json 字段说明

```jsonc
{
  "id": "220203",                 // 6 位技能 ID = 文件夹名前缀
  "name": "地狱火海",              // = 文件夹名后缀
  "class": "火",                   // 职业分组 key（core/faction.json 的 classes[].key）
  "meta": {                        // ← 技能负责人维护
    "status": "进行中",            // 待领取 / 进行中 / 待评审 / 需修改 / 已通过 / 暂停 / 无需特效
    "owner": "Claude-A",           // 负责人短名（进行中以后必填）
    "branch": "skill/220203",
    "tier": "normal",              // normal / advanced / ultimate，= <id>.js 的 "tier"
    "vfxStatus": "draft",          // none / framework / draft / reviewed / approved（approved 只由用户 / core 负责人设置）
    "note": ""                     // 一句话备注（= STATUS.md 备注列）
  },
  "brief": {                       // ← 策划 brief 数据：数字不许改，只能往 openQuestions / notes 里补充
    "gameStatus": "待设计",        // brief 里的制作状态：已接入 / 复用 / 被动 / 已有样例 / 待设计
    "targeting": ["ground"],
    "mechanics": { "rect": [3, 3], "duration": 5, "tick": 1, "text": ["…"] },
    "areas": [ { "kind": "rect", "anchor": "ground", "size": [3, 3], "effect": "damage", "label": "…" } ],
    "playerSees": "…", "focus": "…", "reuse": ["…"], "exclusiveGroup": null,
    "openQuestions": ["待确认：…"], "notes": "", "tierNote": "提案"
  }
}
```
样例（`samples/*/skill.json`）多一个 `"kind": "sample"` 和 `"category"`，没有 brief。
`tools/build_index.py` 把它们合成 `skills/_index.js`（预览器读这个）；http 模式下预览器直接读 skill.json。
