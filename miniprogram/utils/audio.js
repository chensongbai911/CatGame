/**
 * audio.js - 音效管理
 * 简单的音效播放器,支持预加载和播放控制
 */

class AudioManager {
  constructor() {
    this.sounds = {};
    this.enabled = true;
    this.innerAudioContext = null;
  }

  /**
   * 预加载音效
   * @param {string} key - 音效标识
   * @param {string} src - 音效文件路径
   */
  preload (key, src) {
    if (!this.sounds[key]) {
      const audio = wx.createInnerAudioContext();
      audio.src = src;
      this.sounds[key] = audio;
    }
  }

  /**
   * 播放音效
   * @param {string} key - 音效标识
   * @param {number} volume - 音量 0-1
   */
  play (key, volume = 1.0) {
    if (!this.enabled) return;

    const audio = this.sounds[key];
    if (audio) {
      audio.volume = volume;
      audio.seek(0);
      audio.play();
    }
  }

  /**
   * 停止音效
   * @param {string} key - 音效标识
   */
  stop (key) {
    const audio = this.sounds[key];
    if (audio) {
      audio.stop();
    }
  }

  /**
   * 停止所有音效
   */
  stopAll () {
    Object.values(this.sounds).forEach(audio => {
      audio.stop();
    });
  }

  /**
   * 设置全局音效开关
   * @param {boolean} enabled
   */
  setEnabled (enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  /**
   * 释放资源
   */
  destroy () {
    // 停止并销毁所有音频实例
    Object.values(this.sounds).forEach(audio => {
      if (audio) {
        try {
          audio.stop();
          audio.destroy();
        } catch (e) {
          console.error('Failed to destroy audio:', e);
        }
      }
    });
    this.sounds = {};

    // 清理全局音频上下文
    if (this.innerAudioContext) {
      try {
        this.innerAudioContext.destroy();
      } catch (e) {
        console.error('Failed to destroy inner audio context:', e);
      }
      this.innerAudioContext = null;
    }
  }
}

// 创建全局实例
const audioManager = new AudioManager();

// 预加载音效(使用占位符路径,实际需要添加音效文件)
// audioManager.preload('shoot', '/assets/sounds/shoot.mp3');
// audioManager.preload('hit', '/assets/sounds/hit.mp3');
// audioManager.preload('destroy', '/assets/sounds/destroy.mp3');
// audioManager.preload('win', '/assets/sounds/win.mp3');
// audioManager.preload('lose', '/assets/sounds/lose.mp3');

module.exports = audioManager;
