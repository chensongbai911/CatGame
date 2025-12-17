/**
 * state-machine.js - 游戏状态机
 * 管理游戏不同状态的转换和行为
 */

const constants = require('./constants');
const { eventBus, GameEvents } = require('./event-bus');

/**
 * 状态基类
 */
class GameState {
  constructor(name, context) {
    this.name = name;
    this.context = context; // 游戏上下文（Page实例）
  }

  /**
   * 进入状态
   */
  enter () {
    if (constants.IS_DEV()) {
      console.log(`[StateMachine] Enter state: ${this.name}`);
    }
  }

  /**
   * 退出状态
   */
  exit () {
    if (constants.IS_DEV()) {
      console.log(`[StateMachine] Exit state: ${this.name}`);
    }
  }

  /**
   * 更新状态（每帧调用）
   * @param {number} dt - 时间步长
   */
  update (dt) {
    // 子类重写
  }

  /**
   * 渲染状态
   */
  render () {
    // 子类重写
  }

  /**
   * 处理输入
   * @param {string} inputType - 输入类型
   * @param {Object} data - 输入数据
   */
  handleInput (inputType, data) {
    // 子类重写
  }
}

/**
 * 教程状态
 */
class TutorialState extends GameState {
  constructor(context) {
    super(constants.GAME_STATES.TUTORIAL, context);
    this.step = 0;
  }

  enter () {
    super.enter();
    this.step = 0;
    this.context.tutorialStep = 0;

    // 发布教程开始事件
    eventBus.emit(GameEvents.TUTORIAL_START, { levelId: this.context.levelId });

    // 禁用HUD渲染
    this.context.renderHUD = false;
  }

  exit () {
    super.exit();
    this.context.renderHUD = true;
  }

  update (dt) {
    // 教程状态下不更新物理
  }

  handleInput (inputType, data) {
    if (inputType === 'nextStep') {
      this.step++;
      eventBus.emit(GameEvents.TUTORIAL_STEP, { step: this.step });

      if (this.step >= 3) {
        this.context.stateMachine.transitionTo(constants.GAME_STATES.PLAYING);
        eventBus.emit(GameEvents.TUTORIAL_COMPLETE);
      }
    } else if (inputType === 'skip') {
      this.context.stateMachine.transitionTo(constants.GAME_STATES.PLAYING);
      eventBus.emit(GameEvents.TUTORIAL_SKIP);
    }
  }
}

/**
 * 游玩状态
 */
class PlayingState extends GameState {
  constructor(context) {
    super(constants.GAME_STATES.PLAYING, context);
  }

  enter () {
    super.enter();
    eventBus.emit(GameEvents.GAME_START, {
      levelId: this.context.levelId,
      ammo: this.context.ammo
    });
  }

  update (dt) {
    if (!this.context.ctx || !this.context.canvas) {
      return;
    }

    // 更新物理
    this.context.updatePhysics(dt);

    // 检查游戏结束条件
    this.checkGameEnd();
  }

  render () {
    if (!this.context.ctx) return;

    // 调用游戏的渲染逻辑
    this.context.renderGame();
  }

  handleInput (inputType, data) {
    switch (inputType) {
      case 'touchStart':
        this.context.onDragStart(data);
        break;
      case 'touchMove':
        this.context.onDragMove(data);
        break;
      case 'touchEnd':
        this.context.onDragEnd(data);
        break;
      case 'pause':
        this.context.stateMachine.transitionTo(constants.GAME_STATES.PAUSED);
        break;
    }
  }

  checkGameEnd () {
    const ctx = this.context;

    // 胜利条件
    if (ctx.destroyCount >= ctx.levelData.winCondition.destroyCount) {
      this.context.stateMachine.transitionTo(constants.GAME_STATES.SETTLED);
      return;
    }

    // 失败条件：弹药耗尽且所有投射物静止
    if (ctx.ammo <= 0) {
      const allSleeping = ctx.projectiles.every(p => p.sleeping);
      if (allSleeping && ctx.destroyCount < ctx.levelData.winCondition.destroyCount) {
        this.context.stateMachine.transitionTo(constants.GAME_STATES.SETTLED);
      }
    }
  }
}

/**
 * 暂停状态
 */
class PausedState extends GameState {
  constructor(context) {
    super(constants.GAME_STATES.PAUSED, context);
  }

  enter () {
    super.enter();
    eventBus.emit(GameEvents.GAME_PAUSE);
  }

  exit () {
    super.exit();
    eventBus.emit(GameEvents.GAME_RESUME);
  }

  update (dt) {
    // 暂停状态不更新
  }

  handleInput (inputType, data) {
    if (inputType === 'resume') {
      this.context.stateMachine.transitionTo(constants.GAME_STATES.PLAYING);
    }
  }
}

/**
 * 结算状态
 */
class SettledState extends GameState {
  constructor(context) {
    super(constants.GAME_STATES.SETTLED, context);
  }

  enter () {
    super.enter();

    const ctx = this.context;
    const isWin = ctx.destroyCount >= ctx.levelData.winCondition.destroyCount;

    // 发布游戏结束事件
    if (isWin) {
      eventBus.emit(GameEvents.GAME_WIN, {
        levelId: ctx.levelId,
        score: ctx.score,
        destroyCount: ctx.destroyCount
      });
    } else {
      eventBus.emit(GameEvents.GAME_LOSE, {
        levelId: ctx.levelId,
        score: ctx.score,
        destroyCount: ctx.destroyCount
      });
    }

    // 显示结算页面
    setTimeout(() => {
      ctx.showSettlementPage(isWin);
    }, constants.SETTLEMENT_DELAY);
  }

  update (dt) {
    // 结算状态继续更新物理（让物体落稳）
    this.context.updatePhysics(dt);
  }

  handleInput (inputType, data) {
    if (inputType === 'retry') {
      this.context.stateMachine.transitionTo(constants.GAME_STATES.PLAYING);
      this.context.resetGame();
      eventBus.emit(GameEvents.GAME_RESET);
    } else if (inputType === 'close') {
      eventBus.emit(GameEvents.SETTLEMENT_CLOSE);
    }
  }
}

/**
 * 状态机
 */
class StateMachine {
  constructor(context) {
    this.context = context;
    this.currentState = null;
    this.states = new Map();

    // 注册所有状态
    this.registerState(new TutorialState(context));
    this.registerState(new PlayingState(context));
    this.registerState(new PausedState(context));
    this.registerState(new SettledState(context));
  }

  /**
   * 注册状态
   * @param {GameState} state
   */
  registerState (state) {
    this.states.set(state.name, state);
  }

  /**
   * 转换到新状态
   * @param {string} stateName
   */
  transitionTo (stateName) {
    const newState = this.states.get(stateName);
    if (!newState) {
      if (constants.IS_DEV()) {
        console.error(`[StateMachine] State not found: ${stateName}`);
      }
      return;
    }

    // 退出当前状态
    if (this.currentState) {
      this.currentState.exit();
    }

    // 进入新状态
    this.currentState = newState;
    this.currentState.enter();
  }

  /**
   * 更新当前状态
   * @param {number} dt
   */
  update (dt) {
    if (this.currentState) {
      this.currentState.update(dt);
    }
  }

  /**
   * 渲染当前状态
   */
  render () {
    if (this.currentState) {
      this.currentState.render();
    }
  }

  /**
   * 处理输入
   * @param {string} inputType
   * @param {Object} data
   */
  handleInput (inputType, data) {
    if (this.currentState) {
      this.currentState.handleInput(inputType, data);
    }
  }

  /**
   * 获取当前状态名
   * @returns {string}
   */
  getCurrentStateName () {
    return this.currentState ? this.currentState.name : null;
  }

  /**
   * 检查是否在某个状态
   * @param {string} stateName
   * @returns {boolean}
   */
  isInState (stateName) {
    return this.currentState && this.currentState.name === stateName;
  }

  /**
   * 销毁状态机
   */
  destroy () {
    if (this.currentState) {
      this.currentState.exit();
    }
    this.states.clear();
    this.currentState = null;
  }
}

module.exports = {
  GameState,
  StateMachine,
  TutorialState,
  PlayingState,
  PausedState,
  SettledState
};
