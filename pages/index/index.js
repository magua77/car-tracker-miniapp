const storage = require('../../utils/storage')

Page({
  data: {
    totalMileage: 0,
    lastCostPerKm: 0,
    monthActualCost: 0,
    partsStatus: [],
    recentFuel: null,
    recentDrive: null,
    isFirstLaunch: false
  },

  onShow() {
    this.loadData()
  },

  onPullDownRefresh() {
    this.loadData()
    wx.stopPullDownRefresh()
  },

  loadData() {
    const totalMileage = storage.getTotalMileage()
    const lastCostPerKm = storage.getLastFuelCostPerKm()
    const monthActualCost = this.calcMonthActualCost()
    const partsStatus = storage.getPartsStatus()
    const fuelRecords = storage.getFuelRecords()
    const drivingRecords = storage.getDrivingRecords()

    const app = getApp()
    const isFirstLaunch = totalMileage === 0

    this.setData({
      totalMileage: totalMileage.toFixed(1),
      lastCostPerKm: lastCostPerKm.toFixed(4),
      monthActualCost: monthActualCost.toFixed(2),
      partsStatus,
      recentFuel: fuelRecords.length > 0 ? fuelRecords[0] : null,
      recentDrive: drivingRecords.length > 0 ? drivingRecords[0] : null,
      isFirstLaunch,
      totalMileageRaw: totalMileage
    })
  },

  // 计算当月实际油费
  calcMonthActualCost() {
    const records = storage.getCurrentMonthFuelRecords()
    const fullTankRecords = records.filter(r => r.isFullTank && r.costPerKm !== null)

    if (fullTankRecords.length > 0) {
      // 计算当月总行驶里程（通过所有加油记录的里程差）
      let totalDistance = 0
      const sorted = [...records].sort((a, b) => a.mileage - b.mileage)
      if (sorted.length >= 2) {
        totalDistance = sorted[sorted.length - 1].mileage - sorted[0].mileage
      }

      // 加权平均每公里油费（按里程加权）
      let weightedSum = 0
      let totalWeight = 0
      fullTankRecords.forEach(r => {
        // 找出该记录对应行驶里程
        const idx = sorted.findIndex(s => s.id === r.id)
        let weight = 0
        if (idx < sorted.length - 1) {
          weight = sorted[idx + 1].mileage - r.mileage
        } else if (idx > 0) {
          weight = r.mileage - sorted[idx - 1].mileage
        }
        if (weight > 0) {
          weightedSum += r.costPerKm * weight
          totalWeight += weight
        }
      })

      if (totalWeight > 0) {
        const weightedAvg = weightedSum / totalWeight
        return weightedAvg * totalDistance
      }
    }

    // 如果没有当月加油记录，沿用上月的每公里油费
    const lastCostPerKm = storage.getLastFuelCostPerKm()
    if (lastCostPerKm > 0) {
      const records = storage.getFuelRecords()
      if (records.length >= 2) {
        const totalDistance = records[0].mileage - records[records.length - 1].mileage
        if (totalDistance > 0) {
          // 只计算当月的行驶里程
          const monthRecords = storage.getCurrentMonthFuelRecords()
          if (monthRecords.length >= 2) {
            const monthDistance = monthRecords[0].mileage - monthRecords[monthRecords.length - 1].mileage
            return lastCostPerKm * Math.abs(monthDistance)
          }
        }
      }
    }

    return 0
  },

  onGoToRefuel() {
    wx.navigateTo({ url: '/pages/add-record/add-record?type=fuel' })
  },

  onGoToMaintenance() {
    wx.navigateTo({ url: '/pages/add-record/add-record?type=maintenance' })
  },

  onStartDrive() {
    wx.navigateTo({ url: '/pages/driving/driving' })
  },

  onGoToSettings() {
    wx.switchTab({ url: '/pages/settings/settings' })
  },

  onPartTap(e) {
    const partId = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/maintenance/maintenance?focusId=${partId}` })
  }
})
