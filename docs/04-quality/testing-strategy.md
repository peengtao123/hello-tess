# 测试策略与实施指南

> 本文档定义了项目的测试策略、覆盖率目标和最佳实践，帮助团队建立完善的测试体系。

---

## 📋 目录

1. [测试金字塔模型](#测试金字塔模型)
2. [单元测试策略](#单元测试策略)
3. [集成测试策略](#集成测试策略)
4. [E2E 测试策略](#e2e-测试策略)
5. [测试覆盖率目标](#测试覆盖率目标)
6. [Mock 策略](#mock-策略)
7. [测试命名和组织规范](#测试命名和组织规范)
8. [TDD 工作流程](#tdd-工作流程)
9. [常见测试陷阱](#常见测试陷阱)

---

## 测试金字塔模型

```
        /\
       /  \      E2E Tests (10%)
      /----\     - 关键用户路径
     /      \    - 完整业务流程
    /--------\
   /          \   Integration Tests (20%)
  /------------\  - 组件交互
 /              \ - API 集成
/----------------\
                  Unit Tests (70%)
                  - 工具函数
                  - Stores
                  - 纯逻辑
```

### 各层级说明

| 层级 | 占比 | 速度 | 成本 | 可靠性 |
|------|------|------|------|--------|
| **单元测试** | 70% | ⚡⚡⚡ 快 | 💰 低 | ✅ 高 |
| **集成测试** | 20% | ⚡⚡ 中 | 💰💰 中 | ✅✅ 中 |
| **E2E 测试** | 10% | ⚡ 慢 | 💰💰💰 高 | ✅✅✅ 低 |

---

## 单元测试策略

### 1. 测试对象

#### ✅ 应该测试的内容
- **工具函数** - 纯函数，无副作用
- **Pinia Stores** - 状态管理和业务逻辑
- **Composables** - 可复用的组合式函数
- **API 层** - 请求封装和响应处理
- **路由守卫** - 权限验证逻辑

#### ❌ 不需要单元测试的内容
- **UI 组件的视觉效果** - 使用 E2E 或视觉回归测试
- **第三方库** - 信任库作者的测试
- **简单的 Getter/Setter** - 过于简单无需测试

### 2. 单元测试示例

#### 工具函数测试

```typescript
// src/utils/calculate.spec.ts
import { describe, it, expect } from 'vitest'
import { calculateDiscount } from './calculate'

describe('calculateDiscount', () => {
  // 正常情况
  it('应该正确计算折扣价格', () => {
    expect(calculateDiscount(100, 20)).toBe(80)
  })

  // 边界值
  it('折扣为 0 时返回原价', () => {
    expect(calculateDiscount(100, 0)).toBe(100)
  })

  it('折扣为 100 时返回 0', () => {
    expect(calculateDiscount(100, 100)).toBe(0)
  })

  // 异常情况
  it('处理负数价格时抛出错误', () => {
    expect(() => calculateDiscount(-100, 20)).toThrow('价格不能为负数')
  })

  it('处理无效折扣率时抛出错误', () => {
    expect(() => calculateDiscount(100, 150)).toThrow('折扣率必须在 0-100 之间')
  })
})
```

#### Store 测试

```typescript
// src/stores/user.spec.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from './user'

describe('User Store', () => {
  beforeEach(() => {
    // 每个测试前重置 Store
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

#### Composable 测试

```typescript
// src/composables/useTable.spec.ts
import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { useTable } from './useTable'

describe('useTable', () => {
  it('应该正确初始化', () => {
    const mockFetchData = async () => []
    const { data, page, pageSize, loading } = useTable({ fetchData: mockFetchData })
    
    expect(data.value).toEqual([])
    expect(page.value).toBe(1)
    expect(pageSize.value).toBe(10)
    expect(loading.value).toBe(false)
  })

  it('加载数据时应该设置 loading 状态', async () => {
    const mockFetchData = async () => [{ id: 1, name: 'Test' }]
    const { data, loading, loadData } = useTable({ fetchData: mockFetchData })
    
    const promise = loadData()
    expect(loading.value).toBe(true)
    
    await promise
    await nextTick()
    
    expect(loading.value).toBe(false)
    expect(data.value).toHaveLength(1)
  })
})
```

---

## 集成测试策略

### 1. 测试对象

- **组件交互** - 父子组件通信
- **API 集成** - 真实 API 调用（使用 Mock Server）
- **路由跳转** - 页面导航流程
- **表单提交流程** - 完整的用户操作

### 2. 集成测试示例

#### 组件交互测试

```typescript
// src/components/UserForm.spec.ts
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import UserForm from './UserForm.vue'

describe('UserForm', () => {
  it('应该在提交时触发 submit 事件', async () => {
    const wrapper = mount(UserForm)
    
    // 填写表单
    await wrapper.find('input[name="username"]').setValue('testuser')
    await wrapper.find('input[name="email"]').setValue('test@example.com')
    
    // 点击提交
    await wrapper.find('button[type="submit"]').trigger('click')
    
    // 验证事件
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')?.[0]).toEqual([{
      username: 'testuser',
      email: 'test@example.com'
    }])
  })

  it('应该在验证失败时显示错误信息', async () => {
    const wrapper = mount(UserForm)
    
    // 直接提交空表单
    await wrapper.find('button[type="submit"]').trigger('click')
    
    // 验证错误提示
    expect(wrapper.text()).toContain('用户名不能为空')
    expect(wrapper.emitted('submit')).toBeFalsy()
  })
})
```

#### API 集成测试

```typescript
// src/api/user.spec.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import { fetchUserList, createUser } from './user'

vi.mock('axios')

describe('User API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('应该正确获取用户列表', async () => {
    const mockUsers = [
      { id: 1, username: 'admin' },
      { id: 2, username: 'user' }
    ]
    
    vi.mocked(axios.get).mockResolvedValue({ data: mockUsers })
    
    const users = await fetchUserList()
    
    expect(users).toEqual(mockUsers)
    expect(axios.get).toHaveBeenCalledWith('/api/users')
  })

  it('创建用户时应该发送 POST 请求', async () => {
    const newUser = { username: 'newuser', email: 'new@example.com' }
    vi.mocked(axios.post).mockResolvedValue({ data: { id: 3, ...newUser } })
    
    const result = await createUser(newUser)
    
    expect(result.id).toBe(3)
    expect(axios.post).toHaveBeenCalledWith('/api/users', newUser)
  })

  it('API 错误时应该抛出异常', async () => {
    vi.mocked(axios.get).mockRejectedValue(new Error('Network Error'))
    
    await expect(fetchUserList()).rejects.toThrow('Network Error')
  })
})
```

---

## E2E 测试策略

### 1. 测试对象

- **关键用户路径** - 登录、核心业务流程
- **跨页面流程** - 多步骤操作
- **真实浏览器行为** - 点击、输入、导航

### 2. E2E 测试示例

```typescript
// e2e/login.spec.ts
import { test, expect } from '@playwright/test'

test.describe('登录流程', () => {
  test('应该能够成功登录', async ({ page }) => {
    // 访问登录页
    await page.goto('/login')
    
    // 填写表单
    await page.fill('input[name="username"]', 'admin')
    await page.fill('input[name="password"]', 'admin123')
    
    // 点击登录
    await page.click('button[type="submit"]')
    
    // 验证跳转到首页
    await expect(page).toHaveURL('/')
    await expect(page.locator('.user-name')).toContainText('管理员')
  })

  test('错误的密码应该显示错误提示', async ({ page }) => {
    await page.goto('/login')
    
    await page.fill('input[name="username"]', 'admin')
    await page.fill('input[name="password"]', 'wrong')
    await page.click('button[type="submit"]')
    
    // 验证错误提示
    await expect(page.locator('.error-message')).toContainText('用户名或密码错误')
  })
})
```

```typescript
// e2e/user-management.spec.ts
import { test, expect } from '@playwright/test'

test.describe('用户管理', () => {
  test.beforeEach(async ({ page }) => {
    // 每个测试前先登录
    await page.goto('/login')
    await page.fill('input[name="username"]', 'admin')
    await page.fill('input[name="password"]', 'admin123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/')
  })

  test('应该能够查看用户列表', async ({ page }) => {
    await page.goto('/users')
    
    // 验证表格存在
    await expect(page.locator('table')).toBeVisible()
    
    // 验证至少有一个用户
    await expect(page.locator('tbody tr')).toHaveCountGreaterThan(0)
  })

  test('应该能够创建新用户', async ({ page }) => {
    await page.goto('/users')
    
    // 点击新建按钮
    await page.click('button:has-text("新建用户")')
    
    // 填写表单
    await page.fill('input[name="username"]', 'testuser')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', '123456')
    
    // 提交
    await page.click('button:has-text("确定")')
    
    // 验证成功提示
    await expect(page.locator('.el-message--success')).toBeVisible()
    
    // 验证新用户出现在列表中
    await expect(page.locator('text=testuser')).toBeVisible()
  })
})
```

---

## 测试覆盖率目标

### 覆盖率指标

| 模块类型 | 语句覆盖率 | 分支覆盖率 | 函数覆盖率 | 行覆盖率 |
|---------|-----------|-----------|-----------|---------|
| **工具函数** | 90%+ | 85%+ | 90%+ | 90%+ |
| **Stores** | 80%+ | 75%+ | 80%+ | 80%+ |
| **API 层** | 70%+ | 65%+ | 70%+ | 70%+ |
| **Composables** | 75%+ | 70%+ | 75%+ | 75%+ |
| **组件** | 60%+ | 50%+ | 60%+ | 60%+ |
| **整体项目** | 70%+ | 65%+ | 70%+ | 70%+ |

### 配置 Vitest 覆盖率

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        global: {
          statements: 70,
          branches: 65,
          functions: 70,
          lines: 70
        }
      },
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.d.ts',
        '**/*.config.*',
        'e2e/**'
      ]
    }
  }
})
```

### 运行覆盖率检查

```bash
# 生成覆盖率报告
npm run test:unit -- --coverage

# 查看 HTML 报告
open coverage/index.html
```

---

## Mock 策略

### 1. Mock 外部依赖

```typescript
import { vi } from 'vitest'
import axios from 'axios'

// Mock 整个模块
vi.mock('axios')

// 或使用工厂函数
vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))
```

### 2. Mock Pinia Store

```typescript
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from '@/stores/user'

// 方法 1: 使用真实 Store
beforeEach(() => {
  setActivePinia(createPinia())
})

// 方法 2: Mock Store
vi.mock('@/stores/user', () => ({
  useUserStore: vi.fn(() => ({
    userInfo: { id: 1, username: 'admin' },
    isLoggedIn: true,
    hasPermission: vi.fn(() => true)
  }))
}))
```

### 3. Mock 时间相关函数

```typescript
import { vi } from 'vitest'

// Mock Date
const mockDate = new Date('2026-05-13T10:00:00Z')
vi.useFakeTimers()
vi.setSystemTime(mockDate)

// 测试完成后恢复
afterEach(() => {
  vi.useRealTimers()
})
```

### 4. Mock localStorage

```typescript
// src/__mocks__/storage.ts
export const mockLocalStorage = (() => {
  let store: Record<string, string> = {}
  
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key]
    }),
    clear: vi.fn(() => {
      store = {}
    })
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
})
```

---

## 测试命名和组织规范

### 1. 测试文件命名

```
src/
├── utils/
│   ├── calculate.ts           # 源文件
│   └── calculate.spec.ts      # 测试文件（同级目录）
├── stores/
│   ├── user.ts
│   └── user.spec.ts
└── components/
    ├── UserList.vue
    └── UserList.spec.ts
```

**规则**:
- 测试文件与源文件同名，后缀 `.spec.ts` 或 `.test.ts`
- 放在同级目录或 `__tests__` 文件夹

### 2. 测试套件命名

```typescript
// ✅ 推荐：清晰的描述性名称
describe('calculateDiscount', () => {})
describe('User Store', () => {})
describe('Login Flow', () => {})

// ❌ 避免：模糊的名称
describe('Test 1', () => {})
describe('Tests', () => {})
```

### 3. 测试用例命名

```typescript
// ✅ 推荐：使用"应该..."格式
it('应该正确计算折扣价格', () => {})
it('应该在价格为负数时抛出错误', () => {})
it('应该能够成功登录', () => {})

// ✅ 或使用英文
it('should calculate discount correctly', () => {})
it('should throw error when price is negative', () => {})

// ❌ 避免
it('test1', () => {})
it('works', () => {})
```

### 4. 测试组织结构

```typescript
describe('模块名称', () => {
  // 前置准备
  beforeEach(() => {})
  afterEach(() => {})
  
  // 正常情况
  describe('正常场景', () => {
    it('应该...', () => {})
    it('应该...', () => {})
  })
  
  // 边界情况
  describe('边界情况', () => {
    it('应该处理最小值', () => {})
    it('应该处理最大值', () => {})
  })
  
  // 异常情况
  describe('异常情况', () => {
    it('应该处理 null 输入', () => {})
    it('应该处理无效参数', () => {})
  })
})
```

---

## TDD 工作流程

### 红-绿-重构循环

```
🔴 RED → 🟢 GREEN → 🔵 REFACTOR → 🔴 RED → ...
```

### 详细步骤

#### 1️⃣ 🔴 Red - 编写失败的测试

```typescript
// 先写测试（预期失败）
it('应该计算 20% 的折扣', () => {
  expect(calculateDiscount(100, 20)).toBe(80)
})
```

运行测试 → ❌ 失败（函数不存在）

#### 2️⃣ 🟢 Green - 编写最少代码让测试通过

```typescript
// 实现最简单的代码
export function calculateDiscount(price: number, discount: number): number {
  return 80  // 硬编码让测试通过
}
```

运行测试 → ✅ 通过

#### 3️⃣ 🔵 Refactor - 重构优化

```typescript
// 优化实现
export function calculateDiscount(price: number, discountRate: number): number {
  return price * (1 - discountRate / 100)
}
```

运行测试 → ✅ 仍然通过

#### 4️⃣ 重复循环

添加更多测试用例，继续迭代...

---

## 常见测试陷阱

### ❌ 陷阱 1: 测试太多实现细节

```typescript
// ❌ 不好 - 测试内部实现
it('应该调用 API', () => {
  expect(mockApi.get).toHaveBeenCalledWith('/users')
})

// ✅ 好 - 测试行为结果
it('应该获取用户列表', async () => {
  await store.fetchUsers()
  expect(store.users).toHaveLength(10)
})
```

### ❌ 陷阱 2: 测试之间相互依赖

```typescript
// ❌ 不好 - 测试 B 依赖测试 A 的状态
it('A: 登录', () => {
  store.login(user)
})

it('B: 获取信息', () => {
  // 假设已经登录
  store.fetchInfo()
})

// ✅ 好 - 每个测试独立
it('登录后可以获取信息', async () => {
  store.login(user)
  await store.fetchInfo()
  expect(store.info).not.toBeNull()
})
```

### ❌ 陷阱 3: 忽视异步测试

```typescript
// ❌ 不好 - 没有等待异步操作
it('应该获取数据', () => {
  store.fetchData()
  expect(store.data).not.toBeNull()  // 可能还没加载完成
})

// ✅ 好 - 正确处理异步
it('应该获取数据', async () => {
  await store.fetchData()
  expect(store.data).not.toBeNull()
})
```

### ❌ 陷阱 4: Mock 过度

```typescript
// ❌ 不好 - Mock 了太多东西
vi.mock('@/stores/user')
vi.mock('@/api/user')
vi.mock('axios')
vi.mock('vue-router')

// ✅ 好 - 只 Mock 必要的部分
vi.mock('axios')  // 只 Mock 外部 HTTP 请求
```

### ❌ 陷阱 5: 测试不够隔离

```typescript
// ❌ 不好 - 使用了真实的 localStorage
it('应该保存数据', () => {
  store.save()
  expect(localStorage.getItem('key')).toBe('value')
})

// ✅ 好 - Mock localStorage
beforeEach(() => {
  Object.defineProperty(window, 'localStorage', {
    value: {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn()
    },
    writable: true
  })
})
```

---

## 📊 测试优先级矩阵

### 🔴 高优先级（必须测试）
- ✅ 工具函数
- ✅ Pinia Stores
- ✅ API 层
- ✅ 权限验证逻辑
- ✅ 数据转换函数

### 🟡 中优先级（建议测试）
- ✅ Vue 组件的核心逻辑
- ✅ Composables
- ✅ 路由守卫
- ✅ 表单验证

### 🟢 低优先级（可选测试）
- ⚠️ 纯展示组件
- ⚠️ 样式相关
- ⚠️ 简单的 Getter/Setter

---

## 🚀 快速开始

### 1. 运行测试

```bash
# 运行所有单元测试
npm run test:unit

# 监听模式（开发时推荐）
npm run test:unit -- --watch

# 运行特定文件
npm run test:unit -- src/stores/user.spec.ts

# 生成覆盖率报告
npm run test:unit -- --coverage
```

### 2. 添加新测试

```bash
# 创建测试文件（与源文件同级）
touch src/utils/new-feature.spec.ts

# 编写测试
# 运行测试确认通过
npm run test:unit -- src/utils/new-feature.spec.ts
```

### 3. CI/CD 集成

```yaml
# .github/workflows/test.yml
name: Test
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 20
      - run: npm ci
      - run: npm run test:unit -- --coverage
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## 📚 相关资源

- [Vitest 官方文档](https://vitest.dev/)
- [@vue/test-utils 文档](https://test-utils.vuejs.org/)
- [Playwright 文档](https://playwright.dev/)
- [Testing Library](https://testing-library.com/)
- [TDD 经典书籍](https://book.douban.com/subject/1230413/)

---

> 💡 **提示**: 测试是投资，不是负担。好的测试能让你自信地重构和迭代！
