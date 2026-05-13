---
layout: home

hero:
  name: 后台管理系统
  text: Vue 3 + TypeScript 最佳实践
  tagline: 现代化企业级后台管理系统解决方案
  image:
    src: /logo.png
    alt: Logo
  actions:
    - theme: brand
      text: 📖 阅读文档
      link: /01-architecture/system-overview
    - theme: alt
      text: ⚡ 快速开始
      link: /03-implementation/key-implementations
    - theme: alt
      text: 🔗 查看源码
      link: https://github.com/your-repo

features:
  - icon: 🎯
    title: 现代化技术栈
    details: 基于 Vue 3.5 + Vite 8 + TypeScript 6,采用 Composition API 和最新特性
  - icon: 🏗️
    title: 完善的工程化
    details: ESLint + Prettier + Oxlint 代码规范,Vitest + Playwright 测试覆盖
  - icon: 🔐
    title: 企业级权限
    details: RBAC 权限模型,动态路由,按钮级权限控制,支持菜单管理
  - icon: 📦
    title: 模块化设计
    details: 用户管理、组织管理、权限管理、菜单管理等核心功能模块
  - icon: 🎨
    title: UI 组件库
    details: 集成 Element Plus,提供丰富的企业级 UI 组件
  - icon: 📊
    title: 状态管理
    details: 使用 Pinia 3.0,类型安全,简洁易用的状态管理方案
---

## 🚀 系统特色

### 技术架构
- **前端框架**: Vue 3.5+ (Composition API)
- **构建工具**: Vite 8.0+ (极速开发体验)
- **类型系统**: TypeScript 6.0+ (完整类型推导)
- **状态管理**: Pinia 3.0+ (Vue 官方推荐)
- **路由管理**: Vue Router 5.0+ (支持动态路由)

### 质量保障
- ✅ 单元测试覆盖率 > 80%
- ✅ E2E 自动化测试
- ✅ 代码质量门禁 (Lint + Type Check)
- ✅ CI/CD 自动化部署

### 核心功能
1. **登录认证** - JWT Token 认证,支持刷新令牌
2. **用户管理** - CRUD、搜索、分页、角色分配
3. **组织管理** - 树形结构、成员管理、层级权限
4. **权限管理** - 角色管理、权限点配置、RBAC 模型
5. **菜单管理** - 动态路由生成、菜单树维护

## 📚 文档导航

| 分类 | 文档 | 说明 |
|------|------|------|
| 🏛️ 系统架构 | [系统概述](/01-architecture/system-overview) | 项目背景、技术选型、架构图 |
| 🧩 功能模块 | [模块设计](/02-modules/functional-modules) | 登录、用户、组织、权限等模块 |
| 💻 技术实现 | [关键实现](/03-implementation/key-implementations) | 权限控制、动态路由、Axios 封装 |
| ✨ 质量管理 | [编码规范](/04-quality/code-quality-guide) | TypeScript/Vue3 最佳实践 |
| 📋 项目管理 | [实施计划](/05-management/implementation-plan) | 开发计划、风险点、扩展建议 |

## 🎓 快速上手

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 运行测试
npm run test:unit
npm run test:e2e
```

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request!

---

> 💡 **提示**: 本文档使用 [VitePress](https://vitepress.dev/) 构建,基于 Vue 3 和 Vite。
