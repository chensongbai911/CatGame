/**
 * constants.js - 游戏常量配置
 * 集中管理所有魔法数字，便于调优和维护
 */

// ==================== 游戏核心常量 ====================

/**
 * 逻辑坐标系
 */
const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;

/**
 * 发射器位置（右侧）
 */
const ANCHOR_X = 1080;
const ANCHOR_Y = 540;

/**
 * 投射物参数
 */
const PROJECTILE_RADIUS = 20;
const LAUNCH_POWER_SCALE = 1.5; // 拖拽距离到速度的缩放系数

/**
 * 计分规则
 */
const SCORE_PER_DESTROY = 50; // 每摧毁一个目标的分数
const SCORE_PER_AMMO = 10;    // 剩余弹药的分数

// ==================== 物理引擎常量 ====================

/**
 * 物理参数
 */
const GRAVITY = 900;           // 重力加速度（逻辑单位/秒²）
const FLOOR_Y = 690;           // 地板高度 (720 - 30)
const RESTITUTION = 0.6;       // 默认弹性系数
const FRICTION = 0.3;          // 默认摩擦系数
const MAX_VELOCITY = 2000;     // 最大速度限制
const SLEEP_THRESHOLD = 10;    // 休眠速度阈值

/**
 * 边界和安全区域
 */
const BOUNDARY_MARGIN = 200;   // 物体飞出边界的裕度
const MAX_DELTA_TIME = 0.1;    // 最大时间步长（秒），防止穿透

/**
 * 碰撞检测优化
 */
const SPATIAL_HASH_CELL_SIZE = 100; // 空间哈希网格大小

// ==================== 渲染常量 ====================

/**
 * 帧率和性能
 */
const TARGET_FPS = 60;
const FRAME_TIME = 1000 / TARGET_FPS; // 约 16.67ms
const MIN_FPS = 30;

/**
 * Canvas缓存配置
 */
const ENABLE_OFFSCREEN_CACHE = true; // 是否启用离屏缓存
const CACHE_BACKGROUND = true;       // 缓存背景层

/**
 * 颜色主题（蒸汽朋克）
 */
const COLORS = {
  // 主色调
  copper: '#a67c52',       // 黄铜
  wood: '#8b5a2b',         // 木质
  darkBrown: '#3b2a1a',    // 暗棕

  // 辅助色
  steamGold: '#ffd27f',    // 蒸汽光
  copperGreen: '#305f63',  // 铜绿

  // 背景渐变
  bgDark: '#1a120d',
  bgLight: '#2a1f15',

  // 材质颜色
  woodTarget: '#8b5a2b',
  copperObstacle: '#a67c52',
  stoneObstacle: '#5a4a3a'
};

// ==================== UI常量 ====================

/**
 * 触控反馈
 */
const VIBRATE_DURATION = 15;        // 震动时长（ms）
const VIBRATE_COOLDOWN = 100;       // 震动冷却时间（ms）

/**
 * HUD配置
 */
const HUD_PADDING = 20;
const HUD_FONT_SIZE_LARGE = 32;
const HUD_FONT_SIZE_MEDIUM = 24;
const HUD_FONT_SIZE_SMALL = 20;

/**
 * 动画时长
 */
const SETTLEMENT_DELAY = 1500;      // 结算延迟（ms）
const SCORE_ANIMATION_DURATION = 500; // 分数动画时长（ms）
const STAR_ANIMATION_INTERVAL = 200;  // 星星动画间隔（ms）

// ==================== 游戏状态常量 ====================

/**
 * 游戏状态枚举
 */
const GAME_STATES = {
  TUTORIAL: 'tutorial',
  PLAYING: 'playing',
  SETTLED: 'settled',
  PAUSED: 'paused'
};

/**
 * 教程步骤
 */
const TUTORIAL_STEPS = {
  INTRO: 0,
  AIM: 1,
  SHOOT: 2,
  COMPLETE: 3
};

// ==================== 存储常量 ====================

/**
 * 存储键名
 */
const STORAGE_KEYS = {
  USER_PROGRESS: 'userProgress',
  SETTINGS: 'gameSettings',
  TUTORIAL_COMPLETED: 'tutorialCompleted'
};

/**
 * 星级评定阈值
 */
const STAR_THRESHOLDS = {
  ONE_STAR: 0,      // 通关即可
  TWO_STARS: 0.7,   // 70%以上分数
  THREE_STARS: 0.9  // 90%以上分数
};

// ==================== 材质常量 ====================

/**
 * 材质物理属性
 */
const MATERIAL_PROPERTIES = {
  wood: {
    mass: 4,
    restitution: 0.1,
    color: COLORS.woodTarget
  },
  copper: {
    mass: 8,
    restitution: 0.05,
    color: COLORS.copperObstacle
  },
  stone: {
    mass: 12,
    restitution: 0.05,
    color: COLORS.stoneObstacle
  }
};

// ==================== 调试常量 ====================

/**
 * 开发环境检测
 */
const IS_DEV = () => {
  try {
    return __wxConfig && __wxConfig.envVersion === 'develop';
  } catch (e) {
    return false;
  }
};

/**
 * 性能监控阈值
 */
const PERFORMANCE = {
  LOW_FPS_THRESHOLD: 25,
  HIGH_MEMORY_THRESHOLD: 100 * 1024 * 1024, // 100MB
  MAX_PHYSICS_BODIES: 20 // 最大物理体数量
};

// ==================== 导出 ====================

module.exports = {
  // 坐标系
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,

  // 发射器
  ANCHOR_X,
  ANCHOR_Y,
  PROJECTILE_RADIUS,
  LAUNCH_POWER_SCALE,

  // 计分
  SCORE_PER_DESTROY,
  SCORE_PER_AMMO,

  // 物理
  GRAVITY,
  FLOOR_Y,
  RESTITUTION,
  FRICTION,
  MAX_VELOCITY,
  SLEEP_THRESHOLD,
  BOUNDARY_MARGIN,
  MAX_DELTA_TIME,
  SPATIAL_HASH_CELL_SIZE,

  // 渲染
  TARGET_FPS,
  FRAME_TIME,
  MIN_FPS,
  ENABLE_OFFSCREEN_CACHE,
  CACHE_BACKGROUND,
  COLORS,

  // UI
  VIBRATE_DURATION,
  VIBRATE_COOLDOWN,
  HUD_PADDING,
  HUD_FONT_SIZE_LARGE,
  HUD_FONT_SIZE_MEDIUM,
  HUD_FONT_SIZE_SMALL,

  // 动画
  SETTLEMENT_DELAY,
  SCORE_ANIMATION_DURATION,
  STAR_ANIMATION_INTERVAL,

  // 状态
  GAME_STATES,
  TUTORIAL_STEPS,

  // 存储
  STORAGE_KEYS,
  STAR_THRESHOLDS,

  // 材质
  MATERIAL_PROPERTIES,

  // 调试
  IS_DEV,
  PERFORMANCE
};
