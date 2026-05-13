# 代码质量快速参考卡片

> 快速查阅的代码质量检查清单，涵盖开发、提交、发布各阶段的关键检查点。

---

## 📋 目录

1. [开发前检查清单](#开发前检查清单)
2. [提交前检查清单](#提交前检查清单)
3. [发布前检查清单](#发布前检查清单)
4. [常见问题速查表](#常见问题速查表)

---

## 开发前检查清单

### ✅ 环境准备

- [ ] Node.js 版本符合要求（≥ 20.19.0）
- [ ] 依赖已安装：`npm install`
- [ ] IDE 插件已安装（Volar、ESLint、Prettier）
- [ ] Git hooks 已配置（Husky）

### ✅ 分支管理

- [ ] 从最新的主分支创建新分支
- [ ] 分支命名规范：`feature/xxx`、`bugfix/xxx`、`hotfix/xxx`
- [ ] 了解本次开发的任务目标

### ✅ 技术选型确认

- [ ] 是否已有现成的组件/工具可复用？
- [ ] 是否需要引入新的第三方库？
- [ ] 新库的体积和许可证是否合适？

---

## 提交前检查清单

### 🔍 代码自查

#### TypeScript 检查
- [ ] 没有使用 `any` 类型
- [ ] Props、Emits 有完整的类型定义
- [ ] API 响应有明确的类型
- [ ] 没有未使用的导入和变量

```typescript
// ❌ 避免
const data: any = fetchData()

// ✅ 推荐
interface UserData {
  id: number
  username: string
}
const data: UserData = fetchData()
```

#### Vue 最佳实践
- [ ] 使用 Composition API（`<script setup>`）
- [ ] 组件文件大小 < 300 行
- [ ] 函数长度 < 50 行
- [ ] 嵌套深度 < 3 层
- [ ] 合理使用 `computed` 缓存计算
- [ ] 列表渲染使用唯一 `key`

```vue
<!-- ❌ 避免 -->
<div v-for="(item, index) in items" :key="index">

<!-- ✅ 推荐 -->
<div v-for="item in items" :key="item.id">
```

#### 错误处理
- [ ] API 调用有 try-catch
- [ ] 用户友好的错误提示
- [ ] 没有未处理的 Promise

```typescript
// ❌ 避免
async function fetchData() {
  const response = await api.get('/data')
  return response.data
}

// ✅ 推荐
async function fetchData() {
  try {
    const response = await api.get('/data')
    return response.data
  } catch (error) {
    ElMessage.error('获取数据失败')
    throw error
  }
}
```

#### 性能优化
- [ ] 没有在模板中直接调用函数
- [ ] 大型对象使用 `shallowRef` 或 `markRaw`
- [ ] 路由使用懒加载
- [ ] 图片使用懒加载

```typescript
// ❌ 避免
const largeData = ref({ /* 大量数据 */ })

// ✅ 推荐
const largeData = shallowRef({ /* 大量数据 */ })
```

### 🧪 测试检查

- [ ] 新功能有对应的单元测试
- [ ] 核心逻辑测试覆盖率达标
- [ ] 边界情况和异常情况有测试
- [ ] 所有测试通过：`npm run test:unit`

```bash
# 运行测试
npm run test:unit

# 查看覆盖率
npm run test:unit -- --coverage
```

### 🎨 代码风格

- [ ] ESLint 无错误：`npm run lint`
- [ ] Prettier 格式化：`npm run format`
- [ ] 没有 console.log 等调试代码
- [ ] 没有注释掉的代码块

```bash
# 自动修复和格式化
npm run lint
npm run format
```

### 📝 文档和注释

- [ ] 复杂逻辑有清晰的注释
- [ ] 公共函数有 JSDoc
- [ ] TODO/FIXME 标记清楚
- [ ] README 是否需要更新

```typescript
/**
 * 计算折扣后的价格
 * @param price - 原价
 * @param discountRate - 折扣率（0-100）
 * @returns 折扣后的价格
 */
export function calculateDiscount(price: number, discountRate: number): number {
  // 实现
}
```

### 📦 Git 提交

- [ ] Commit message 符合规范
- [ ] 没有提交不必要的文件（node_modules、dist 等）
- [ ] `.gitignore` 配置正确

```bash
# 规范的 commit message
git commit -m "feat(user): add user search functionality"
git commit -m "fix(auth): resolve token refresh issue"
git commit -m "docs: update API documentation"
```

**Commit 类型**:
- `feat`: 新功能
- `fix`: Bug 修复
- `docs`: 文档更新
- `style`: 代码格式（不影响功能）
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建过程或辅助工具变动

---

## 发布前检查清单

### ✅ 功能验证

- [ ] 所有需求已实现
- [ ] 手动测试关键功能
- [ ] E2E 测试通过：`npm run test:e2e`
- [ ] 浏览器兼容性测试（Chrome、Firefox、Safari）

### ✅ 性能检查

- [ ] Lighthouse 审计通过
- [ ] 首屏加载时间 < 2s
- [ ] Bundle 大小合理（gzip < 500KB）
- [ ] 没有内存泄漏

```bash
# 构建并分析
npm run build

# 查看 bundle 大小
ls -lh dist/assets/
```

### ✅ 安全检查

- [ ] 没有硬编码的敏感信息（密码、密钥、Token）
- [ ] API 地址使用环境变量
- [ ] XSS 防护措施到位
- [ ] 依赖包无已知安全漏洞

```bash
# 检查依赖安全
npm audit

# 修复安全问题
npm audit fix
```

### ✅ 配置检查

- [ ] 环境变量配置正确（`.env.production`）
- [ ] API 基地址指向生产环境
- [ ] 调试模式已关闭
- [ ] Source Map 配置合理

```env
# .env.production
VITE_API_BASE_URL=https://api.example.com
VITE_APP_ENV=production
```

### ✅ 文档更新

- [ ] CHANGELOG 已更新
- [ ] API 文档已同步
- [ ] 部署文档已准备
- [ ] 回滚方案已制定

### ✅ CI/CD 验证

- [ ] CI Pipeline 全部通过
- [ ] 测试覆盖率达标
- [ ] 质量门禁通过
- [ ] 自动化部署配置正确

---

## 常见问题速查表

### 🐛 TypeScript 常见问题

| 问题 | 原因 | 解决方案 |
|------|------|---------|
| `Property 'xxx' does not exist on type` | 类型定义缺失 | 添加接口定义或使用类型断言 |
| `Argument of type 'X' is not assignable to parameter of type 'Y'` | 类型不匹配 | 检查类型定义，确保兼容 |
| `Object is possibly 'null' or 'undefined'` | 未处理空值 | 使用可选链 `?.` 或空值检查 |
| `Type 'any' is not assignable to type` | 使用了 any | 明确指定类型 |

```typescript
// 问题 1: 属性不存在
interface User {
  name: string
  age?: number  // 可选属性
}

// 问题 2: 类型不匹配
const user: User = { name: 'Admin', age: 25 }

// 问题 3: 空值处理
const userName = user?.name ?? 'Anonymous'

// 问题 4: 避免 any
function process(data: unknown) {
  if (typeof data === 'string') {
    // 类型收窄
  }
}
```

### 🎨 Vue 常见问题

| 问题 | 原因 | 解决方案 |
|------|------|---------|
| 组件不更新 | 直接修改对象属性 | 使用响应式 API |
| 无限重渲染 | computed 中有副作用 | 改用 watch |
| Props 警告 | 缺少类型定义 | 添加 Props 类型 |
| 事件未触发 | Emits 未声明 | 添加 Emits 定义 |

```vue
<script setup lang="ts">
// Props 定义
interface Props {
  title: string
  count?: number
}

const props = withDefaults(defineProps<Props>(), {
  count: 0
})

// Emits 定义
interface Emits {
  (e: 'update', value: number): void
  (e: 'delete'): void
}

const emit = defineEmits<Emits>()

// 正确使用
function handleClick() {
  emit('update', props.count + 1)
}
</script>
```

### ⚡ 性能常见问题

| 问题 | 症状 | 解决方案 |
|------|------|---------|
| 页面卡顿 | FPS < 30 | 使用虚拟滚动、优化重渲染 |
| 加载缓慢 | FCP > 3s | 路由懒加载、代码分割 |
| 内存泄漏 | 内存持续增长 | 清理事件监听器、定时器 |
| Bundle 过大 | 首屏加载慢 | Tree Shaking、按需加载 |

```typescript
// 清理定时器
onMounted(() => {
  const timer = setInterval(() => {
    // ...
  }, 1000)
  
  onUnmounted(() => {
    clearInterval(timer)
  })
})

// 清理事件监听
onMounted(() => {
  window.addEventListener('resize', handleResize)
  
  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
  })
})
```

### 🧪 测试常见问题

| 问题 | 原因 | 解决方案 |
|------|------|---------|
| 测试失败 | 异步未等待 | 使用 async/await |
| Mock 不生效 | Mock 顺序错误 | 在导入前 Mock |
| 覆盖率低 | 缺少边界测试 | 补充异常用例 |
| 测试相互影响 | 状态未隔离 | beforeEach 重置状态 |

```typescript
// 异步测试
it('应该获取数据', async () => {
  await store.fetchData()
  expect(store.data).not.toBeNull()
})

// Mock 外部依赖
import { vi } from 'vitest'
vi.mock('axios')

// 状态隔离
beforeEach(() => {
  setActivePinia(createPinia())
})
```

### 🔒 安全常见问题

| 问题 | 风险 | 解决方案 |
|------|------|---------|
| XSS 攻击 | 用户输入直接渲染 | 使用 `v-text` 或转义 |
| CSRF 攻击 | 缺少 Token 验证 | 添加 CSRF Token |
| 敏感信息泄露 | 硬编码密钥 | 使用环境变量 |
| SQL 注入 | 拼接 SQL | 使用参数化查询 |

```vue
<!-- ❌ 危险：XSS 风险 -->
<div v-html="userInput"></div>

<!-- ✅ 安全：自动转义 -->
<div>{{ userInput }}</div>
```

```typescript
// ❌ 危险：硬编码
const apiKey = 'sk-123456789'

// ✅ 安全：环境变量
const apiKey = import.meta.env.VITE_API_KEY
```

---

## 🎯 快速决策树

### 遇到问题时如何排查？

```
代码有问题？
├─ 编译错误？
│  └─ 检查 TypeScript 类型定义
├─ 运行时错误？
│  ├─ 查看控制台错误信息
│  ├─ 检查变量是否为 null/undefined
│  └─ 验证 API 响应格式
├─ 功能不正常？
│  ├─ 检查 Props 传递
│  ├─ 验证事件绑定
│  └─ 确认状态更新
└─ 性能问题？
   ├─ 检查不必要的重渲染
   ├─ 验证列表 key 是否唯一
   └─ 分析 Bundle 大小
```

### 选择技术方案时？

```
需要添加新功能？
├─ 是否有现成组件？
│  ├─ 是 → 复用现有组件
│  └─ 否 ↓
├─ 是否需要新库？
│  ├─ 是 → 评估库的体积、活跃度、许可证
│  └─ 否 ↓
└─ 自行实现
   ├─ 编写测试
   ├─ 实现功能
   └─ 添加文档
```

---

## 📞 求助渠道

### 内部资源
- 📖 [代码规范指南](./code-quality-guide.md)
- 🧪 [测试策略指南](./testing-strategy.md)
- ⚡ [性能优化指南](./performance-optimization.md)
- 👥 [Code Review 规范](./code-review-guidelines.md)
- 🚀 [CI/CD 配置指南](./ci-quality-gates.md)

### 外部资源
- [Vue 3 官方文档](https://cn.vuejs.org/)
- [TypeScript 手册](https://www.typescriptlang.org/docs/)
- [Vitest 文档](https://vitest.dev/)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/vue.js)
- [GitHub Issues](https://github.com/vuejs/core/issues)

---

## 💡 记忆口诀

### TypeScript
> **类型明确，避免 Any；空值检查，用可选链。**

### Vue
> **Composition，首选之；计算缓存，勿重复；唯一 Key，列表必。**

### 测试
> **先写测试，再实现；边界情况，莫忘记；Mock 外部，保独立。**

### 性能
> **懒加载，分代码；大图片，要压缩；缓存用，重渲染，减。**

### 安全
> **输入验，输出转；密钥藏，环境变量；HTTPS，必须端。**

---

> 💡 **提示**: 将此卡片加入书签，随时查阅！质量源于细节，习惯成就卓越！
