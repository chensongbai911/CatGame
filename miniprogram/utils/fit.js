/**
 * fit.js - 画布适配工具
 * 处理逻辑坐标（1280×720）到屏幕像素的映射
 */

const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;

/**
 * 计算Canvas适配参数
 * @param {number} viewWidth - 视口宽度（像素）
 * @param {number} viewHeight - 视口高度（像素）
 * @returns {object} 包含scale, offsetX, offsetY的适配参数
 */
function computeFit (viewWidth, viewHeight) {
  const scaleX = viewWidth / LOGICAL_WIDTH;
  const scaleY = viewHeight / LOGICAL_HEIGHT;
  const scale = Math.min(scaleX, scaleY);

  const canvasWidth = LOGICAL_WIDTH * scale;
  const canvasHeight = LOGICAL_HEIGHT * scale;

  const offsetX = (viewWidth - canvasWidth) / 2;
  const offsetY = (viewHeight - canvasHeight) / 2;

  return {
    scale,
    offsetX,
    offsetY,
    canvasWidth,
    canvasHeight,
    logicalWidth: LOGICAL_WIDTH,
    logicalHeight: LOGICAL_HEIGHT
  };
}

/**
 * 屏幕坐标转逻辑坐标
 * @param {number} screenX - 屏幕X坐标
 * @param {number} screenY - 屏幕Y坐标
 * @param {object} fitParams - computeFit返回的适配参数
 * @returns {object} {x, y} 逻辑坐标
 */
function screenToLogic (screenX, screenY, fitParams) {
  const { scale, offsetX, offsetY } = fitParams;
  return {
    x: (screenX - offsetX) / scale,
    y: (screenY - offsetY) / scale
  };
}

/**
 * 逻辑坐标转屏幕坐标
 * @param {number} logicX - 逻辑X坐标
 * @param {number} logicY - 逻辑Y坐标
 * @param {object} fitParams - computeFit返回的适配参数
 * @returns {object} {x, y} 屏幕坐标
 */
function logicToScreen (logicX, logicY, fitParams) {
  const { scale, offsetX, offsetY } = fitParams;
  return {
    x: logicX * scale + offsetX,
    y: logicY * scale + offsetY
  };
}

module.exports = {
  LOGICAL_WIDTH,
  LOGICAL_HEIGHT,
  computeFit,
  screenToLogic,
  logicToScreen
};
