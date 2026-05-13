# 📚 项目文档

本文档站点使用 [VitePress](https://vitepress.dev/) 构建，包含了后台管理系统的完整设计方案。

## 🚀 本地开发

```bash
# 启动开发服务器(支持热更新)
npm run docs:dev

# 访问 http://localhost:5173
```

## 📦 构建生产版本

```bash
# 构建静态站点
npm run docs:build

# 预览生产构建
npm run docs:preview
```

## 📁 文档结构

```
docs/
├── .vitepress/
│   ├── config.ts          # VitePress 配置文件
│   └── dist/              # 构建输出目录(已忽略)
├── README.md              # 文档首页 (当前文件)
├── 01-architecture/       # 系统架构文档
├── 02-modules/           # 功能模块文档
├── 03-implementation/    # 技术实现文档
├── 04-quality/           # 质量管理文档
└── 05-management/        # 项目管理文档
```

## 🔗 相关链接

- [VitePress 官方文档](https://vitepress.dev/)
- [Markdown 语法指南](https://vitepress.dev/guide/markdown)
- [主题配置参考](https://vitepress.dev/reference/default-theme-config)

## ⚠️ 注意事项

1. **文件命名**: 文档文件使用小写字母和连字符,如 `system-overview.md`
2. **内部链接**: 使用相对路径,不带 `.md` 扩展名,如 `[链接](./router-design)`
3. **Frontmatter**: 每个页面可选添加 YAML Frontmatter 设置标题、描述等元数据
4. **Vue 组件**: 可以在 Markdown 中使用 Vue 组件,但需要使用 `<ClientOnly>` 包裹浏览器专属代码

## 🎨 Markdown 增强

VitePress 支持以下增强功能:

### 自定义容器

```markdown
::: tip 提示
这是一个提示信息
:::

::: warning 警告
这是一个警告信息
:::

::: danger 危险
这是一个危险信息
:::
```

### 代码块高亮

```typescript
// 自动语法高亮
const message = 'Hello VitePress!'
console.log(message)
```

### 行号显示

在配置中已启用 `lineNumbers: true`,所有代码块自动显示行号。

## 🔄 CI/CD 集成

文档已集成到 GitHub Actions CI/CD 流程:

- **自动构建**: 推送到 main 分支时自动构建
- **自动部署**: 构建成功后自动部署到 GitHub Pages
- **质量检查**: 包含死链接检测和构建验证

访问地址: `https://<username>.github.io/<repo>/docs/`

---

# 后台管理系统设计文档

> 本文档集包含了后台管理系统的完整设计方案，已按功能模块拆分为多个独立文档，便于查阅和维护。

## 📚 文档目录

### 🏗️ [架构设计](./01-architecture/README.md)
1. [系统概述](./01-architecture/01-system-overview.md) - 项目背景、技术选型、系统架构
2. [目录结构设计](./01-architecture/05-project-structure.md) - 项目文件组织结构
3. [数据库表设计](./01-architecture/07-database-design.md) - 数据表结构设计（参考）

### 📦 [功能模块](./02-modules/README.md)
4. [功能模块设计](./02-modules/02-functional-modules.md) - 登录、用户、组织、权限、菜单模块详细设计
5. [路由设计](./02-modules/03-router-design.md) - 路由配置和守卫
6. [状态管理设计](./02-modules/04-state-management.md) - Pinia Stores 设计

### ⚙️ [技术实现](./03-implementation/README.md)
7. [关键技术实现](./03-implementation/06-key-implementations.md) - 权限控制、动态路由、Axios封装
8. [Mock数据方案设计](./03-implementation/11-mock-data-design.md) - 完整的Mock数据实现方案

### ✅ [代码质量保障](./04-quality/README.md)
9. [代码规范与最佳实践](./04-quality/code-quality-guide.md) - TypeScript/Vue3 编码规范、命名规范、注释规范
10. [测试策略与实施](./04-quality/testing-strategy.md) - 测试金字塔、覆盖率目标、Mock 策略
11. [TDD 测试驱动开发指南](./04-quality/tdd-guide.md) - TDD 详细实施指南、实战示例
12. [TDD 快速参考](./04-quality/tdd-quick-reference.md) - TDD 核心循环、常用命令、测试模板
13. [测试用例优先级指南](./04-quality/test-priority-guide.md) - 哪些地方需要写测试
14. [性能优化指南](./04-quality/performance-optimization.md) - 性能指标、Vue3 优化技巧、Bundle 分析
15. [Code Review 规范](./04-quality/code-review-guidelines.md) - PR 模板、审查清单、反馈礼仪
16. [CI/CD 与质量门禁](./04-quality/ci-quality-gates.md) - CI/CD 流程、质量门禁配置、自动化报告
17. [代码质量快速参考](./04-quality/quality-checklist.md) - 开发/提交/发布前检查清单、常见问题速查

### 📊 [项目管理](./05-management/README.md)
18. [实施计划](./05-management/08-implementation-plan.md) - 开发阶段规划和工期估算
19. [注意事项和风险点](./05-management/09-risks-and-notes.md) - 技术风险、安全考虑、性能优化
20. [后续扩展建议](./05-management/10-future-expansion.md) - 未来功能扩展方向

## 🎯 快速开始

### 新手入门路径
1. 先阅读 [系统概述](./01-architecture/01-system-overview.md) 了解项目整体情况
2. 查看 [功能模块设计](./02-modules/02-functional-modules.md) 了解核心功能
3. 参考 [实施计划](./05-management/08-implementation-plan.md) 了解开发步骤
4. 使用 [Mock数据方案](./03-implementation/11-mock-data-design.md) 进行前端开发

### 开发人员参考
- **前端开发**: 重点关注 [功能模块](./02-modules/README.md)、[技术实现](./03-implementation/README.md)、[代码质量](./04-quality/README.md)
- **后端开发**: 重点关注 [功能模块](./02-modules/02-functional-modules.md)、[数据库设计](./01-architecture/07-database-design.md)
- **架构设计**: 重点关注 [架构设计](./01-architecture/README.md)、[技术实现](./03-implementation/README.md)
- **质量保证**: 重点关注 [代码质量保障](./04-quality/README.md) 全套文档

## 📋 技术栈概览

- **前端框架**: Vue 3.5+ (Composition API)
- **状态管理**: Pinia 3.0+
- **路由管理**: Vue Router 5.0+
- **UI组件库**: Element Plus
- **HTTP客户端**: Axios
- **Mock工具**: Mock.js + vite-plugin-mock-dev-server
- **构建工具**: Vite
- **语言**: TypeScript

## 🔗 相关资源

- [Vue 3 官方文档](https://cn.vuejs.org/)
- [Pinia 官方文档](https://pinia.vuejs.org/zh/)
- [Vue Router 官方文档](https://router.vuejs.org/zh/)
- [Element Plus 官方文档](https://element-plus.org/zh-CN/)
- [Vite 官方文档](https://cn.vitejs.dev/)

## 📝 更新记录

- **2026-05-13**: 文档重组完成，按功能模块分类到不同目录
  - 架构设计 → `01-architecture/`
  - 功能模块 → `02-modules/`
  - 技术实现 → `03-implementation/`
  - 代码质量 → `04-quality/`
  - 项目管理 → `05-management/`
- **2026-05-13**: 文档拆分完成，原 `backend-system-design.md` 拆分为多个独立文档

---

> 💡 **提示**: 原文档 `backend-system-design.md` 仍保留在项目中作为归档参考。
