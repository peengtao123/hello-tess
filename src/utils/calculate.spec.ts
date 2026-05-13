import { describe, it, expect } from 'vitest'
import { calculateDiscount } from './calculate'

describe('calculateDiscount', () => {
  it('应该正确计算折扣价格', () => {
    // 原价 100，折扣 20%，期望结果 80
    expect(calculateDiscount(100, 20)).toBe(80)
  })

  it('折扣为 0 时返回原价', () => {
    expect(calculateDiscount(100, 0)).toBe(100)
  })

  it('折扣为 100 时返回 0', () => {
    expect(calculateDiscount(100, 100)).toBe(0)
  })

  it('处理负数价格时抛出错误', () => {
    expect(() => calculateDiscount(-100, 20)).toThrow('价格不能为负数')
  })

  it('处理无效折扣率时抛出错误', () => {
    expect(() => calculateDiscount(100, 150)).toThrow('折扣率必须在 0-100 之间')
  })

  it('应该保留两位小数', () => {
    expect(calculateDiscount(100, 33.33)).toBe(66.67)
  })
})
