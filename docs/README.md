# 后台管理系统设计文档

> 本文档集包含了后台管理系统的完整设计方案，已按主题拆分为多个独立文档，便于查阅和维护。

## 📚 文档目录

### 基础设计
1. [系统概述](./01-system-overview.md) - 项目背景、技术选型、系统架构
2. [功能模块设计](./02-functional-modules.md) - 登录、用户、组织、权限、菜单模块详细设计
3. [路由设计](./03-router-design.md) - 路由配置和守卫
4. [状态管理设计](./04-state-management.md) - Pinia Stores 设计

### 技术实现
5. [目录结构设计](./05-project-structure.md) - 项目文件组织结构
6. [关键技术实现](./06-key-implementations.md) - 权限控制、动态路由、Axios封装
7. [数据库表设计](./07-database-design.md) - 数据表结构设计（参考）

### 项目管理
8. [实施计划](./08-implementation-plan.md) - 开发阶段规划和工期估算
9. [注意事项和风险点](./09-risks-and-notes.md) - 技术风险、安全考虑、性能优化
10. [后续扩展建议](./10-future-expansion.md) - 未来功能扩展方向

### 开发支持
11. [Mock数据方案设计](./11-mock-data-design.md) - 完整的Mock数据实现方案

### 开发方法论
12. [TDD 测试驱动开发指南](./tdd-guide.md) - 如何实施 TDD 开发流程
13. [测试用例优先级指南](./test-priority-guide.md) - 哪些地方需要写测试

## 🎯 快速开始

### 新手入门路径
1. 先阅读 [系统概述](./01-system-overview.md) 了解项目整体情况
2. 查看 [功能模块设计](./02-functional-modules.md) 了解核心功能
3. 参考 [实施计划](./08-implementation-plan.md) 了解开发步骤
4. 使用 [Mock数据方案](./11-mock-data-design.md) 进行前端开发

### 开发人员参考
- **前端开发**: 重点关注 [功能模块](./02-functional-modules.md)、[技术实现](./06-key-implementations.md)、[Mock方案](./11-mock-data-design.md)
- **后端开发**: 重点关注 [功能模块](./02-functional-modules.md)、[数据库设计](./07-database-design.md)
- **架构设计**: 重点关注 [系统概述](./01-system-overview.md)、[目录结构](./05-project-structure.md)、[技术实现](./06-key-implementations.md)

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

- **2026-05-13**: 文档拆分完成，原 `backend-system-design.md` 拆分为11个独立文档

---

> 💡 **提示**: 原文档 `backend-system-design.md` 仍保留在项目中作为归档参考。
