# 蒸汽朋克弹射解谜 - 微信小程序

## 项目概述
基于物理弹射玩法的轻量解谜游戏，蒸汽朋克美术风格，微信原生小程序技术实现。

## OpenSpec 规范驱动开发

本项目使用 OpenSpec 进行规范化需求管理和开发流程。

### 📋 当前变更提案

**变更ID**: `add-steampunk-sling-miniprogram`
**状态**: ⏳ 待审批（Pending Approval）
**验证**: ✅ 通过严格验证

### 📂 规范文档位置

```
openspec/
├── project.md                                    # 项目约定（技术栈、编码规范、架构模式）
└── changes/add-steampunk-sling-miniprogram/      # 当前变更提案
    ├── proposal.md                               # 变更提案（为什么、改什么、影响）
    ├── tasks.md                                  # 实现任务清单（26项，7阶段）
    ├── design.md                                 # 技术设计决策
    ├── SUMMARY.md                                # 任务拆解总结（中文）
    └── specs/                                    # 规范变更（16需求，26场景）
        ├── game-core/spec.md                     # 游戏核心（5需求）
        ├── canvas-render/spec.md                 # 画布渲染（3需求）
        ├── progression-storage/spec.md           # 进度存储（3需求）
        ├── leaderboard/spec.md                   # 排行榜（3需求，可选）
        └── share-entry/spec.md                   # 分享入口（2需求，可选）
```

### 🚀 快速开始

#### 查看变更提案
```powershell
# 查看提案摘要
openspec.cmd show add-steampunk-sling-miniprogram

# 查看所有规范变更（JSON格式）
openspec.cmd show add-steampunk-sling-miniprogram --json --deltas-only

# 验证提案格式
openspec.cmd validate add-steampunk-sling-miniprogram --strict
```

#### 开始实现（待审批后）
1. **确认范围**: 与产品确认可选功能（排行榜、分享）是否包含
2. **创建分支**: `git checkout -b feature/add-steampunk-sling-miniprogram`
3. **按阶段实施**: 参考 `tasks.md` 逐项完成
4. **更新进度**: 完成一项勾选一项 `- [x]`

#### 实现流程
```
阶段1: 发现与范围确认 → 确认可选功能范围
阶段2: 脚手架搭建      → 页面结构、Canvas、坐标适配
阶段3: 游戏核心        → 输入、物理、摧毁、计分、结算
阶段4: 渲染           → 分层渲染、HUD、瞄准线
阶段5: 进度与设置      → 本地存档、解锁流程
阶段6: 可选功能        → 排行榜、分享（按范围）
阶段7: 验证           → OpenSpec验证、性能测试
```

### 📊 规范统计

| 指标 | 数量 |
|------|------|
| 能力域 | 5 个（3必需 + 2可选） |
| 需求总数 | 16 个 |
| 验证场景 | 26 个 |
| 实现任务 | 26 项（7阶段） |

### 🛠️ 技术栈

- **平台**: 微信原生小程序（非小游戏运行时）
- **前端**: WXML/WXSS/JavaScript (ES6+)
- **渲染**: Canvas 2D (`<canvas type="2d">`)
- **物理**: 自定义2D物理（重力+碰撞）
- **存储**: wx.storage (本地) + 云开发 (可选)
- **基础库**: ≥ 2.32

### 📖 关键文档

- **需求文档**: `docs_requirements_Version2.md` - 详细需求与技术方案
- **项目约定**: `openspec/project.md` - 编码规范、架构模式、Git工作流
- **设计决策**: `openspec/changes/.../design.md` - Canvas架构、物理引擎、存储策略
- **任务清单**: `openspec/changes/.../tasks.md` - 26项实现任务

### ✅ 验收标准（MVP）

- [ ] 10个关卡可完整游玩，胜负判定正确
- [ ] 首页展示关卡网格与解锁状态
- [ ] 游戏页FPS ≥ 30，无明显卡顿
- [ ] 本地存档读写正确（最高分、解锁）
- [ ] UI文案与美术符合蒸汽朋克风格，无第三方IP
- [ ] 分享卡片参数跳转有效（若实现）
- [ ] 排行榜功能正常（若实现）

### 🔄 后续流程

1. **审批**: 等待提案审批通过
2. **实现**: 按 tasks.md 执行开发
3. **测试**: 真机测试（Android/iOS）
4. **部署**: 提交微信小程序审核
5. **归档**: `openspec.cmd archive add-steampunk-sling-miniprogram --yes`

---

**OpenSpec Version**: CLI latest
**Created**: 2025-12-17
**Author**: AI Assistant (GitHub Copilot)
