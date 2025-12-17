# OpenSpec 快速参考

## 常用命令

```powershell
# 查看所有变更
openspec.cmd list

# 查看所有能力规范
openspec.cmd list --specs

# 显示变更详情
openspec.cmd show add-steampunk-sling-miniprogram

# 显示变更的所有规范delta（JSON）
openspec.cmd show add-steampunk-sling-miniprogram --json --deltas-only

# 验证变更（严格模式）
openspec.cmd validate add-steampunk-sling-miniprogram --strict

# 归档变更（部署后）
openspec.cmd archive add-steampunk-sling-miniprogram --yes
```

## 当前项目状态

### 变更提案
- **ID**: add-steampunk-sling-miniprogram
- **状态**: ⏳ 待审批
- **任务**: 0/17 完成
- **验证**: ✅ 通过

### 能力域（5个）
1. ✅ **game-core** (游戏核心) - 5需求10场景
2. ✅ **canvas-render** (画布渲染) - 3需求5场景
3. ✅ **progression-storage** (进度存储) - 3需求4场景
4. 🔧 **leaderboard** (排行榜) - 3需求3场景 [可选]
5. 🔧 **share-entry** (分享入口) - 2需求2场景 [可选]

## 实施检查清单

### 阶段1: 发现与范围 (2项)
- [ ] 1.1 确认可选功能范围（排行榜/分享）
- [ ] 1.2 对齐MVP验收标准

### 阶段2: 脚手架 (3项)
- [ ] 2.1 创建页面结构（home/game/leaderboard/about）
- [ ] 2.2 Canvas访问模板 + rAF polyfill
- [ ] 2.3 实现坐标适配工具（1280×720 → 屏幕像素）

### 阶段3: 游戏核心 (4项)
- [ ] 3.1 拖拽/瞄准/发射输入
- [ ] 3.2 物理步进（重力+碰撞）
- [ ] 3.3 目标摧毁规则 + 胜负条件
- [ ] 3.4 计分系统 + 结算遮罩

### 阶段4: 渲染 (2项)
- [ ] 4.1 背景缓存 + 动态物体 + HUD
- [ ] 4.2 瞄准引导线

### 阶段5: 进度与设置 (2项)
- [ ] 5.1 本地存档结构读写
- [ ] 5.2 解锁流程 + 最高分更新

### 阶段6: 可选功能 (2项)
- [ ] 6.1 排行榜（本地/云端）
- [ ] 6.2 分享卡片 + 深度链接

### 阶段7: 验证 (2项)
- [ ] 7.1 运行 openspec validate --strict
- [ ] 7.2 性能与触控适配测试

## 关键文件路径

```
d:\Cat\
├── README.md                                     # 项目说明
├── docs_requirements_Version2.md                 # 详细需求文档
├── openspec/
│   ├── project.md                                # 项目约定
│   └── changes/add-steampunk-sling-miniprogram/
│       ├── proposal.md                           # 变更提案
│       ├── tasks.md                              # 任务清单 ⭐
│       ├── design.md                             # 技术设计
│       ├── SUMMARY.md                            # 中文总结
│       └── specs/                                # 规范变更
│           ├── game-core/spec.md
│           ├── canvas-render/spec.md
│           ├── progression-storage/spec.md
│           ├── leaderboard/spec.md
│           └── share-entry/spec.md
```

## 代码约定速查

### 命名规范
- 文件/目录: `kebab-case` (game-core.js)
- 变量/函数: `camelCase` (launchProjectile)
- 常量: `UPPER_SNAKE_CASE` (LOGICAL_WIDTH)
- 类: `PascalCase` (GameObject)

### 提交规范
```
<type>(<scope>): <subject>

type: feat|fix|refactor|perf|test|docs|chore
scope: game-core|canvas-render|progression-storage|...

示例:
feat(game-core): implement slingshot input handler
fix(canvas-render): correct touch-to-logic coordinate mapping
```

## 技术要点

### Canvas 逻辑坐标
```javascript
const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;
const scale = Math.min(viewW / LOGICAL_WIDTH, viewH / LOGICAL_HEIGHT);
const offsetX = (viewW - LOGICAL_WIDTH * scale) / 2;
const offsetY = (viewH - LOGICAL_HEIGHT * scale) / 2;
```

### 物理参数参考
```javascript
const GRAVITY = 900;           // 逻辑单位/秒²
const RESTITUTION = 0.6;       // 弹性系数
const FRICTION = 0.3;          // 摩擦系数
const MAX_VELOCITY = 2000;     // 速度上限
const TIMESTEP = 1/60;         // 固定时间步
```

### 本地存档结构
```javascript
{
  unlockedLevels: [1, 2, 3],
  highScores: { 1: 250, 2: 180 },
  settings: { sfx: true }
}
```

## 下一步行动

1. ✅ 确认可选功能范围（产品决策）
2. ⏳ 创建 `feature/add-steampunk-sling-miniprogram` 分支
3. ⏳ 按 tasks.md 顺序实施开发
4. ⏳ 每完成一项勾选 tasks.md
5. ⏳ 部署后归档变更

---
**更新时间**: 2025-12-17
