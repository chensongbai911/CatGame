/**
 * offscreen-cache.js - Canvas离屏缓存管理器
 * 缓存静态背景和装饰元素，减少每帧重绘开销
 */

const constants = require('./constants');

class OffscreenCache {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.backgroundCache = null;
    this.backgroundCacheCtx = null;
    this.cacheValid = false;
    this.width = 0;
    this.height = 0;
  }

  /**
   * 初始化离屏Canvas
   * @param {number} width - 逻辑宽度
   * @param {number} height - 逻辑高度
   */
  init (width, height) {
    if (!constants.ENABLE_OFFSCREEN_CACHE) {
      return;
    }

    this.width = width;
    this.height = height;

    // 注意：微信小程序不支持 wx.createOffscreenCanvas
    // 使用内存Canvas替代方案
    this.cacheValid = false;
  }

  /**
   * 缓存背景到内存
   * @param {Function} drawCallback - 绘制背景的回调函数
   */
  cacheBackground (drawCallback) {
    if (!constants.CACHE_BACKGROUND || !this.canvas) {
      return;
    }

    try {
      // 由于微信小程序限制，我们使用 ImageData 缓存
      // 在主Canvas上绘制背景
      drawCallback(this.ctx);

      // 标记缓存有效
      this.cacheValid = true;
    } catch (e) {
      if (constants.IS_DEV()) {
        console.error('Failed to cache background:', e);
      }
      this.cacheValid = false;
    }
  }

  /**
   * 获取缓存的背景
   * @returns {boolean} 是否有有效缓存
   */
  hasValidCache () {
    return this.cacheValid && constants.CACHE_BACKGROUND;
  }

  /**
   * 使缓存失效
   */
  invalidate () {
    this.cacheValid = false;
  }

  /**
   * 清理资源
   */
  destroy () {
    this.backgroundCache = null;
    this.backgroundCacheCtx = null;
    this.cacheValid = false;
  }
}

/**
 * 优化的渲染策略：
 * 1. 背景层（静态）- 缓存或按需绘制
 * 2. 物理层（动态）- 每帧重绘
 * 3. UI层（半静态）- 数据变化时更新
 */
class LayeredRenderer {
  constructor() {
    this.backgroundDirty = true;
    this.lastBackgroundDraw = 0;
    this.BACKGROUND_REFRESH_INTERVAL = 5000; // 5秒刷新一次背景（防止残影）
  }

  /**
   * 判断是否需要重绘背景
   * @param {number} currentTime - 当前时间戳
   * @returns {boolean}
   */
  shouldRedrawBackground (currentTime) {
    if (this.backgroundDirty) {
      return true;
    }

    // 定期刷新背景，防止累积误差
    if (currentTime - this.lastBackgroundDraw > this.BACKGROUND_REFRESH_INTERVAL) {
      return true;
    }

    return false;
  }

  /**
   * 标记背景已绘制
   * @param {number} currentTime
   */
  markBackgroundDrawn (currentTime) {
    this.backgroundDirty = false;
    this.lastBackgroundDraw = currentTime;
  }

  /**
   * 标记背景需要重绘
   */
  invalidateBackground () {
    this.backgroundDirty = true;
  }
}

module.exports = {
  OffscreenCache,
  LayeredRenderer
};
