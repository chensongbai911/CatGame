// pages/game/game.js
const fit = require('../../utils/fit');
const physics = require('../../utils/physics');
const render = require('../../utils/render');
const storage = require('../../utils/storage');
const levelsData = require('../../utils/levels');
const audioManager = require('../../utils/audio');
const constants = require('../../utils/constants');
const { BatchUpdater } = require('../../utils/batch-update');
const { StateMachine } = require('../../utils/state-machine');
const { eventBus, GameEvents } = require('../../utils/event-bus');

// 从常量配置中获取
const ANCHOR_X = constants.ANCHOR_X;
const ANCHOR_Y = constants.ANCHOR_Y;
const PROJECTILE_RADIUS = constants.PROJECTILE_RADIUS;
const LAUNCH_POWER_SCALE = constants.LAUNCH_POWER_SCALE;
const SCORE_PER_DESTROY = constants.SCORE_PER_DESTROY;
const SCORE_PER_AMMO = constants.SCORE_PER_AMMO;

Page({
  data: {
    showSettlement: false,
    gameWin: false,
    finalScore: 0,
    isNewRecord: false,
    showTutorial: false,
    tutorialText: '',
    dragPower: 0, // 拖拽力度 0-1
    animatedScore: 0, // 动画分数
    starsAnimated: [false, false, false], // 星星动画状态
    showInteractiveTutorial: false, // 互动教程
    tutorialStep: 0, // 教程步骤 0-3
    showFailureHint: false, // 显示失败提示
    failureHintText: '' // 失败提示文本
  },

  // 批量更新工具
  batchUpdater: null,

  // 状态机
  stateMachine: null,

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
  dragPower: 0, // 当前力度 0-1
  lastVibrateTime: 0, // 上次震动时间戳

  // 游戏状态 (已被StateMachine替代,但保留用于向后兼容)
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
  showInteractiveTutorial: false,
  tutorialStep: 0,
  tutorialCompleted: false,

  onLoad (options) {
    // 初始化批量更新器
    this.batchUpdater = new BatchUpdater(this);

    // 初始化状态机
    this.stateMachine = new StateMachine(this);

    this.levelId = parseInt(options.levelId) || 1;

    // 异步加载关卡数据
    this.loadLevelData();
  },

  async loadLevelData () {
    try {
      // 尝试从JSON加载
      this.levelData = await levelsData.getLevel(this.levelId);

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

      // 检查是否需要显示新手教程
      if (this.levelId === 1 && storage.shouldShowTutorial()) {
        this.showInteractiveTutorial = true;
        this.stateMachine.transitionTo('tutorial');
      } else {
        this.stateMachine.transitionTo('playing');
      }
    } catch (error) {
      if (constants.IS_DEV()) {
        console.error('加载关卡失败:', error);
      }
      wx.showToast({
        title: '关卡加载失败',
        icon: 'none'
      });
      setTimeout(() => wx.navigateBack(), 1500);
    }
  },

  onReady () {
    this.initCanvas();
    this.setupEventListeners();
  },

  /**
   * 设置事件监听
   */
  setupEventListeners () {
    // 监听目标摧毁事件
    eventBus.on(GameEvents.TARGET_DESTROYED, (data) => {
      this.handleTargetDestroyed(data);
    });

    // 监听分数更新
    eventBus.on(GameEvents.SCORE_UPDATED, (data) => {
      if (constants.IS_DEV()) {
        console.log('分数更新:', data.score);
      }
    });

    // 监听游戏胜利
    eventBus.on(GameEvents.GAME_WIN, () => {
      audioManager.playSuccess();
      this.stateMachine.transitionTo('settled');
    });

    // 监听游戏失败
    eventBus.on(GameEvents.GAME_LOSE, () => {
      audioManager.playFail();
      this.stateMachine.transitionTo('settled');
    });

    // 监听教程完成
    eventBus.on(GameEvents.TUTORIAL_COMPLETED, () => {
      storage.setTutorialCompleted();
      this.stateMachine.transitionTo('playing');
    });
  },

  onUnload () {
    // 清理Canvas动画
    if (this.animationId && this.canvas) {
      this.canvas.cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }

    // 清理游戏对象，释放内存
    this.projectiles = [];
    this.targets = [];
    this.explosions = [];

    // 清理Canvas引用
    this.canvas = null;
    this.ctx = null;

    // 停止所有音效
    if (audioManager) {
      audioManager.stopAll();
    }

    // 清理批量更新器
    if (this.batchUpdater) {
      this.batchUpdater.destroy();
      this.batchUpdater = null;
    }

    // 清理事件监听
    eventBus.off(GameEvents.TARGET_DESTROYED);
    eventBus.off(GameEvents.SCORE_UPDATED);
    eventBus.off(GameEvents.GAME_WIN);
    eventBus.off(GameEvents.GAME_LOSE);
    eventBus.off(GameEvents.TUTORIAL_COMPLETED);

    // 清理状态机
    if (this.stateMachine) {
      this.stateMachine = null;
    }
  },

  /**
   * 处理目标摧毁事件
   */
  handleTargetDestroyed (data) {
    if (constants.IS_DEV()) {
      console.log('目标摧毁:', data);
    }

    // 触发震动反馈
    wx.vibrateShort({ type: 'light' });

    // 更新UI显示
    this.batchUpdater.update({
      score: this.score,
      destroyCount: this.destroyCount
    });

    // 检查胜利条件
    this.checkWinCondition();
  },
  /**
   * 初始化Canvas
   */
  initCanvas () {
    const query = wx.createSelectorQuery();
    query.select('#gameCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        // 错误处理：检查返回结果
        if (!res || !res[0]) {
          console.error('Canvas query failed: no result');
          wx.showModal({
            title: '初始化失败',
            content: '游戏画布加载失败，请重启小程序',
            showCancel: false,
            success: () => wx.navigateBack()
          });
          return;
        }

        const canvas = res[0].node;
        if (!canvas) {
          console.error('Canvas node not found');
          wx.showModal({
            title: '初始化失败',
            content: '游戏画布节点未找到，请重启小程序',
            showCancel: false,
            success: () => wx.navigateBack()
          });
          return;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          console.error('Canvas context creation failed');
          wx.showModal({
            title: '初始化失败',
            content: '无法创建画布上下文',
            showCancel: false,
            success: () => wx.navigateBack()
          });
          return;
        }

        // 获取屏幕像素比和窗口尺寸
        const deviceInfo = wx.getDeviceInfo();
        const windowInfo = wx.getWindowInfo();
        if (!deviceInfo || !windowInfo) {
          console.error('Failed to get device/window info');
          wx.showModal({
            title: '初始化失败',
            content: '无法获取设备信息',
            showCancel: false,
            success: () => wx.navigateBack()
          });
          return;
        }

        const dpr = deviceInfo.pixelRatio || 1;
        const { windowWidth, windowHeight } = windowInfo;

        if (!windowWidth || !windowHeight) {
          console.error('Invalid window size:', windowWidth, windowHeight);
          wx.showModal({
            title: '初始化失败',
            content: '窗口尺寸无效',
            showCancel: false,
            success: () => wx.navigateBack()
          });
          return;
        }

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
      this.batchUpdater.update({
        showTutorial: true,
        tutorialText: mechanics.tutorial
      }, true); // 立即更新

      // 5秒后隐藏教程
      setTimeout(() => {
        this.batchUpdater.update({ showTutorial: false }, true);
      }, 5000);
    }

    // 首次游玩显示互动教程
    if (this.showInteractiveTutorial) {
      setTimeout(() => {
        this.startInteractiveTutorial();
      }, 500);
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

          // 触发目标摧毁事件
          eventBus.emit(GameEvents.TARGET_DESTROYED, {
            target: target,
            score: this.score,
            destroyCount: this.destroyCount
          });

          // 摧毁音效
          // audioManager.play('destroy', 0.4);

          // 教程进度：完成摧毁
          if (this.gameState === 'tutorial' && this.tutorialStep === 2) {
            setTimeout(() => {
              this.completeTutorial();
            }, 1000);
          }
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

    // 背景和地板（静态元素）
    render.drawBackground(ctx, logicalWidth, logicalHeight);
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
    if (this.dragging && (this.gameState === 'playing' || this.gameState === 'tutorial')) {
      render.drawAimLine(
        ctx,
        ANCHOR_X,
        ANCHOR_Y,
        this.dragCurrentX,
        this.dragCurrentY,
        this.dragPower || 0 // 传递力度用于颜色和预测
      );
    }

    // 风力指示器
    if (this.windForce !== 0) {
      render.drawWindIndicator(ctx, 100, 100, this.windForce);
    }

    // HUD - 教程模式下不绘制,避免遮挡教程弹框
    if (this.gameState !== 'tutorial') {
      const targetCount = this.levelData.winCondition.destroyCount ||
        this.levelData.targets.length;
      render.drawHUD(ctx, {
        ammo: this.ammo,
        score: this.score,
        destroyCount: this.destroyCount,
        targetCount,
        levelName: this.levelData.name,
        dragPower: this.dragPower || 0 // 传递拖拽力度
      });
    }

    // 恢复状态
    ctx.restore();
  },

  /**
   * 检查胜负
   */
  /**
   * 检查胜利条件
   */
  checkWinCondition () {
    const winCondition = this.levelData.winCondition;
    let isWin = false;

    if (winCondition.destroyCount !== undefined) {
      isWin = this.destroyCount >= winCondition.destroyCount;
    } else if (winCondition.scoreThreshold !== undefined) {
      isWin = this.score >= winCondition.scoreThreshold;
    }

    if (isWin) {
      // 触发胜利事件
      eventBus.emit(GameEvents.GAME_WIN, {
        score: this.score,
        destroyCount: this.destroyCount,
        ammo: this.ammo
      });
      this.handleWin();
    }
  },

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
        // 触发失败事件
        eventBus.emit(GameEvents.GAME_LOSE, {
          score: this.score,
          destroyCount: this.destroyCount
        });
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

    // 延迟显示结算界面，确保动画完成
    setTimeout(() => {
      this.setData({
        showSettlement: true,
        gameWin: true,
        finalScore,
        stars,
        isNewRecord,
        isNewStars,
        hasNextLevel,
        animatedScore: 0,
        starsAnimated: [false, false, false]
      }, () => {
        // 触发星星动画
        this.animateStars();
        // 触发分数滚动动画
        this.animateScore();
      });
    }, 500);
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

    // 记录失败次数并获取提示
    const failureCount = storage.recordFailure(this.levelId);
    const hint = this.getFailureHint(failureCount);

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
      isNewRecord: false,
      showFailureHint: hint.show,
      failureHintText: hint.text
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

    // 开始拖拽时轻微震动
    wx.vibrateShort({ type: 'light' });

    this.dragging = true;
    this.dragStartX = logicPos.x;
    this.dragStartY = logicPos.y;
    this.dragCurrentX = logicPos.x;
    this.dragCurrentY = logicPos.y;
    this.dragPower = 0; // 记录力度
    this.lastVibrateTime = 0; // 上次震动时间
  },

  /**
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

    // 计算拖拽力度(0-1)
    const dx = ANCHOR_X - logicPos.x;
    const dy = ANCHOR_Y - logicPos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    this.dragPower = Math.min(dist / 300, 1); // 归一化到0-1

    // 力度达到80%时震动提示
    const now = Date.now();
    if (this.dragPower >= 0.8 && now - this.lastVibrateTime > 500) {
      wx.vibrateShort({ type: 'medium' });
      this.lastVibrateTime = now;
    }

    // 教程进度：完成第一次拖拽
    if (this.gameState === 'tutorial' && this.tutorialStep === 0 && this.dragPower > 0.3) {
      this.nextTutorialStep();
    }
  },

  /**
   * 触控结束
   */
  onTouchEnd (e) {
    if (!this.dragging) return;

    this.dragging = false;

    // 验证拖拽坐标
    if (!isFinite(this.dragCurrentX) || !isFinite(this.dragCurrentY)) {
      if (__wxConfig && __wxConfig.envVersion === 'develop') {
        console.warn('Invalid drag coordinates:', this.dragCurrentX, this.dragCurrentY);
      }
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
      if (__wxConfig && __wxConfig.envVersion === 'develop') {
        console.warn('Invalid velocity:', vx, vy);
      }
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

    // 发射时强力震动
    wx.vibrateShort({ type: 'heavy' });

    // 播放发射音效
    // audioManager.play('shoot', 0.5);
    this.ammo--;
    this.dragPower = 0;

    // 教程进度：完成发射
    if (this.gameState === 'tutorial' && this.tutorialStep === 1) {
      this.nextTutorialStep();
    }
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
   * 星星弹出动画
   */
  animateStars () {
    const stars = this.data.stars || 0;
    const starsAnimated = [false, false, false];

    // 依次弹出星星
    for (let i = 0; i < stars; i++) {
      setTimeout(() => {
        starsAnimated[i] = true;
        this.setData({ starsAnimated: [...starsAnimated] });

        // 每颗星星弹出时震动
        wx.vibrateShort({ type: 'light' });
      }, i * 200 + 300);
    }
  },

  /**
   * 分数滚动动画
   */
  animateScore () {
    const finalScore = this.data.finalScore;
    const duration = 1000; // 1秒滚动
    const steps = 30;
    const increment = finalScore / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= finalScore) {
        current = finalScore;
        clearInterval(timer);
      }
      this.setData({ animatedScore: Math.floor(current) });
    }, duration / steps);
  },

  /**
   * 开始互动教程
   */
  startInteractiveTutorial () {
    this.tutorialStep = 0;
    this.batchUpdater.update({
      showInteractiveTutorial: true,
      tutorialStep: 0
    }, true);
    this.gameState = 'tutorial';
  },

  /**
   * 下一步教程
   */
  nextTutorialStep () {
    this.tutorialStep++;
    this.batchUpdater.update({ tutorialStep: this.tutorialStep }, true);

    if (this.tutorialStep >= 3) {
      // 教程完成
      this.completeTutorial();
    }
  },

  /**
   * 完成教程
   */
  completeTutorial () {
    storage.markTutorialCompleted();
    this.tutorialCompleted = true;
    this.batchUpdater.update({ showInteractiveTutorial: false }, true);
    this.gameState = 'playing';

    wx.showToast({
      title: '教程完成！开始游戏',
      icon: 'success',
      duration: 1500
    });
  },

  /**
   * 跳过教程
   */
  skipTutorial () {
    storage.markTutorialCompleted();
    this.tutorialCompleted = true;
    this.batchUpdater.update({ showInteractiveTutorial: false }, true);
    this.gameState = 'playing';
  },

  /**
   * 获取失败提示
   */
  getFailureHint (failureCount) {
    const hints = [
      { show: false, text: '' }, // 第1次失败不提示
      { show: true, text: '💡 尝试调整发射角度，击中箱子的侧面更容易推倒' },
      { show: true, text: '💡 注意力度控制，拖得越远力量越大' },
      { show: true, text: '💡 观察目标的材质，木头最容易摧毁' },
      { show: true, text: '💡 可以利用连锁反应，一次击倒多个目标' }
    ];

    const index = Math.min(failureCount - 1, hints.length - 1);
    return hints[index] || hints[hints.length - 1];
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
