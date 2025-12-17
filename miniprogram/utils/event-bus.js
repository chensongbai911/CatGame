/**
 * event-bus.js - 事件总线系统
 * 实现发布-订阅模式，解耦组件间通信
 */

const constants = require('./constants');

/**
 * 游戏事件类型枚举
 */
const GameEvents = {
  // 游戏生命周期
  GAME_START: 'game:start',
  GAME_PAUSE: 'game:pause',
  GAME_RESUME: 'game:resume',
  GAME_OVER: 'game:over',
  GAME_WIN: 'game:win',
  GAME_LOSE: 'game:lose',
  GAME_RESET: 'game:reset',

  // 物理事件
  PROJECTILE_LAUNCHED: 'projectile:launched',
  COLLISION_DETECTED: 'collision:detected',
  TARGET_DESTROYED: 'target:destroyed',
  EXPLOSION_TRIGGERED: 'explosion:triggered',

  // UI事件
  SCORE_UPDATED: 'score:updated',
  AMMO_CHANGED: 'ammo:changed',
  POWER_CHANGED: 'power:changed',

  // 教程事件
  TUTORIAL_START: 'tutorial:start',
  TUTORIAL_STEP: 'tutorial:step',
  TUTORIAL_COMPLETE: 'tutorial:complete',
  TUTORIAL_SKIP: 'tutorial:skip',

  // 结算事件
  SETTLEMENT_START: 'settlement:start',
  SETTLEMENT_CLOSE: 'settlement:close',

  // 存储事件
  PROGRESS_SAVED: 'progress:saved',
  PROGRESS_LOADED: 'progress:loaded',

  // 性能事件
  FPS_LOW: 'performance:fps_low',
  MEMORY_HIGH: 'performance:memory_high'
};

/**
 * 事件总线类
 */
class EventBus {
  constructor() {
    this.listeners = new Map();
    this.onceListeners = new Map();
    this.eventHistory = []; // 事件历史（调试用）
    this.maxHistorySize = 100;
  }

  /**
   * 订阅事件
   * @param {string} event - 事件名
   * @param {Function} handler - 处理函数
   * @param {Object} context - 上下文（this指向）
   * @returns {Function} 取消订阅函数
   */
  on (event, handler, context = null) {
    if (!event || typeof handler !== 'function') {
      if (constants.IS_DEV()) {
        console.error('Invalid event subscription:', event, handler);
      }
      return () => { };
    }

    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }

    const listener = { handler, context };
    this.listeners.get(event).push(listener);

    // 返回取消订阅函数
    return () => this.off(event, handler);
  }

  /**
   * 订阅一次性事件
   * @param {string} event - 事件名
   * @param {Function} handler - 处理函数
   * @param {Object} context - 上下文
   * @returns {Function} 取消订阅函数
   */
  once (event, handler, context = null) {
    if (!event || typeof handler !== 'function') {
      return () => { };
    }

    if (!this.onceListeners.has(event)) {
      this.onceListeners.set(event, []);
    }

    const listener = { handler, context };
    this.onceListeners.get(event).push(listener);

    return () => {
      const listeners = this.onceListeners.get(event);
      if (listeners) {
        const index = listeners.indexOf(listener);
        if (index > -1) {
          listeners.splice(index, 1);
        }
      }
    };
  }

  /**
   * 取消订阅
   * @param {string} event - 事件名
   * @param {Function} handler - 处理函数（可选，不传则移除所有）
   */
  off (event, handler = null) {
    if (!event) return;

    if (!handler) {
      // 移除该事件的所有监听器
      this.listeners.delete(event);
      this.onceListeners.delete(event);
      return;
    }

    // 移除指定处理函数
    const listeners = this.listeners.get(event);
    if (listeners) {
      const index = listeners.findIndex(l => l.handler === handler);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * 发布事件
   * @param {string} event - 事件名
   * @param {*} data - 事件数据
   */
  emit (event, data = null) {
    if (!event) return;

    // 记录事件历史（调试）
    if (constants.IS_DEV()) {
      this._recordEvent(event, data);
    }

    // 触发普通监听器
    const listeners = this.listeners.get(event);
    if (listeners && listeners.length > 0) {
      // 复制数组，防止在遍历时被修改
      [...listeners].forEach(({ handler, context }) => {
        try {
          handler.call(context, data);
        } catch (e) {
          if (constants.IS_DEV()) {
            console.error(`Event handler error for "${event}":`, e);
          }
        }
      });
    }

    // 触发一次性监听器
    const onceListeners = this.onceListeners.get(event);
    if (onceListeners && onceListeners.length > 0) {
      // 复制并清空
      const listeners = [...onceListeners];
      this.onceListeners.delete(event);

      listeners.forEach(({ handler, context }) => {
        try {
          handler.call(context, data);
        } catch (e) {
          if (constants.IS_DEV()) {
            console.error(`Once event handler error for "${event}":`, e);
          }
        }
      });
    }
  }

  /**
   * 记录事件历史
   * @private
   */
  _recordEvent (event, data) {
    this.eventHistory.push({
      event,
      data,
      timestamp: Date.now()
    });

    // 限制历史记录大小
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  /**
   * 获取事件历史（调试用）
   * @param {number} count - 获取最近N条
   * @returns {Array}
   */
  getHistory (count = 10) {
    return this.eventHistory.slice(-count);
  }

  /**
   * 获取所有监听器统计
   * @returns {Object}
   */
  getStats () {
    const stats = {
      totalEvents: this.listeners.size + this.onceListeners.size,
      regularListeners: 0,
      onceListeners: 0,
      eventDetails: {}
    };

    this.listeners.forEach((listeners, event) => {
      stats.regularListeners += listeners.length;
      stats.eventDetails[event] = {
        regular: listeners.length,
        once: 0
      };
    });

    this.onceListeners.forEach((listeners, event) => {
      stats.onceListeners += listeners.length;
      if (!stats.eventDetails[event]) {
        stats.eventDetails[event] = { regular: 0, once: 0 };
      }
      stats.eventDetails[event].once = listeners.length;
    });

    return stats;
  }

  /**
   * 清空所有监听器
   */
  clear () {
    this.listeners.clear();
    this.onceListeners.clear();
    this.eventHistory = [];
  }

  /**
   * 销毁事件总线
   */
  destroy () {
    this.clear();
  }
}

// 创建全局单例
const globalEventBus = new EventBus();

module.exports = {
  EventBus,
  GameEvents,
  eventBus: globalEventBus
};
