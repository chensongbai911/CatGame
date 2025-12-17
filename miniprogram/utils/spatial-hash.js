/**
 * spatial-hash.js - 空间哈希网格
 * 优化碰撞检测，从O(n²)降低到O(n)
 */

const constants = require('./constants');

class SpatialHash {
  constructor(cellSize = constants.SPATIAL_HASH_CELL_SIZE) {
    this.cellSize = cellSize;
    this.grid = new Map();
  }

  /**
   * 获取物体所在的网格键
   * @param {number} x - X坐标
   * @param {number} y - Y坐标
   * @returns {string} 网格键
   */
  _getKey (x, y) {
    const cellX = Math.floor(x / this.cellSize);
    const cellY = Math.floor(y / this.cellSize);
    return `${cellX},${cellY}`;
  }

  /**
   * 获取物体占据的所有网格键
   * @param {Object} body - 物理体 {x, y, width?, height?, radius?}
   * @returns {Array<string>} 网格键数组
   */
  _getCellKeys (body) {
    const keys = [];

    if (body.type === 'circle') {
      // 圆形：计算包围盒
      const minX = body.x - body.radius;
      const maxX = body.x + body.radius;
      const minY = body.y - body.radius;
      const maxY = body.y + body.radius;

      const startCellX = Math.floor(minX / this.cellSize);
      const endCellX = Math.floor(maxX / this.cellSize);
      const startCellY = Math.floor(minY / this.cellSize);
      const endCellY = Math.floor(maxY / this.cellSize);

      for (let cx = startCellX; cx <= endCellX; cx++) {
        for (let cy = startCellY; cy <= endCellY; cy++) {
          keys.push(`${cx},${cy}`);
        }
      }
    } else if (body.type === 'rectangle') {
      // 矩形：计算覆盖的网格
      const minX = body.x;
      const maxX = body.x + body.width;
      const minY = body.y;
      const maxY = body.y + body.height;

      const startCellX = Math.floor(minX / this.cellSize);
      const endCellX = Math.floor(maxX / this.cellSize);
      const startCellY = Math.floor(minY / this.cellSize);
      const endCellY = Math.floor(maxY / this.cellSize);

      for (let cx = startCellX; cx <= endCellX; cx++) {
        for (let cy = startCellY; cy <= endCellY; cy++) {
          keys.push(`${cx},${cy}`);
        }
      }
    }

    return keys;
  }

  /**
   * 清空网格
   */
  clear () {
    this.grid.clear();
  }

  /**
   * 插入物体到网格
   * @param {Object} body - 物理体
   */
  insert (body) {
    if (!body || body.sleeping) {
      return;
    }

    const keys = this._getCellKeys(body);
    for (const key of keys) {
      if (!this.grid.has(key)) {
        this.grid.set(key, []);
      }
      this.grid.get(key).push(body);
    }
  }

  /**
   * 获取可能碰撞的物体列表
   * @param {Object} body - 查询的物理体
   * @returns {Array<Object>} 邻近物体数组（已去重）
   */
  getNearby (body) {
    if (!body) {
      return [];
    }

    const keys = this._getCellKeys(body);
    const nearby = new Set();

    for (const key of keys) {
      const cells = this.grid.get(key);
      if (cells) {
        for (const other of cells) {
          // 排除自己
          if (other !== body) {
            nearby.add(other);
          }
        }
      }
    }

    return Array.from(nearby);
  }

  /**
   * 批量构建网格（用于每帧开始时）
   * @param {Array<Object>} bodies - 所有物理体
   */
  build (bodies) {
    this.clear();
    for (const body of bodies) {
      this.insert(body);
    }
  }

  /**
   * 获取网格统计信息（调试用）
   * @returns {Object}
   */
  getStats () {
    const cellCount = this.grid.size;
    let totalBodies = 0;
    let maxBodiesPerCell = 0;

    for (const cell of this.grid.values()) {
      totalBodies += cell.length;
      maxBodiesPerCell = Math.max(maxBodiesPerCell, cell.length);
    }

    return {
      cellCount,
      totalBodies,
      maxBodiesPerCell,
      avgBodiesPerCell: cellCount > 0 ? (totalBodies / cellCount).toFixed(2) : 0
    };
  }
}

module.exports = SpatialHash;
