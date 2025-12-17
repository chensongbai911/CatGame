/**
 * level-loader.js - 关卡数据加载器
 * 支持从JSON文件动态加载关卡配置
 */

const constants = require('./constants');

/**
 * 关卡加载器类
 */
class LevelLoader {
  constructor() {
    this.cache = new Map(); // 缓存已加载的关卡
    this.loading = new Map(); // 正在加载的Promise
  }

  /**
   * 加载关卡数据
   * @param {number} levelId - 关卡ID
   * @returns {Promise<Object>} 关卡数据
   */
  async load (levelId) {
    // 检查缓存
    if (this.cache.has(levelId)) {
      return this.cache.get(levelId);
    }

    // 检查是否正在加载
    if (this.loading.has(levelId)) {
      return this.loading.get(levelId);
    }

    // 创建加载Promise
    const loadPromise = this._loadFromSource(levelId);
    this.loading.set(levelId, loadPromise);

    try {
      const levelData = await loadPromise;

      // 验证数据
      this._validateLevelData(levelData);

      // 缓存
      this.cache.set(levelId, levelData);

      return levelData;
    } catch (e) {
      if (constants.IS_DEV()) {
        console.error(`Failed to load level ${levelId}:`, e);
      }
      throw e;
    } finally {
      this.loading.delete(levelId);
    }
  }

  /**
   * 从数据源加载
   * @private
   */
  async _loadFromSource (levelId) {
    // 优先尝试从JSON文件加载
    try {
      return await this._loadFromJSON(levelId);
    } catch (jsonError) {
      // 降级到内置数据
      if (constants.IS_DEV()) {
        console.warn(`JSON load failed for level ${levelId}, using embedded data`);
      }
      return this._loadFromEmbedded(levelId);
    }
  }

  /**
   * 从JSON文件加载
   * @private
   */
  async _loadFromJSON (levelId) {
    return new Promise((resolve, reject) => {
      // 注意：微信小程序需要使用 wx.request 或本地文件
      // 这里使用require动态导入（需要预先配置）
      try {
        const levelData = require(`../data/levels/level-${levelId}.json`);
        resolve(levelData);
      } catch (e) {
        reject(e);
      }
    });
  }

  /**
   * 从内置数据加载（降级方案）
   * @private
   */
  _loadFromEmbedded (levelId) {
    const levelsData = require('./levels');
    const level = levelsData.getLevel(levelId);

    if (!level) {
      throw new Error(`Level ${levelId} not found`);
    }

    return level;
  }

  /**
   * 验证关卡数据
   * @private
   */
  _validateLevelData (data) {
    const required = ['id', 'name', 'ammo', 'targets', 'winCondition'];

    for (const field of required) {
      if (!(field in data)) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // 验证目标数组
    if (!Array.isArray(data.targets) || data.targets.length === 0) {
      throw new Error('Invalid targets array');
    }

    // 验证胜利条件
    if (!data.winCondition.destroyCount) {
      throw new Error('Invalid win condition');
    }
  }

  /**
   * 预加载多个关卡
   * @param {Array<number>} levelIds
   * @returns {Promise<Array>}
   */
  async preload (levelIds) {
    const promises = levelIds.map(id => this.load(id));
    return Promise.allSettled(promises);
  }

  /**
   * 清空缓存
   */
  clearCache () {
    this.cache.clear();
  }

  /**
   * 获取缓存统计
   * @returns {Object}
   */
  getCacheStats () {
    return {
      cached: this.cache.size,
      loading: this.loading.size,
      cacheKeys: Array.from(this.cache.keys())
    };
  }
}

// 创建全局实例
const levelLoader = new LevelLoader();

module.exports = {
  LevelLoader,
  levelLoader
};
