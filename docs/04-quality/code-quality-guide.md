# 代码规范与最佳实践指南

> 本文档定义了 Vue 3 + TypeScript 项目的编码规范和最佳实践，旨在提高代码质量、可读性和可维护性。

---

## 📋 目录

1. [TypeScript 编码规范](#typescript-编码规范)
2. [Vue 3 Composition API 最佳实践](#vue-3-composition-api-最佳实践)
3. [命名规范](#命名规范)
4. [注释规范](#注释规范)
5. [文件组织结构](#文件组织结构)
6. [常见反模式及解决方案](#常见反模式及解决方案)
7. [代码审查清单](#代码审查清单)

---

## TypeScript 编码规范

### 1. 类型定义优先

**✅ 推荐：使用 interface 定义对象类型**
```typescript
// ✅ 好 - 清晰的类型定义
interface User {
  id: number
  username: string
  email: string
  createdAt: Date
}

interface ApiResponse<T> {
  code: number
  message: string
  data: T
}
```

**❌ 避免：过度使用 any**
```typescript
// ❌ 不好 - 失去类型安全
function processUser(user: any) {
  return user.name
}

// ✅ 好 - 明确的类型
function processUser(user: User): string {
  return user.username
}
```

### 2. 使用联合类型和枚举

```typescript
// ✅ 推荐：使用联合类型限制取值范围
type UserRole = 'admin' | 'user' | 'guest'
type Status = 'active' | 'inactive' | 'pending'

// ✅ 推荐：使用 enum 表示固定集合
enum OrderStatus {
  Pending = 'pending',
  Processing = 'processing',
  Completed = 'completed',
  Cancelled = 'cancelled'
}
```

### 3. 泛型的使用

```typescript
// ✅ 推荐：编写可复用的泛型函数
function createResponse<T>(data: T, message = 'success'): ApiResponse<T> {
  return {
    code: 200,
    message,
    data
  }
}

// 使用
const userResponse = createResponse<User>({ id: 1, username: 'admin', email: 'admin@example.com', createdAt: new Date() })
```

### 4. 可选链和空值合并

```typescript
// ✅ 推荐：使用可选链避免运行时错误
const userName = user?.profile?.name ?? 'Anonymous'

// ❌ 避免：冗长的空值检查
const userName = user && user.profile && user.profile.name ? user.profile.name : 'Anonymous'
```

### 5. 类型断言谨慎使用

```typescript
// ⚠️ 谨慎：只在确定类型时使用断言
const element = document.getElementById('app') as HTMLDivElement

// ✅ 更好：使用类型守卫
function isHTMLDivElement(element: Element | null): element is HTMLDivElement {
  return element instanceof HTMLDivElement
}
```

---

## Vue 3 Composition API 最佳实践

### 1. 组件结构组织

```vue
<script setup lang="ts">
// 1. 导入语句
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import type { User } from '@/types/user'

// 2. Props 定义
interface Props {
  userId: number
  editable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  editable: false
})

// 3. Emits 定义
interface Emits {
  (e: 'update', user: User): void
  (e: 'delete', id: number): void
}

const emit = defineEmits<Emits>()

// 4. Store 和 Composables
const userStore = useUserStore()
const { formatDate } = useDateFormatter()

// 5. 响应式状态
const loading = ref(false)
const user = ref<User | null>(null)

// 6. 计算属性
const displayName = computed(() => user.value?.username ?? 'Unknown')
const canEdit = computed(() => props.editable && userStore.hasPermission('user:edit'))

// 7. 方法
async function fetchUser() {
  loading.value = true
  try {
    user.value = await userStore.fetchUser(props.userId)
  } finally {
    loading.value = false
  }
}

function handleUpdate() {
  if (user.value) {
    emit('update', user.value)
  }
}

// 8. 生命周期钩子
onMounted(() => {
  fetchUser()
})
</script>

<template>
  <div class="user-card">
    <!-- 模板内容 -->
  </div>
</template>

<style scoped>
.user-card {
  /* 样式 */
}
</style>
```

### 2. Composables 设计规范

```typescript
// composables/useTable.ts
import { ref, computed } from 'vue'

interface UseTableOptions<T> {
  fetchData: (page: number, pageSize: number) => Promise<T[]>
  initialPageSize?: number
}

export function useTable<T>(options: UseTableOptions<T>) {
  const loading = ref(false)
  const data = ref<T[]>([])
  const page = ref(1)
  const pageSize = ref(options.initialPageSize ?? 10)
  const total = ref(0)

  const totalPages = computed(() => Math.ceil(total.value / pageSize.value))

  async function loadData() {
    loading.value = true
    try {
      const result = await options.fetchData(page.value, pageSize.value)
      data.value = result
    } finally {
      loading.value = false
    }
  }

  function goToPage(newPage: number) {
    if (newPage >= 1 && newPage <= totalPages.value) {
      page.value = newPage
      loadData()
    }
  }

  // 返回必要的接口
  return {
    loading,
    data,
    page,
    pageSize,
    total,
    totalPages,
    loadData,
    goToPage
  }
}
```

### 3. Props 验证

```typescript
// ✅ 推荐：完整的 Props 验证
interface ButtonProps {
  type?: 'primary' | 'secondary' | 'danger'
  size?: 'small' | 'medium' | 'large'
  disabled?: boolean
  loading?: boolean
}

const props = withDefaults(defineProps<ButtonProps>(), {
  type: 'primary',
  size: 'medium',
  disabled: false,
  loading: false
})
```

### 4. 事件处理

```typescript
// ✅ 推荐：明确的事件类型定义
interface Emits {
  (e: 'submit', formData: FormData): void
  (e: 'cancel'): void
  (e: 'error', error: Error): void
}

const emit = defineEmits<Emits>()

// 触发事件
emit('submit', formData)
```

---

## 命名规范

### 1. 变量和函数命名

| 类型 | 规范 | 示例 |
|------|------|------|
| 变量/函数 | camelCase | `userName`, `getUserList` |
| 常量 | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT`, `API_BASE_URL` |
| 类/接口 | PascalCase | `UserService`, `UserInfo` |
| 组件文件 | PascalCase | `UserList.vue`, `SearchForm.vue` |
| 组合式函数 | camelCase + use 前缀 | `useAuth`, `useTable` |
| Store | camelCase + Store 后缀 | `useUserStore`, `useMenuStore` |

### 2. 布尔值命名

```typescript
// ✅ 推荐：使用 is/has/can/should 前缀
const isLoading = ref(false)
const hasPermission = ref(true)
const canEdit = computed(() => ...)
const shouldShowModal = ref(false)
```

### 3. 事件处理函数命名

```typescript
// ✅ 推荐：handle + 动作
function handleSubmit() {}
function handleClick() {}
function handleChange() {}

// ✅ 推荐：on + 事件名（用于回调）
const onSuccess = () => {}
const onError = (error: Error) => {}
```

### 4. 文件命名

```
src/
├── components/
│   ├── UserList.vue          # 组件使用 PascalCase
│   ├── search-form.vue       # 或使用 kebab-case（保持一致）
│   └── icons/
│       ├── IconHome.vue
│       └── IconUser.vue
├── composables/
│   ├── useAuth.ts            # camelCase
│   └── useTable.ts
├── stores/
│   ├── user.ts               # 简洁命名
│   └── menu.ts
├── types/
│   ├── user.d.ts             # 类型定义
│   └── api.d.ts
└── utils/
    ├── request.ts
    └── validate.ts
```

---

## 注释规范

### 1. JSDoc 注释

```typescript
/**
 * 计算折扣后的价格
 * @param price - 原价
 * @param discountRate - 折扣率（0-100）
 * @returns 折扣后的价格
 * @throws {Error} 当价格为负数或折扣率超出范围时
 * 
 * @example
 * ```typescript
 * const finalPrice = calculateDiscount(100, 20) // 80
 * ```
 */
export function calculateDiscount(price: number, discountRate: number): number {
  // 实现
}
```

### 2. 复杂逻辑注释

```typescript
// ❌ 避免：无意义的注释
const count = ref(0) // 计数

// ✅ 推荐：解释为什么这样做
// 使用防抖避免频繁请求 API
const debouncedSearch = debounce(async (keyword: string) => {
  const results = await searchAPI(keyword)
  searchResults.value = results
}, 300)
```

### 3. TODO 注释

```typescript
// TODO: 添加缓存机制以提升性能
// FIXME: 修复日期格式化处理逻辑
// HACK: 临时解决方案，等待后端 API 更新
// NOTE: 此处逻辑与业务需求相关，勿随意修改
```

### 4. 组件注释

```vue
<!-- 
  UserList 组件
  功能：展示用户列表，支持搜索、分页、批量操作
  作者：张三
  最后更新：2026-05-13
-->
<script setup lang="ts">
// ...
</script>
```

---

## 文件组织结构

### 1. 单文件组件大小限制

- **建议**: 单个 `.vue` 文件不超过 300 行
- **超过时**: 拆分为子组件或提取 Composables

### 2. 模块内文件组织

```
views/user/
├── UserList.vue           # 主页面
├── components/
│   ├── UserSearch.vue     # 搜索表单
│   ├── UserTable.vue      # 数据表格
│   └── UserDialog.vue     # 编辑对话框
├── composables/
│   └── useUserList.ts     # 页面逻辑
└── types/
    └── user-list.ts       # 页面专用类型
```

### 3. 导入顺序

```typescript
// 1. Vue 核心库
import { ref, computed, onMounted } from 'vue'

// 2. 第三方库
import axios from 'axios'
import dayjs from 'dayjs'

// 3. 项目内部模块（按层级排序）
import { useUserStore } from '@/stores/user'
import { fetchUserList } from '@/api/user'
import type { User } from '@/types/user'

// 4. 相对路径导入
import UserCard from './UserCard.vue'
import { formatDate } from '../utils/date'
```

---

## 常见反模式及解决方案

### ❌ 反模式 1: 巨型组件

**问题**: 一个组件包含过多逻辑和模板

```vue
<!-- ❌ 不好：500+ 行的组件 -->
<template>
  <!-- 大量模板代码 -->
</template>

<script setup lang="ts">
// 大量状态、方法、计算属性
</script>
```

**✅ 解决方案**: 拆分组件

```vue
<!-- ✅ 好：拆分为多个小组件 -->
<template>
  <UserSearch @search="handleSearch" />
  <UserTable :data="users" @edit="handleEdit" />
  <UserPagination :total="total" @change="handlePageChange" />
  <UserDialog v-model="dialogVisible" :user="currentUser" @save="handleSave" />
</template>
```

### ❌ 反模式 2: Props 钻取

**问题**: 多层传递 Props

```vue
<!-- GrandParent.vue -->
<UserList :users="users" :loading="loading" :error="error" />

<!-- UserList.vue -->
<UserItem v-for="user in users" :user="user" :loading="loading" />

<!-- UserItem.vue -->
<UserAvatar :user="user" :loading="loading" />
```

**✅ 解决方案**: 使用 Provide/Inject 或 Store

```typescript
// 使用 Provide/Inject
// Parent.vue
provide('userContext', { users, loading, error })

// Child.vue
const { users, loading } = inject('userContext')!

// 或使用 Pinia Store
const userStore = useUserStore()
```

### ❌ 反模式 3: 直接在模板中调用方法

```vue
<!-- ❌ 不好：每次渲染都执行函数 -->
<template>
  <div>{{ formatPrice(price) }}</div>
  <div>{{ formatDate(date) }}</div>
</template>
```

**✅ 解决方案**: 使用计算属性

```vue
<!-- ✅ 好：缓存计算结果 -->
<script setup lang="ts">
const formattedPrice = computed(() => formatPrice(price.value))
const formattedDate = computed(() => formatDate(date.value))
</script>

<template>
  <div>{{ formattedPrice }}</div>
  <div>{{ formattedDate }}</div>
</template>
```

### ❌ 反模式 4: 忽略异步错误处理

```typescript
// ❌ 不好：没有错误处理
async function fetchData() {
  const response = await api.get('/users')
  users.value = response.data
}
```

**✅ 解决方案**: 完善的错误处理

```typescript
// ✅ 好：完整的错误处理
async function fetchData() {
  loading.value = true
  try {
    const response = await api.get('/users')
    users.value = response.data
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Unknown error'
    ElMessage.error(errorMessage.value)
  } finally {
    loading.value = false
  }
}
```

### ❌ 反模式 5: 滥用 watch

```typescript
// ❌ 不好：不必要的 watch
watch(userId, async (newId) => {
  const user = await fetchUser(newId)
  userData.value = user
})
```

**✅ 解决方案**: 使用 computed 或生命周期

```typescript
// ✅ 好：使用 computed 自动追踪
const userData = computed(async () => {
  return await fetchUser(userId.value)
})

// 或在生命周期中获取
onMounted(async () => {
  userData.value = await fetchUser(userId.value)
})
```

---

## 代码审查清单

### ✅ 功能性检查
- [ ] 功能是否按需求实现？
- [ ] 边界情况是否处理？（空值、异常输入等）
- [ ] 错误处理是否完善？
- [ ] 是否有内存泄漏风险？

### ✅ 代码质量检查
- [ ] 代码是否清晰易懂？
- [ ] 是否有重复代码需要提取？
- [ ] 函数是否单一职责？
- [ ] 命名是否具有描述性？

### ✅ TypeScript 检查
- [ ] 是否避免了 `any` 类型？
- [ ] 类型定义是否准确？
- [ ] 是否使用了适当的泛型？
- [ ] Props 和 Emits 是否有类型定义？

### ✅ Vue 最佳实践
- [ ] 是否使用了 Composition API？
- [ ] 组件是否足够小（< 300 行）？
- [ ] 是否合理使用计算属性？
- [ ] 是否有不必要的响应式状态？

### ✅ 性能检查
- [ ] 是否有不必要的重渲染？
- [ ] 大列表是否使用了虚拟滚动？
- [ ] 图片是否优化？
- [ ] 路由是否懒加载？

### ✅ 测试检查
- [ ] 是否添加了单元测试？
- [ ] 测试覆盖率是否达标？
- [ ] 边界情况是否有测试？

### ✅ 文档检查
- [ ] 复杂逻辑是否有注释？
- [ ] 公共 API 是否有 JSDoc？
- [ ] README 是否需要更新？

---

## 📚 相关资源

- [Vue 3 官方文档](https://cn.vuejs.org/)
- [TypeScript 官方文档](https://www.typescriptlang.org/)
- [Vue Style Guide](https://vuejs.org/style-guide/)
- [TypeScript Deep Dive](https://basarat.gitbook.io/typescript/)

---

> 💡 **提示**: 本规范应根据团队实际情况持续迭代和完善。
