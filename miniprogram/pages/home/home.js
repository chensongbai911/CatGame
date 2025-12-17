// pages/home/home.js
const storage = require('../../utils/storage');
const levelsData = require('../../utils/levels');

Page({
  data: {
    levels: []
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

    const levels = allLevels.map(level => ({
      id: level.id,
      name: level.name,
      description: level.description || '',
      unlocked: progress.unlockedLevels.includes(level.id),
      highScore: progress.highScores[level.id] || 0
    }));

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
   * 关于页面
   */
  onAboutTap () {
    wx.navigateTo({
      url: '/pages/about/about'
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

  }
});
