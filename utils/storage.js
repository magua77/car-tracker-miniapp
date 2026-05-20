// 数据存储管理模块
// 所有数据存储在微信小程序本地 storage 中

const STORAGE_KEYS = {
  TOTAL_MILEAGE: 'totalMileage',
  GPS_MILEAGE: 'gpsMileage',
  CALIBRATION_MILEAGE: 'calibrationMileage',
  MILEAGE_HISTORY: 'mileageHistory',
  FUEL_RECORDS: 'fuelRecords',
  MAINTENANCE_PARTS: 'maintenanceParts',
  DRIVING_RECORDS: 'drivingRecords',
  LAST_FUEL_COST_PER_KM: 'lastFuelCostPerKm',
  LAST_FUEL_MILEAGE: 'lastFuelMileage',
  IS_FIRST_LAUNCH: 'isFirstLaunch'
}

// 默认保养部件
const DEFAULT_PARTS = [
  { id: 'part_1', name: '机油/机滤', cycleKm: 10000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false },
  { id: 'part_2', name: '空气滤芯', cycleKm: 20000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false },
  { id: 'part_3', name: '空调滤芯', cycleKm: 20000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false },
  { id: 'part_4', name: '火花塞', cycleKm: 40000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false },
  { id: 'part_5', name: '刹车油', cycleKm: 60000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false },
  { id: 'part_6', name: '变速箱油', cycleKm: 60000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false },
  { id: 'part_7', name: '刹车片', cycleKm: 50000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false },
  { id: 'part_8', name: '轮胎', cycleKm: 60000, alertThresholdKm: 500, lastReplaceMileage: null, isCustom: false }
]

function get(key) {
  try {
    return wx.getStorageSync(key)
  } catch (e) {
    return null
  }
}

function set(key, value) {
  try {
    wx.setStorageSync(key, value)
  } catch (e) {
    console.error('存储数据失败:', e)
  }
}

// 初始化数据
function initData() {
  if (get(STORAGE_KEYS.FUEL_RECORDS) === null || get(STORAGE_KEYS.FUEL_RECORDS) === '') {
    set(STORAGE_KEYS.FUEL_RECORDS, [])
  }
  if (get(STORAGE_KEYS.MAINTENANCE_PARTS) === null || get(STORAGE_KEYS.MAINTENANCE_PARTS) === '') {
    set(STORAGE_KEYS.MAINTENANCE_PARTS, JSON.parse(JSON.stringify(DEFAULT_PARTS)))
  }
  if (get(STORAGE_KEYS.DRIVING_RECORDS) === null || get(STORAGE_KEYS.DRIVING_RECORDS) === '') {
    set(STORAGE_KEYS.DRIVING_RECORDS, [])
  }
  if (get(STORAGE_KEYS.MILEAGE_HISTORY) === null || get(STORAGE_KEYS.MILEAGE_HISTORY) === '') {
    set(STORAGE_KEYS.MILEAGE_HISTORY, [])
  }
  if (get(STORAGE_KEYS.GPS_MILEAGE) === null || get(STORAGE_KEYS.GPS_MILEAGE) === '') {
    set(STORAGE_KEYS.GPS_MILEAGE, 0)
  }
  if (get(STORAGE_KEYS.LAST_FUEL_COST_PER_KM) === null || get(STORAGE_KEYS.LAST_FUEL_COST_PER_KM) === '') {
    set(STORAGE_KEYS.LAST_FUEL_COST_PER_KM, 0)
  }
}

// ========== 总里程相关 ==========

function getTotalMileage() {
  return parseFloat(get(STORAGE_KEYS.TOTAL_MILEAGE)) || 0
}

function setTotalMileage(mileage) {
  set(STORAGE_KEYS.TOTAL_MILEAGE, mileage)
}

function getGpsMileage() {
  return parseFloat(get(STORAGE_KEYS.GPS_MILEAGE)) || 0
}

function addGpsMileage(distance) {
  const current = getGpsMileage()
  const newGps = current + distance
  set(STORAGE_KEYS.GPS_MILEAGE, newGps)
  const total = getTotalMileage() + distance
  setTotalMileage(total)
  return { gpsMileage: newGps, totalMileage: total }
}

function getCalibrationMileage() {
  return parseFloat(get(STORAGE_KEYS.CALIBRATION_MILEAGE)) || 0
}

function setCalibrationMileage(mileage) {
  set(STORAGE_KEYS.CALIBRATION_MILEAGE, mileage)
}

// 手动校准总里程：自动等比例调整所有部件的上次更换里程
function calibrateMileage(newMileage) {
  const oldMileage = getTotalMileage()
  const deviationRate = oldMileage > 0 ? ((newMileage - oldMileage) / oldMileage) : 0
  const deviation = newMileage - oldMileage

  setTotalMileage(newMileage)
  setCalibrationMileage(newMileage)

  // 记录校准历史
  const history = get(STORAGE_KEYS.MILEAGE_HISTORY) || []
  history.push({
    date: new Date().toISOString(),
    gpsMileage: getGpsMileage(),
    calibrationMileage: newMileage,
    deviation: deviation,
    deviationRate: deviationRate
  })
  set(STORAGE_KEYS.MILEAGE_HISTORY, history)

  // 等比例调整所有部件的上次更换里程
  if (oldMileage > 0 && deviationRate !== 0) {
    const parts = getParts()
    parts.forEach(part => {
      if (part.lastReplaceMileage !== null && part.lastReplaceMileage !== undefined) {
        const ratio = part.lastReplaceMileage / oldMileage
        part.lastReplaceMileage = Math.round(newMileage * ratio)
      }
    })
    set(STORAGE_KEYS.MAINTENANCE_PARTS, parts)
  }

  return { deviationRate, deviation, history }
}

function getMileageHistory() {
  return get(STORAGE_KEYS.MILEAGE_HISTORY) || []
}

// ========== 加油记录相关 ==========

function getFuelRecords() {
  return get(STORAGE_KEYS.FUEL_RECORDS) || []
}

function addFuelRecord(record) {
  const records = getFuelRecords()
  records.unshift(record) // 最新记录在前
  set(STORAGE_KEYS.FUEL_RECORDS, records)

  // 如果是加满的，更新最近每公里油费
  if (record.isFullTank && record.costPerKm !== null && record.costPerKm !== undefined) {
    set(STORAGE_KEYS.LAST_FUEL_COST_PER_KM, record.costPerKm)
    set(STORAGE_KEYS.LAST_FUEL_MILEAGE, record.mileage)
  }
}

// 计算本次加油的每公里油费（仅在加满时调用）
// 找到上一次加满的记录，计算两次加满间的行驶里程
function calcCostPerKm(currentMileage, totalPrice) {
  const records = getFuelRecords()
  const lastFullTank = records.find(r => r.isFullTank)
  if (!lastFullTank) return null

  const distance = currentMileage - lastFullTank.mileage
  if (distance <= 0) return null

  return totalPrice / distance
}

function getLastFuelCostPerKm() {
  return parseFloat(get(STORAGE_KEYS.LAST_FUEL_COST_PER_KM)) || 0
}

function getLastFuelMileage() {
  return parseFloat(get(STORAGE_KEYS.LAST_FUEL_MILEAGE)) || 0
}

// 获取当月加油记录
function getCurrentMonthFuelRecords() {
  const records = getFuelRecords()
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()

  return records.filter(r => {
    const recordDate = new Date(r.date).getTime()
    return recordDate >= monthStart
  })
}

// ========== 保养部件相关 ==========

function getParts() {
  return get(STORAGE_KEYS.MAINTENANCE_PARTS) || []
}

function updatePart(partId, updates) {
  const parts = getParts()
  const index = parts.findIndex(p => p.id === partId)
  if (index !== -1) {
    parts[index] = { ...parts[index], ...updates }
    set(STORAGE_KEYS.MAINTENANCE_PARTS, parts)
  }
}

function addCustomPart(part) {
  const parts = getParts()
  part.id = 'custom_' + Date.now()
  part.isCustom = true
  part.lastReplaceMileage = null
  parts.push(part)
  set(STORAGE_KEYS.MAINTENANCE_PARTS, parts)
  return part
}

function deletePart(partId) {
  const parts = getParts().filter(p => p.id !== partId)
  set(STORAGE_KEYS.MAINTENANCE_PARTS, parts)
}

function markPartReplaced(partId, currentMileage) {
  updatePart(partId, { lastReplaceMileage: currentMileage })
}

// 计算每个部件的剩余里程和状态
function getPartsStatus() {
  const parts = getParts()
  const totalMileage = getTotalMileage()

  return parts.map(part => {
    let remainingKm = null
    let status = 'normal' // normal | warning | danger | overdue | unknown

    if (part.lastReplaceMileage !== null && part.lastReplaceMileage !== undefined) {
      const nextReplaceAt = part.lastReplaceMileage + part.cycleKm
      remainingKm = nextReplaceAt - totalMileage

      if (remainingKm <= 0) {
        status = 'overdue'
      } else if (remainingKm <= part.alertThresholdKm) {
        status = 'danger'
      } else {
        status = 'normal'
      }
    } else {
      status = 'unknown'
    }

    return {
      ...part,
      remainingKm,
      status
    }
  })
}

// ========== 行驶记录相关 ==========

function getDrivingRecords() {
  return get(STORAGE_KEYS.DRIVING_RECORDS) || []
}

function addDrivingRecord(record) {
  const records = getDrivingRecords()
  records.unshift(record)
  set(STORAGE_KEYS.DRIVING_RECORDS, records)
}

module.exports = {
  STORAGE_KEYS,
  DEFAULT_PARTS,
  get,
  set,
  initData,
  getTotalMileage,
  setTotalMileage,
  getGpsMileage,
  addGpsMileage,
  getCalibrationMileage,
  setCalibrationMileage,
  calibrateMileage,
  getMileageHistory,
  getFuelRecords,
  addFuelRecord,
  calcCostPerKm,
  getLastFuelCostPerKm,
  getLastFuelMileage,
  getCurrentMonthFuelRecords,
  getParts,
  updatePart,
  addCustomPart,
  deletePart,
  markPartReplaced,
  getPartsStatus,
  getDrivingRecords,
  addDrivingRecord
}
