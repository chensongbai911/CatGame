// pages/game/game.js
const fit = require('../../utils/fit');
const physics = require('../../utils/physics');
const render = require('../../utils/render');
const storage = require('../../utils/storage');
const levelsData = require('../../utils/levels');
const audioManager = require('../../utils/audio');

const ANCHOR_X = 200; // 发射器锚点X
const ANCHOR_Y = 540; // 发射器锚点Y
const PROJECTILE_RADIUS = 20;
const LAUNCH_POWER_SCALE = 1.5; // 拖拽距离到速度的缩放系数
const SCORE_PER_DESTROY = 50;
const SCORE_PER_AMMO = 10;

Page({
  data: {
    showSettlement: false,
    gameWin: false,
    finalScore: 0,
    isNewRecord: false,
    showTutorial: false,
    tutorialText: ''
  },

  // 游戏状态
  levelId: 0,
  levelData: null,
  fitParams: null,
  canvas: null,
  ctx: null,

  // 游戏对象
  projectiles: [],
  targets: [],
  ammo: 0,
  score: 0,
  destroyCount: 0,

  // 输入状态
  dragging: false,
  dragStartX: 0,
  dragStartY: 0,
  dragCurrentX: 0,
  dragCurrentY: 0,

  // 游戏状态
  gameState: 'playing', // playing, settled
  animationId: null,
  lastTime: 0,

  // 特殊机制状态
  windForce: 0, // 当前风力 (-1 到 1)
  windChangeTimer: 0,
  movingPlatform: null,
  platformDirection: 1,
  currentGravity: physics.GRAVITY,
  explosions: [], // {x, y, startTime}
  showTutorial: false,

  onLoad (options) {
    this.levelId = parseInt(options.levelId) || 1;
    this.levelData = levelsData.getLevel(this.levelId);

    if (!this.levelData) {
      wx.showToast({
        title: '关卡不存在',
        icon: 'none'
      });
      setTimeout(() => wx.navigateBack(), 1500);
      return;
    }

    wx.setNavigationBarTitle({
      title: this.levelData.name
    });
  },

  onReady () {
    this.initCanvas();
  },

  onUnload () {
    if (this.animationId && this.canvas) {
      this.canvas.cancelAnimationFrame(this.animationId);
    }
  },

  /**
   * 初始化Canvas
   */
  initCanvas () {
    const query = wx.createSelectorQuery();
    query.select('#gameCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0]) {
          console.error('Canvas node not found');
          return;
        }

        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');

        // 获取屏幕像素比和窗口尺寸
        const deviceInfo = wx.getDeviceInfo();
        const windowInfo = wx.getWindowInfo();
        const dpr = deviceInfo.pixelRatio || 1;
        const { windowWidth, windowHeight } = windowInfo;

        // 设置Canvas物理尺寸
        canvas.width = windowWidth * dpr;
        canvas.height = windowHeight * dpr;

        // 计算适配参数
        this.fitParams = fit.computeFit(canvas.width, canvas.height);

        this.canvas = canvas;
        this.ctx = ctx;

        // 初始化游戏
        this.resetGame();
        this.startGameLoop();
      });
  },

  /**
   * 重置游戏
   */
  resetGame () {
    this.projectiles = [];
    this.targets = [];
    this.ammo = this.levelData.ammo;
    this.score = 0;
    this.destroyCount = 0;
    this.gameState = 'playing';
    this.dragging = false;
    this.explosions = [];

    // 创建目标（使用新的数据结构，支持自定义质量和弹性）
    this.levelData.targets.forEach(t => {
      const target = new physics.Rectangle(
        t.x, t.y, t.w, t.h,
        t.materialType || 'wood',
        t.mass || null,
        t.restitution || null
      );
      target.isObstacle = false; // 标记为目标
      this.targets.push(target);
    });

    // 创建障碍物（如果有）
    if (this.levelData.obstacles && this.levelData.obstacles.length > 0) {
      this.levelData.obstacles.forEach(o => {
        const obstacle = new physics.Rectangle(
          o.x, o.y, o.w, o.h,
          o.materialType || 'stone',
          o.mass || null,
          o.restitution || null
        );
        obstacle.isObstacle = true; // 标记为障碍物
        this.targets.push(obstacle); // 添加到targets数组以参与物理模拟
      });
    }

    // 初始化特殊机制
    const mechanics = this.levelData.specialMechanics || {};

    // 风力系统
    if (mechanics.wind) {
      this.windForce = mechanics.wind.force;
      this.windChangeTimer = 0;
    } else {
      this.windForce = 0;
    }

    // 移动平台
    if (mechanics.movingPlatform) {
      this.movingPlatform = { ...mechanics.movingPlatform };
      this.platformDirection = 1;
    } else {
      this.movingPlatform = null;
    }

    // 自定义重力
    this.currentGravity = mechanics.gravity || physics.GRAVITY;

    // 显示教程提示
    if (mechanics.tutorial) {
      this.setData({
        showTutorial: true,
        tutorialText: mechanics.tutorial
      });

      // 5秒后隐藏教程
      setTimeout(() => {
        this.setData({ showTutorial: false });
      }, 5000);
    }

    this.setData({ showSettlement: false });
  },

  /**
   * 开始游戏主循环
   */
  startGameLoop () {
    this.lastTime = Date.now();

    const loop = () => {
      const now = Date.now();
      let dt = (now - this.lastTime) / 1000;
      this.lastTime = now;

      // 限制dt最大值，防止穿透
      dt = Math.min(dt, 1 / 30);

      this.update(dt);
      this.draw();

      // 使用 canvas.requestAnimationFrame（微信小程序专用）
      this.animationId = this.canvas.requestAnimationFrame(loop);
    };

    loop();
  },

  /**
   * 更新游戏逻辑
   */
  update (dt) {
    if (this.gameState !== 'playing') return;

    // 更新特殊机制
    this.updateSpecialMechanics(dt);

    // 更新投射物
    this.projectiles.forEach(p => {
      // 注意: 重力在 p.update(dt) 中已经应用,这里只添加差值
      const gravityDiff = this.currentGravity - physics.GRAVITY;
      if (gravityDiff !== 0) {
        p.vy += gravityDiff * dt;
      }
      // 风力影响
      if (this.windForce !== 0) {
        p.vx += this.windForce * 200 * dt;
      }
      p.update(dt);
    });

    // 更新目标（使用自定义重力）
    this.targets.forEach(t => {
      if (!t.destroyed) {
        const originalGravity = physics.GRAVITY;
        physics.GRAVITY = this.currentGravity;
        t.update(dt);
        physics.GRAVITY = originalGravity;
      }
    });

    // 碰撞检测
    this.projectiles.forEach(proj => {
      // 与地板碰撞
      physics.resolveCircleFloor(proj);

      // 与目标碰撞
      this.targets.forEach(target => {
        if (!target.destroyed) {
          const hit = physics.resolveCircleRectCollision(proj, target);
          // 碰撞音效
          // if (hit) audioManager.play('hit', 0.3);
          // 如果击中炸弹并造成摧毁
          if (hit && target.materialType === 'bomb' && target.health <= 0) {
            this.triggerExplosion(target.x + target.width / 2, target.y + target.height / 2, target);
          }
        }
      });
    });

    // 目标与地板碰撞
    this.targets.forEach(target => {
      if (!target.destroyed) {
        physics.resolveRectFloor(target);
      }
    });

    // 检查目标摧毁（只统计非障碍物）
    this.targets.forEach(target => {
      if (!target.destroyed && physics.checkTargetDestroyed(target)) {
        target.destroyed = true;

        // 只有非障碍物才计入摧毁数和得分
        if (!target.isObstacle) {
          this.destroyCount++;
          this.score += SCORE_PER_DESTROY;
          // 摧毁音效
          // audioManager.play('destroy', 0.4);
        }

        // 炸弹触地爆炸
        if (target.materialType === 'bomb' && !target.exploded) {
          this.triggerExplosion(target.x + target.width / 2, target.y + target.height / 2, target);
        }
      }
    });

    // 更新爆炸效果
    this.explosions = this.explosions.filter(exp => {
      return Date.now() - exp.startTime < 500; // 爆炸持续500ms
    });

    // 清除飞出屏幕或静止的投射物
    this.projectiles = this.projectiles.filter(proj => {
      // 飞出屏幕边界 (逻辑坐标 1280x720, 留更大缓冲)
      if (proj.x < -100 || proj.x > 1380 || proj.y > 820) {
        return false;
      }

      // 计算速度
      const speed = Math.sqrt(proj.vx * proj.vx + proj.vy * proj.vy);

      // 只有真正静止在地板上才移除
      const isOnFloor = proj.y + proj.radius >= physics.FLOOR_Y - 1;
      if (isOnFloor && speed < 2) {
        return false;
      }

      return true;
    });

    // 检查胜负
    this.checkWinLose();
  },

  /**
   * 绘制画面
   */
  draw () {
    if (!this.ctx || !this.fitParams) {
      console.warn('Canvas not ready');
      return;
    }

    const ctx = this.ctx;
    const { logicalWidth, logicalHeight, scale, offsetX, offsetY } = this.fitParams;
    const dpr = wx.getDeviceInfo().pixelRatio || 1;

    // 保存当前状态
    ctx.save();

    // 应用transform
    ctx.scale(scale * dpr, scale * dpr);
    ctx.translate(offsetX / scale, offsetY / scale);

    // 清空画布
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    // 背景
    render.drawBackground(ctx, logicalWidth, logicalHeight);

    // 地板
    render.drawFloor(ctx, physics.FLOOR_Y, logicalWidth);

    // 移动平台
    if (this.movingPlatform) {
      render.drawMovingPlatform(ctx, this.movingPlatform);
    }

    // 目标
    this.targets.forEach(target => {
      if (!target.destroyed) {
        render.drawTarget(ctx, target);
      }
    });

    // 投射物
    this.projectiles.forEach(proj => {
      render.drawProjectile(ctx, {
        x: proj.x,
        y: proj.y,
        radius: proj.radius
      });
    });

    // 发射器
    render.drawLauncher(ctx, ANCHOR_X, ANCHOR_Y);

    // 爆炸效果
    this.explosions.forEach(exp => {
      const elapsed = Date.now() - exp.startTime;
      const progress = elapsed / 500; // 归一化到0-1
      render.drawExplosion(ctx, exp.x, exp.y, progress);
    });

    // 瞄准线
    if (this.dragging && this.gameState === 'playing') {
      render.drawAimLine(
        ctx,
        ANCHOR_X,
        ANCHOR_Y,
        this.dragCurrentX,
        this.dragCurrentY
      );
    }

    // 风力指示器
    if (this.windForce !== 0) {
      render.drawWindIndicator(ctx, 100, 100, this.windForce);
    }

    // HUD
    const targetCount = this.levelData.winCondition.destroyCount ||
      this.levelData.targets.length;
    render.drawHUD(ctx, {
      ammo: this.ammo,
      score: this.score,
      destroyCount: this.destroyCount,
      targetCount,
      levelName: this.levelData.name
    });

    // 恢复状态
    ctx.restore();
  },

  /**
   * 检查胜负
   */
  checkWinLose () {
    const winCondition = this.levelData.winCondition;
    let isWin = false;

    if (winCondition.destroyCount !== undefined) {
      isWin = this.destroyCount >= winCondition.destroyCount;
    } else if (winCondition.scoreThreshold !== undefined) {
      isWin = this.score >= winCondition.scoreThreshold;
    }

    if (isWin) {
      this.handleWin();
      return;
    }

    // 检查失败：弹药耗尽且没有活跃投射物
    if (this.ammo === 0) {
      const hasActiveProjectile = this.projectiles.some(p => !p.sleeping);
      if (!hasActiveProjectile) {
        this.handleLose();
      }
    }
  },

  /**
   * 处理胜利
   */
  handleWin () {
    if (this.gameState !== 'playing') return;

    this.gameState = 'settled';

    // 播放胜利音效
    // audioManager.play('win', 0.6);

    // 震动反馈
    wx.vibrateShort({
      type: 'heavy'
    });

    // 计算最终分数（含弹药奖励）
    const finalScore = this.score + this.ammo * SCORE_PER_AMMO;

    // 计算星级
    const targetScore = this.levelData.targets.length * SCORE_PER_DESTROY;
    const stars = storage.calculateStars(finalScore, targetScore);

    // 更新最高分和星级
    const { isNewRecord, isNewStars } = storage.updateHighScore(this.levelId, finalScore, stars);

    // 解锁下一关
    const hasNextLevel = this.levelId < levelsData.getLevelCount();
    if (hasNextLevel) {
      storage.unlockLevel(this.levelId + 1);
    }

    // 显示胜利提示
    setTimeout(() => {
      wx.showToast({
        title: '关卡通关！',
        icon: 'success',
        duration: 1500
      });
    }, 300);

    this.setData({
      showSettlement: true,
      gameWin: true,
      finalScore,
      stars,
      isNewRecord,
      isNewStars,
      hasNextLevel
    });
  },

  /**
   * 处理失败
   */
  handleLose () {
    if (this.gameState !== 'playing') return;

    this.gameState = 'settled';

    // 播放失败音效
    // audioManager.play('lose', 0.5);

    // 震动反馈
    wx.vibrateShort({
      type: 'medium'
    });

    // 显示失败提示
    setTimeout(() => {
      wx.showToast({
        title: '挑战失败',
        icon: 'none',
        duration: 1500
      });
    }, 300);

    this.setData({
      showSettlement: true,
      gameWin: false,
      finalScore: this.score,
      isNewRecord: false
    });
  },

  /**
   * 触控开始
   */
  onTouchStart (e) {
    if (this.gameState !== 'playing' || this.ammo <= 0) return;
    if (!e.touches || !e.touches[0]) return;
    if (!this.fitParams) return;

    const touch = e.touches[0];
    const dpr = wx.getDeviceInfo().pixelRatio || 1;

    // 验证触控坐标
    if (!isFinite(touch.x) || !isFinite(touch.y)) return;

    const logicPos = fit.screenToLogic(
      touch.x * dpr,
      touch.y * dpr,
      this.fitParams
    );

    // 验证逻辑坐标
    if (!isFinite(logicPos.x) || !isFinite(logicPos.y)) return;

    this.dragging = true;
    this.dragStartX = logicPos.x;
    this.dragStartY = logicPos.y;
    this.dragCurrentX = logicPos.x;
    this.dragCurrentY = logicPos.y;
  },  /**
   * 触控移动
   */
  onTouchMove (e) {
    if (!this.dragging) return;
    if (!e.touches || !e.touches[0]) return;
    if (!this.fitParams) return;

    const touch = e.touches[0];
    const dpr = wx.getDeviceInfo().pixelRatio || 1;

    // 验证触控坐标
    if (!isFinite(touch.x) || !isFinite(touch.y)) return;

    const logicPos = fit.screenToLogic(
      touch.x * dpr,
      touch.y * dpr,
      this.fitParams
    );

    // 验证逻辑坐标
    if (!isFinite(logicPos.x) || !isFinite(logicPos.y)) return;

    this.dragCurrentX = logicPos.x;
    this.dragCurrentY = logicPos.y;
  },  /**
   * 触控结束
   */
  onTouchEnd (e) {
    if (!this.dragging) return;

    this.dragging = false;

    // 验证拖拽坐标
    if (!isFinite(this.dragCurrentX) || !isFinite(this.dragCurrentY)) {
      console.warn('Invalid drag coordinates:', this.dragCurrentX, this.dragCurrentY);
      return;
    }

    // 计算发射向量（反向）
    const dx = ANCHOR_X - this.dragCurrentX;
    const dy = ANCHOR_Y - this.dragCurrentY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // 验证距离
    if (!isFinite(dist) || dist < 10) return;

    // 创建投射物
    const vx = dx * LAUNCH_POWER_SCALE;
    const vy = dy * LAUNCH_POWER_SCALE;

    // 验证速度
    if (!isFinite(vx) || !isFinite(vy)) {
      console.warn('Invalid velocity:', vx, vy);
      return;
    }

    const projectile = new physics.Circle(
      ANCHOR_X,
      ANCHOR_Y,
      PROJECTILE_RADIUS,
      vx,
      vy
    );

    this.projectiles.push(projectile);

    // 播放发射音效
    // audioManager.play('shoot', 0.5);
    this.ammo--;
  },

  /**
   * 重试
   */
  onRetry () {
    this.resetGame();
  },

  /**
   * 下一关
   */
  onNextLevel () {
    const nextLevelId = this.levelId + 1;
    if (nextLevelId <= levelsData.getLevelCount()) {
      // 重新加载下一关
      wx.redirectTo({
        url: `/pages/game/game?levelId=${nextLevelId}`
      });
    }
  },

  /**
   * 返回首页
   */
  onBackHome () {
    wx.navigateBack();
  },

  /**
   * 更新特殊机制
   */
  updateSpecialMechanics (dt) {
    const mechanics = this.levelData.specialMechanics || {};

    // 更新风力（随时间变化）
    if (mechanics.wind) {
      this.windChangeTimer += dt;
      if (this.windChangeTimer >= mechanics.wind.changeInterval / 1000) {
        this.windChangeTimer = 0;
        // 随机改变风向和风力
        this.windForce = (Math.random() * 2 - 1) * mechanics.wind.force;
      }
    }

    // 更新移动平台
    if (this.movingPlatform) {
      const platform = this.movingPlatform;
      const originalX = mechanics.movingPlatform.x;

      platform.x += platform.speed * this.platformDirection * dt;

      // 到达边界时反向
      if (platform.x <= originalX - platform.range / 2) {
        platform.x = originalX - platform.range / 2;
        this.platformDirection = 1;
      } else if (platform.x >= originalX + platform.range / 2) {
        platform.x = originalX + platform.range / 2;
        this.platformDirection = -1;
      }

      // 检查目标是否在平台上，如果是则移动目标
      this.targets.forEach(target => {
        if (!target.destroyed) {
          const onPlatform =
            target.x + target.width / 2 >= platform.x &&
            target.x + target.width / 2 <= platform.x + platform.w &&
            Math.abs(target.y + target.height - platform.y) < 5;

          if (onPlatform) {
            target.x += platform.speed * this.platformDirection * dt;
          }
        }
      });
    }
  },

  /**
   * 触发爆炸
   */
  triggerExplosion (x, y, bomb) {
    if (bomb.exploded) return; // 防止重复爆炸
    bomb.exploded = true;

    // 记录爆炸效果
    this.explosions.push({
      x: x,
      y: y,
      startTime: Date.now()
    });

    // 对范围内的目标造成伤害
    const affected = physics.createExplosion(x, y, bomb.explosionRadius || 100, this.targets);

    // 额外得分
    affected.forEach(target => {
      if (target.destroyed && !target.scored) {
        target.scored = true;
        this.score += SCORE_PER_DESTROY;
        this.destroyCount++;
      }
    });

    // 震动反馈
    wx.vibrateShort({
      type: 'heavy'
    });
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide () {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload () {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh () {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom () {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage () {
    const levelName = this.levelData ? this.levelData.name : '关卡';
    const score = this.score || 0;

    return {
      title: `我在《蒸汽工坊弹射》${levelName}得了${score}分，来挑战吧！`,
      path: `/pages/game/game?levelId=${this.levelId}`,
      imageUrl: '' // 可以后续添加分享图片
    };
  },

  /**
   * 用户点击右上角分享到朋友圈
   */
  onShareTimeline () {
    const levelName = this.levelData ? this.levelData.name : '关卡';
    const score = this.score || 0;

    return {
      title: `我在《蒸汽工坊弹射》${levelName}得了${score}分！`,
      query: `levelId=${this.levelId}`,
      imageUrl: ''
    };
  }
})
