/**
 * 计算折扣后的价格
 * @param price - 原价
 * @param discountRate - 折扣率（0-100）
 * @returns 折扣后的价格
 */
export function calculateDiscount(price: number, discountRate: number): number {
  validatePrice(price)
  validateDiscountRate(discountRate)
  
  const discountedPrice = price * (1 - discountRate / 100)
  return Math.round(discountedPrice * 100) / 100 // 保留两位小数
}

function validatePrice(price: number): void {
  if (price < 0) {
    throw new Error('价格不能为负数')
  }
}

function validateDiscountRate(rate: number): void {
  if (rate < 0 || rate > 100) {
    throw new Error('折扣率必须在 0-100 之间')
  }
}
