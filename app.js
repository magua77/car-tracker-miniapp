const storage = require('./utils/storage')

App({
  onLaunch() {
    storage.initData()
    this.checkFirstLaunch()
  },

  checkFirstLaunch() {
    const totalMileage = wx.getStorageSync('totalMileage')
    if (totalMileage === null || totalMileage === undefined || totalMileage === '') {
      this.globalData.isFirstLaunch = true
    }
  },

  globalData: {
    isFirstLaunch: false,
    isDriving: false,
    drivingStartMileage: 0,
    drivingLocations: []
  }
})
