const storage = require('../../utils/storage')

Page({
  data: {
    fuelRecords: [],
    totalCount: 0,
    totalCost: 0,
    totalLiters: 0
  },

  onShow() {
    this.loadRecords()
  },

  loadRecords() {
    const records = storage.getFuelRecords()
    const totalCost = records.reduce((sum, r) => sum + r.totalPrice, 0)
    const totalLiters = records.reduce((sum, r) => sum + r.liters, 0)

    this.setData({
      fuelRecords: records,
      totalCount: records.length,
      totalCost: totalCost.toFixed(2),
      totalLiters: totalLiters.toFixed(1)
    })
  },

  onAddFuel() {
    wx.navigateTo({ url: '/pages/add-record/add-record?type=fuel' })
  },

  onDeleteRecord(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定删除这条加油记录？',
      success: (res) => {
        if (res.confirm) {
          const records = storage.getFuelRecords().filter(r => r.id !== id)
          wx.setStorageSync('fuelRecords', records)
          wx.showToast({ title: '已删除', icon: 'success' })
          this.loadRecords()
        }
      }
    })
  }
})
