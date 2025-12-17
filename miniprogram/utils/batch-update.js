/**
 * batch-update.js - setData批量更新工具
 * 合并多个setData调用，减少视图层通信开销
 */

class BatchUpdater {
  constructor(page) {
    this.page = page;
    this.pendingUpdates = {};
    this.updateTimer = null;
    this.updateDelay = 16; // 约一帧的时间
  }

  /**
   * 添加待更新的数据
   * @param {Object} data - 要更新的数据
   * @param {boolean} immediate - 是否立即更新
   */
  update (data, immediate = false) {
    if (!data || typeof data !== 'object') {
      return;
    }

    // 合并数据
    Object.assign(this.pendingUpdates, data);

    if (immediate) {
      this.flush();
    } else {
      this._scheduleUpdate();
    }
  }

  /**
   * 计划批量更新
   */
  _scheduleUpdate () {
    if (this.updateTimer) {
      return;
    }

    this.updateTimer = setTimeout(() => {
      this.flush();
    }, this.updateDelay);
  }

  /**
   * 立即执行批量更新
   */
  flush () {
    if (this.updateTimer) {
      clearTimeout(this.updateTimer);
      this.updateTimer = null;
    }

    if (Object.keys(this.pendingUpdates).length === 0) {
      return;
    }

    // 执行setData
    if (this.page && this.page.setData) {
      this.page.setData(this.pendingUpdates);
    }

    // 清空待更新数据
    this.pendingUpdates = {};
  }

  /**
   * 取消待处理的更新
   */
  cancel () {
    if (this.updateTimer) {
      clearTimeout(this.updateTimer);
      this.updateTimer = null;
    }
    this.pendingUpdates = {};
  }

  /**
   * 销毁
   */
  destroy () {
    this.cancel();
    this.page = null;
  }
}

/**
 * 节流函数 - 限制函数调用频率
 * @param {Function} func - 要节流的函数
 * @param {number} wait - 等待时间（ms）
 * @returns {Function}
 */
function throttle (func, wait = 100) {
  let timeout = null;
  let previous = 0;

  return function (...args) {
    const now = Date.now();
    const remaining = wait - (now - previous);

    if (remaining <= 0 || remaining > wait) {
      if (timeout) {
        clearTimeout(timeout);
        timeout = null;
      }
      previous = now;
      func.apply(this, args);
    } else if (!timeout) {
      timeout = setTimeout(() => {
        previous = Date.now();
        timeout = null;
        func.apply(this, args);
      }, remaining);
    }
  };
}

/**
 * 防抖函数 - 延迟执行，重复调用会重置计时器
 * @param {Function} func - 要防抖的函数
 * @param {number} wait - 等待时间（ms）
 * @returns {Function}
 */
function debounce (func, wait = 100) {
  let timeout = null;

  return function (...args) {
    if (timeout) {
      clearTimeout(timeout);
    }

    timeout = setTimeout(() => {
      func.apply(this, args);
      timeout = null;
    }, wait);
  };
}

module.exports = {
  BatchUpdater,
  throttle,
  debounce
};
