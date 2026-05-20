const storage = require('../../utils/storage')

Page({
  data: {
    type: 'fuel', // fuel | maintenance
    currentMileage: 0,

    // 加油表单
    fuelDate: '',
    liters: '',
    unitPrice: '',
    totalPrice: 0,
    isFullTank: false,
    fuelMileage: '',

    // 保养表单
    parts: [],
    selectedPartIndex: -1,
    maintenanceDate: ''
  },

  onLoad(options) {
    const type = options.type || 'fuel'
    const now = new Date()
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

    this.setData({
      type,
      fuelDate: dateStr,
      maintenanceDate: dateStr,
      currentMileage: storage.getTotalMileage(),
      parts: storage.getParts()
    })
  },

  // 加油量输入
  onLitersInput(e) {
    const liters = parseFloat(e.detail.value) || 0
    const unitPrice = parseFloat(this.data.unitPrice) || 0
    this.setData({
      liters: e.detail.value,
      totalPrice: (liters * unitPrice).toFixed(2)
    })
  },

  // 单价输入
  onUnitPriceInput(e) {
    const unitPrice = parseFloat(e.detail.value) || 0
    const liters = parseFloat(this.data.liters) || 0
    this.setData({
      unitPrice: e.detail.value,
      totalPrice: (liters * unitPrice).toFixed(2)
    })
  },

  // 日期选择
  onFuelDateChange(e) {
    this.setData({ fuelDate: e.detail.value })
  },

  onMaintenanceDateChange(e) {
    this.setData({ maintenanceDate: e.detail.value })
  },

  // 加满复选框
  onFullTankChange(e) {
    this.setData({ isFullTank: e.detail.value.length > 0 })
  },

  // 里程输入
  onMileageInput(e) {
    this.setData({ fuelMileage: e.detail.value })
  },

  // 部件选择（picker返回索引）
  onPartSelect(e) {
    const index = parseInt(e.detail.value)
    this.setData({ selectedPartIndex: index })
  },

  // 提交加油记录
  submitFuel() {
    const { fuelDate, liters, unitPrice, totalPrice, isFullTank, fuelMileage } = this.data

    if (!fuelDate) return wx.showToast({ title: '请选择日期', icon: 'none' })
    if (!liters || parseFloat(liters) <= 0) return wx.showToast({ title: '请输入加油量', icon: 'none' })
    if (!unitPrice || parseFloat(unitPrice) <= 0) return wx.showToast({ title: '请输入单价', icon: 'none' })
    if (!fuelMileage || parseFloat(fuelMileage) <= 0) return wx.showToast({ title: '请输入当前里程', icon: 'none' })

    const mileage = parseFloat(fuelMileage)
    const totalPriceNum = parseFloat(totalPrice)

    let costPerKm = null
    if (isFullTank) {
      costPerKm = storage.calcCostPerKm(mileage, totalPriceNum)
    }

    const record = {
      id: 'fuel_' + Date.now(),
      date: fuelDate,
      dateStr: fuelDate,
      liters: parseFloat(liters),
      unitPrice: parseFloat(unitPrice),
      totalPrice: totalPriceNum,
      mileage: mileage,
      isFullTank: isFullTank,
      costPerKm: costPerKm
    }

    storage.addFuelRecord(record)

    // 更新总里程
    if (mileage > storage.getTotalMileage()) {
      storage.setTotalMileage(mileage)
    }

    let msg = '加油记录已保存'
    if (costPerKm !== null) {
      msg += `，每公里油费 ¥${costPerKm.toFixed(4)}`
    }

    wx.showToast({ title: msg, icon: 'success', duration: 2500 })
    setTimeout(() => wx.navigateBack(), 1500)
  },

  // 提交换保养记录
  submitMaintenance() {
    const { selectedPartIndex, maintenanceDate, parts } = this.data

    if (selectedPartIndex < 0) return wx.showToast({ title: '请选择保养部件', icon: 'none' })
    if (!maintenanceDate) return wx.showToast({ title: '请选择日期', icon: 'none' })

    const part = parts[selectedPartIndex]
    const currentMileage = storage.getTotalMileage()
    storage.markPartReplaced(part.id, currentMileage)

    wx.showToast({
      title: `${part.name} 已标记更换`,
      icon: 'success',
      duration: 2000
    })
    setTimeout(() => wx.navigateBack(), 1500)
  },

  // 切换类型
  switchType(e) {
    this.setData({ type: e.currentTarget.dataset.type })
  }
})
