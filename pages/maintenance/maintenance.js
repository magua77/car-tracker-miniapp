const storage = require('../../utils/storage')

Page({
  data: {
    partsStatus: [],
    totalMileage: 0,
    showAddPart: false,
    showEditPart: false,
    editingPart: null,

    // 新部件表单
    newPartName: '',
    newPartCycle: '',
    newPartThreshold: '',

    // 编辑表单
    editName: '',
    editCycle: '',
    editThreshold: '',
    editId: ''
  },

  onShow() {
    this.loadParts()
  },

  onLoad(options) {
    if (options.focusId) {
      // 从首页跳转，定位到特定部件
      this.focusId = options.focusId
    }
  },

  loadParts() {
    const partsStatus = storage.getPartsStatus()
    const totalMileage = storage.getTotalMileage()
    this.setData({ partsStatus, totalMileage: totalMileage.toFixed(1) })
  },

  // 标记已更换
  onMarkReplaced(e) {
    const partId = e.currentTarget.dataset.id
    const currentMileage = storage.getTotalMileage()
    const parts = storage.getParts()
    const part = parts.find(p => p.id === partId)

    wx.showModal({
      title: '确认更换',
      content: `确认将「${part ? part.name : ''}」的上次更换里程设为当前总里程 ${currentMileage.toFixed(1)} km？`,
      success: (res) => {
        if (res.confirm) {
          storage.markPartReplaced(partId, currentMileage)
          wx.showToast({ title: '已更新', icon: 'success' })
          this.loadParts()
        }
      }
    })
  },

  // 打开编辑弹窗
  onEditPart(e) {
    const partId = e.currentTarget.dataset.id
    const part = storage.getParts().find(p => p.id === partId)
    if (!part) return

    this.setData({
      showEditPart: true,
      editingPart: part,
      editName: part.name,
      editCycle: String(part.cycleKm),
      editThreshold: String(part.alertThresholdKm),
      editId: partId
    })
  },

  // 保存编辑
  saveEdit() {
    const { editId, editName, editCycle, editThreshold } = this.data
    if (!editName.trim()) return wx.showToast({ title: '请输入部件名称', icon: 'none' })
    if (!editCycle || parseInt(editCycle) <= 0) return wx.showToast({ title: '请输入有效更换周期', icon: 'none' })

    storage.updatePart(editId, {
      name: editName.trim(),
      cycleKm: parseInt(editCycle),
      alertThresholdKm: parseInt(editThreshold) || 500
    })

    this.setData({ showEditPart: false })
    wx.showToast({ title: '已更新', icon: 'success' })
    this.loadParts()
  },

  closeEdit() {
    this.setData({ showEditPart: false })
  },

  // 删除自定义部件
  onDeletePart(e) {
    const partId = e.currentTarget.dataset.id
    const part = storage.getParts().find(p => p.id === partId)
    if (!part || !part.isCustom) return

    wx.showModal({
      title: '确认删除',
      content: `确定删除自定义部件「${part.name}」？`,
      success: (res) => {
        if (res.confirm) {
          storage.deletePart(partId)
          wx.showToast({ title: '已删除', icon: 'success' })
          this.loadParts()
        }
      }
    })
  },

  // 打开新增弹窗
  onShowAddPart() {
    this.setData({
      showAddPart: true,
      newPartName: '',
      newPartCycle: '',
      newPartThreshold: '500'
    })
  },

  // 保存新部件
  saveNewPart() {
    const { newPartName, newPartCycle, newPartThreshold } = this.data
    if (!newPartName.trim()) return wx.showToast({ title: '请输入部件名称', icon: 'none' })
    if (!newPartCycle || parseInt(newPartCycle) <= 0) return wx.showToast({ title: '请输入有效更换周期', icon: 'none' })

    storage.addCustomPart({
      name: newPartName.trim(),
      cycleKm: parseInt(newPartCycle),
      alertThresholdKm: parseInt(newPartThreshold) || 500
    })

    this.setData({ showAddPart: false })
    wx.showToast({ title: '已添加', icon: 'success' })
    this.loadParts()
  },

  closeAdd() {
    this.setData({ showAddPart: false })
  },

  // 表单输入
  onNewPartName(e) { this.setData({ newPartName: e.detail.value }) },
  onNewPartCycle(e) { this.setData({ newPartCycle: e.detail.value }) },
  onNewPartThreshold(e) { this.setData({ newPartThreshold: e.detail.value }) },
  onEditName(e) { this.setData({ editName: e.detail.value }) },
  onEditCycle(e) { this.setData({ editCycle: e.detail.value }) },
  onEditThreshold(e) { this.setData({ editThreshold: e.detail.value }) },

  // 获取状态文本
  getStatusText(item) {
    if (item.status === 'unknown') return '未记录'
    if (item.status === 'overdue') return `已超 ${Math.abs(Math.round(item.remainingKm))} km`
    return `剩余 ${Math.round(item.remainingKm)} km`
  },

  getStatusClass(item) {
    return 'status-' + item.status
  },

  getBarColor(item) {
    if (item.status === 'overdue') return 'bar-overdue'
    if (item.status === 'danger') return 'bar-danger'
    if (item.status === 'unknown') return 'bar-unknown'
    return 'bar-normal'
  },

  getBarWidth(item) {
    if (item.lastReplaceMileage === null || item.lastReplaceMileage === undefined) return 0
    const totalMileage = storage.getTotalMileage()
    const used = totalMileage - item.lastReplaceMileage
    const ratio = Math.min(used / item.cycleKm, 1.2)
    return Math.min(ratio * 100, 100)
  }
})
