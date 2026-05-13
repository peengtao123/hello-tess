import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCounterStore } from './counter'

describe('Counter Store', () => {
  beforeEach(() => {
    // 每个测试前创建新的 Pinia 实例，确保测试隔离
    setActivePinia(createPinia())
  })

  it('初始状态 count 应该为 0', () => {
    const store = useCounterStore()
    expect(store.count).toBe(0)
  })

  it('doubleCount 应该正确计算', () => {
    const store = useCounterStore()
    expect(store.doubleCount).toBe(0)
    
    store.count = 5
    expect(store.doubleCount).toBe(10)
  })

  it('increment 应该增加 count', () => {
    const store = useCounterStore()
    expect(store.count).toBe(0)
    
    store.increment()
    expect(store.count).toBe(1)
    
    store.increment()
    expect(store.count).toBe(2)
  })

  it('可以手动设置 count 值', () => {
    const store = useCounterStore()
    store.count = 10
    expect(store.count).toBe(10)
    expect(store.doubleCount).toBe(20)
  })
})
