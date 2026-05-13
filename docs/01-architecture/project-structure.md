# 目录结构设计

```
src/
├── api/                    # API接口
│   ├── auth.ts            # 认证相关
│   ├── user.ts            # 用户相关
│   ├── organization.ts    # 组织相关
│   ├── role.ts            # 角色相关
│   ├── permission.ts      # 权限相关
│   └── menu.ts            # 菜单相关
├── assets/                # 静态资源
├── components/            # 公共组件
│   ├── Layout/           # 布局组件
│   │   ├── MainLayout.vue
│   │   ├── Sidebar.vue
│   │   ├── Header.vue
│   │   └── TagsView.vue
│   ├── Common/           # 通用组件
│   │   ├── SearchForm.vue
│   │   ├── Pagination.vue
│   │   └── IconPicker.vue
│   └── Business/         # 业务组件
│       ├── user/
│       ├── org/
│       ├── permission/
│       └── menu/
├── composables/          # 组合式函数
│   ├── useAuth.ts
│   ├── usePermission.ts
│   └── useTable.ts
├── directives/           # 自定义指令
│   └── permission.ts     # 权限指令 v-permission
├── layouts/              # 布局模板
│   └── MainLayout.vue
├── router/               # 路由配置
│   ├── index.ts
│   ├── guards.ts        # 路由守卫
│   └── routes.ts        # 路由定义
├── stores/               # Pinia状态管理
│   ├── user.ts
│   ├── menu.ts
│   └── app.ts
├── styles/               # 全局样式
│   ├── variables.scss
│   ├── mixins.scss
│   └── index.scss
├── types/                # TypeScript类型定义
│   ├── user.d.ts
│   ├── organization.d.ts
│   ├── permission.d.ts
│   └── menu.d.ts
├── utils/                # 工具函数
│   ├── request.ts       # Axios封装
│   ├── auth.ts          # 认证工具
│   ├── validate.ts      # 表单验证
│   └── tree.ts          # 树形数据处理
├── views/                # 页面视图
│   ├── Login.vue
│   ├── Dashboard.vue
│   ├── user/
│   ├── org/
│   ├── permission/
│   └── menu/
├── App.vue
└── main.ts
```

---

## 相关文档
- [系统概述](./01-system-overview.md)
- [功能模块设计](./02-functional-modules.md)
- [路由设计](./03-router-design.md)
- [状态管理设计](./04-state-management.md)
- [关键技术实现](./06-key-implementations.md)
- [数据库表设计](./07-database-design.md)
- [实施计划](./08-implementation-plan.md)
- [注意事项和风险点](./09-risks-and-notes.md)
- [后续扩展建议](./10-future-expansion.md)
- [Mock数据方案设计](./11-mock-data-design.md)
