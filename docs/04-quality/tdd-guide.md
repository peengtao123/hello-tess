# TDD（测试驱动开发）实施指南

## 📖 什么是 TDD？

TDD（Test-Driven Development，测试驱动开发）是一种软件开发方法论，核心理念是**先写测试，再写实现代码**。

### TDD 的核心循环：红-绿-重构

```
🔴 Red（红）   → 编写失败的测试
🟢 Green（绿） → 编写最少的代码让测试通过
🔵 Refactor（重构） → 优化代码，保持测试通过
```

---

## 🎯 TDD 的优势

1. **更高的代码质量** - 测试覆盖率高，bug 更少
2. **更好的设计** - 促使你思考接口和职责分离
3. **安全的重构** - 有测试保护，可以放心重构
4. **活的文档** - 测试用例就是最好的文档
5. **减少调试时间** - 问题在早期就被发现

---

## 🚀 在 Vue 3 项目中实施 TDD

### 环境准备

您的项目已经配置好：
- ✅ **Vitest** - 单元测试框架
- ✅ **@vue/test-utils** - Vue 组件测试工具
- ✅ **jsdom** - 浏览器环境模拟

### 运行测试命令

```bash
# 运行所有单元测试
npm run test:unit

# 监听模式（文件变化自动重新测试）
npm run test:unit -- --watch

# 运行特定测试文件
npm run test:unit -- src/stores/counter.spec.ts

# 生成覆盖率报告
npm run test:unit -- --coverage
```

---

## 📝 TDD 实战示例

### 示例 1：工具函数开发

#### 🔴 第一步：编写失败的测试

创建 `src/utils/calculate.spec.ts`：

```typescript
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
})
```

运行测试：`npm run test:unit` → 🔴 **失败**（因为函数还不存在）

#### 🟢 第二步：编写最少代码让测试通过

创建 `src/utils/calculate.ts`：

```typescript
export function calculateDiscount(price: number, discountRate: number): number {
  if (price < 0) {
    throw new Error('价格不能为负数')
  }
  if (discountRate < 0 || discountRate > 100) {
    throw new Error('折扣率必须在 0-100 之间')
  }
  
  return price * (1 - discountRate / 100)
}
```

运行测试：`npm run test:unit` → 🟢 **通过**

#### 🔵 第三步：重构优化

```typescript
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
```

再次运行测试：`npm run test:unit` → 🟢 **仍然通过**

---

### 示例 2：Pinia Store 开发

#### 🔴 第一步：编写测试

创建 `src/stores/user.spec.ts`：

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from './user'

describe('User Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('初始状态应该是未登录', () => {
    const store = useUserStore()
    expect(store.isLoggedIn).toBe(false)
    expect(store.userInfo).toBeNull()
  })

  it('登录后应该更新状态', () => {
    const store = useUserStore()
    const mockUser = {
      id: 1,
      username: 'admin',
      email: 'admin@example.com'
    }
    
    store.login(mockUser, 'fake-token')
    
    expect(store.isLoggedIn).toBe(true)
    expect(store.userInfo).toEqual(mockUser)
    expect(store.token).toBe('fake-token')
  })

  it('登出后应该清除状态', () => {
    const store = useUserStore()
    store.login({ id: 1, username: 'admin', email: 'admin@example.com' }, 'token')
    
    store.logout()
    
    expect(store.isLoggedIn).toBe(false)
    expect(store.userInfo).toBeNull()
    expect(store.token).toBeNull()
  })

  it('应该能检查权限', () => {
    const store = useUserStore()
    store.permissions = ['user:view', 'user:create']
    
    expect(store.hasPermission('user:view')).toBe(true)
    expect(store.hasPermission('user:delete')).toBe(false)
  })
})
```

#### 🟢 第二步：实现 Store

创建 `src/stores/user.ts`：

```typescript
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

interface UserInfo {
  id: number
  username: string
  email: string
}

export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(null)
  const userInfo = ref<UserInfo | null>(null)
  const permissions = ref<string[]>([])

  const isLoggedIn = computed(() => !!token.value)

  function login(user: UserInfo, authToken: string) {
    userInfo.value = user
    token.value = authToken
  }

  function logout() {
    userInfo.value = null
    token.value = null
    permissions.value = []
  }

  function hasPermission(permission: string): boolean {
    return permissions.value.includes(permission)
  }

  return {
    token,
    userInfo,
    permissions,
    isLoggedIn,
    login,
    logout,
    hasPermission
  }
})
```

#### 🔵 第三步：添加持久化等增强功能

```typescript
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

interface UserInfo {
  id: number
  username: string
  email: string
}

const STORAGE_KEY = 'user_store'

export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(null)
  const userInfo = ref<UserInfo | null>(null)
  const permissions = ref<string[]>([])

  const isLoggedIn = computed(() => !!token.value)

  function login(user: UserInfo, authToken: string) {
    userInfo.value = user
    token.value = authToken
    saveToStorage()
  }

  function logout() {
    userInfo.value = null
    token.value = null
    permissions.value = []
    removeFromStorage()
  }

  function hasPermission(permission: string): boolean {
    return permissions.value.includes(permission)
  }

  function setPermissions(newPermissions: string[]) {
    permissions.value = newPermissions
    saveToStorage()
  }

  // 从 localStorage 恢复状态
  function initFromStorage() {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const data = JSON.parse(stored)
      token.value = data.token
      userInfo.value = data.userInfo
      permissions.value = data.permissions || []
    }
  }

  function saveToStorage() {
    const data = {
      token: token.value,
      userInfo: userInfo.value,
      permissions: permissions.value
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }

  function removeFromStorage() {
    localStorage.removeItem(STORAGE_KEY)
  }

  return {
    token,
    userInfo,
    permissions,
    isLoggedIn,
    login,
    logout,
    hasPermission,
    setPermissions,
    initFromStorage
  }
})
```

---

### 示例 3：Vue 组件开发

#### 🔴 第一步：编写组件测试

创建 `src/components/CounterButton.spec.ts`：

```typescript
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CounterButton from './CounterButton.vue'

describe('CounterButton', () => {
  it('应该正确渲染按钮文本', () => {
    const wrapper = mount(CounterButton, {
      props: {
        label: '增加'
      }
    })
    
    expect(wrapper.text()).toContain('增加')
  })

  it('点击按钮应该触发 increment 事件', async () => {
    const wrapper = mount(CounterButton, {
      props: {
        label: '增加'
      }
    })
    
    await wrapper.trigger('click')
    
    expect(wrapper.emitted('increment')).toBeTruthy()
    expect(wrapper.emitted('increment')?.length).toBe(1)
  })

  it('禁用状态下不应该触发事件', async () => {
    const wrapper = mount(CounterButton, {
      props: {
        label: '增加',
        disabled: true
      }
    })
    
    await wrapper.trigger('click')
    
    expect(wrapper.emitted('increment')).toBeFalsy()
  })

  it('应该应用正确的 CSS 类', () => {
    const wrapper = mount(CounterButton, {
      props: {
        label: '增加',
        variant: 'primary'
      }
    })
    
    expect(wrapper.classes()).toContain('btn-primary')
  })
})
```

#### 🟢 第二步：实现组件

创建 `src/components/CounterButton.vue`：

```vue
<script setup lang="ts">
interface Props {
  label: string
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'danger'
}

withDefaults(defineProps<Props>(), {
  disabled: false,
  variant: 'primary'
})

const emit = defineEmits<{
  (e: 'increment'): void
}>()

function handleClick() {
  emit('increment')
}
</script>

<template>
  <button
    :class="['btn', `btn-${variant}`]"
    :disabled="disabled"
    @click="handleClick"
  >
    {{ label }}
  </button>
</template>

<style scoped>
.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.btn-primary {
  background-color: #409eff;
  color: white;
}

.btn-secondary {
  background-color: #909399;
  color: white;
}

.btn-danger {
  background-color: #f56c6c;
  color: white;
}
</style>
```

---

## 📊 TDD 最佳实践

### 1. 测试命名规范

```typescript
// ✅ 好的命名 - 清晰描述行为
it('应该在价格为负数时抛出错误', () => {})
it('应该正确计算 20% 的折扣', () => {})

// ❌ 不好的命名 - 过于模糊
it('测试1', () => {})
it('应该工作', () => {})
```

### 2. AAA 模式（Arrange-Act-Assert）

```typescript
it('应该正确计算折扣', () => {
  // Arrange - 准备测试数据
  const price = 100
  const discount = 20
  
  // Act - 执行被测代码
  const result = calculateDiscount(price, discount)
  
  // Assert - 验证结果
  expect(result).toBe(80)
})
```

### 3. 测试独立性

```typescript
// ✅ 每个测试独立，不依赖其他测试
it('测试 A', () => {
  const store = useUserStore()
  // 独立的测试逻辑
})

it('测试 B', () => {
  const store = useUserStore()
  // 不依赖测试 A 的状态
})
```

### 4. 边界条件测试

```typescript
describe('calculateDiscount', () => {
  // 正常情况
  it('应该正确处理正常输入', () => {})
  
  // 边界值
  it('应该处理最小值', () => {})
  it('应该处理最大值', () => {})
  
  // 异常情况
  it('应该处理 null 输入', () => {})
  it('应该处理 undefined 输入', () => {})
  it('应该处理空字符串', () => {})
})
```

### 5. Mock 外部依赖

```typescript
import { vi } from 'vitest'
import axios from 'axios'

// Mock API 调用
vi.mock('axios')

it('应该正确获取用户列表', async () => {
  const mockUsers = [{ id: 1, name: 'Admin' }]
  vi.mocked(axios.get).mockResolvedValue({ data: mockUsers })
  
  const users = await fetchUsers()
  
  expect(users).toEqual(mockUsers)
  expect(axios.get).toHaveBeenCalledWith('/api/users')
})
```

---

## 🎓 TDD 工作流程

### 完整开发流程

```
1. 理解需求
   ↓
2. 编写第一个失败的测试 🔴
   ↓
3. 运行测试确认失败
   ↓
4. 编写最少的实现代码 🟢
   ↓
5. 运行测试确认通过
   ↓
6. 重构代码 🔵
   ↓
7. 运行测试确保仍通过
   ↓
8. 重复步骤 2-7
```

### 实际案例：开发用户搜索功能

```typescript
// 1. 编写测试
it('应该根据用户名搜索用户', async () => {
  const store = useUserStore()
  await store.searchUsers('admin')
  expect(store.searchResults).toHaveLength(1)
  expect(store.searchResults[0].username).toBe('admin')
})

// 2. 运行测试 → 🔴 失败

// 3. 实现功能
async function searchUsers(keyword: string) {
  const response = await axios.get(`/api/users?search=${keyword}`)
  searchResults.value = response.data
}

// 4. 运行测试 → 🟢 通过

// 5. 重构：添加防抖、错误处理
async function searchUsers(keyword: string) {
  try {
    loading.value = true
    const response = await axios.get(`/api/users?search=${keyword}`)
    searchResults.value = response.data
  } catch (error) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

// 6. 运行测试 → 🟢 仍然通过
```

---

## 🛠️ 实用技巧

### 1. 使用 Vitest 的 watch 模式

```bash
# 启动监听模式，文件变化自动重新测试
npm run test:unit -- --watch

# 只运行失败的测试
npm run test:unit -- --failed
```

### 2. 快照测试（Snapshot Testing）

```typescript
it('应该正确渲染用户卡片', () => {
  const wrapper = mount(UserCard, {
    props: {
      user: { id: 1, name: 'Admin', email: 'admin@example.com' }
    }
  })
  
  expect(wrapper.html()).toMatchSnapshot()
})
```

### 3. 参数化测试

```typescript
it.each([
  [100, 0, 100],
  [100, 50, 50],
  [100, 100, 0],
  [200, 25, 150],
])('价格 %i, 折扣 %i%, 期望结果 %i', (price, discount, expected) => {
  expect(calculateDiscount(price, discount)).toBe(expected)
})
```

### 4. 异步测试

```typescript
it('应该异步获取用户数据', async () => {
  const store = useUserStore()
  await store.fetchUserInfo(1)
  
  expect(store.userInfo).not.toBeNull()
  expect(store.userInfo?.id).toBe(1)
})

// 或使用 returns 方式
it('应该异步获取用户数据', () => {
  const store = useUserStore()
  return store.fetchUserInfo(1).then(() => {
    expect(store.userInfo).not.toBeNull()
  })
})
```

---

## ⚠️ 常见陷阱与避免方法

### 1. 测试太多实现细节

```typescript
// ❌ 不好 - 测试内部实现
it('应该调用 API', () => {
  expect(apiService.get).toHaveBeenCalled()
})

// ✅ 好 - 测试行为
it('应该获取用户列表', async () => {
  await store.fetchUsers()
  expect(store.users).toHaveLength(10)
})
```

### 2. 测试之间相互依赖

```typescript
// ❌ 不好 - 测试 B 依赖测试 A
it('A: 登录', () => {
  store.login(user)
})

it('B: 获取信息', () => {
  // 依赖 A 已经登录
  store.fetchInfo()
})

// ✅ 好 - 每个测试独立
it('登录后可以获取信息', async () => {
  store.login(user)
  await store.fetchInfo()
  expect(store.info).not.toBeNull()
})
```

### 3. 忽视边缘情况

```typescript
// ❌ 不完整
it('应该计算折扣', () => {
  expect(calculateDiscount(100, 20)).toBe(80)
})

// ✅ 完整 - 包含边缘情况
it('应该处理各种折扣情况', () => {
  expect(calculateDiscount(100, 0)).toBe(100)    // 无折扣
  expect(calculateDiscount(100, 100)).toBe(0)    // 全免
  expect(calculateDiscount(0, 20)).toBe(0)       // 免费商品
})
```

---

## 📚 推荐资源

### 学习资源
- [Vitest 官方文档](https://vitest.dev/)
- [@vue/test-utils 文档](https://test-utils.vuejs.org/)
- [TDD 经典书籍：《测试驱动开发》by Kent Beck](https://book.douban.com/subject/1230413/)

### 工具推荐
- **Vitest** - 快速的单元测试框架
- **@vue/test-utils** - Vue 组件测试工具
- **msw (Mock Service Worker)** - API Mock 工具
- **faker.js** - 生成测试数据

---

## 🎯 总结

### TDD 成功的关键

1. **从小处开始** - 先写简单的测试
2. **保持节奏** - 红-绿-重构循环
3. **测试行为，不是实现** - 关注做什么，不是怎么做
4. **持续重构** - 保持代码整洁
5. **团队协作** - 统一测试风格和标准

### 何时使用 TDD

✅ **适合的场景**：
- 业务逻辑复杂的模块
- 公共库和工具函数
- 核心算法和数据处理
- 需要长期维护的代码

⚠️ **可以灵活处理的场景**：
- UI 组件的视觉效果
- 简单的 CRUD 操作
- 原型开发和快速验证

---

## 💡 下一步行动

1. **选择一个简单功能**开始练习 TDD
2. **按照红-绿-重构循环**完成开发
3. **逐步扩大范围**到更复杂的模块
4. **团队分享经验**，建立测试文化
5. **持续改进**测试质量和覆盖率

祝您 TDD 之旅顺利！🚀
