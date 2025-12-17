/**
 * levels.js - 关卡配置数据
 * 基于需求文档 docs_requirements_Version2.md
 *
 * 坐标系:1280×720,左上为(0,0),Y向下
 * 地面高度:690 (720 - 30)
 * 发射器位置:(200, 540)
 *
 * 优先从JSON文件加载,作为内存数据的fallback
 */

const levelLoader = require('./level-loader');

/**
 * 关卡数据结构:
 * {
 *   id: number,
 *   name: string,
 *   description: string,
 *   ammo: number,
 *   targets: [{x, y, w, h, materialType, mass?, restitution?}],
 *   obstacles: [{x, y, w, h, materialType, mass?, restitution?}],
 *   winCondition: {destroyCount?: number, scoreThreshold?: number},
 *   specialMechanics?: {...}
 * }
 */

const LEVELS = [
  // ==================== L1-L3: 基础操控与抛物线直觉 ====================

  // Level 1 — 工坊入门
  {
    id: 1,
    name: '工坊入门',
    description: '学习拖拽蓄力与瞄准',
    hint: '本关提供瞄准线辅助,摧毁2个目标即可过关',
    ammo: 4,
    targets: [
      // 地面2个轻箱 - 移到左侧
      { x: 200, y: 620, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      { x: 300, y: 620, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      // 上方1个轻箱 - 移到左侧
      { x: 250, y: 540, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 }
    ],
    obstacles: [],
    winCondition: { destroyCount: 2 },
    specialMechanics: {
      tutorial: '向下拖拽蓄力,松手发射!命中箱子让它们触地即可摧毁。',
      aimLine: true
    }
  },

  // Level 2 — 双箱对撞
  {
    id: 2,
    name: '双箱对撞',
    description: '推倒相邻目标',
    hint: '利用箱子间的碰撞连锁摧毁,摧毁3个目标过关',
    ammo: 4,
    targets: [
      // 左侧2箱
      { x: 200, y: 620, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      { x: 280, y: 620, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      // 中间2箱(稍重)
      { x: 400, y: 540, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 },
      { x: 480, y: 540, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 }
    ],
    obstacles: [],
    winCondition: { destroyCount: 3 },
    specialMechanics: {
      tutorial: '击中一侧,利用碰撞推倒另一侧的箱子!',
      aimLine: true
    }
  },

  // Level 3 — 高台试射
  {
    id: 3,
    name: '高台试射',
    description: '学习高弧线射击',
    hint: '用高抛物线越过平台,摧毁2个目标',
    ammo: 4,
    targets: [
      // 高台上2个目标
      { x: 200, y: 380, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      { x: 280, y: 380, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      // 平台下方1个目标
      { x: 220, y: 620, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 }
    ],
    obstacles: [
      // 高台(重型平台)
      { x: 160, y: 460, w: 260, h: 30, materialType: 'stone', mass: 10, restitution: 0.05 }
    ],
    winCondition: { destroyCount: 2 },
    specialMechanics: {
      tutorial: '用高弧线越过平台,击中上方的目标!',
      aimLine: true
    }
  },

  // ==================== L4-L6: 桥梁/高台/护盾结构 ====================

  // Level 4 — 铜梁桥
  {
    id: 4,
    name: '铜梁桥',
    description: '击垮桥梁支撑点',
    hint: '击毁立柱让横梁崩塌,摧毁3个目标',
    ammo: 4,
    targets: [
      // 桥上2个目标
      { x: 300, y: 440, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      { x: 380, y: 440, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 },
      // 地面1个诱饵目标
      { x: 320, y: 620, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 }
    ],
    obstacles: [
      // 左立柱
      { x: 280, y: 520, w: 20, h: 180, materialType: 'copper', mass: 8, restitution: 0.05 },
      // 右立柱
      { x: 400, y: 520, w: 20, h: 180, materialType: 'copper', mass: 8, restitution: 0.05 },
      // 顶部横梁
      { x: 260, y: 420, w: 180, h: 20, materialType: 'copper', mass: 10, restitution: 0.05 }
    ],
    winCondition: { destroyCount: 3 },
    specialMechanics: {
      tutorial: '击中横梁或立柱的薄弱点,让桥梁坍塌!',
      aimLine: true
    }
  },

  // Level 5 — 木箱堆叠
  {
    id: 5,
    name: '木箱堆叠',
    description: '击倒多层堆叠',
    hint: '击中底层边角让塔倾倒,摧毁4个目标',
    ammo: 5,
    targets: [
      // 底层3箱
      { x: 150, y: 620, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      { x: 230, y: 620, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      { x: 310, y: 620, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      // 中层2箱
      { x: 190, y: 540, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      { x: 270, y: 540, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      // 顶层1箱
      { x: 230, y: 460, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 }
    ],
    obstacles: [],
    winCondition: { destroyCount: 4 },
    specialMechanics: {
      tutorial: '击中底层边角,让整个塔倒塌!',
      aimLine: true
    }
  },

  // Level 6 — 护盾门
  {
    id: 6,
    name: '护盾门',
    description: '绕过或击穿护盾',
    hint: '护盾很重!用高弧线绕过它,摧毁2个目标',
    ammo: 4,
    targets: [
      // 护盾后方目标
      { x: 380, y: 620, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 },
      // 高台目标
      { x: 300, y: 420, w: 80, h: 80, materialType: 'wood', mass: 4, restitution: 0.1 }
    ],
    obstacles: [
      // 重型护盾
      { x: 300, y: 580, w: 120, h: 120, materialType: 'stone', mass: 12, restitution: 0.05 }
    ],
    winCondition: { destroyCount: 2 },
    specialMechanics: {
      tutorial: '护盾很重!尝试用高弧线绕过它。',
      aimLine: true
    }
  },

  // ==================== L7-L8: 多段结构与连锁反应 ====================

  // Level 7 — 双塔连锁
  {
    id: 7,
    name: '双塔连锁',
    description: '一击推翻两座塔',
    hint: '击倒一座塔让它推翻另一座,摧毁4个目标',
    ammo: 4,
    targets: [
      // 左塔
      { x: 300, y: 620, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 },
      { x: 300, y: 540, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      // 中间连接箱
      { x: 380, y: 540, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      // 右塔
      { x: 460, y: 620, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 },
      { x: 460, y: 540, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 }
    ],
    obstacles: [],
    winCondition: { destroyCount: 4 },
    specialMechanics: {
      tutorial: '击倒一座塔,让它推翻另一座!',
      aimLine: false
    }
  },

  // Level 8 — 悬桥试炼
  {
    id: 8,
    name: '悬桥试炼',
    description: '精准击中桥梁中段',
    hint: '击中桥的中段让目标一起掉落,摧毁3个目标',
    ammo: 4,
    targets: [
      // 桥上2个目标
      { x: 380, y: 380, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      { x: 460, y: 380, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      // 地面1个目标
      { x: 340, y: 620, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 }
    ],
    obstacles: [
      // 左高柱
      { x: 360, y: 460, w: 20, h: 240, materialType: 'stone', mass: 10, restitution: 0.05 },
      // 右高柱
      { x: 500, y: 460, w: 20, h: 240, materialType: 'stone', mass: 10, restitution: 0.05 },
      // 悬空桥
      { x: 360, y: 360, w: 160, h: 20, materialType: 'copper', mass: 8, restitution: 0.05 }
    ],
    winCondition: { destroyCount: 3 },
    specialMechanics: {
      tutorial: '击中桥的中段,让上方目标一起落下!',
      aimLine: false
    }
  },

  // ==================== L9-L10: 资源紧张的挑战关 ====================

  // Level 9 — 精准打击
  {
    id: 9,
    name: '精准打击',
    description: '仅3发弹药的考验',
    hint: '只有3发弹药!击中底层让塔倒塔,摧毁3个目标',
    ammo: 3,
    targets: [
      // 紧凑塔(底到顶)
      { x: 420, y: 620, w: 80, h: 80, materialType: 'wood', mass: 7, restitution: 0.08 },
      { x: 420, y: 540, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 },
      { x: 420, y: 460, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 }
    ],
    obstacles: [
      // 重型底座
      { x: 340, y: 660, w: 240, h: 30, materialType: 'stone', mass: 15, restitution: 0.05 }
    ],
    winCondition: { destroyCount: 3 },
    specialMechanics: {
      tutorial: '只有3发弹药!每一击都要精准。',
      aimLine: false
    }
  },

  // Level 10 — 工坊考核
  {
    id: 10,
    name: '工坊考核',
    description: '新手章节终极考验',
    hint: '综合运用所有技巧:绕开护盾、击毁桥梁,摧毁4个目标',
    ammo: 3,
    targets: [
      // 左塔
      { x: 280, y: 620, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 },
      { x: 280, y: 540, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      // 中桥目标
      { x: 400, y: 440, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 },
      // 右塔
      { x: 520, y: 620, w: 80, h: 80, materialType: 'wood', mass: 6, restitution: 0.08 },
      { x: 520, y: 540, w: 80, h: 80, materialType: 'wood', mass: 5, restitution: 0.1 }
    ],
    obstacles: [
      // 重型护盾
      { x: 380, y: 580, w: 120, h: 120, materialType: 'stone', mass: 12, restitution: 0.05 },
      // 桥梁
      { x: 360, y: 420, w: 200, h: 20, materialType: 'copper', mass: 8, restitution: 0.05 }
    ],
    winCondition: { destroyCount: 4 },
    specialMechanics: {
      tutorial: '新手章节最终考核!运用所学,击败复杂结构。',
      aimLine: false
    }
  }
];

/**
 * 获取关卡数据 (优先从JSON加载)
 * @param {number} levelId - 关卡ID
 * @returns {Promise<object|null>} 关卡数据
 */
async function getLevel (levelId) {
  try {
    // 尝试从JSON加载
    const levelData = await levelLoader.load(levelId);
    return levelData;
  } catch (error) {
    console.warn(`从JSON加载关卡${levelId}失败,使用内存数据:`, error);
    // Fallback到内存数据
    return LEVELS.find(level => level.id === levelId) || null;
  }
}

/**
 * 获取关卡数据 (同步版本,仅用于内存数据)
 * @param {number} levelId - 关卡ID
 * @returns {object|null} 关卡数据
 */
function getLevelSync (levelId) {
  return LEVELS.find(level => level.id === levelId) || null;
}

/**
 * 获取所有关卡
 * @returns {array} 关卡数组
 */
function getAllLevels () {
  return LEVELS;
}

/**
 * 获取关卡总数
 * @returns {number}
 */
function getLevelCount () {
  return LEVELS.length;
}

/**
 * 预加载关卡数据
 * @param {number[]} levelIds - 关卡ID数组
 * @returns {Promise<void>}
 */
async function preloadLevels (levelIds) {
  try {
    await levelLoader.preload(levelIds);
  } catch (error) {
    console.warn('预加载关卡失败:', error);
  }
}

module.exports = {
  getLevel,
  getLevelSync,
  getAllLevels,
  getLevelCount,
  preloadLevels
};
