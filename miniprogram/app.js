// app.js
App({
  onLaunch () {
    // 初始化云开发环境（可选，后续扩展）
    // if (wx.cloud) {
    //   wx.cloud.init({
    //     traceUser: true
    //   });
    // }

    // 检查基础库版本（使用新API）
    const systemInfo = wx.getWindowInfo();
    // 开发环境日志：仅在开发工具中显示
    if (__wxConfig && __wxConfig.envVersion === 'develop') {
      console.log('System info:', systemInfo);
    }

    // 检查Canvas 2D支持
    if (!wx.createSelectorQuery) {
      wx.showModal({
        title: '提示',
        content: '当前微信版本过低，请升级到最新版本',
        showCancel: false
      });
    }
  },

  globalData: {
    // 全局数据
  }
});
