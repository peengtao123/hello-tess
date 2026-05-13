# TDD 快速参考卡片

## 🔄 TDD 核心循环

```
🔴 RED     → 写一个失败的测试
🟢 GREEN   → 写最少的代码让测试通过  
🔵 REFACTOR → 重构代码，保持测试通过
```

---

## 📝 常用命令

```bash
# 运行所有测试
npm run test:unit

# 监听模式（推荐开发时使用）
npm run test:unit -- --watch

# 运行特定文件
npm run test:unit -- src/utils/calculate.spec.ts

# 生成覆盖率报告
npm run test:unit -- --coverage
```

---

## ✍️ 测试模板

### 工具函数测试

```typescript
import { describe, it, expect } from 'vitest'
import { yourFunction } from './yourModule'

describe('yourFunction', () => {
  it('应该正确处理正常情况', () => {
    expect(yourFunction(input)).toBe(expectedOutput)
  })

  it('应该处理边界情况', () => {
    // 测试边界值
  })

  it('应该处理异常情况', () => {
    expect(() => yourFunction(invalidInput)).toThrow()
  })
})
```

### Vue 组件测试

```typescript
import { mount } from '@vue/test-utils'
import YourComponent from './YourComponent.vue'

describe('YourComponent', () => {
  it('应该正确渲染', () => {
    const wrapper = mount(YourComponent, {
      props: { /* props */ }
    })
    expect(wrapper.text()).toContain('expected text')
  })

  it('点击应该触发事件', async () => {
    const wrapper = mount(YourComponent)
    await wrapper.trigger('click')
    expect(wrapper.emitted('eventName')).toBeTruthy()
  })
})
```

### Pinia Store 测试

```typescript
import { createPinia, setActivePinia } from 'pinia'
import { useYourStore } from './yourStore'

describe('Your Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('初始状态正确', () => {
    const store = useYourStore()
    expect(store.someValue).toBe(initialValue)
  })

  it('action 应该更新状态', () => {
    const store = useYourStore()
    store.someAction()
    expect(store.someValue).toBe(newValue)
  })
})
```

---

## 🎯 AAA 模式

```typescript
it('应该做某事', () => {
  // Arrange - 准备
  const input = 100
  
  // Act - 执行
  const result = yourFunction(input)
  
  // Assert - 验证
  expect(result).toBe(expected)
})
```

---

## ✅ 最佳实践清单

- [ ] 测试命名清晰描述行为
- [ ] 每个测试独立，不依赖其他测试
- [ ] 测试公共 API，不是内部实现
- [ ] 覆盖正常、边界、异常情况
- [ ] 使用 Mock 隔离外部依赖
- [ ] 保持测试简洁易读
- [ ] 定期运行测试，不要堆积

---

## ⚠️ 常见错误

❌ **测试太多实现细节**
```typescript
// 不好
expect(mockFn).toHaveBeenCalledWith('arg')

// 好
expect(result).toBe(expected)
```

❌ **测试之间相互依赖**
```typescript
// 不好：测试 B 依赖测试 A 的状态

// 好：每个测试都自己设置状态
```

❌ **忽视边缘情况**
```typescript
// 不完整：只测试正常情况

// 完整：测试 null、undefined、空值、边界值等
```

---

## 🚀 快速开始步骤

1. **选一个简单功能**（如工具函数）
2. **写第一个测试**（预期它会失败 🔴）
3. **运行测试**确认失败
4. **写最少代码**让测试通过 🟢
5. **再次运行**确认通过
6. **重构优化**代码 🔵
7. **重复**以上步骤

---

## 💡 提示

> **记住**: TDD 不是关于测试，而是关于**设计**。测试是副产品，好的设计才是目标。

> **节奏**: 保持小步快跑，每个循环 5-10 分钟为宜。

> **心态**: 刚开始可能觉得慢，但长期来看会节省大量调试时间。
