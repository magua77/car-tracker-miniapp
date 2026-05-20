const storage = require('../../utils/storage')

Page({
  data: {
    selectedYear: 2026,
    selectedMonth: 5,
    yearRange: [2024, 2025, 2026, 2027, 2028],
    monthRange: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],

    totalDistance: 0,
    weightedAvgCost: 0,
    actualCost: 0,
    fuelRecords: [],
    hasRecords: false
  },

  onShow() {
    const now = new Date()
    this.setData({
      selectedYear: now.getFullYear(),
      selectedMonth: now.getMonth() + 1
    })
    this.calcStatistics()
  },

  onYearChange(e) {
    this.setData({ selectedYear: parseInt(e.detail.value) + 2024 }, () => this.calcStatistics())
  },

  onMonthChange(e) {
    this.setData({ selectedMonth: parseInt(e.detail.value) + 1 }, () => this.calcStatistics())
  },

  // 核心计算逻辑
  calcStatistics() {
    const { selectedYear, selectedMonth } = this.data
    const allRecords = storage.getFuelRecords()

    // 筛选当月记录
    const monthStart = new Date(selectedYear, selectedMonth - 1, 1).getTime()
    const monthEnd = new Date(selectedYear, selectedMonth, 0, 23, 59, 59).getTime()

    const monthRecords = allRecords.filter(r => {
      const t = new Date(r.date).getTime()
      return t >= monthStart && t <= monthEnd
    }).sort((a, b) => a.mileage - b.mileage)

    if (monthRecords.length === 0) {
      // 当月没有加油记录，沿用上月每公里油费
      const lastCostPerKm = storage.getLastFuelCostPerKm()
      // 尝试计算当月行驶里程
      let monthDistance = 0
      if (allRecords.length >= 2) {
        const monthRecordsByMileage = allRecords
          .filter(r => {
            const t = new Date(r.date).getTime()
            return t >= monthStart && t <= monthEnd
          })
          .sort((a, b) => a.mileage - b.mileage)

        if (monthRecordsByMileage.length >= 2) {
          monthDistance = monthRecordsByMileage[monthRecordsByMileage.length - 1].mileage - monthRecordsByMileage[0].mileage
        } else {
          // 在全量记录中查找跨越当月的里程
          const sorted = [...allRecords].sort((a, b) => a.mileage - b.mileage)
          const beforeRecords = sorted.filter(r => new Date(r.date).getTime() < monthStart)
          const afterRecords = sorted.filter(r => new Date(r.date).getTime() > monthEnd)
          const inRecords = sorted.filter(r => {
            const t = new Date(r.date).getTime()
            return t >= monthStart && t <= monthEnd
          })

          if (inRecords.length > 0) {
            monthDistance = inRecords[inRecords.length - 1].mileage - inRecords[0].mileage
          }
        }
      }

      this.setData({
        totalDistance: monthDistance.toFixed(1),
        weightedAvgCost: lastCostPerKm.toFixed(4),
        actualCost: (monthDistance * lastCostPerKm).toFixed(2),
        fuelRecords: [],
        hasRecords: false
      })
      return
    }

    // 当月总行驶里程 = 最后一条里程 - 第一条里程
    const totalDistance = monthRecords[monthRecords.length - 1].mileage - monthRecords[0].mileage

    // 当月加满的记录（已计算每公里油费）
    const fullTankRecords = monthRecords.filter(r => r.isFullTank && r.costPerKm !== null)

    let weightedAvgCost = 0
    let actualCost = 0

    if (fullTankRecords.length > 0) {
      // 按里程加权计算平均每公里油费
      let weightedSum = 0
      let totalWeight = 0

      fullTankRecords.forEach(r => {
        const idx = monthRecords.findIndex(m => m.id === r.id)
        let weight = 0
        if (idx < monthRecords.length - 1) {
          weight = monthRecords[idx + 1].mileage - r.mileage
        }
        if (weight > 0) {
          weightedSum += r.costPerKm * weight
          totalWeight += weight
        }
      })

      if (totalWeight > 0) {
        weightedAvgCost = weightedSum / totalWeight
      }

      actualCost = totalDistance * weightedAvgCost
    } else {
      // 当月有记录但未加满，用最近已知的每公里油费
      const lastCost = storage.getLastFuelCostPerKm()
      weightedAvgCost = lastCost
      actualCost = totalDistance * lastCost
    }

    this.setData({
      totalDistance: totalDistance.toFixed(1),
      weightedAvgCost: weightedAvgCost.toFixed(4),
      actualCost: actualCost.toFixed(2),
      fuelRecords: monthRecords.reverse().slice(0, 10),
      hasRecords: true
    })
  }
})
