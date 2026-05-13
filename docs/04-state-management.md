# 状态管理设计 (Pinia Stores)

## 4.1 用户Store (useUserStore)

```typescript
interface UserState {
  token: string | null
  refreshToken: string | null
  userInfo: UserInfo | null
  permissions: string[]
}

// Actions:
// - login(credentials)
// - logout()
// - getUserInfo()
// - updateUserInfo(data)
// - hasPermission(code)
```

## 4.2 菜单Store (useMenuStore)

```typescript
interface MenuState {
  menus: MenuItem[]
  flatMenus: MenuItem[]
  routeMap: Record<string, RouteRecordRaw>
}

// Actions:
// - fetchUserMenus()
// - generateRoutes(menus)
// - addRoute(route)
```

## 4.3 应用Store (useAppStore)

```typescript
interface AppState {
  sidebarCollapsed: boolean
  theme: 'light' | 'dark'
  language: 'zh-CN' | 'en-US'
  tagsView: boolean
}

// Actions:
// - toggleSidebar()
// - setTheme(theme)
// - setLanguage(lang)
```

---

## 相关文档
- [系统概述](./01-system-overview.md)
- [功能模块设计](./02-functional-modules.md)
- [路由设计](./03-router-design.md)
- [目录结构设计](./05-project-structure.md)
- [关键技术实现](./06-key-implementations.md)
- [数据库表设计](./07-database-design.md)
- [实施计划](./08-implementation-plan.md)
- [注意事项和风险点](./09-risks-and-notes.md)
- [后续扩展建议](./10-future-expansion.md)
- [Mock数据方案设计](./11-mock-data-design.md)
