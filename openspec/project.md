# Project Context

## Purpose
蒸汽朋克弹射解谜游戏 - 微信原生小程序版本。通过物理弹射+破坏玩法验证轻量解谜游戏的留存与社交传播，快速迭代MVP。

## Tech Stack
- **平台**: 微信原生小程序（非"小游戏"运行时）
- **前端**: WXML/WXSS/JavaScript (ES6+)
- **渲染**: Canvas 2D API (`<canvas type="2d">`)
- **物理**: 自定义轻量2D物理引擎（重力+碰撞+摩擦）
- **存储**: `wx.storage` (本地) / 微信云开发 (可选云端排行榜)
- **基础库要求**: ≥ 2.32

## Project Conventions

### Code Style
- **命名规范**:
  - 文件/目录: kebab-case (`game-core.js`, `utils/physics.js`)
  - 变量/函数: camelCase (`computeScale`, `launchProjectile`)
  - 常量: UPPER_SNAKE_CASE (`LOGICAL_WIDTH`, `GRAVITY`)
  - 类/构造函数: PascalCase (`GameObject`, `PhysicsBody`)
- **缩进**: 2空格
- **字符串**: 单引号优先，模板字符串用反引号
- **分号**: 始终使用
- **注释**:
  - 复杂逻辑前添加单行注释说明意图
  - 工具函数添加 JSDoc（参数、返回值、用途）

### Architecture Patterns
- **页面结构**: 按功能划分页面 (`pages/home`, `pages/game`, `pages/leaderboard`, `pages/about`)
- **工具模块**: 按职责拆分 (`utils/physics.js`, `utils/render.js`, `utils/fit.js`, `utils/storage.js`)
- **关卡数据**: 声明式JSON配置 (`utils/levels.js`)，包含目标布局、胜利条件、元数据
- **Canvas渲染**:
  - 逻辑坐标系 1280×720，通过 scale/offset 映射到物理像素
  - 分层：背景缓存 → 动态物体逐帧绘制 → HUD叠加
  - 主循环：`setTimeout` 模拟 rAF，固定/限制时间步
- **物理模拟**:
  - 圆形投射物 + 矩形目标 + 静态地板
  - AABB粗检测 + SAT细化（按需）
  - 速度上限、穿透容差、休眠阈值（性能优化）

### Testing Strategy
- **MVP阶段**:
  - 手动测试为主（真机Android/iOS各2台以上）
  - 关键路径：发射→碰撞→摧毁→计分→结算→存档
  - 边界场景：零弹药、极端拖拽、快速连击、横竖屏切换
- **性能监控**:
  - FPS监测（调试面板 `showFPS`）
  - 内存占用（微信开发者工具 Performance）
  - 首屏/游戏页加载时间（`wx.getPerformance`）
- **后续计划**: 单元测试（物理工具函数）+ E2E自动化（Appium/MiniTest）

### Git Workflow
- **分支策略**:
  - `main`: 稳定生产版本
  - `develop`: 开发主线
  - `feature/[change-id]`: 功能分支（如 `feature/add-steampunk-sling-miniprogram`）
  - `hotfix/[issue]`: 紧急修复
- **提交规范**:
  - 格式: `<type>(<scope>): <subject>`
  - type: `feat|fix|refactor|perf|test|docs|chore`
  - 示例: `feat(game-core): implement slingshot launch mechanics`
- **合并**: Feature分支→develop (Squash merge), develop→main (Merge commit)

## Domain Context
- **蒸汽朋克主题**: 青铜/黄铜/木质材质，齿轮/铆钉装饰，工业革命风格配色
- **玩法核心**: 弹射（Slingshot）→ 物理破坏 → 目标达成，类似经典物理解谜但避免IP侵权
- **关卡设计原则**:
  - 新手引导（关卡1-3）：单一目标，容错高
  - 难度曲线（关卡4-10）：目标数量+布局复杂度递增，三星评分（后续扩展）
  - 每关1-3分钟完成，支持快速重试
- **用户心理**: 碎片时间娱乐，爽感（破坏）+ 策略（瞄准角度/力度），分享挑战好友

## Important Constraints
- **合规要求**:
  - **严禁使用** 《愤怒的小鸟》及其他知名IP的名称、角色、美术、音效、关卡布局
  - 未成年人保护：防沉迷（后续内测前）、适龄提示
  - 隐私：用户头像/昵称需明确授权弹窗（`wx.getUserProfile`）
  - 不接入广告/支付（MVP阶段），后续需遵循微信规范
- **性能目标**:
  - FPS: 60 (理想) / 30 (可接受，中端机)
  - 首屏: < 1.5s (home页面)
  - 游戏加载: < 2.5s (进入game页面到可交互)
  - 内存峰值: < 150MB (iOS), < 200MB (Android)
- **资源限制**:
  - 主包 < 2MB（实际）, 分包总计 < 20MB
  - 图片资源：WebP优先，压缩后 < 50KB/张
  - 音效：MP3，单个 < 20KB

## External Dependencies
- **微信API**:
  - `wx.createSelectorQuery`: Canvas节点获取
  - `wx.setStorageSync` / `wx.getStorageSync`: 本地存档
  - `wx.showShareMenu` / `wx.onShareAppMessage`: 分享卡片
  - `wx.cloud` (可选): 云开发数据库与云函数
  - `wx.getUserProfile` (可选): 排行榜用户信息授权
- **第三方服务**:
  - 无（MVP阶段避免外部依赖）
  - 后续可选：统计埋点（微信官方统计 / 友盟）、客服系统
- **开发工具**:
  - 微信开发者工具 (≥ Stable 1.06.x)
  - VSCode + 小程序插件（可选，代码提示）
  - 真机调试：Android (ADB) / iOS (通过开发者工具)
