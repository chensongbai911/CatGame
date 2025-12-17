/**
 * storage.js - 本地存储工具
 * 处理进度、最高分、设置的持久化
 */

const STORAGE_KEY = 'userProgress';

/**
 * 默认进度数据结构
 */
const DEFAULT_PROGRESS = {
  unlockedLevels: [1], // 默认解锁第1关
  highScores: {},      // levelId -> score
  stars: {},           // levelId -> stars (1-3)
  settings: {
    sfx: true          // 音效开关
  }
};

/**
 * 读取用户进度
 * @returns {object} 用户进度数据
 */
function loadProgress () {
  try {
    const data = wx.getStorageSync(STORAGE_KEY);
    if (data) {
      // 合并默认值，防止缺失字段
      return {
        ...DEFAULT_PROGRESS,
        ...data,
        settings: {
          ...DEFAULT_PROGRESS.settings,
          ...(data.settings || {})
        }
      };
    }
  } catch (e) {
    console.error('加载进度失败:', e);
  }
  return { ...DEFAULT_PROGRESS };
}

/**
 * 保存用户进度
 * @param {object} progress - 进度数据
 * @returns {boolean} 是否成功
 */
function saveProgress (progress) {
  try {
    wx.setStorageSync(STORAGE_KEY, progress);
    return true;
  } catch (e) {
    console.error('保存进度失败:', e);
    return false;
  }
}

/**
 * 更新最高分和星级
 * @param {number} levelId - 关卡ID
 * @param {number} score - 分数
 * @param {number} stars - 星级 (1-3)
 * @returns {object} {isNewRecord, isNewStars}
 */
function updateHighScore (levelId, score, stars = 0) {
  const progress = loadProgress();
  const oldScore = progress.highScores[levelId] || 0;
  const oldStars = progress.stars[levelId] || 0;

  const isNewRecord = score > oldScore;
  const isNewStars = stars > oldStars;

  if (isNewRecord) {
    progress.highScores[levelId] = score;
  }

  if (isNewStars) {
    progress.stars[levelId] = stars;
  }

  if (isNewRecord || isNewStars) {
    saveProgress(progress);
  }

  return { isNewRecord, isNewStars };
}

/**
 * 获取关卡进度
 * @param {number} levelId
 * @returns {object} {highScore, stars, unlocked}
 */
function getLevelProgress (levelId) {
  const progress = loadProgress();
  return {
    highScore: progress.highScores[levelId] || 0,
    stars: progress.stars[levelId] || 0,
    unlocked: progress.unlockedLevels.includes(levelId)
  };
}

/**
 * 计算星级
 * @param {number} score - 得分
 * @param {number} targetScore - 目标分数
 * @returns {number} 1-3星
 */
function calculateStars (score, targetScore) {
  if (score < targetScore) return 0;
  if (score >= targetScore * 1.5) return 3;
  if (score >= targetScore * 1.2) return 2;
  return 1;
}

/**
 * 解锁关卡
 * @param {number} levelId - 关卡ID
 * @returns {boolean} 是否新解锁
 */
function unlockLevel (levelId) {
  const progress = loadProgress();

  if (!progress.unlockedLevels.includes(levelId)) {
    progress.unlockedLevels.push(levelId);
    progress.unlockedLevels.sort((a, b) => a - b);
    saveProgress(progress);
    return true;
  }

  return false;
}

/**
 * 检查关卡是否解锁
 * @param {number} levelId - 关卡ID
 * @returns {boolean}
 */
function isLevelUnlocked (levelId) {
  const progress = loadProgress();
  return progress.unlockedLevels.includes(levelId);
}

/**
 * 更新设置
 * @param {object} settings - 设置对象
 */
function updateSettings (settings) {
  const progress = loadProgress();
  progress.settings = {
    ...progress.settings,
    ...settings
  };
  saveProgress(progress);
}

/**
 * 重置所有进度（慎用）
 */
function resetProgress () {
  saveProgress({ ...DEFAULT_PROGRESS });
}

module.exports = {
  loadProgress,
  saveProgress,
  updateHighScore,
  getLevelProgress,
  calculateStars,
  unlockLevel,
  isLevelUnlocked,
  updateSettings,
  resetProgress
};
