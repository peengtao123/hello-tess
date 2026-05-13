# Code Review 规范

> 本文档定义了代码审查的流程、标准和最佳实践，确保代码质量和团队协作效率。

---

## 📋 目录

1. [PR/MR 模板](#prmr-模板)
2. [审查流程和标准](#审查流程和标准)
3. [审查清单（Checklist）](#审查清单checklist)
4. [常见问题分类](#常见问题分类)
5. [反馈礼仪](#反馈礼仪)
6. [自动化审查工具配置](#自动化审查工具配置)

---

## PR/MR 模板

### Pull Request 模板

```markdown
## 📝 变更说明

**类型**: 
- [ ] Bug 修复
- [ ] 新功能
- [ ] 重构
- [ ] 性能优化
- [ ] 文档更新
- [ ] 其他: _______

**关联 Issue**: 
Closes #123

## 🎯 变更描述

简要描述本次变更的目的和背景：


## 🔍 主要改动

1. 
2. 
3. 

## ✅ 测试验证

- [ ] 单元测试已添加/更新
- [ ] 手动测试通过
- [ ] E2E 测试通过（如适用）

**测试步骤**:
1. 
2. 
3. 

## 📸 截图/录屏（UI 变更时提供）


## ⚠️ 注意事项

- 是否有破坏性变更？
- 是否需要数据库迁移？
- 是否需要更新文档？
- 是否影响其他模块？

## 📋 自查清单

- [ ] 代码符合项目规范
- [ ] 没有 console.log 等调试代码
- [ ] 添加了必要的注释
- [ ] TypeScript 类型定义完整
- [ ] 没有未使用的导入
- [ ] 提交信息清晰

## 👥 请求审查者

@team-member1 @team-member2
```

---

## 审查流程和标准

### 1. 审查流程

```
开发者提交 PR
    ↓
CI 自动检查（Lint、Test、Build）
    ↓
至少 1 位团队成员审查
    ↓
提出评论和建议
    ↓
开发者修改代码
    ↓
审查者重新审查
    ↓
✅ 批准合并 / ❌ 拒绝
```

### 2. 审查角色

| 角色 | 职责 | 人数 |
|------|------|------|
| **作者** | 提交 PR、回应评论、修改代码 | 1 |
| **审查者** | 审查代码、提出建议、批准/拒绝 | ≥1 |
| **维护者** | 最终合并决策、解决争议 | 1 |

### 3. 审查时间要求

- **小型 PR** (< 200 行): 24 小时内完成审查
- **中型 PR** (200-500 行): 48 小时内完成审查
- **大型 PR** (> 500 行): 72 小时内完成审查，建议拆分

### 4. 批准标准

**必须满足**:
- ✅ CI 全部通过（Lint、Test、Build）
- ✅ 至少 1 位审查者批准
- ✅ 所有评论已解决
- ✅ 无冲突

**建议满足**:
- ✅ 测试覆盖率未下降
- ✅ 性能指标达标
- ✅ 文档已更新

---

## 审查清单（Checklist）

### ✅ 功能性检查

- [ ] **需求实现**: 代码是否正确实现了需求？
- [ ] **边界情况**: 是否处理了边界情况和异常输入？
- [ ] **错误处理**: 错误处理是否完善？用户友好的错误提示？
- [ ] **安全性**: 是否有安全漏洞（XSS、SQL 注入等）？
- [ ] **兼容性**: 是否考虑了浏览器兼容性？

### ✅ 代码质量检查

- [ ] **可读性**: 代码是否清晰易懂？
- [ ] **命名**: 变量、函数、类名是否具有描述性？
- [ ] **DRY 原则**: 是否有重复代码需要提取？
- [ ] **单一职责**: 函数/类是否只做一件事？
- [ ] **复杂度**: 函数是否过长（> 50 行）？嵌套是否过深（> 3 层）？

### ✅ TypeScript 检查

- [ ] **类型安全**: 是否避免了 `any` 类型？
- [ ] **类型定义**: Props、Emits、API 响应是否有完整的类型定义？
- [ ] **泛型使用**: 是否合理使用泛型提高复用性？
- [ ] **空值处理**: 是否使用了可选链 `?.` 和空值合并 `??`？

### ✅ Vue 最佳实践

- [ ] **Composition API**: 是否使用了 Composition API？
- [ ] **组件大小**: 单文件组件是否过大（> 300 行）？
- [ ] **响应式优化**: 是否合理使用 `computed`、`watch`？
- [ ] **Props 验证**: Props 是否有类型和默认值？
- [ ] **事件定义**: Emits 是否有明确的类型定义？

### ✅ 性能检查

- [ ] **不必要的重渲染**: 是否有导致不必要重渲染的代码？
- [ ] **列表渲染**: 大列表是否使用了虚拟滚动？key 是否唯一？
- [ ] **路由懒加载**: 路由是否使用懒加载？
- [ ] **图片优化**: 图片是否压缩、懒加载？
- [ ] **内存泄漏**: 是否有未清理的定时器、事件监听器？

### ✅ 测试检查

- [ ] **单元测试**: 是否添加了单元测试？
- [ ] **测试覆盖**: 核心逻辑是否有测试覆盖？
- [ ] **边界测试**: 是否测试了边界情况和异常情况？
- [ ] **测试质量**: 测试是否独立、可重复？

### ✅ 文档检查

- [ ] **代码注释**: 复杂逻辑是否有注释？
- [ ] **JSDoc**: 公共 API 是否有 JSDoc 文档？
- [ ] **README**: 是否需要更新 README 或相关文档？
- [ ] **变更日志**: 是否更新了 CHANGELOG？

### ✅ 规范检查

- [ ] **代码风格**: 是否符合 ESLint/Prettier 规范？
- [ ] **提交信息**: Commit message 是否清晰？
- [ ] **文件组织**: 文件结构是否合理？
- [ ] **依赖管理**: 是否添加了不必要的依赖？

---

## 常见问题分类

### 🔴 严重问题（必须修复）

#### 1. 安全漏洞
```typescript
// ❌ 危险：直接拼接 SQL
const query = `SELECT * FROM users WHERE id = ${userId}`

// ✅ 安全：使用参数化查询
const query = 'SELECT * FROM users WHERE id = ?'
await db.execute(query, [userId])
```

#### 2. 内存泄漏
```typescript
// ❌ 不好：未清理事件监听器
onMounted(() => {
  window.addEventListener('resize', handleResize)
})

// ✅ 好：在 onUnmounted 中清理
onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
```

#### 3. 类型安全问题
```typescript
// ❌ 不好：滥用 any
function process(data: any) {
  return data.value
}

// ✅ 好：明确类型
interface Data {
  value: string
}

function process(data: Data): string {
  return data.value
}
```

### 🟡 重要问题（建议修复）

#### 1. 性能问题
```typescript
// ❌ 不好：在模板中调用函数
<template>
  <div>{{ formatDate(date) }}</div>
</template>

// ✅ 好：使用 computed
const formattedDate = computed(() => formatDate(date.value))
<template>
  <div>{{ formattedDate }}</div>
</template>
```

#### 2. 代码重复
```typescript
// ❌ 不好：重复的逻辑
function formatUser(user1: User) {
  return `${user1.firstName} ${user1.lastName}`
}

function formatAdmin(admin: Admin) {
  return `${admin.firstName} ${admin.lastName}`
}

// ✅ 好：提取公共函数
function formatName(person: { firstName: string; lastName: string }) {
  return `${person.firstName} ${person.lastName}`
}
```

#### 3. 缺少错误处理
```typescript
// ❌ 不好：没有错误处理
async function fetchData() {
  const response = await api.get('/data')
  return response.data
}

// ✅ 好：完善的错误处理
async function fetchData() {
  try {
    const response = await api.get('/data')
    return response.data
  } catch (error) {
    console.error('Failed to fetch data:', error)
    ElMessage.error('获取数据失败')
    throw error
  }
}
```

### 🟢 建议改进（可选）

#### 1. 命名优化
```typescript
// ⚠️ 一般：命名不够清晰
const d = new Date()
const list = []

// ✅ 更好：具有描述性
const currentDate = new Date()
const userList: User[] = []
```

#### 2. 注释补充
```typescript
// ⚠️ 一般：缺少为什么这样做的说明
const timeout = 300

// ✅ 更好：解释原因
// 使用 300ms 防抖以平衡用户体验和 API 调用频率
const debounceDelay = 300
```

#### 3. 代码组织
```typescript
// ⚠️ 一般：导入顺序混乱
import UserCard from './UserCard.vue'
import { ref } from 'vue'
import axios from 'axios'

// ✅ 更好：按规范排序
import { ref } from 'vue'
import axios from 'axios'
import UserCard from './UserCard.vue'
```

---

## 反馈礼仪

### ✅ 好的反馈方式

#### 1. 具体且可操作
```
❌ 不好："这里有问题"
✅ 好："第 45 行的函数缺少错误处理，建议添加 try-catch 块来处理 API 调用失败的情况"
```

#### 2. 提出问题 + 建议方案
```
❌ 不好："这个命名不好"
✅ 好："变量名 `d` 不够清晰，建议改为 `currentDate` 或 `selectedDate`，这样更容易理解其用途"
```

#### 3. 区分事实和观点
```
事实："这个函数有 120 行，超过了我们约定的 50 行限制"
观点："我觉得可以拆分成两个函数，一个负责验证，一个负责保存"
```

#### 4. 使用疑问句而非命令句
```
❌ 命令："把这个改了"
✅ 疑问："这里是否可以考虑使用 computed 来缓存计算结果，避免每次渲染都重新计算？"
```

#### 5. 肯定优点
```
"这个实现很优雅，特别是使用了策略模式来处理不同的支付类型。👍

不过有一个小建议：..."
```

### ❌ 避免的反馈方式

#### 1. 人身攻击
```
❌ "你怎么连这个都不知道？"
✅ "这个概念可能不太常见，我来解释一下..."
```

#### 2. 模糊不清
```
❌ "这代码太乱了"
✅ "这个函数职责过多，建议拆分为验证、处理、保存三个独立函数"
```

#### 3. 过度批评
```
❌ "这段代码完全重写吧"
✅ "这里有几个可以优化的地方，我们逐一讨论..."
```

#### 4. 忽视上下文
```
❌ "为什么不直接用 XXX？"
✅ "我注意到这里使用了 YYY，是出于什么考虑呢？如果使用 XXX 会不会更简单？"
```

### 💬 常用表达模板

**提出建议**:
- "我建议..."
- "是否可以..."
- "考虑到...，也许可以..."
- "从...角度来看，..."

**询问原因**:
- "能解释一下这里的思路吗？"
- "选择这个方案的原因是？"
- "有没有考虑过...？"

**表示赞同**:
- "这个方案很好！"
- "同意，这样做更清晰"
- "学到了，谢谢分享"

**请求澄清**:
- "我不太理解这部分，能否详细说明？"
- "这里的逻辑是...吗？"
- "能否举个例子说明？"

---

## 自动化审查工具配置

### 1. ESLint 自动检查

```typescript
// eslint.config.ts
export default [
  {
    rules: {
      // 强制规则（错误级别）
      'no-console': 'error',
      'no-debugger': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'vue/no-unused-vars': 'error',
      
      // 警告规则
      'complexity': ['warn', { max: 10 }],
      'max-depth': ['warn', { max: 3 }],
      'max-lines-per-function': ['warn', { max: 50 }],
    }
  }
]
```

### 2. Husky + lint-staged

```json
// package.json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged",
      "commit-msg": "commitlint -E HUSKY_GIT_PARAMS"
    }
  },
  "lint-staged": {
    "*.{ts,vue}": [
      "eslint --fix",
      "prettier --write"
    ]
  }
}
```

### 3. SonarQube 集成

```yaml
# sonar-project.properties
sonar.projectKey=my-vue-app
sonar.sources=src
sonar.tests=src
sonar.test.inclusions=**/*.spec.ts
sonar.typescript.lcov.reportPaths=coverage/lcov.info
sonar.qualitygate.wait=true
```

### 4. GitHub Actions 自动审查

```yaml
# .github/workflows/code-review.yml
name: Code Review
on: [pull_request]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run lint
      
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm run test:unit -- --coverage
      
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci
      - run: npm run build
      
  size-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: preactjs/compressed-size-action@v2
        with:
          pattern: './dist/**/*.{js,css,html}'
```

### 5. Code Climate 配置

```yaml
# .codeclimate.yml
version: "2"
checks:
  argument-count:
    enabled: true
    config:
      threshold: 4
  complex-logic:
    enabled: true
    config:
      threshold: 4
  file-lines:
    enabled: true
    config:
      threshold: 300
  method-complexity:
    enabled: true
    config:
      threshold: 5
  method-lines:
    enabled: true
    config:
      threshold: 50
  similar-code:
    enabled: true
  identical-code:
    enabled: true

plugins:
  eslint:
    enabled: true
  duplication:
    enabled: true
    
exclude_patterns:
  - "dist/"
  - "node_modules/"
  - "**/*.spec.ts"
  - "**/*.d.ts"
```

---

## 📊 Code Review 指标

### 团队指标

| 指标 | 目标值 | 说明 |
|------|--------|------|
| **平均审查时间** | < 24h | PR 提交到首次审查的时间 |
| **PR 通过率** | > 80% | 无需重大修改直接合并的比例 |
| **平均迭代次数** | < 3 | 每个 PR 平均修改轮次 |
| **审查覆盖率** | 100% | 所有 PR 都有人审查 |

### 个人指标

- **审查参与度**: 每月审查他人 PR 数量
- **被审查反馈**: 收到建设性评论的数量
- **代码质量**: PR 被要求修改的次数

---

## 🎓 最佳实践总结

### 对于作者

1. **小而频繁的 PR** - 每次变更聚焦单一功能
2. **清晰的描述** - 详细说明变更内容和原因
3. **自审先行** - 提交前自己先审查一遍
4. **及时回应** - 积极回应审查者的评论
5. **虚心接受** - 把审查当作学习机会

### 对于审查者

1. **及时审查** - 24 小时内给予反馈
2. **全面细致** - 按照检查清单逐项审查
3. **建设性反馈** - 提出问题同时给出建议
4. **尊重他人** - 保持专业和友善的态度
5. **持续学习** - 从他人的代码中学习

### 对于团队

1. **建立规范** - 统一的代码标准和审查流程
2. **工具辅助** - 自动化检查减少人工负担
3. **定期回顾** - 总结常见问题，持续改进
4. **知识分享** - 优秀代码案例全员学习
5. **文化建设** - 营造开放、学习的氛围

---

## 📚 相关资源

- [GitHub Pull Request Best Practices](https://docs.github.com/en/pull-requests)
- [Code Review Guidelines](https://google.github.io/eng-practices/review/)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [Clean Code](https://book.douban.com/subject/4199741/)

---

> 💡 **提示**: Code Review 不仅是质量控制，更是团队学习和成长的机会！
