// core/src/gen_shared.mjs — shared.mjs（共享 shader / 等级预算 / 贴图 / 材质 / 预设）→ core/shared.js
// 由 build_core.py 调用；只有 core 负责人运行。
import fs from 'fs';
import { shared } from './shared.mjs';
const out = new URL('../shared.js', import.meta.url);
fs.writeFileSync(out, `// core/shared.js — 所有技能共用（生成文件：改 core/src/shared.mjs 后运行 python core/src/build_core.py；技能负责人不要改）
//   shaderLibrary: 共享 shader 片段（材质 GLSL 里用 #include "名字" 引用；对应 Unity 的 .hlsl include）
//   tiers:         技能等级预算（预览器左上角实时检查，超出会标红）
//   textures / materials (ST_* / SM_*): 共用贴图和材质，任何技能都能直接引用名字
//   emitterPresets: 可复用发射器组（技能里写 { preset: 'Hit_Common', name, parent, playOn, repeat, override }）
//   assetPlan:     规划中、尚未实现的共用资源
// 技能自己的 shaderLibrary 里如果有同名片段，会覆盖这里的版本。
VFX.registerShared(\n${JSON.stringify(shared, null, 2)}\n);\n`);
console.log('wrote core/shared.js');
