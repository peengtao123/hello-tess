# 关键技术实现

## 6.1 权限控制方案

### 路由级权限控制

```typescript
// router/guards.ts
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  
  if (to.meta.requiresAuth && !userStore.token) {
    next('/login')
  } else if (to.meta.permission && !userStore.hasPermission(to.meta.permission)) {
    next('/403')
  } else {
    next()
  }
})
```

### 按钮级权限控制

```vue
<!-- 使用自定义指令 -->
<el-button v-permission="'user:create'">新增用户</el-button>
<el-button v-permission="'user:delete'">删除</el-button>

<!-- 或使用v-if -->
<el-button v-if="hasPermission('user:edit')">编辑</el-button>
```

## 6.2 动态路由加载

```typescript
// stores/menu.ts
export const useMenuStore = defineStore('menu', {
  actions: {
    async generateRoutes() {
      const menus = await fetchUserMenus()
      const routes = this.transformMenusToRoutes(menus)
      
      routes.forEach(route => {
        router.addRoute(route)
      })
      
      this.menus = menus
    },
    
    transformMenusToRoutes(menus: MenuItem[]): RouteRecordRaw[] {
      return menus.map(menu => ({
        path: menu.path,
        name: menu.name,
        component: () => import(`@/views/${menu.component}.vue`),
        meta: menu.meta,
        children: menu.children ? this.transformMenusToRoutes(menu.children) : []
      }))
    }
  }
})
```

## 6.3 Axios请求封装

```typescript
// utils/request.ts
import axios from 'axios'

const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000
})

// 请求拦截器
service.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截器
service.interceptors.response.use(
  response => response.data,
  error => {
    if (error.response?.status === 401) {
      // Token过期,跳转登录
      useUserStore().logout()
      router.push('/login')
    }
    return Promise.reject(error)
  }
)

export default service
```

---

## 相关文档
- [系统概述](./01-system-overview.md)
- [功能模块设计](./02-functional-modules.md)
- [路由设计](./03-router-design.md)
- [状态管理设计](./04-state-management.md)
- [目录结构设计](./05-project-structure.md)
- [数据库表设计](./07-database-design.md)
- [实施计划](./08-implementation-plan.md)
- [注意事项和风险点](./09-risks-and-notes.md)
- [后续扩展建议](./10-future-expansion.md)
- [Mock数据方案设计](./11-mock-data-design.md)
