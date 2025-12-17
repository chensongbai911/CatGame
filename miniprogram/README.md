# 蒸汽朋克弹射解谜 - 小程序实现

## 📁 项目结构

```
miniprogram/
├── app.js                  # 小程序入口
├── app.json                # 全局配置
├── app.wxss                # 全局样式
├── project.config.json     # 项目配置
├── sitemap.json            # 搜索配置
├── pages/                  # 页面目录
│   ├── home/               # 首页（关卡选择）
│   │   ├── home.wxml
│   │   ├── home.js
│   │   ├── home.wxss
│   │   └── home.json
│   ├── game/               # 游戏页（Canvas核心）
│   │   ├── game.wxml
│   │   ├── game.js         # 核心游戏逻辑
│   │   ├── game.wxss
│   │   └── game.json
│   └── about/              # 关于页
│       ├── about.wxml
│       ├── about.js
│       ├── about.wxss
│       └── about.json
├── utils/                  # 工具模块
│   ├── fit.js              # ✅ 坐标适配（1280×720 → 屏幕像素）
│   ├── storage.js          # ✅ 本地存储（进度/分数/设置）
│   ├── levels.js           # ✅ 关卡配置（10关）
│   ├── physics.js          # ✅ 物理引擎（重力+碰撞）
│   └── render.js           # ✅ 渲染工具（背景/目标/HUD）
└── assets/                 # 资源目录（图片/音效）
```

## ✅ 已实现功能

### 核心模块
- [x] **坐标适配** (`fit.js`) - 1280×720逻辑空间映射到各种屏幕
- [x] **物理引擎** (`physics.js`) - 重力、碰撞检测、反弹摩擦
- [x] **渲染系统** (`render.js`) - 背景、齿轮装饰、目标、投射物、HUD
- [x] **存储系统** (`storage.js`) - 进度持久化、最高分、设置
- [x] **关卡数据** (`levels.js`) - 10个新手关卡配置

### 页面功能
- [x] **首页** (`home`) - 关卡网格显示、解锁状态、最高分
- [x] **游戏页** (`game`) - Canvas游戏循环、拖拽发射、物理模拟、HUD、结算
- [x] **关于页** (`about`) - 玩法说明、设置（音效开关）、版权声明

### 游戏机制
- [x] 拖拽蓄力发射（反向拖拽 = 发射方向）
- [x] 瞄准引导线（实时显示发射方向）
- [x] 物理碰撞（圆形投射物 vs 矩形目标 + 地板）
- [x] 目标摧毁判定（触地/阈值）
- [x] 计分系统（每摧毁+50，剩余弹药+10）
- [x] 胜负判定（达成目标数/弹药耗尽）
- [x] 进度解锁（通关自动解锁下一关）
- [x] 最高分记录（本地存储）

## 🎮 如何运行

### 1. 环境要求
- 微信开发者工具 ≥ Stable 1.06.x
- 微信基础库 ≥ 2.32.0

### 2. 导入项目
1. 打开微信开发者工具
2. 选择"导入项目"
3. 项目目录选择 `d:\Cat\miniprogram\`
4. AppID: 选择"测试号"或填入你的AppID

### 3. 运行测试
- 点击"编译"按钮
- 在模拟器中测试游戏
- 推荐真机调试以测试触控手感

## 🎯 技术实现要点

### Canvas 2D 渲染
```javascript
// 获取Canvas节点
const query = wx.createSelectorQuery();
query.select('#gameCanvas')
  .fields({ node: true, size: true })
  .exec((res) => {
    const canvas = res[0].node;
    const ctx = canvas.getContext('2d');
    // ... 初始化
  });
```

### 逻辑坐标适配
```javascript
// 计算适配参数
const fitParams = fit.computeFit(canvasWidth, canvasHeight);
// scale = min(viewW/1280, viewH/720)

// 触控坐标转逻辑坐标
const logicPos = fit.screenToLogic(touchX, touchY, fitParams);
```

### 物理循环
```javascript
// 固定/限制时间步
const loop = () => {
  let dt = (now - lastTime) / 1000;
  dt = Math.min(dt, 1/30); // 防止穿透

  update(dt);  // 更新物理
  draw();      // 绘制画面

  requestAnimationFrame(loop);
};
```

### 碰撞检测
```javascript
// 圆与矩形碰撞（AABB简化）
const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
const dist = Math.sqrt((circle.x - closestX)**2 + (circle.y - closestY)**2);
return dist < circle.radius;
```

## 📊 性能数据

### 目标指标
- 帧率: 30-60 FPS（中端机）
- 首屏加载: < 1.5s
- 游戏页加载: < 2.5s
- 内存峰值: < 150MB

### 优化措施
- 背景缓存（减少重绘）
- 物体休眠机制（低速物体停止更新）
- 速度上限（防止物理不稳定）
- 时间步限制（防止穿透）

## 🎨 美术规范

### 蒸汽朋克配色
```css
--color-primary: #a67c52;   /* 黄铜 */
--color-secondary: #8b5a2b; /* 木质 */
--color-dark: #3b2a1a;      /* 暗棕 */
--color-light: #ffd27f;     /* 蒸汽光 */
--color-accent: #305f63;    /* 铜绿 */
```

### 目标类型
- `wood` - 木箱（棕色）
- `copper` - 铜箱（黄铜色）
- `gear` - 齿轮箱（铜绿色）

## 🚀 下一步扩展

### 可选功能（已规划）
- [ ] **排行榜** - 云开发数据库 + 云函数
- [ ] **分享深度链接** - 携带levelId参数跳转
- [ ] **音效系统** - 发射/碰撞/胜利音效
- [ ] **粒子特效** - 摧毁爆炸/蒸汽喷发

### 内容扩展
- [ ] 关卡11-30（难度递增）
- [ ] 新目标类型（易碎/弹性/重型）
- [ ] 技能道具（二段加速/分裂/吸附）
- [ ] 每周挑战模式

## 📝 开发日志

**2025-12-17**
- ✅ 完成项目脚手架
- ✅ 实现核心工具模块（fit/storage/levels/physics/render）
- ✅ 实现三个页面（home/game/about）
- ✅ 完成10个关卡配置
- ✅ 实现完整游戏循环
- ✅ 本地存储与进度系统

**待办**
- [ ] 真机测试与性能调优
- [ ] OpenSpec 验证
- [ ] 内测与反馈收集

## 📄 相关文档

- 需求文档: `../docs_requirements_Version2.md`
- OpenSpec提案: `../openspec/changes/add-steampunk-sling-miniprogram/`
- 项目约定: `../openspec/project.md`
- 快速参考: `../QUICKREF.md`

---

**版本**: v1.0.0 MVP
**状态**: ✅ 核心功能已实现
**下一步**: 真机测试 → 验证 → 提交审核
