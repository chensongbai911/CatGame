# 微信小程序 Canvas 2D API 参考

## 重要差异说明

微信小程序的 Canvas 2D 与 Web Canvas API 有一些关键差异，需要特别注意。

## ⚠️ 动画循环（最重要）

### ❌ 错误用法（Web方式）
```javascript
// 全局的 requestAnimationFrame 在小程序中不存在
function loop() {
  // ... 绘制代码
  requestAnimationFrame(loop); // ❌ 报错！
}
```

### ✅ 正确用法（小程序方式）
```javascript
// 必须使用 canvas 实例的方法
function loop() {
  // ... 绘制代码
  this.animationId = this.canvas.requestAnimationFrame(loop);
}

// 取消动画
onUnload() {
  if (this.animationId && this.canvas) {
    this.canvas.cancelAnimationFrame(this.animationId);
  }
}
```

## 📋 获取 Canvas 实例

### 标准流程
```javascript
// 1. WXML中定义Canvas
<canvas type="2d" id="myCanvas" style="width:100%;height:100%"></canvas>

// 2. JS中获取节点
onReady() {
  const query = wx.createSelectorQuery();
  query.select('#myCanvas')
    .fields({ node: true, size: true })
    .exec((res) => {
      if (!res || !res[0]) return;

      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');

      // 3. 设置Canvas物理尺寸
      const dpr = wx.getSystemInfoSync().pixelRatio;
      canvas.width = res[0].width * dpr;
      canvas.height = res[0].height * dpr;
      ctx.scale(dpr, dpr);

      // 4. 保存实例供后续使用
      this.canvas = canvas;
      this.ctx = ctx;

      // 5. 开始绘制
      this.draw();
    });
}
```

## 🎨 绘制上下文方法

### 支持的标准方法
```javascript
// 路径绘制
ctx.beginPath()
ctx.moveTo(x, y)
ctx.lineTo(x, y)
ctx.arc(x, y, radius, startAngle, endAngle)
ctx.closePath()

// 填充与描边
ctx.fill()
ctx.stroke()

// 样式
ctx.fillStyle = 'red'
ctx.strokeStyle = '#000'
ctx.lineWidth = 2

// 渐变
const gradient = ctx.createLinearGradient(x0, y0, x1, y1)
gradient.addColorStop(0, 'red')
gradient.addColorStop(1, 'blue')
ctx.fillStyle = gradient

// 变换
ctx.save()
ctx.restore()
ctx.translate(x, y)
ctx.rotate(angle)
ctx.scale(x, y)
ctx.setTransform(a, b, c, d, e, f)

// 文本
ctx.fillText(text, x, y)
ctx.strokeText(text, x, y)
ctx.font = '20px sans-serif'
ctx.textAlign = 'center'
ctx.textBaseline = 'middle'

// 图片（需先加载）
const img = canvas.createImage()
img.src = 'path/to/image.png'
img.onload = () => {
  ctx.drawImage(img, x, y, width, height)
}
```

## 📐 坐标与缩放

### 像素密度适配（关键）
```javascript
// 获取设备像素比
const dpr = wx.getSystemInfoSync().pixelRatio;

// 方法1：全局缩放（推荐）
canvas.width = viewWidth * dpr;
canvas.height = viewHeight * dpr;
ctx.scale(dpr, dpr);
// 后续绘制使用逻辑坐标（px）

// 方法2：手动计算物理像素
canvas.width = viewWidth * dpr;
canvas.height = viewHeight * dpr;
// 所有绘制坐标需乘以 dpr
ctx.fillRect(x * dpr, y * dpr, w * dpr, h * dpr);
```

### 逻辑坐标映射
```javascript
// 定义逻辑分辨率
const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;

// 计算缩放比例
const scale = Math.min(
  canvas.width / LOGICAL_WIDTH,
  canvas.height / LOGICAL_HEIGHT
);

// 应用变换
ctx.scale(scale, scale);
// 后续使用 1280×720 坐标绘制
```

## 🖱️ 触控事件处理

### WXML绑定
```xml
<canvas
  type="2d"
  id="myCanvas"
  bindtouchstart="onTouchStart"
  bindtouchmove="onTouchMove"
  bindtouchend="onTouchEnd"
></canvas>
```

### JS处理（坐标转换）
```javascript
onTouchStart(e) {
  const touch = e.touches[0];

  // 获取触控点坐标（相对于Canvas）
  const x = touch.x;
  const y = touch.y;

  // 如果使用了缩放，需要转换到逻辑坐标
  const logicX = x / scale;
  const logicY = y / scale;

  // 如果使用了偏移（letterbox），需要减去偏移量
  const logicX = (x - offsetX) / scale;
  const logicY = (y - offsetY) / scale;
}
```

## ⚡ 性能优化

### 1. 分层绘制
```javascript
// 离屏Canvas缓存静态内容
createOffscreenCanvas() {
  const offscreen = wx.createOffscreenCanvas({
    type: '2d',
    width: this.canvas.width,
    height: this.canvas.height
  });
  const offCtx = offscreen.getContext('2d');

  // 绘制背景到离屏Canvas
  this.drawBackground(offCtx);

  return offscreen;
}

// 主循环中复用
draw() {
  // 绘制缓存的背景
  this.ctx.drawImage(this.backgroundCanvas, 0, 0);

  // 绘制动态内容
  this.drawDynamicObjects(this.ctx);
}
```

### 2. 减少状态切换
```javascript
// ❌ 频繁切换状态
targets.forEach(t => {
  ctx.fillStyle = t.color;
  ctx.fillRect(t.x, t.y, t.w, t.h);
});

// ✅ 按颜色分组绘制
const byColor = groupBy(targets, 'color');
Object.entries(byColor).forEach(([color, targets]) => {
  ctx.fillStyle = color;
  targets.forEach(t => {
    ctx.fillRect(t.x, t.y, t.w, t.h);
  });
});
```

### 3. 限制重绘区域
```javascript
// 仅清除需要更新的区域
ctx.clearRect(dirtyX, dirtyY, dirtyWidth, dirtyHeight);

// 而非全屏清除
ctx.clearRect(0, 0, canvas.width, canvas.height);
```

## 🐛 常见陷阱

### 1. 异步初始化
```javascript
// ❌ 错误：Canvas可能未初始化
onReady() {
  this.initCanvas();
  this.draw(); // ❌ canvas 还是 null
}

// ✅ 正确：在回调中使用
initCanvas() {
  query.select('#canvas').exec((res) => {
    this.canvas = res[0].node;
    this.draw(); // ✅ 确保已初始化
  });
}
```

### 2. 坐标系混淆
```javascript
// ❌ 混用物理像素和逻辑像素
canvas.width = 750; // 物理像素
ctx.fillRect(100, 100, 50, 50); // 逻辑像素？

// ✅ 统一使用逻辑像素
const dpr = wx.getSystemInfoSync().pixelRatio;
canvas.width = 375 * dpr;  // 物理像素
canvas.height = 667 * dpr;
ctx.scale(dpr, dpr);       // 缩放到逻辑像素
ctx.fillRect(100, 100, 50, 50); // 逻辑像素
```

### 3. 内存泄漏
```javascript
// ❌ 未取消动画循环
Page({
  onUnload() {
    // 页面卸载但动画继续运行
  }
});

// ✅ 正确清理
Page({
  onUnload() {
    if (this.animationId && this.canvas) {
      this.canvas.cancelAnimationFrame(this.animationId);
    }
  }
});
```

## 📚 官方文档

- [Canvas 2D API](https://developers.weixin.qq.com/miniprogram/dev/api/canvas/Canvas.html)
- [wx.createSelectorQuery](https://developers.weixin.qq.com/miniprogram/dev/api/wxml/wx.createSelectorQuery.html)
- [性能优化建议](https://developers.weixin.qq.com/miniprogram/dev/framework/performance/tips.html)

## ✅ 本项目实现

本项目中的实现示例：
- **Canvas初始化**：`pages/game/game.js` 第80行
- **动画循环**：`pages/game/game.js` 第140行
- **坐标适配**：`utils/fit.js`
- **渲染工具**：`utils/render.js`

---

**更新时间**: 2025-12-17
**适用版本**: 微信小程序基础库 ≥ 2.32
