// pages/about/about.js
const storage = require('../../utils/storage');

Page({
  data: {
    sfx: true
  },

  onLoad () {
    const progress = storage.loadProgress();
    this.setData({
      sfx: progress.settings.sfx
    });
  },

  onSfxChange (e) {
    const sfx = e.detail.value;
    storage.updateSettings({ sfx });
    this.setData({ sfx });
  },

  onBack () {
    wx.navigateBack();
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
})
