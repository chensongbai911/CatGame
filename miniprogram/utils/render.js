/**
 * render.js - 渲染工具
 * 提供背景、目标、投射物、HUD等绘制函数
 */

const constants = require('./constants');
const { LayeredRenderer } = require('./offscreen-cache');

// 创建分层渲染器实例
const layeredRenderer = new LayeredRenderer();

/**
 * 绘制背景（蒸汽朋克风格）
 * @param {CanvasRenderingContext2D} ctx - 画布上下文
 * @param {number} width - 逻辑宽度
 * @param {number} height - 逻辑高度
 * @param {number} currentTime - 当前时间戳（用于缓存判断）
 */
function drawBackground (ctx, width, height, currentTime = 0) {
  // 检查是否需要重绘背景
  if (!layeredRenderer.shouldRedrawBackground(currentTime)) {
    return; // 跳过重绘，使用现有背景
  }

  // 渐变背景
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, constants.COLORS.bgLight);
  gradient.addColorStop(1, constants.COLORS.bgDark);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // 简单的齿轮装饰（占位，后续可用图片替代）
  ctx.save();
  ctx.strokeStyle = 'rgba(166, 124, 82, 0.2)';
  ctx.lineWidth = 2;

  // 左上角齿轮
  drawGear(ctx, 100, 100, 40, 8);
  // 右上角齿轮
  drawGear(ctx, width - 100, 100, 50, 10);

  ctx.restore();

  // 标记背景已绘制
  layeredRenderer.markBackgroundDrawn(currentTime);
}

/**
 * 绘制齿轮装饰
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x - 中心X
 * @param {number} y - 中心Y
 * @param {number} radius - 半径
 * @param {number} teeth - 齿数
 */
function drawGear (ctx, x, y, radius, teeth) {
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const angle = (i / teeth) * Math.PI * 2;
    const nextAngle = ((i + 0.5) / teeth) * Math.PI * 2;

    const x1 = x + Math.cos(angle) * radius;
    const y1 = y + Math.sin(angle) * radius;
    const x2 = x + Math.cos(nextAngle) * (radius * 0.8);
    const y2 = y + Math.sin(nextAngle) * (radius * 0.8);

    if (i === 0) {
      ctx.moveTo(x1, y1);
    } else {
      ctx.lineTo(x1, y1);
    }
    ctx.lineTo(x2, y2);
  }
  ctx.closePath();
  ctx.stroke();
}

/**
 * 绘制地板
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} y - 地板Y坐标
 * @param {number} width - 宽度
 */
function drawFloor (ctx, y = constants.FLOOR_Y, width = constants.LOGICAL_WIDTH) {
  ctx.save();

  // 钢板纹理（渐变模拟）
  const gradient = ctx.createLinearGradient(0, y - 20, 0, y + 20);
  gradient.addColorStop(0, '#5a4a3a');
  gradient.addColorStop(0.5, '#4a3a2a');
  gradient.addColorStop(1, '#3a2a1a');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, y, width, 140);

  // 铆钉装饰
  ctx.fillStyle = '#6a5a4a';
  for (let x = 50; x < width; x += 100) {
    ctx.beginPath();
    ctx.arc(x, y + 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * 绘制圆形投射物
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} circle - {x, y, radius}
 */
function drawProjectile (ctx, circle) {
  // 验证数值有效性
  if (!isFinite(circle.x) || !isFinite(circle.y) || !isFinite(circle.radius)) {
    // 仅在开发环境警告
    if (__wxConfig && __wxConfig.envVersion === 'develop') {
      console.warn('Invalid projectile values:', circle);
    }
    return;
  }

  ctx.save();

  // 球体渐变
  const gradient = ctx.createRadialGradient(
    circle.x - circle.radius * 0.3,
    circle.y - circle.radius * 0.3,
    circle.radius * 0.1,
    circle.x,
    circle.y,
    circle.radius
  );
  gradient.addColorStop(0, '#ffd27f');
  gradient.addColorStop(1, '#a67c52');

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
  ctx.fill();

  // 描边
  ctx.strokeStyle = '#8b5a2b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

/**
 * 绘制矩形目标/障碍
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} rect - {x, y, width, height, materialType, health, isObstacle}
 */
function drawTarget (ctx, rect) {
  ctx.save();

  // 根据材质类型选择颜色和效果
  let color, accentColor, pattern;
  switch (rect.materialType) {
    case 'wood':
      color = rect.isObstacle ? '#6b4a2b' : '#8b5a2b';
      accentColor = '#a0692f';
      pattern = 'wood';
      break;
    case 'copper':
      color = rect.isObstacle ? '#866c42' : '#a67c52';
      accentColor = '#c89968';
      pattern = 'metal';
      break;
    case 'gear':
      color = '#305f63';
      accentColor = '#4a8a90';
      pattern = 'gear';
      break;
    case 'glass':
      color = 'rgba(173, 216, 230, 0.6)'; // 半透明蓝色
      accentColor = 'rgba(135, 206, 250, 0.8)';
      pattern = 'glass';
      break;
    case 'stone':
      color = '#696969';
      accentColor = '#808080';
      pattern = 'stone';
      break;
    case 'bomb':
      color = '#8b0000'; // 深红色
      accentColor = '#ff4500'; // 橙红色
      pattern = 'bomb';
      break;
    default:
      color = '#8b5a2b';
      accentColor = '#a0692f';
      pattern = 'wood';
  }

  // 计算健康度比例（用于视觉反馈）
  const maxHealth = rect.materialType === 'wood' ? 50 :
    rect.materialType === 'copper' ? 100 :
      rect.materialType === 'gear' ? 150 :
        rect.materialType === 'glass' ? 20 :
          rect.materialType === 'stone' ? 500 :
            rect.materialType === 'bomb' ? 30 : 50;
  const healthRatio = rect.health / maxHealth;

  // 障碍物使用更暗的颜色和加粗边框
  if (rect.isObstacle) {
    ctx.globalAlpha = 0.9;
  } else {
    // 主体颜色（受损时变暗）
    if (healthRatio < 0.3) {
      ctx.globalAlpha = 0.7; // 严重受损
    } else if (healthRatio < 0.6) {
      ctx.globalAlpha = 0.85; // 轻度受损
    }
  }

  ctx.fillStyle = color;
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);

  // 根据材质绘制特殊效果
  switch (pattern) {
    case 'glass':
      // 玻璃：高光效果
      const glassGradient = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.width, rect.y + rect.height);
      glassGradient.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
      glassGradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
      ctx.fillStyle = glassGradient;
      ctx.fillRect(rect.x, rect.y, rect.width / 2, rect.height);
      break;

    case 'metal':
      // 金属：光泽条纹
      ctx.fillStyle = accentColor;
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(rect.x + i * rect.width / 3, rect.y, rect.width / 6, rect.height);
      }
      break;

    case 'gear':
      // 齿轮：绘制小齿轮图案
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rect.x + rect.width / 2, rect.y + rect.height / 2, Math.min(rect.width, rect.height) / 3, 0, Math.PI * 2);
      ctx.stroke();
      break;

    case 'stone':
      // 石头：粗糙纹理
      ctx.fillStyle = accentColor;
      for (let i = 0; i < 5; i++) {
        const rx = rect.x + Math.random() * rect.width;
        const ry = rect.y + Math.random() * rect.height;
        ctx.fillRect(rx, ry, 3, 3);
      }
      break;

    case 'bomb':
      // 炸弹：脉动红光效果
      const time = Date.now() / 200;
      const pulse = Math.sin(time) * 0.3 + 0.7;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = accentColor;
      ctx.fillRect(rect.x + rect.width / 4, rect.y + rect.height / 4,
        rect.width / 2, rect.height / 2);
      ctx.globalAlpha = 1;

      // 绘制引线
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rect.x + rect.width / 2, rect.y);
      ctx.lineTo(rect.x + rect.width / 2, rect.y - 10);
      ctx.stroke();
      break;

    case 'wood':
    default:
      // 木头：木纹
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rect.x, rect.y + rect.height / 2);
      ctx.lineTo(rect.x + rect.width, rect.y + rect.height / 2);
      ctx.moveTo(rect.x + rect.width / 2, rect.y);
      ctx.lineTo(rect.x + rect.width / 2, rect.y + rect.height);
      ctx.stroke();
  }

  ctx.globalAlpha = 1;

  // 描边（障碍物加粗）
  ctx.strokeStyle = '#3b2a1a';
  ctx.lineWidth = rect.isObstacle ? 3 : 2;
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);

  // 受损裂纹效果（障碍物不显示裂纹）
  if (!rect.isObstacle && healthRatio < 0.5) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rect.x + rect.width * 0.3, rect.y);
    ctx.lineTo(rect.x + rect.width * 0.4, rect.y + rect.height);
    ctx.moveTo(rect.x + rect.width * 0.7, rect.y);
    ctx.lineTo(rect.x + rect.width * 0.6, rect.y + rect.height);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * 绘制发射器
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x - 发射器位置X
 * @param {number} y - 发射器位置Y
 */
function drawLauncher (ctx, x, y) {
  ctx.save();

  // 底座
  ctx.fillStyle = '#4a3a2a';
  ctx.fillRect(x - 40, y + 20, 80, 30);

  // 炮管
  ctx.fillStyle = '#6b5a4a';
  ctx.fillRect(x - 15, y - 40, 30, 60);

  // 炮口
  ctx.fillStyle = '#8b7a6a';
  ctx.beginPath();
  ctx.arc(x, y, 25, 0, Math.PI * 2);
  ctx.fill();

  // 内圈
  ctx.fillStyle = '#2a1a0a';
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * 绘制瞄准线
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} startX - 起点X
 * @param {number} startY - 起点Y
 * @param {number} endX - 终点X（拖拽点）
 * @param {number} endY - 终点Y
 * @param {number} power - 力度 0-1，可选
 */
function drawAimLine (ctx, startX, startY, endX, endY, power = 0) {
  ctx.save();

  // 反向绘制（拖拽反方向为发射方向）
  const dx = startX - endX;
  const dy = startY - endY;
  const visualEndX = startX + dx;
  const visualEndY = startY + dy;

  // 根据力度改变颜色
  let lineColor = '#ffd27f';
  if (power > 0.8) {
    lineColor = '#ff5722';
  } else if (power > 0.5) {
    lineColor = '#ff9800';
  }

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 5]);

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(visualEndX, visualEndY);
  ctx.stroke();

  // 绘制轨迹预测点
  if (power > 0.2) {
    const dist = Math.sqrt(dx * dx + dy * dy);
    const vx = dx * 1.5;
    const vy = dy * 1.5;

    ctx.fillStyle = lineColor;
    ctx.globalAlpha = 0.4;

    // 简单的抛物线预测点(5个点)
    for (let i = 1; i <= 5; i++) {
      const t = i * 0.1;
      const px = startX + vx * t;
      const py = startY + vy * t + 0.5 * 900 * t * t; // 重力加速度900

      if (py < 720) { // 不超出屏幕
        ctx.beginPath();
        ctx.arc(px, py, 4 - i * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // 箭头
  const angle = Math.atan2(dy, dx);
  const arrowSize = 15;
  ctx.fillStyle = lineColor;
  ctx.beginPath();
  ctx.moveTo(visualEndX, visualEndY);
  ctx.lineTo(
    visualEndX - arrowSize * Math.cos(angle - Math.PI / 6),
    visualEndY - arrowSize * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    visualEndX - arrowSize * Math.cos(angle + Math.PI / 6),
    visualEndY - arrowSize * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * 绘制HUD
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} data - {ammo, score, destroyCount, targetCount, levelName}
 */
function drawHUD (ctx, data) {
  ctx.save();

  // HUD位置改为右上角 - 加宽以容纳提示文字
  const bgWidth = 480;
  const bgHeight = 330;
  const rightMargin = 1280 - bgWidth - 15; // 右上角定位

  // 渐变背景板 - 更有质感
  const gradient = ctx.createLinearGradient(rightMargin, 15, rightMargin, 15 + bgHeight);
  gradient.addColorStop(0, 'rgba(20, 15, 10, 0.92)');
  gradient.addColorStop(1, 'rgba(40, 30, 20, 0.92)');
  ctx.fillStyle = gradient;
  ctx.fillRect(rightMargin, 15, bgWidth, bgHeight);

  // 双重边框效果
  ctx.strokeStyle = 'rgba(255, 210, 127, 0.8)';
  ctx.lineWidth = 4;
  ctx.strokeRect(rightMargin, 15, bgWidth, bgHeight);

  ctx.strokeStyle = 'rgba(255, 210, 127, 0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(rightMargin + 6, 21, bgWidth - 12, bgHeight - 12);

  let yPos = 58;
  const textMargin = rightMargin + 28;
  const lineSpacing = 48;

  ctx.textAlign = 'left';

  // 关卡名称 - 超大加粗
  if (data.levelName) {
    ctx.font = 'bold 38px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffd27f';
    // 双重阴影增强立体感
    ctx.shadowColor = 'rgba(0, 0, 0, 1)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillText(data.levelName, textMargin, yPos);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.shadowBlur = 0;
    yPos += lineSpacing;
  }

  // 弹药 - 超清晰,弹药不足时闪烁警告
  ctx.font = 'bold 40px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  // 弹药<=1时红色闪烁
  const isLowAmmo = data.ammo <= 1;
  const blinkTime = Date.now() % 1000;
  const shouldBlink = isLowAmmo && blinkTime < 500;

  if (shouldBlink) {
    ctx.fillStyle = '#ff4444';
    // 添加红色光晕
    ctx.shadowColor = 'rgba(255, 68, 68, 0.8)';
    ctx.shadowBlur = 12;
  } else {
    ctx.fillStyle = isLowAmmo ? '#ffaa44' : '#ffe4b3';
    ctx.shadowColor = 'rgba(0, 0, 0, 1)';
    ctx.shadowBlur = 6;
  }

  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  const ammoText = `弹药: ${data.ammo}`;
  ctx.fillText(ammoText, textMargin, yPos);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
  yPos += lineSpacing;

  // 目标进度 - 最大最清晰,接近完成时金色高亮
  const progressText = `摧毁: ${data.destroyCount}/${data.targetCount}`;
  ctx.font = 'bold 42px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  // 进度>=80%时金色高亮
  const progress = data.destroyCount / data.targetCount;
  const isNearComplete = progress >= 0.8 && progress < 1.0;

  if (data.destroyCount >= data.targetCount) {
    // 完成时青色
    ctx.fillStyle = '#5fffd7';
    ctx.shadowColor = 'rgba(0, 0, 0, 1)';
    ctx.shadowBlur = 6;
  } else if (isNearComplete) {
    // 接近完成时金色渐变
    const gradient = ctx.createLinearGradient(textMargin, yPos - 30, textMargin, yPos + 10);
    gradient.addColorStop(0, '#ffd700');
    gradient.addColorStop(0.5, '#ffed4e');
    gradient.addColorStop(1, '#ffd700');
    ctx.fillStyle = gradient;
    // 金色光晕
    ctx.shadowColor = 'rgba(255, 215, 0, 0.6)';
    ctx.shadowBlur = 10;
  } else {
    ctx.fillStyle = '#ffe4b3';
    ctx.shadowColor = 'rgba(0, 0, 0, 1)';
    ctx.shadowBlur = 6;
  }

  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  ctx.fillText(progressText, textMargin, yPos);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
  yPos += lineSpacing;

  // 分数 - 加强对比
  ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#d9b892';
  ctx.shadowColor = 'rgba(0, 0, 0, 1)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  const scoreText = `分数: ${data.score}`;
  ctx.fillText(scoreText, textMargin, yPos);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
  yPos += lineSpacing + 5;

  // 分隔线 - 更明显
  ctx.strokeStyle = 'rgba(255, 210, 127, 0.5)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(textMargin, yPos);
  ctx.lineTo(rightMargin + bgWidth - 28, yPos);
  ctx.stroke();
  yPos += 30;

  // 力度计显示(拖拽时)
  if (data.dragPower > 0) {
    ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffe4b3';
    ctx.shadowColor = 'rgba(0, 0, 0, 1)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 1.5;
    ctx.shadowOffsetY = 1.5;
    ctx.fillText('力度:', textMargin, yPos);

    // 力度条
    const barWidth = 200;
    const barHeight = 18;
    const barX = textMargin + 65;
    const barY = yPos - 16;

    // 背景
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(barX, barY, barWidth, barHeight);

    // 力度填充(渐变)
    const powerGradient = ctx.createLinearGradient(barX, barY, barX + barWidth * data.dragPower, barY);
    if (data.dragPower < 0.5) {
      powerGradient.addColorStop(0, '#4CAF50');
      powerGradient.addColorStop(1, '#8BC34A');
    } else if (data.dragPower < 0.8) {
      powerGradient.addColorStop(0, '#FFC107');
      powerGradient.addColorStop(1, '#FF9800');
    } else {
      powerGradient.addColorStop(0, '#FF5722');
      powerGradient.addColorStop(1, '#F44336');
    }
    ctx.fillStyle = powerGradient;
    ctx.fillRect(barX, barY, barWidth * data.dragPower, barHeight);

    // 边框
    ctx.strokeStyle = '#ffd27f';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.shadowBlur = 0;

    yPos += 40;
  }

  ctx.restore();
}

/**
 * 绘制结算遮罩
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - 逻辑宽度
 * @param {number} height - 逻辑高度
 * @param {object} result - {win: boolean, score: number}
 */
function drawSettlement (ctx, width, height, result) {
  ctx.save();

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, width, height);

  // 标题
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const title = result.win ? '胜利!' : '失败';
  const titleColor = result.win ? '#ffd27f' : '#ff6b6b';

  ctx.strokeStyle = '#000';
  ctx.lineWidth = 6;
  ctx.strokeText(title, width / 2, height / 2 - 80);
  ctx.fillStyle = titleColor;
  ctx.fillText(title, width / 2, height / 2 - 80);

  // 分数
  ctx.font = '32px sans-serif';
  const scoreText = `得分: ${result.score}`;
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 4;
  ctx.strokeText(scoreText, width / 2, height / 2);
  ctx.fillStyle = '#fff';
  ctx.fillText(scoreText, width / 2, height / 2);

  ctx.restore();
}

/**
 * 绘制爆炸效果
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x - 爆炸中心X
 * @param {number} y - 爆炸中心Y
 * @param {number} progress - 爆炸进度 0-1
 */
function drawExplosion (ctx, x, y, progress) {
  ctx.save();

  const maxRadius = 100;
  const radius = maxRadius * progress;
  const alpha = 1 - progress;

  // 外层火焰
  const outerGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  outerGradient.addColorStop(0, `rgba(255, 100, 0, ${alpha * 0.8})`);
  outerGradient.addColorStop(0.5, `rgba(255, 50, 0, ${alpha * 0.5})`);
  outerGradient.addColorStop(1, `rgba(255, 0, 0, 0)`);

  ctx.fillStyle = outerGradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // 内层白光
  const innerRadius = radius * 0.5;
  const innerGradient = ctx.createRadialGradient(x, y, 0, x, y, innerRadius);
  innerGradient.addColorStop(0, `rgba(255, 255, 200, ${alpha})`);
  innerGradient.addColorStop(1, `rgba(255, 200, 0, 0)`);

  ctx.fillStyle = innerGradient;
  ctx.beginPath();
  ctx.arc(x, y, innerRadius, 0, Math.PI * 2);
  ctx.fill();

  // 冲击波
  if (progress < 0.5) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * 绘制移动平台
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} platform - {x, y, width, height}
 */
function drawMovingPlatform (ctx, platform) {
  ctx.save();

  // 平台主体（蒸汽朋克风格）
  const gradient = ctx.createLinearGradient(platform.x, platform.y,
    platform.x, platform.y + platform.height);
  gradient.addColorStop(0, '#4a4a4a');
  gradient.addColorStop(0.5, '#2a2a2a');
  gradient.addColorStop(1, '#4a4a4a');

  ctx.fillStyle = gradient;
  ctx.fillRect(platform.x, platform.y, platform.width, platform.height);

  // 铆钉装饰
  ctx.fillStyle = '#666';
  const rivetSize = 4;
  for (let i = 0; i < platform.width; i += 20) {
    ctx.beginPath();
    ctx.arc(platform.x + i, platform.y + platform.height / 2, rivetSize, 0, Math.PI * 2);
    ctx.fill();
  }

  // 边框
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2;
  ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);

  ctx.restore();
}

/**
 * 绘制风力指示器
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x - 位置X
 * @param {number} y - 位置Y
 * @param {number} windForce - 风力 (-1 到 1)
 */
function drawWindIndicator (ctx, x, y, windForce) {
  ctx.save();

  // 背景圆
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();

  // 风向箭头
  const arrowLength = Math.abs(windForce) * 20;
  const direction = windForce > 0 ? 1 : -1;

  ctx.strokeStyle = windForce > 0 ? '#88ccff' : '#ffcc88';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + arrowLength * direction, y);
  ctx.stroke();

  // 箭头头部
  ctx.beginPath();
  ctx.moveTo(x + arrowLength * direction, y);
  ctx.lineTo(x + (arrowLength - 5) * direction, y - 5);
  ctx.lineTo(x + (arrowLength - 5) * direction, y + 5);
  ctx.closePath();
  ctx.fillStyle = windForce > 0 ? '#88ccff' : '#ffcc88';
  ctx.fill();

  // 风力文本
  ctx.fillStyle = '#fff';
  ctx.font = '12px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(`${(windForce * 100).toFixed(0)}%`, x, y + 45);

  ctx.restore();
}

/**
 * 绘制教程界面（在Canvas内）
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - 逻辑宽度
 * @param {number} height - 逻辑高度
 * @param {string} tutorialText - 关卡提示文本
 */
function drawTutorial (ctx, width, height, tutorialText) {
  ctx.save();

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.90)';
  ctx.fillRect(0, 0, width, height);

  // 教程框尺寸
  const boxWidth = 700;
  const boxHeight = 500;
  const boxX = (width - boxWidth) / 2;
  const boxY = (height - boxHeight) / 2;

  // 背景渐变
  const gradient = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxHeight);
  gradient.addColorStop(0, '#3a2a1f');
  gradient.addColorStop(1, '#2a1a0f');
  ctx.fillStyle = gradient;

  // 圆角矩形
  const radius = 20;
  ctx.beginPath();
  ctx.moveTo(boxX + radius, boxY);
  ctx.lineTo(boxX + boxWidth - radius, boxY);
  ctx.quadraticCurveTo(boxX + boxWidth, boxY, boxX + boxWidth, boxY + radius);
  ctx.lineTo(boxX + boxWidth, boxY + boxHeight - radius);
  ctx.quadraticCurveTo(boxX + boxWidth, boxY + boxHeight, boxX + boxWidth - radius, boxY + boxHeight);
  ctx.lineTo(boxX + radius, boxY + boxHeight);
  ctx.quadraticCurveTo(boxX, boxY + boxHeight, boxX, boxY + boxHeight - radius);
  ctx.lineTo(boxX, boxY + radius);
  ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
  ctx.closePath();
  ctx.fill();

  // 边框
  ctx.strokeStyle = '#ffd27f';
  ctx.lineWidth = 5;
  ctx.stroke();

  // 内发光效果
  ctx.shadowColor = 'rgba(255, 210, 127, 0.3)';
  ctx.shadowBlur = 15;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // 标题
  ctx.fillStyle = '#ffd27f';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 8;
  ctx.fillText('🎯 游戏规则', width / 2, boxY + 70);
  ctx.shadowBlur = 0;

  // 分隔线
  ctx.strokeStyle = 'rgba(255, 210, 127, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(boxX + 50, boxY + 100);
  ctx.lineTo(boxX + boxWidth - 50, boxY + 100);
  ctx.stroke();

  // 规则列表
  ctx.font = '28px sans-serif';
  ctx.fillStyle = '#e8d4b8';
  ctx.textAlign = 'left';
  const rules = [
    '✅ 击中浅色箱子让它掉落触地',
    '✅ 触地后箱子被摧毁才算成功',
    '⚠️ 深色障碍物无法摧毁'
  ];

  let yPos = boxY + 150;
  rules.forEach(rule => {
    ctx.fillText(rule, boxX + 50, yPos);
    yPos += 60;
  });

  // 关卡提示（高亮显示）
  if (tutorialText) {
    yPos += 20;

    // 提示背景框
    ctx.fillStyle = 'rgba(78, 205, 196, 0.15)';
    ctx.fillRect(boxX + 30, yPos - 40, boxWidth - 60, 70);

    ctx.strokeStyle = '#4ecdc4';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX + 30, yPos - 40, boxWidth - 60, 70);

    // 提示文字
    ctx.fillStyle = '#4ecdc4';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('💡 本关提示:', boxX + 50, yPos);

    ctx.fillStyle = '#88e8e0';
    ctx.font = '24px sans-serif';
    ctx.fillText(tutorialText, boxX + 50, yPos + 28);
  }

  // 按钮
  const btnWidth = 280;
  const btnHeight = 60;
  const btnX = (width - btnWidth) / 2;
  const btnY = boxY + boxHeight - 90;

  // 按钮背景渐变
  const btnGradient = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnHeight);
  btnGradient.addColorStop(0, '#ffd27f');
  btnGradient.addColorStop(1, '#d4a574');

  // 按钮圆角矩形
  const btnRadius = 30;
  ctx.beginPath();
  ctx.moveTo(btnX + btnRadius, btnY);
  ctx.lineTo(btnX + btnWidth - btnRadius, btnY);
  ctx.quadraticCurveTo(btnX + btnWidth, btnY, btnX + btnWidth, btnY + btnRadius);
  ctx.lineTo(btnX + btnWidth, btnY + btnHeight - btnRadius);
  ctx.quadraticCurveTo(btnX + btnWidth, btnY + btnHeight, btnX + btnWidth - btnRadius, btnY + btnHeight);
  ctx.lineTo(btnX + btnRadius, btnY + btnHeight);
  ctx.quadraticCurveTo(btnX, btnY + btnHeight, btnX, btnY + btnHeight - btnRadius);
  ctx.lineTo(btnX, btnY + btnRadius);
  ctx.quadraticCurveTo(btnX, btnY, btnX + btnRadius, btnY);
  ctx.closePath();

  ctx.fillStyle = btnGradient;
  ctx.fill();

  // 按钮阴影
  ctx.shadowColor = 'rgba(255, 210, 127, 0.5)';
  ctx.shadowBlur = 15;
  ctx.fill();
  ctx.shadowBlur = 0;

  // 按钮边框
  ctx.strokeStyle = '#a67c52';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 按钮文字
  ctx.fillStyle = '#3b2a1a';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('点击屏幕开始游戏', width / 2, btnY + 40);

  ctx.restore();
}

/**
 * 绘制蒸汽喷射效果
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} progress - 0到1
 */
function drawSteam (ctx, x, y, progress) {
  ctx.save();

  const height = 60 * progress;
  const width = 30 + 20 * progress;
  const alpha = 1 - progress * 0.7;

  // 蒸汽烟雾
  const gradient = ctx.createLinearGradient(x, y, x, y - height);
  gradient.addColorStop(0, `rgba(200, 200, 200, ${alpha * 0.3})`);
  gradient.addColorStop(0.5, `rgba(220, 220, 220, ${alpha * 0.5})`);
  gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

  ctx.fillStyle = gradient;

  // 绘制多个圆形烟雾
  for (let i = 0; i < 3; i++) {
    const offset = i * 20 * progress;
    const radius = width / 2;
    ctx.beginPath();
    ctx.arc(x, y - offset, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

module.exports = {
  drawBackground,
  drawFloor,
  drawProjectile,
  drawTarget,
  drawLauncher,
  drawAimLine,
  drawHUD,
  drawSettlement,
  drawGear,
  drawExplosion,
  drawMovingPlatform,
  drawWindIndicator,
  drawTutorial,
  drawSteam
};

