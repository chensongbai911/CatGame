// pages/leaderboard/leaderboard.js
const storage = require('../../utils/storage');

Page({
  data: {
    rankings: []
  },

  onLoad (options) {
    this.loadRankings();
  },

  /**
   * 加载排行榜数据
   */
  loadRankings () {
    const rankings = [];

    // 获取每个关卡的最高分和星级
    for (let i = 1; i <= 10; i++) {
      const levelProgress = storage.getLevelProgress(i);
      if (levelProgress.highScore > 0) {
        rankings.push({
          levelId: i,
          levelName: `关卡${i}`,
          highScore: levelProgress.highScore,
          stars: levelProgress.stars
        });
      }
    }

    // 按分数排序
    rankings.sort((a, b) => b.highScore - a.highScore);

    this.setData({ rankings });
  },

  /**
   * 跳转到关卡
   */
  onLevelTap (e) {
    const levelId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/game/game?levelId=${levelId}`
    });
  },

  /**
   * 返回首页
   */
  onBackHome () {
    wx.navigateBack();
  },

  /**
   * 分享
   */
  onShareAppMessage () {
    const totalScore = this.data.rankings.reduce((sum, r) => sum + r.highScore, 0);
    return {
      title: `我在《蒸汽工坊弹射》总分${totalScore}分,来挑战我吧!`,
      path: '/pages/home/home'
    };
  },

  onShareTimeline () {
    const totalScore = this.data.rankings.reduce((sum, r) => sum + r.highScore, 0);
    return {
      title: `《蒸汽工坊弹射》总分${totalScore}分!`
    };
  }
});
