const storage = require('../../utils/storage')

Page({
  data: {
    totalMileage: 0,
    gpsMileage: 0,
    calibrationMileage: 0,
    deviation: 0,
    deviationRate: 0,
    mileageHistory: [],
    showCalibrate: false,
    calibrateValue: ''
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    const totalMileage = storage.getTotalMileage()
    const gpsMileage = storage.getGpsMileage()
    const calibrationMileage = storage.getCalibrationMileage()
    const deviation = totalMileage - gpsMileage
    const deviationRate = gpsMileage > 0 ? (deviation / gpsMileage * 100) : 0
    // 预处理校准历史，格式化偏差率
    const mileageHistory = storage.getMileageHistory().reverse().map(item => ({
      ...item,
      deviationRateStr: item.deviationRate != null ? (item.deviationRate * 100).toFixed(2) : '0.00',
      calibrationMileageStr: item.calibrationMileage != null ? item.calibrationMileage : '0',
      gpsMileageStr: item.gpsMileage != null ? item.gpsMileage : '0',
      dateDisplay: item.date ? item.date.slice(0, 10) : ''
    }))

    this.setData({
      totalMileage: totalMileage.toFixed(1),
      gpsMileage: gpsMileage.toFixed(2),
      calibrationMileage: calibrationMileage > 0 ? calibrationMileage.toFixed(1) : '未校准',
      deviation: deviation.toFixed(2),
      deviationRate: deviationRate.toFixed(2),
      mileageHistory
    })
  },

  // 首次设置总里程
  showFirstSet() {
    wx.showModal({
      title: '设置初始总里程',
      editable: true,
      placeholderText: '请输入仪表盘当前总里程（km）',
      success: (res) => {
        if (res.confirm && res.content) {
          const mileage = parseFloat(res.content)
          if (mileage > 0) {
            storage.setTotalMileage(mileage)
            storage.setCalibrationMileage(mileage)
            wx.showToast({ title: '总里程已设置', icon: 'success' })
            this.loadData()
          } else {
            wx.showToast({ title: '请输入有效数值', icon: 'none' })
          }
        }
      }
    })
  },

  // 校准总里程
  showCalibrate() {
    this.setData({ showCalibrate: true, calibrateValue: '' })
  },

  onCalibrateInput(e) {
    this.setData({ calibrateValue: e.detail.value })
  },

  submitCalibrate() {
    const newMileage = parseFloat(this.data.calibrateValue)
    if (!newMileage || newMileage <= 0) {
      return wx.showToast({ title: '请输入有效里程数', icon: 'none' })
    }

    wx.showModal({
      title: '确认校准',
      content: `将总里程校准为 ${newMileage} km？\n\n这将自动等比例调整所有保养部件的上次更换里程。`,
      success: (res) => {
        if (res.confirm) {
          const result = storage.calibrateMileage(newMileage)
          wx.showToast({
            title: `已校准，偏差率 ${(result.deviationRate * 100).toFixed(1)}%`,
            icon: 'success',
            duration: 2500
          })
          this.setData({ showCalibrate: false })
          this.loadData()
        }
      }
    })
  },

  closeCalibrate() {
    this.setData({ showCalibrate: false })
  },

  // 查看行驶记录
  goToDrivingRecords() {
    wx.showModal({
      title: '行驶记录',
      content: '可在首页「最近记录」中查看最近行驶记录',
      showCancel: false
    })
  },

  // 查看加油记录
  goToFuelRecords() {
    const records = storage.getFuelRecords()
    if (records.length === 0) {
      wx.showToast({ title: '暂无加油记录', icon: 'none' })
      return
    }

    // 构造记录文本
    const items = records.slice(0, 20).map(r => {
      return `${r.dateStr} · ${r.liters}L · ¥${r.totalPrice} · ${r.mileage}km${r.isFullTank ? ' · 加满' : ''}`
    }).join('\n')

    wx.showModal({
      title: `加油记录（共${records.length}条）`,
      content: items || '暂无记录',
      showCancel: false,
      confirmText: '关闭'
    })
  },

  // 清除所有数据
  clearAllData() {
    wx.showModal({
      title: '⚠️ 清除所有数据',
      content: '此操作将清除所有加油、保养、驾驶记录和里程数据，且无法恢复。确认继续？',
      confirmText: '确认清除',
      confirmColor: '#e74c3c',
      success: (res) => {
        if (res.confirm) {
          try {
            wx.clearStorageSync()
            storage.initData()
            wx.showToast({ title: '所有数据已清除', icon: 'success' })
            this.loadData()
          } catch (e) {
            wx.showToast({ title: '清除失败', icon: 'none' })
          }
        }
      }
    })
  }
})
