# 代码质量保障文档

> 本目录包含完整的代码质量保障体系，涵盖编码规范、测试策略、性能优化、Code Review 和 CI/CD 配置。

---

## 📚 文档分类

### 📖 编码规范
- [代码规范与最佳实践](./code-quality-guide.md) - TypeScript/Vue3 编码规范、命名规范、注释规范、常见反模式

### 🧪 测试策略
- [测试策略与实施](./testing-strategy.md) - 测试金字塔、覆盖率目标、Mock 策略、TDD 工作流程
- [TDD 测试驱动开发指南](./tdd-guide.md) - TDD 详细实施指南、实战示例
- [TDD 快速参考](./tdd-quick-reference.md) - TDD 核心循环、常用命令、测试模板
- [测试用例优先级指南](./test-priority-guide.md) - 哪些地方需要写测试、优先级矩阵

### ⚡ 性能优化
- [性能优化指南](./performance-optimization.md) - 性能指标、Vue3 优化技巧、路由懒加载、Bundle 分析、Lighthouse

### 👥 Code Review
- [Code Review 规范](./code-review-guidelines.md) - PR 模板、审查流程、审查清单、反馈礼仪、自动化工具

### 🚀 CI/CD 与质量门禁
- [持续集成与质量门禁](./ci-quality-gates.md) - CI/CD 流程、质量门禁配置、SonarQube 集成、自动化报告

### 📋 快速参考
- [代码质量快速参考卡片](./quality-checklist.md) - 开发/提交/发布前检查清单、常见问题速查表、决策树

---

## 🎯 使用建议

### 新手开发者
1. 先看 [快速参考卡片](./quality-checklist.md) - 了解基本要求
2. 再看 [代码规范](./code-quality-guide.md) - 学习编码规范
3. 参考 [测试策略](./testing-strategy.md) - 学习如何写测试

### 资深开发者
1. 阅读 [性能优化](./performance-optimization.md) - 性能调优进阶
2. 参与 [Code Review](./code-review-guidelines.md) - 审查实践
3. 配置 [CI/CD](./ci-quality-gates.md) - 搭建质量门禁

### 团队负责人
1. 制定规范：[代码规范](./code-quality-guide.md) + [Code Review](./code-review-guidelines.md)
2. 建立流程：[CI/CD 配置](./ci-quality-gates.md)
3. 持续监控：[测试策略](./testing-strategy.md) + [性能优化](./performance-optimization.md)

---

## 🔗 相关文档

- [技术实现](../03-implementation/README.md) - 核心技术方案
- [功能模块](../02-modules/README.md) - 业务模块设计
- [项目管理](../05-management/README.md) - 实施计划

---

> 💡 **提示**: 代码质量是长期投资，建议团队定期回顾和优化这些规范！
