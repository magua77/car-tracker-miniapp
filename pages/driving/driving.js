const storage = require('../../utils/storage')

Page({
  data: {
    isDriving: false,
    startTime: null,
    elapsedSeconds: 0,
    elapsedStr: '00:00:00',
    distance: 0,
    currentSpeed: 0,
    locations: [],
    lastLat: null,
    lastLng: null,
    timer: null,
    canStop: false
  },

  onUnload() {
    this.stopTimer()
    if (this.data.isDriving) {
      wx.stopLocationUpdate({})
      wx.offLocationChange()
    }
  },

  // 开始驾驶
  startDrive() {
    const that = this
    wx.startLocationUpdate({
      success() {
        wx.onLocationChange(res => {
          const loc = res
          if (loc.speed < 0) loc.speed = 0

          let distance = that.data.distance
          if (that.data.lastLat !== null && that.data.lastLng !== null) {
            const seg = that.calcDistance(
              that.data.lastLat, that.data.lastLng,
              loc.latitude, loc.longitude
            )
            if (seg > 0.003) {
              distance += seg
            }
          }

          that.setData({
            lastLat: loc.latitude,
            lastLng: loc.longitude,
            currentSpeed: loc.speed > 0 ? (loc.speed * 3.6).toFixed(1) : 0,
            distance: distance,
            canStop: distance > 0.1
          })
        })

        that.setData({ isDriving: true, startTime: Date.now() })
        that.startTimer()
      },
      fail(err) {
        console.error('开始定位失败:', err)
        wx.showToast({ title: '定位失败，请检查GPS权限', icon: 'none', duration: 3000 })
      }
    })
  },

  // 停止驾驶
  stopDrive() {
    wx.stopLocationUpdate({})
    wx.offLocationChange()
    this.stopTimer()

    const distance = parseFloat(this.data.distance.toFixed(3))
    const durationMinutes = Math.round(this.data.elapsedSeconds / 60)

    if (distance < 0.01) {
      wx.showToast({ title: '行驶距离过短，未记录', icon: 'none' })
      this.setData({ isDriving: false, distance: 0, elapsedSeconds: 0 })
      return
    }

    // 保存行驶记录
    const record = {
      id: 'drive_' + Date.now(),
      date: new Date().toISOString(),
      dateStr: this.formatDate(new Date()),
      distance: distance,
      duration: Math.max(durationMinutes, 1),
      timestamp: Date.now()
    }
    storage.addDrivingRecord(record)

    // 累加总里程
    const result = storage.addGpsMileage(distance)

    wx.showModal({
      title: '行程结束',
      content: `本次行驶：${distance.toFixed(2)} km\n耗时：${Math.max(durationMinutes, 1)} 分钟\n当前总里程：${result.totalMileage.toFixed(1)} km`,
      showCancel: false,
      success() {
        wx.navigateBack()
      }
    })
  },

  // 暂停/恢复
  togglePause() {
    if (this.data.timer) {
      this.stopTimer()
      wx.stopLocationUpdate({})
      wx.offLocationChange()
    } else {
      this.startDrive()
    }
  },

  // 计时器
  startTimer() {
    const timer = setInterval(() => {
      if (!this.data.startTime) return
      const elapsed = Math.floor((Date.now() - this.data.startTime) / 1000)
      this.setData({
        elapsedSeconds: elapsed,
        elapsedStr: this.formatTime(elapsed)
      })
    }, 1000)
    this.setData({ timer })
  },

  stopTimer() {
    if (this.data.timer) {
      clearInterval(this.data.timer)
      this.setData({ timer: null })
    }
  },

  // 计算两点距离（Haversine公式，单位km）
  calcDistance(lat1, lng1, lat2, lng2) {
    const R = 6371
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  },

  formatTime(seconds) {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  },

  formatDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }
})
