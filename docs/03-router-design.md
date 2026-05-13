# 路由设计

## 路由配置

```typescript
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '仪表盘', icon: 'HomeFilled' }
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('@/views/user/UserList.vue'),
        meta: { title: '用户管理', icon: 'User', permission: 'user:view' }
      },
      {
        path: 'organization',
        name: 'Organization',
        component: () => import('@/views/org/OrgTree.vue'),
        meta: { title: '组织管理', icon: 'OfficeBuilding', permission: 'org:view' }
      },
      {
        path: 'role',
        name: 'Role',
        component: () => import('@/views/permission/RoleList.vue'),
        meta: { title: '角色管理', icon: 'Key', permission: 'role:view' }
      },
      {
        path: 'permission',
        name: 'Permission',
        component: () => import('@/views/permission/PermissionList.vue'),
        meta: { title: '权限管理', icon: 'Lock', permission: 'perm:view' }
      },
      {
        path: 'menu',
        name: 'Menu',
        component: () => import('@/views/menu/MenuTree.vue'),
        meta: { title: '菜单管理', icon: 'Menu', permission: 'menu:view' }
      }
    ]
  }
]
```

## 路由守卫

详见 [关键技术实现](./06-key-implementations.md) 中的权限控制方案部分。

---

## 相关文档
- [系统概述](./01-system-overview.md)
- [功能模块设计](./02-functional-modules.md)
- [状态管理设计](./04-state-management.md)
- [目录结构设计](./05-project-structure.md)
- [关键技术实现](./06-key-implementations.md)
- [数据库表设计](./07-database-design.md)
- [实施计划](./08-implementation-plan.md)
- [注意事项和风险点](./09-risks-and-notes.md)
- [后续扩展建议](./10-future-expansion.md)
- [Mock数据方案设计](./11-mock-data-design.md)
