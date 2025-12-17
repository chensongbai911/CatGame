# 蒸汽朋克弹射解谜 — 关卡需求文档（原生微信小程序版）

作者：youzi-ruolan  
版本：v1.0  
最后更新：2025-12-17

本文档定义首批 10 个新手关卡的设计目标、布局、参数、验收标准与数据埋点建议，并给出与原型引擎兼容的关卡配置示例（JSON 片段）。  
注：当前原型支持的物体类型为“圆形投射物”“轴对齐矩形”（AABB），不含旋转与斜面；请在此约束下设计。

---

## 0. 关卡数据通用规范

- 坐标系与尺寸
  - 逻辑分辨率：1280×720（左上为 0,0；y 向下）
  - 地面高度：H - 30（全局静态矩形，已在游戏内创建）
- 参数字段（原型支持）
  - world: { width, height, gravity: { x, y } }
  - launcher: { x, y, powerMax }
  - shots: number（建议添加；引擎端可读取覆盖默认弹药数）
  - targets: 动态矩形数组；被“触地”判定为摧毁，默认每个 +50 分
  - obstacles: 动态/半动态矩形数组；用于构成结构或干扰
  - goals: { score?: number, destroyCount?: number }
  - assist: { aimLine: boolean }（设计标注；引擎可用来开启/关闭辅助瞄准）
- 数值建议
  - 重力：{ x: 0, y: 900 }
  - 目标/障碍默认配置：restitution 0.05–0.15；mass 4（轻）、6（中）、10（重）
- 画面与主题
  - 蒸汽朋克配色与装饰（齿轮、铆钉、木箱/铜箱），仅为美术风格要求，不影响物理参数

---

## 1. 难度曲线与教学节奏（L1–L10）

- L1–L3：基础操控与抛物线直觉（瞄准、力度把握），结构简单，宽容度高
- L4–L6：引入“桥梁/高台/护盾”结构，引导玩家找弱点或高弧线
- L7–L8：多段结构与“假目标”干扰，考验落点与顺序
- L9–L10：资源紧张（少弹药）+ 精准击打的挑战关

---

## 2. 关卡逐级需求

每关包含：设计目标、布局说明、参数建议、验收标准、埋点要点与配置示例。

### Level 1 — 工坊入门
- 设计目标
  - 教会“拖拽蓄力与方向”“命中即可摧毁”，建立手感
- 布局说明
  - 地面上 2 个轻箱 + 上方 1 个轻箱（小金字塔）
- 参数建议
  - shots: 4；goals.destroyCount: 2；assist.aimLine: true
  - 目标：mass 4，restitution 0.1
- 验收标准
  - 新手成功率 ≥ 85%；平均用弹 ≤ 3；平均时长 40–60s
- 埋点要点
  - 首次命中时间、是否重试、是否命中上层方块
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1200 },
  "shots": 4,
  "targets": [
    { "type": "rect", "x": 900, "y": 620, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 1000, "y": 620, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 950, "y": 540, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 }
  ],
  "obstacles": [],
  "goals": { "destroyCount": 2 },
  "assist": { "aimLine": true }
}
```

### Level 2 — 双箱对撞
- 设计目标
  - 练习“直线与小弧线切换”，尝试推倒相邻目标
- 布局说明
  - 左右分置 2×2 箱体阵，中间留空，命中一侧可推动另一侧
- 参数建议
  - shots: 4；goals.destroyCount: 3；目标：mass 4–6 混合
- 验收标准
  - 成功率 ≥ 80%；平均用弹 ≤ 3.5
- 埋点要点
  - 命中左/右侧次数、是否产生连锁触地
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1200 },
  "shots": 4,
  "targets": [
    { "type": "rect", "x": 860, "y": 620, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 940, "y": 620, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 980, "y": 540, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 },
    { "type": "rect", "x": 1060, "y": 540, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 }
  ],
  "obstacles": [],
  "goals": { "destroyCount": 3 },
  "assist": { "aimLine": true }
}
```

### Level 3 — 高台试射
- 设计目标
  - 学习“高弧线”，命中高平台上的目标
- 布局说明
  - 右侧高台（重型平台）上放 2 箱，平台下方 1 箱
- 参数建议
  - shots: 4；goals.destroyCount: 2；高台为障碍（mass 10）
- 验收标准
  - 成功率 ≥ 75%；至少 40% 玩家使用高弧线命中上层
- 埋点要点
  - 首次命中是否为高台目标、命中高度
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1300 },
  "shots": 4,
  "targets": [
    { "type": "rect", "x": 980, "y": 380, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 1060, "y": 380, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 1000, "y": 620, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 }
  ],
  "obstacles": [
    { "type": "rect", "x": 940, "y": 460, "w": 260, "h": 30, "mass": 10, "restitution": 0.05 }
  ],
  "goals": { "destroyCount": 2 },
  "assist": { "aimLine": true }
}
```

### Level 4 — 铜梁桥
- 设计目标
  - 认识“桥梁支点”，命中薄弱点让整桥坍塌
- 布局说明
  - 两根立柱 + 顶部横梁 + 上放 2 箱目标；下有 1 箱诱饵
- 参数建议
  - shots: 4；goals.destroyCount: 3；立柱/横梁 mass 8–10
- 验收标准
  - 成功率 ≥ 70%；命中横梁中心导致双箱坠落的比率 ≥ 50%
- 埋点要点
  - 命中横梁/立柱次数、坍塌是否同时带落两个目标
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1300 },
  "shots": 4,
  "targets": [
    { "type": "rect", "x": 980, "y": 540, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 1060, "y": 540, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 },
    { "type": "rect", "x": 1000, "y": 620, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 }
  ],
  "obstacles": [
    { "type": "rect", "x": 960, "y": 580, "w": 20, "h": 140, "mass": 8, "restitution": 0.05 },
    { "type": "rect", "x": 1080, "y": 580, "w": 20, "h": 140, "mass": 8, "restitution": 0.05 },
    { "type": "rect", "x": 940, "y": 520, "w": 200, "h": 20, "mass": 10, "restitution": 0.05 }
  ],
  "goals": { "destroyCount": 3 },
  "assist": { "aimLine": true }
}
```

### Level 5 — 木箱堆叠
- 设计目标
  - 练习“低位命中推倒堆叠”，引导玩家击中底层侧面
- 布局说明
  - 三层堆叠（3-2-1），总共 6 目标
- 参数建议
  - shots: 5；goals.destroyCount: 4；中等质量
- 验收标准
  - 成功率 ≥ 65%；首发命中底层边角的比例 ≥ 40%
- 埋点要点
  - 首次命中高度（底/中/顶）、是否出现连带坠落
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1300 },
  "shots": 5,
  "targets": [
    { "type": "rect", "x": 880, "y": 620, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 960, "y": 620, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 1040, "y": 620, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 920, "y": 540, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 1000, "y": 540, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 960, "y": 460, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 }
  ],
  "obstacles": [],
  "goals": { "destroyCount": 4 },
  "assist": { "aimLine": true }
}
```

### Level 6 — 护盾门
- 设计目标
  - 引入“护盾/挡板”，需要绕射或更大力度击穿
- 布局说明
  - 目标位于一块重型护盾矩形后侧；另有 1 个高台目标
- 参数建议
  - shots: 4；goals.destroyCount: 2；护盾 mass 12，restitution 0.05
- 验收标准
  - 成功率 ≥ 60%；至少 35% 玩家选择绕射（高弧线越过护盾）
- 埋点要点
  - 投射物首次接触为护盾/目标的比例，首发角度分布
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1350 },
  "shots": 4,
  "targets": [
    { "type": "rect", "x": 1060, "y": 620, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 },
    { "type": "rect", "x": 980, "y": 420, "w": 80, "h": 80, "mass": 4, "restitution": 0.1 }
  ],
  "obstacles": [
    { "type": "rect", "x": 960, "y": 600, "w": 120, "h": 120, "mass": 12, "restitution": 0.05 }
  ],
  "goals": { "destroyCount": 2 },
  "assist": { "aimLine": true }
}
```

### Level 7 — 双塔连锁
- 设计目标
  - 诱导玩家“击倒一塔并推翻另一塔”，强调连锁反应
- 布局说明
  - 左右两座 2 层塔，中间间距较小；总目标 5
- 参数建议
  - shots: 4；goals.destroyCount: 4；塔底质量略高（稳）
- 验收标准
  - 成功率 ≥ 55%；单发击倒 2+ 目标的占比 ≥ 30%
- 埋点要点
  - 塔先倒侧（左/右）、是否发生跨塔连锁
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1350 },
  "shots": 4,
  "targets": [
    { "type": "rect", "x": 880, "y": 620, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 },
    { "type": "rect", "x": 880, "y": 540, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 1040, "y": 620, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 },
    { "type": "rect", "x": 1040, "y": 540, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 960, "y": 540, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 }
  ],
  "obstacles": [],
  "goals": { "destroyCount": 4 },
  "assist": { "aimLine": false }
}
```

### Level 8 — 悬桥试炼
- 设计目标
  - 精准命中“悬空桥中段”，使上方目标落下
- 布局说明
  - 两根高柱 + 中间窄桥，上方 2 目标；地面 1 目标
- 参数建议
  - shots: 4；goals.destroyCount: 3；桥 mass 8，柱 mass 10
- 验收标准
  - 成功率 ≥ 50%；命中桥中段导致双落比例 ≥ 40%
- 埋点要点
  - 命中桥的位置（左/中/右）、是否一次落下两个
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1400 },
  "shots": 4,
  "targets": [
    { "type": "rect", "x": 980, "y": 380, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 1060, "y": 380, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 920, "y": 620, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 }
  ],
  "obstacles": [
    { "type": "rect", "x": 960, "y": 460, "w": 20, "h": 180, "mass": 10, "restitution": 0.05 },
    { "type": "rect", "x": 1100, "y": 460, "w": 20, "h": 180, "mass": 10, "restitution": 0.05 },
    { "type": "rect", "x": 960, "y": 420, "w": 160, "h": 20, "mass": 8, "restitution": 0.05 }
  ],
  "goals": { "destroyCount": 3 },
  "assist": { "aimLine": false }
}
```

### Level 9 — 精准打击
- 设计目标
  - 控制弹药资源，要求精准命中关键弱点
- 布局说明
  - 右侧紧凑塔，高密集；下方设重箱稳定
- 参数建议
  - shots: 3；goals.destroyCount: 3；底座 mass 10
- 验收标准
  - 成功率 ≥ 40%；平均用弹 ≤ 2.8
- 埋点要点
  - 是否优先命中底座、失误（未命中任何体）
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1400 },
  "shots": 3,
  "targets": [
    { "type": "rect", "x": 1020, "y": 620, "w": 80, "h": 80, "mass": 7, "restitution": 0.08 },
    { "type": "rect", "x": 1020, "y": 540, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 },
    { "type": "rect", "x": 1020, "y": 460, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 }
  ],
  "obstacles": [
    { "type": "rect", "x": 1000, "y": 660, "w": 140, "h": 30, "mass": 10, "restitution": 0.05 }
  ],
  "goals": { "destroyCount": 3 },
  "assist": { "aimLine": false }
}
```

### Level 10 — 工坊考核
- 设计目标
  - 新手章节终考：少弹药、多目标、结构交错
- 布局说明
  - 左塔 2 层 + 中桥 1 目标 + 右塔 2 层，共 5 目标；存在一重护盾
- 参数建议
  - shots: 3；goals.destroyCount: 4；护盾 mass 12
- 验收标准
  - 成功率 ≥ 35%；至少 25% 玩家出现 1 次 2 连落
- 埋点要点
  - 命中顺序（左→中→右等）、是否命中护盾后改变策略
- 配置示例
```json
{
  "world": { "width": 1280, "height": 720, "gravity": { "x": 0, "y": 900 } },
  "launcher": { "x": 200, "y": 540, "powerMax": 1450 },
  "shots": 3,
  "targets": [
    { "type": "rect", "x": 860, "y": 620, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 },
    { "type": "rect", "x": 860, "y": 540, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 980, "y": 520, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 },
    { "type": "rect", "x": 1100, "y": 620, "w": 80, "h": 80, "mass": 6, "restitution": 0.08 },
    { "type": "rect", "x": 1100, "y": 540, "w": 80, "h": 80, "mass": 5, "restitution": 0.1 }
  ],
  "obstacles": [
    { "type": "rect", "x": 960, "y": 600, "w": 120, "h": 100, "mass": 12, "restitution": 0.05 },
    { "type": "rect", "x": 940, "y": 480, "w": 200, "h": 20, "mass": 8, "restitution": 0.05 }
  ],
  "goals": { "destroyCount": 4 },
  "assist": { "aimLine": false }
}
```

---

## 3. 通用验收清单（每关适用）

- [ ] 关卡加载后 2s 内可操作，帧率 ≥ 30 FPS
- [ ] shots 与 goals 与关卡面板显示一致
- [ ] 目标触地后计分 +50，destroyCount 累计正确
- [ ] 达成 goals 即结算“胜利”，弹药耗尽未达成判定“失败”
- [ ] 重试后重置物体位置与分数
- [ ] 触控蓄力方向与发射方向符合直觉（向反方向拉）
- [ ] 边界条件：极大力度不会穿透（dt 限制生效），未命中不会异常反弹卡死

---

## 4. 数据埋点（事件与维度建议）

- 事件
  - level_start/level_end（result: win/lose, shots_used, score）
  - shot_fired（angle, power, hitType: target/obstacle/ground/air）
  - target_destroyed（target_id, time_since_start）
  - structure_hit（part: pillar/bridge/shield, hit_pos: left/center/right）
- 维度
  - level_id、attempt_index、device_level（高/中/低端）、fps_bucket（<30/30–45/45+）

---

## 5. 设计注意与限制

- 当前原型不支持旋转与斜面，所有矩形为 AABB；“桥/横梁/高台”的坍塌表现依赖于碰撞与质量分配，请通过位置与质量设计连锁效果。
- 高台/护盾应设置较高质量避免被轻易顶起（mass ≥ 10），目标箱体保持 4–7 的可推倒范围。
- 控制每关动态体总数 ≤ 10 以保障中低端机性能；复杂结构可分两段目标替代。

---

## 6. 后续扩展建议

- 新机制预留：弹性板（高 restitution）、易碎箱（低质量、命中即判摧毁的阈值规则）、可爆桶（命中后对周边施加速度脉冲）
- 章节化：每 10 关一个主题页，结尾为考核关（资源压缩+结构复杂）
