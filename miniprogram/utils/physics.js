/**
 * physics.js - 轻量2D物理引擎
 * 实现重力、碰撞检测、反弹与摩擦
 */

const constants = require('./constants');
const SpatialHash = require('./spatial-hash');

// 物理常量（从配置中获取）
const GRAVITY = constants.GRAVITY;
const FLOOR_Y = constants.FLOOR_Y;
const RESTITUTION = constants.RESTITUTION;
const FRICTION = constants.FRICTION;
const MAX_VELOCITY = constants.MAX_VELOCITY;
const SLEEP_THRESHOLD = constants.SLEEP_THRESHOLD;

/**
 * 物理体基类
 */
class PhysicsBody {
  constructor(x, y, vx = 0, vy = 0) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.mass = 1;
    this.restitution = RESTITUTION;
    this.friction = FRICTION;
    this.sleeping = false;
  }

  /**
   * 更新位置
   * @param {number} dt - 时间步长（秒）
   */
  update (dt) {
    if (this.sleeping) return;

    // 验证dt有效性
    if (!isFinite(dt) || dt <= 0 || dt > constants.MAX_DELTA_TIME) {
      // dt异常时跳过此帧，防止物体飞出
      return;
    }

    // 应用重力
    this.vy += GRAVITY * dt;

    // 限制速度
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    if (speed > MAX_VELOCITY) {
      const scale = MAX_VELOCITY / speed;
      this.vx *= scale;
      this.vy *= scale;
    }

    // 更新位置
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 验证位置有效性
    if (!isFinite(this.x) || !isFinite(this.y)) {
      // 仅在开发环境记录
      if (constants.IS_DEV()) {
        console.error('Invalid position detected:', this);
      }
      // 重置到安全位置
      this.x = Math.max(0, Math.min(constants.LOGICAL_WIDTH, this.x || 640));
      this.y = Math.max(0, Math.min(constants.LOGICAL_HEIGHT, this.y || 360));
      this.vx = 0;
      this.vy = 0;
      this.sleeping = true;
      return;
    }

    // 边界检查：防止物体飞出屏幕太远
    if (this.x < -constants.BOUNDARY_MARGIN || this.x > constants.LOGICAL_WIDTH + constants.BOUNDARY_MARGIN ||
      this.y < -constants.BOUNDARY_MARGIN || this.y > constants.LOGICAL_HEIGHT + constants.BOUNDARY_MARGIN) {
      // 物体飞出边界，标记为休眠
      this.sleeping = true;
    }
  }  /**
   * 唤醒物体
   */
  wake () {
    this.sleeping = false;
  }
}

/**
 * 圆形物体（投射物）
 */
class Circle extends PhysicsBody {
  constructor(x, y, radius, vx = 0, vy = 0) {
    super(x, y, vx, vy);
    this.radius = radius;
    this.type = 'circle';
  }
}

/**
 * 矩形物体（目标/障碍）
 * 支持自定义质量和弹性系数
 */
class Rectangle extends PhysicsBody {
  constructor(x, y, width, height, materialType = 'wood', customMass = null, customRestitution = null) {
    super(x, y);
    this.width = width;
    this.height = height;
    this.type = 'rectangle';
    this.materialType = materialType;
    this.destroyed = false;
    this.isObstacle = false; // 是否为障碍物（不计入摧毁目标）
    this.hitOnce = false; // 是否被击中过（用于判定触地摧毁）

    // 根据材质设置物理属性
    this.applyMaterialProperties(materialType);

    // 如果提供了自定义参数，覆盖默认值
    if (customMass !== null) {
      this.mass = customMass;
    }
    if (customRestitution !== null) {
      this.restitution = customRestitution;
    }
  }

  /**
   * 应用材质属性
   */
  applyMaterialProperties (materialType) {
    switch (materialType) {
      case 'wood': // 木头：轻、易碎
        this.mass = 5;
        this.health = 50;
        this.restitution = 0.1;
        this.friction = 0.5;
        break;
      case 'copper': // 铜：中等重量、较硬
        this.mass = 8;
        this.health = 100;
        this.restitution = 0.08;
        this.friction = 0.3;
        break;
      case 'gear': // 齿轮：重、非常硬
        this.mass = 10;
        this.health = 150;
        this.restitution = 0.1;
        this.friction = 0.2;
        break;
      case 'glass': // 玻璃：轻、极易碎
        this.mass = 3;
        this.health = 20;
        this.restitution = 0.05;
        this.friction = 0.1;
        break;
      case 'stone': // 石头：非常重、坚硬（用于障碍物）
        this.mass = 12;
        this.health = 500;
        this.restitution = 0.05;
        this.friction = 0.6;
        break;
      case 'bomb': // 炸弹：会爆炸
        this.mass = 6;
        this.health = 30;
        this.restitution = 0.1;
        this.friction = 0.4;
        this.explosive = true;
        this.explosionRadius = 100;
        break;
      default:
        this.mass = 5;
        this.health = 50;
        this.restitution = 0.1;
    }
  }

  /**
   * 受到伤害
   * @param {number} damage - 伤害值
   * @returns {boolean} 是否被摧毁
   */
  takeDamage (damage) {
    // 障碍物不受伤害（或受伤很小）
    if (this.isObstacle) {
      this.health -= damage * 0.05;
    } else {
      this.health -= damage;
    }

    if (this.health <= 0 && !this.isObstacle) {
      this.destroyed = true;
      return true;
    }
    return false;
  }
}

/**
 * 检测圆与地板碰撞并解决
 * @param {Circle} circle - 圆形物体
 */
function resolveCircleFloor (circle) {
  const bottom = circle.y + circle.radius;

  if (bottom >= FLOOR_Y) {
    // 解决穿透
    circle.y = FLOOR_Y - circle.radius;

    // 反弹
    circle.vy = -circle.vy * circle.restitution;
    circle.vx *= (1 - circle.friction);

    // 极小速度才停止(降低阈值,避免过早停止)
    if (Math.abs(circle.vy) < 1) {
      circle.vy = 0;
    }
    if (Math.abs(circle.vx) < 1) {
      circle.vx = 0;
    }
  }
}

/**
 * 检测矩形与地板碰撞并解决
 * @param {Rectangle} rect - 矩形物体
 */
function resolveRectFloor (rect) {
  const bottom = rect.y + rect.height;

  if (bottom >= FLOOR_Y) {
    // 解决穿透
    rect.y = FLOOR_Y - rect.height;

    // 反弹
    rect.vy = -rect.vy * rect.restitution;
    rect.vx *= (1 - rect.friction);

    // 小速度直接停止
    if (Math.abs(rect.vy) < 5) {
      rect.vy = 0;
    }
    if (Math.abs(rect.vx) < 5) {
      rect.vx = 0;
    }
  }
}

/**
 * 检测圆与矩形碰撞（AABB简化）
 * @param {Circle} circle - 圆形
 * @param {Rectangle} rect - 矩形
 * @returns {boolean} 是否碰撞
 */
function checkCircleRectCollision (circle, rect) {
  // 找到矩形上最接近圆心的点
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

  // 计算距离
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  return distSq < circle.radius * circle.radius;
}

/**
 * 解决圆与矩形碰撞
 * @param {Circle} circle - 圆形
 * @param {Rectangle} rect - 矩形
 * @returns {boolean} 是否造成伤害
 */
function resolveCircleRectCollision (circle, rect) {
  if (!checkCircleRectCollision(circle, rect)) return false;

  // 唤醒矩形
  rect.wake();

  // 找到碰撞法线（简化：使用中心差向量）
  const dx = circle.x - (rect.x + rect.width / 2);
  const dy = circle.y - (rect.y + rect.height / 2);
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist < 0.1) return false; // 避免除零

  const nx = dx / dist;
  const ny = dy / dist;

  // 相对速度
  const dvx = circle.vx - rect.vx;
  const dvy = circle.vy - rect.vy;
  const dotProduct = dvx * nx + dvy * ny;

  // 如果已经在分离，不处理
  if (dotProduct > 0) return false;

  // 计算碰撞速度（用于伤害计算）
  const impactSpeed = Math.abs(dotProduct);

  // 根据质量计算冲量
  const totalMass = circle.mass + rect.mass;
  if (totalMass <= 0) return false; // 防止除零

  const impulse = -(1 + Math.min(circle.restitution, rect.restitution)) * dotProduct * (2 * circle.mass * rect.mass / totalMass);

  // 验证冲量有效性
  if (!isFinite(impulse)) return false;

  // 应用冲量前保存原速度
  const oldVx = circle.vx;
  const oldVy = circle.vy;

  circle.vx += impulse * nx / circle.mass;
  circle.vy += impulse * ny / circle.mass;
  rect.vx -= impulse * nx / rect.mass;
  rect.vy -= impulse * ny / rect.mass;

  // 验证速度有效性,如果无效则恢复原速度(不要清零!)
  if (!isFinite(circle.vx) || !isFinite(circle.vy)) {
    circle.vx = oldVx;
    circle.vy = oldVy;
  }
  if (!isFinite(rect.vx) || !isFinite(rect.vy)) {
    rect.vx = 0;
    rect.vy = 0;
  }

  // 分离物体
  const overlap = circle.radius - dist + (rect.width + rect.height) / 4;
  if (overlap > 0) {
    const separationRatio = rect.mass / totalMass; // 质量越大移动越少
    circle.x += nx * overlap * separationRatio;
    circle.y += ny * overlap * separationRatio;
    rect.x -= nx * overlap * (1 - separationRatio);
    rect.y -= ny * overlap * (1 - separationRatio);
  }

  // 计算伤害（基于冲击速度和质量）
  const damage = impactSpeed * circle.mass * 0.08; // 伤害系数
  if (damage > 3) { // 最小伤害阈值
    rect.takeDamage(damage);
    rect.hitOnce = true; // 标记为被击中过
    return true; // 造成伤害
  }

  return false;
}

/**
 * 检查目标是否应该被摧毁
 * @param {Rectangle} rect - 矩形目标
 * @returns {boolean}
 */
function checkTargetDestroyed (rect) {
  // 障碍物不会被摧毁
  if (rect.isObstacle) return false;

  // 已标记为摧毁
  if (rect.destroyed) return true;

  // 耐久度耗尽直接摧毁
  if (rect.health <= 0) return true;

  // 只有被击中过的目标触地才算摧毁（防止初始在地面上的目标立即摧毁）
  if (rect.hitOnce && rect.y + rect.height >= FLOOR_Y - 5) {
    return true;
  }

  return false;
}

/**
 * 创建爆炸效果
 * @param {number} x - 爆炸中心X
 * @param {number} y - 爆炸中心Y
 * @param {number} radius - 爆炸半径
 * @param {Array} targets - 目标数组
 */
function createExplosion (x, y, radius, targets) {
  const affectedTargets = [];

  targets.forEach(target => {
    if (target.destroyed) return;

    // 计算距离
    const dx = (target.x + target.width / 2) - x;
    const dy = (target.y + target.height / 2) - y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < radius) {
      // 在爆炸范围内
      const force = (radius - dist) / radius * 800; // 力度随距离衰减
      const angle = Math.atan2(dy, dx);

      // 施加冲量
      target.vx += Math.cos(angle) * force;
      target.vy += Math.sin(angle) * force;
      target.wake();

      // 造成伤害
      const damage = (radius - dist) / radius * 80; // 伤害随距离衰减
      target.takeDamage(damage);
      target.hitOnce = true; // 标记为被击中过

      affectedTargets.push(target);
    }
  });

  return affectedTargets;
}

/**
 * 使用空间哈希优化的碰撞检测
 * @param {Array} projectiles - 投射物数组
 * @param {Array} targets - 目标数组
 * @param {Array} obstacles - 障碍物数组
 * @returns {Object} {projectileCollisions, targetCollisions}
 */
function detectCollisionsOptimized (projectiles, targets, obstacles) {
  const spatialHash = new SpatialHash(constants.SPATIAL_HASH_CELL_SIZE);

  // 构建空间哈希网格
  const allBodies = [...targets, ...obstacles];
  spatialHash.build(allBodies);

  const projectileCollisions = [];
  const targetCollisions = [];

  // 对每个投射物检测碰撞
  for (const projectile of projectiles) {
    if (projectile.sleeping) continue;

    // 获取邻近的物体（而非所有物体）
    const nearbyBodies = spatialHash.getNearby(projectile);

    for (const body of nearbyBodies) {
      if (body.type === 'rectangle') {
        const collision = checkCircleRectCollision(projectile, body);
        if (collision) {
          projectileCollisions.push({ projectile, target: body });

          // 检查是否是目标
          if (!body.isObstacle) {
            targetCollisions.push(body);
          }
        }
      }
    }
  }

  return { projectileCollisions, targetCollisions };
}

module.exports = {
  GRAVITY,
  FLOOR_Y,
  RESTITUTION,
  FRICTION,
  MAX_VELOCITY,
  PhysicsBody,
  Circle,
  Rectangle,
  resolveCircleFloor,
  resolveRectFloor,
  checkCircleRectCollision,
  resolveCircleRectCollision,
  checkTargetDestroyed,
  createExplosion,
  detectCollisionsOptimized,
  SpatialHash // 导出供外部使用
};

