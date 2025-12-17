// pages/home/home.js
const storage = require('../../utils/storage');
const levelsData = require('../../utils/levels');

Page({
  data: {
    levels: [],
    showPreview: false,
    previewData: {}
  },

  onLoad () {
    this.loadLevels();
  },

  onShow () {
    // 每次显示时刷新（从游戏页返回时）
    this.loadLevels();
  },

  /**
   * 加载关卡列表
   */
  loadLevels () {
    const progress = storage.loadProgress();
    const allLevels = levelsData.getAllLevels();

    const levels = allLevels.map(level => {
      const levelProgress = storage.getLevelProgress(level.id);
      return {
        id: level.id,
        name: level.name,
        description: level.description || '',
        unlocked: levelProgress.unlocked,
        highScore: levelProgress.highScore,
        stars: levelProgress.stars
      };
    });

    this.setData({ levels });
  },

  /**
   * 点击关卡
   */
  onLevelTap (e) {
    const levelId = e.currentTarget.dataset.id;
    const progress = storage.loadProgress();

    if (!progress.unlockedLevels.includes(levelId)) {
      wx.showToast({
        title: '关卡未解锁',
        icon: 'none'
      });
      return;
    }

    // 跳转到游戏页
    wx.navigateTo({
      url: `/pages/game/game?levelId=${levelId}`
    });
  },

  /**
   * 跳转到关于页
   */
  onAboutTap () {
    wx.navigateTo({
      url: '/pages/about/about'
    });
  },

  /**
   * 跳转到排行榜
   */
  onLeaderboardTap () {
    wx.navigateTo({
      url: '/pages/leaderboard/leaderboard'
    });
  },

  /**
   * 重置进度
   */
  onResetTap () {
    wx.showModal({
      title: '确认重置',
      content: '将清空所有进度和分数，是否继续？',
      success: (res) => {
        if (res.confirm) {
          storage.resetProgress();
          this.loadLevels();
          wx.showToast({
            title: '已重置',
            icon: 'success'
          });
        }
      }
    });
  },

  /**
   * 长按预览关卡
   */
  onLevelPreview (e) {
    const levelId = e.currentTarget.dataset.id;
    const level = levelsData.getLevel(levelId);

    if (!level || !storage.isLevelUnlocked(levelId)) {
      return;
    }

    // 震动反馈
    wx.vibrateShort({ type: 'medium' });

    // 分析关卡机制
    const mechanics = [];
    if (level.specialMechanics) {
      if (level.specialMechanics.wind) {
        mechanics.push('🌪️ 风力影响');
      }
      if (level.specialMechanics.movingPlatform) {
        mechanics.push('⚙️ 移动平台');
      }
      if (level.specialMechanics.gravity && level.specialMechanics.gravity !== 900) {
        mechanics.push('🌙 重力异常');
      }
    }

    // 统计目标材质
    const materials = {};
    level.targets.forEach(t => {
      const mat = t.materialType || 'wood';
      materials[mat] = (materials[mat] || 0) + 1;
    });

    this.setData({
      showPreview: true,
      previewData: {
        levelId: levelId, // 保存levelId用于跳转
        name: level.name,
        ammo: level.ammo,
        targetCount: level.targets.length,
        obstacleCount: (level.obstacles || []).length,
        mechanics: mechanics.length > 0 ? mechanics.join(' ') : '无',
        materials: materials
      }
    });
  },

  /**
   * 关闭预览（并开始挑战）
   */
  closePreview () {
    this.setData({ showPreview: false });
  },

  /**
   * 开始挑战（从预览跳转到游戏）
   */
  startChallenge () {
    const levelId = this.data.previewData.levelId;
    this.setData({ showPreview: false });

    if (levelId) {
      wx.navigateTo({
        url: `/pages/game/game?levelId=${levelId}`
      });
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide () {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload () {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh () {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom () {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage () {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage () {
    return {
      title: '《蒸汽工坊弹射》- 物理解谜小游戏，挑战你的智慧！',
      path: '/pages/home/home',
      imageUrl: ''
    };
  },

  /**
   * 用户点击右上角分享到朋友圈
   */
  onShareTimeline () {
    return {
      title: '《蒸汽工坊弹射》- 物理解谜小游戏',
      imageUrl: ''
    };
  }
});
