# 测试用例优先级指南

## 🎯 为什么需要测试用例？

### ✅ 核心价值

1. **保证代码质量** - 发现 bug，防止回归
2. **支持安全重构** - 有测试保护，放心修改代码
3. **活的文档** - 展示代码如何使用
4. **提高开发效率** - 早期发现问题，减少调试时间

---

## 📊 测试优先级矩阵

### 🔴 高优先级（必须写）

#### 1. **核心业务逻辑**
- ✅ 工具函数（如计算、验证、格式化）
- ✅ 数据处理函数
- ✅ 算法实现

**示例**：
```typescript
// src/utils/calculate.spec.ts - 已创建 ✓
// src/utils/validate.spec.ts
// src/utils/format.spec.ts
```

#### 2. **状态管理（Pinia Stores）**
- ✅ Store 的初始状态
- ✅ Actions 的行为
- ✅ Getters/Computed 的计算

**示例**：
```typescript
// src/stores/counter.spec.ts - 已创建 ✓
// src/stores/user.spec.ts - 待创建
// src/stores/menu.spec.ts - 待创建
```

#### 3. **API 调用层**
- ✅ 请求参数验证
- ✅ 响应数据处理
- ✅ 错误处理

**示例**：
```typescript
// src/api/auth.spec.ts
// src/api/user.spec.ts
```

---

### 🟡 中优先级（建议写）

#### 4. **Vue 组件**
- ✅ Props 验证
- ✅ 事件触发
- ✅ 用户交互
- ⚠️ 样式细节可以跳过

**示例**：
```typescript
// src/components/HelloWorld.spec.ts - 已创建 ✓
// src/components/FormHello.spec.ts - 待修复
```

#### 5. **路由配置**
- ✅ 路由定义
- ✅ 路由守卫
- ✅ 导航行为

**示例**：
```typescript
// src/router/index.spec.ts - 已创建 ✓
// src/router/guards.spec.ts - 待创建
```

#### 6. **组合式函数（Composables）**
- ✅ 返回值正确性
- ✅ 副作用处理

**示例**：
```typescript
// src/composables/useAuth.spec.ts
// src/composables/usePermission.spec.ts
```

---

### 🟢 低优先级（可选）

#### 7. **简单 CRUD 页面**
- ⚠️ 如果逻辑简单，可以只测试关键部分
- ⚠️ 重点测试表单验证、数据提交

#### 8. **纯展示组件**
- ⚠️ 没有复杂逻辑的组件
- ⚠️ 可以通过 E2E 测试覆盖

#### 9. **样式和布局**
- ⚠️ 视觉回归测试成本高
- ⚠️ 建议使用截图对比工具

---

## 📝 您的项目当前状态

### ✅ 已有测试（3个文件）

| 文件 | 类型 | 测试数 | 状态 |
|------|------|--------|------|
| `src/utils/calculate.spec.ts` | 工具函数 | 6 | ✅ 通过 |
| `src/stores/counter.spec.ts` | Store | 4 | ✅ 通过 |
| `src/router/index.spec.ts` | 路由 | 4 | ✅ 通过 |
| `src/components/HelloWorld.spec.ts` | 组件 | 4 | 🔧 修复中 |

**总计**: 18 个测试用例

### ❌ 待创建测试

根据后台管理系统设计，以下模块需要测试：

#### 第一阶段（核心功能）
```typescript
// 用户认证相关
src/stores/user.spec.ts          // 用户状态管理
src/api/auth.spec.ts             // 登录、登出 API
src/utils/auth.spec.ts           // Token 管理工具

// 权限控制
src/utils/permission.spec.ts     // 权限判断工具
src/directives/permission.spec.ts // 权限指令
```

#### 第二阶段（业务模块）
```typescript
// 用户管理
src/api/user.spec.ts             // 用户 CRUD API
src/views/user/UserList.spec.ts  // 用户列表页面

// 组织管理
src/api/organization.spec.ts     // 组织 API
src/views/org/OrgTree.spec.ts    // 组织树组件

// 角色权限
src/api/role.spec.ts             // 角色 API
src/api/permission.spec.ts       // 权限 API

// 菜单管理
src/api/menu.spec.ts             // 菜单 API
src/stores/menu.spec.ts          // 菜单状态管理
```

#### 第三阶段（通用功能）
```typescript
// 工具函数
src/utils/validate.spec.ts       // 表单验证
src/utils/format.spec.ts         // 数据格式化
src/utils/tree.spec.ts           // 树形数据处理

// 组合式函数
src/composables/useTable.spec.ts // 表格逻辑
src/composables/useForm.spec.ts  // 表单逻辑
```

---

## 🎓 测试编写原则

### 1. AAA 模式
```typescript
it('应该做某事', () => {
  // Arrange - 准备测试数据
  const input = 100
  
  // Act - 执行被测代码
  const result = yourFunction(input)
  
  // Assert - 验证结果
  expect(result).toBe(expected)
})
```

### 2. 测试独立性
```typescript
// ✅ 每个测试独立，不依赖其他测试
beforeEach(() => {
  setActivePinia(createPinia()) // 重置 Store
})
```

### 3. 测试行为，不是实现
```typescript
// ❌ 不好 - 测试内部实现
expect(mockFn).toHaveBeenCalledWith('arg')

// ✅ 好 - 测试行为结果
expect(store.users).toHaveLength(10)
```

### 4. 覆盖边界情况
```typescript
it('应该处理各种输入', () => {
  expect(func(null)).toBe(defaultValue)
  expect(func(undefined)).toBe(defaultValue)
  expect(func('')).toBe(defaultValue)
  expect(func(-1)).toThrow()
})
```

---

## 🚀 快速开始建议

### 第 1 步：完善现有测试
```bash
# 运行测试，确保全部通过
npm run test:unit
```

### 第 2 步：添加用户 Store 测试
```typescript
// src/stores/user.spec.ts
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from './user'

describe('User Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('初始状态应该是未登录', () => {
    const store = useUserStore()
    expect(store.isLoggedIn).toBe(false)
  })

  it('登录后应该更新状态', () => {
    const store = useUserStore()
    store.login({ id: 1, username: 'admin' }, 'token')
    expect(store.isLoggedIn).toBe(true)
  })
})
```

### 第 3 步：添加工具函数测试
```typescript
// src/utils/validate.spec.ts
import { validateEmail, validatePhone } from './validate'

describe('validateEmail', () => {
  it('应该验证正确的邮箱', () => {
    expect(validateEmail('test@example.com')).toBe(true)
  })

  it('应该拒绝错误的邮箱', () => {
    expect(validateEmail('invalid')).toBe(false)
  })
})
```

### 第 4 步：逐步扩展
按照优先级矩阵，从高到低逐步添加测试。

---

## 📈 测试覆盖率目标

### 初期目标（1-2周）
- ✅ 核心工具函数：80%+
- ✅ Pinia Stores：70%+
- ✅ API 层：60%+

### 中期目标（1个月）
- ✅ 所有 Store：80%+
- ✅ 所有 API：70%+
- ✅ 主要组件：50%+

### 长期目标（持续）
- ✅ 整体覆盖率：70%+
- ✅ 核心业务：90%+

---

## 💡 实用技巧

### 1. 使用 Mock
```typescript
import { vi } from 'vitest'
import axios from 'axios'

vi.mock('axios')

it('应该获取用户列表', async () => {
  vi.mocked(axios.get).mockResolvedValue({ data: [] })
  const users = await fetchUsers()
  expect(users).toEqual([])
})
```

### 2. 参数化测试
```typescript
it.each([
  ['admin@example.com', true],
  ['invalid', false],
  ['', false],
])('邮箱 %s 应该返回 %s', (email, expected) => {
  expect(validateEmail(email)).toBe(expected)
})
```

### 3. 快照测试
```typescript
it('应该正确渲染组件', () => {
  const wrapper = mount(MyComponent)
  expect(wrapper.html()).toMatchSnapshot()
})
```

---

## ⚠️ 常见误区

### ❌ 不要这样做
1. **测试太多实现细节** - 关注行为，不是内部实现
2. **测试之间相互依赖** - 每个测试应该独立
3. **忽视边缘情况** - null、undefined、空值都要测
4. **为了覆盖率而测试** - 质量比数量重要

### ✅ 应该这样做
1. **测试公共 API** - 用户如何使用的
2. **保持测试简洁** - 易于理解和维护
3. **定期运行测试** - 不要堆积问题
4. **重构时更新测试** - 保持测试与代码同步

---

## 🎯 总结

### 立即行动
1. ✅ 修复现有失败的测试
2. 📝 创建 User Store 测试
3. 📝 添加工具函数测试
4. 🔄 建立测试习惯

### 记住
> **测试不是为了证明代码正确，而是为了在出错时快速发现问题。**

> **好的测试 = 高质量代码 + 快速反馈 + 安全重构**

祝您测试之旅顺利！🚀
