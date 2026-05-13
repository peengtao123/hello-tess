# 后台管理系统设计文档

## 一、系统概述

### 1.1 项目背景
基于现有 Vue 3 + TypeScript + Vite 技术栈,构建一个功能完善的后台管理系统,提供用户管理、组织管理、权限管理和菜单管理等核心功能。

### 1.2 技术选型
- **前端框架**: Vue 3.5+ (Composition API)
- **状态管理**: Pinia 3.0+
- **路由管理**: Vue Router 5.0+
- **UI组件库**: Element Plus (推荐) 或 Ant Design Vue
- **HTTP客户端**: Axios
- **Mock工具**: Mock.js + vite-plugin-mock-dev-server
- **工具库**: dayjs (日期处理)、lodash-es (工具函数)
- **样式方案**: SCSS + CSS Modules

### 1.3 系统架构
```
┌─────────────────────────────────────┐
│         前端应用层 (Vue 3)          │
├─────────────────────────────────────┤
│  视图层  │  组件层  │  状态管理层   │
├─────────────────────────────────────┤
│      路由层  │  HTTP请求层          │
├─────────────────────────────────────┤
│        后端API接口 (RESTful)        │
└─────────────────────────────────────┘
```

---

## 二、功能模块设计

### 2.1 登录模块 (Login)

**功能描述**:
- 用户名/密码登录
- 记住我功能
- 验证码(可选)
- Token认证(JWT)
- 登录状态持久化

**页面结构**:
```
/views/Login.vue          # 登录页面
/components/LoginForm.vue # 登录表单组件
```

**数据模型**:
``typescript
interface LoginRequest {
  username: string
  password: string
  rememberMe?: boolean
}

interface LoginResponse {
  token: string
  refreshToken: string
  expiresIn: number
  userInfo: UserInfo
}
```

**业务流程**:
1. 用户输入账号密码
2. 前端验证表单
3. 调用登录API
4. 存储Token到localStorage/Pinia
5. 跳转到首页
6. 配置Axios拦截器自动携带Token

---

### 2.2 用户管理模块 (User Management)

**功能描述**:
- 用户列表查询(分页、搜索、筛选)
- 新增用户
- 编辑用户信息
- 删除用户(软删除)
- 重置密码
- 启用/禁用用户
- 分配角色

**页面结构**:
```
/views/user/UserList.vue       # 用户列表页
/components/user/UserForm.vue  # 用户表单(新增/编辑)
/components/user/UserSearch.vue # 搜索组件
```

**数据模型**:
``typescript
interface User {
  id: number
  username: string
  realName: string
  email: string
  phone: string
  avatar?: string
  status: 'active' | 'inactive' | 'locked'
  orgId?: number           // 所属组织ID
  roleIds: number[]        // 角色ID列表
  createdAt: string
  updatedAt: string
  lastLoginAt?: string
}

interface UserQueryParams {
  page: number
  pageSize: number
  username?: string
  realName?: string
  status?: string
  orgId?: number
}

interface UserListResponse {
  total: number
  list: User[]
}
```

**API接口**:
- `GET /api/users` - 获取用户列表
- `GET /api/users/:id` - 获取用户详情
- `POST /api/users` - 创建用户
- `PUT /api/users/:id` - 更新用户
- `DELETE /api/users/:id` - 删除用户
- `POST /api/users/:id/reset-password` - 重置密码
- `PATCH /api/users/:id/status` - 修改状态

---

### 2.3 组织管理模块 (Organization Management)

**功能描述**:
- 组织架构树形展示
- 新增组织(支持层级)
- 编辑组织信息
- 删除组织
- 组织成员管理
- 拖拽调整组织层级

**页面结构**:
```
/views/org/OrgTree.vue         # 组织树形图
/components/org/OrgForm.vue    # 组织表单
/components/org/OrgMember.vue  # 组织成员管理
```

**数据模型**:
``typescript
interface Organization {
  id: number
  name: string
  code: string
  parentId?: number        // 父组织ID
  level: number            // 层级
  sort: number             // 排序
  leaderId?: number        // 负责人ID
  description?: string
  status: 'active' | 'inactive'
  children?: Organization[] // 子组织列表
  createdAt: string
  updatedAt: string
}

interface OrgMember {
  userId: number
  orgId: number
  position?: string        // 职位
  isLeader: boolean        // 是否负责人
  joinedAt: string
}
```

**API接口**:
- `GET /api/organizations` - 获取组织树
- `GET /api/organizations/:id` - 获取组织详情
- `POST /api/organizations` - 创建组织
- `PUT /api/organizations/:id` - 更新组织
- `DELETE /api/organizations/:id` - 删除组织
- `GET /api/organizations/:id/members` - 获取组织成员
- `POST /api/organizations/:id/members` - 添加成员
- `DELETE /api/organizations/:id/members/:userId` - 移除成员

---

### 2.4 权限管理模块 (Permission Management)

**功能描述**:
- 角色管理(CRUD)
- 权限点管理
- 角色-权限关联
- 用户-角色关联
- 权限缓存与刷新

**页面结构**:
```
/views/permission/RoleList.vue      # 角色列表
/components/permission/RoleForm.vue # 角色表单
/views/permission/PermissionList.vue # 权限点列表
/components/permission/PermTree.vue  # 权限树选择器
```

**数据模型**:
``typescript
interface Role {
  id: number
  name: string
  code: string
  description?: string
  status: 'active' | 'inactive'
  permissions: Permission[]
  createdAt: string
  updatedAt: string
}

interface Permission {
  id: number
  name: string
  code: string
  type: 'menu' | 'button' | 'api'  // 权限类型
  parentId?: number
  path?: string                    // 路由路径
  icon?: string                    // 图标
  sort: number
  children?: Permission[]
}

interface UserRole {
  userId: number
  roleId: number
  assignedAt: string
}
```

**API接口**:
- `GET /api/roles` - 获取角色列表
- `POST /api/roles` - 创建角色
- `PUT /api/roles/:id` - 更新角色
- `DELETE /api/roles/:id` - 删除角色
- `GET /api/permissions` - 获取权限树
- `POST /api/roles/:id/permissions` - 分配权限
- `POST /api/users/:id/roles` - 分配角色
- `GET /api/users/:id/permissions` - 获取用户权限

---

### 2.5 菜单管理模块 (Menu Management)

**功能描述**:
- 菜单树形管理
- 动态路由生成
- 菜单权限控制
- 菜单图标配置
- 菜单排序

**页面结构**:
```
/views/menu/MenuTree.vue         # 菜单树
/components/menu/MenuForm.vue    # 菜单表单
```

**数据模型**:
``typescript
interface MenuItem {
  id: number
  name: string
  title: string                  // 显示名称
  parentId?: number
  path: string                   // 路由路径
  component?: string             // 组件路径
  icon?: string
  sort: number
  hidden: boolean                // 是否隐藏
  redirect?: string              // 重定向
  alwaysShow?: boolean
  meta?: {
    title: string
    icon?: string
    noCache?: boolean
    affix?: boolean              // 是否固定在标签页
  }
  permissionCode?: string        // 权限码
  children?: MenuItem[]
}
```

**API接口**:
- `GET /api/menus` - 获取菜单树
- `POST /api/menus` - 创建菜单
- `PUT /api/menus/:id` - 更新菜单
- `DELETE /api/menus/:id` - 删除菜单
- `GET /api/menus/user/:userId` - 获取用户菜单

---

## 三、路由设计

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

---

## 四、状态管理设计 (Pinia Stores)

### 4.1 用户Store (useUserStore)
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

### 4.2 菜单Store (useMenuStore)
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

### 4.3 应用Store (useAppStore)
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

## 五、目录结构设计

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

## 六、关键技术实现

### 6.1 权限控制方案

**路由级权限控制**:
``typescript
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

**按钮级权限控制**:
```
<!-- 使用自定义指令 -->
<el-button v-permission="'user:create'">新增用户</el-button>
<el-button v-permission="'user:delete'">删除</el-button>

<!-- 或使用v-if -->
<el-button v-if="hasPermission('user:edit')">编辑</el-button>
```

### 6.2 动态路由加载

```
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

### 6.3 Axios请求封装

```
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

## 七、数据库表设计 (参考)

```
-- 用户表
CREATE TABLE sys_user (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(100) NOT NULL,
  real_name VARCHAR(50),
  email VARCHAR(100),
  phone VARCHAR(20),
  avatar VARCHAR(255),
  status TINYINT DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 组织表
CREATE TABLE sys_organization (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  parent_id BIGINT DEFAULT 0,
  level INT DEFAULT 1,
  sort INT DEFAULT 0,
  leader_id BIGINT,
  description TEXT,
  status TINYINT DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 角色表
CREATE TABLE sys_role (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  status TINYINT DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 权限表
CREATE TABLE sys_permission (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  code VARCHAR(100) UNIQUE NOT NULL,
  type ENUM('menu', 'button', 'api') NOT NULL,
  parent_id BIGINT DEFAULT 0,
  path VARCHAR(255),
  icon VARCHAR(50),
  sort INT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 菜单表
CREATE TABLE sys_menu (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  title VARCHAR(100) NOT NULL,
  parent_id BIGINT DEFAULT 0,
  path VARCHAR(255) NOT NULL,
  component VARCHAR(255),
  icon VARCHAR(50),
  sort INT DEFAULT 0,
  hidden TINYINT DEFAULT 0,
  permission_code VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 用户-角色关联表
CREATE TABLE sys_user_role (
  user_id BIGINT NOT NULL,
  role_id BIGINT NOT NULL,
  assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id)
);

-- 角色-权限关联表
CREATE TABLE sys_role_permission (
  role_id BIGINT NOT NULL,
  permission_id BIGINT NOT NULL,
  granted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id)
);

-- 用户-组织关联表
CREATE TABLE sys_user_org (
  user_id BIGINT NOT NULL,
  org_id BIGINT NOT NULL,
  position VARCHAR(100),
  is_leader TINYINT DEFAULT 0,
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, org_id)
);
```

---

## 八、实施计划

### 阶段一:基础架构搭建 (1-2天)
- [ ] 安装依赖(Element Plus、Axios等)
- [ ] 配置项目结构
- [ ] 封装Axios请求
- [ ] 创建基础Layout布局
- [ ] 配置路由和路由守卫

### 阶段二:认证模块 (1天)
- [ ] 登录页面开发
- [ ] Token管理
- [ ] 用户Store实现
- [ ] 路由鉴权

### 阶段三:用户管理 (2天)
- [ ] 用户列表页面
- [ ] 用户CRUD操作
- [ ] 搜索和筛选功能
- [ ] 分页组件

### 阶段四:组织管理 (2天)
- [ ] 组织树形组件
- [ ] 组织CRUD
- [ ] 成员管理
- [ ] 拖拽排序

### 阶段五:权限管理 (2-3天)
- [ ] 角色管理
- [ ] 权限点管理
- [ ] 角色-权限关联
- [ ] 权限指令实现

### 阶段六:菜单管理 (1-2天)
- [ ] 菜单树管理
- [ ] 动态路由生成
- [ ] 菜单权限控制

### 阶段七:优化和完善 (1-2天)
- [ ] 错误处理
- [ ] 加载状态
- [ ] 响应式适配
- [ ] 性能优化
- [ ] 文档编写

**预计总工期**: 10-14个工作日

---

## 九、注意事项和风险点

### 9.1 技术风险
1. **动态路由刷新问题**: 需要在路由守卫中重新加载用户菜单
2. **权限缓存**: 需要合理设置权限缓存策略,避免频繁请求
3. **Token刷新**: 实现无感刷新Token机制

### 9.2 安全考虑
1. **密码加密**: 前端传输前进行加密(如RSA)
2. **XSS防护**: 对用户输入进行转义
3. **CSRF防护**: 使用Token机制
4. **敏感信息**: 不在前端存储敏感数据

### 9.3 性能优化
1. **路由懒加载**: 所有路由组件使用动态导入
2. **组件按需加载**: Element Plus按需引入
3. **图片优化**: 使用WebP格式,懒加载
4. **接口防抖**: 搜索等操作添加防抖

---

## 十、后续扩展建议

1. **数据可视化**: 集成ECharts实现图表展示
2. **日志管理**: 操作日志、登录日志
3. **消息通知**: WebSocket实时通知
4. **国际化**: i18n多语言支持
5. **主题定制**: 支持动态切换主题色
6. **打印功能**: 报表打印
7. **文件管理**: 上传下载、预览
8. **工作流**: 审批流程引擎

---

## 十一、Mock 数据方案设计

### 11.1 Mock 技术选型

**核心依赖**:
- `mockjs`: 生成随机 Mock 数据
- `vite-plugin-mock-dev-server`: Vite 插件,自动拦截请求
- `@types/mockjs`: TypeScript 类型定义

**优势**:
- ✅ 与 Vite 深度集成,配置简单
- ✅ 支持 TypeScript,类型安全
- ✅ 仅在开发环境启用,不影响生产
- ✅ 支持自定义延迟、错误模拟
- ✅ 丰富的数据生成规则(姓名、邮箱、日期等)

### 11.2 Mock 目录结构

```
src/
└── mock/
    ├── index.ts              # Mock 入口文件,统一导出
    ├── _utils.ts             # 通用工具函数
    ├── auth.ts               # 认证模块 Mock
    ├── user.ts               # 用户管理 Mock
    ├── organization.ts       # 组织管理 Mock
    ├── role.ts               # 角色管理 Mock
    ├── permission.ts         # 权限管理 Mock
    └── menu.ts               # 菜单管理 Mock
```

### 11.3 Vite 配置

在 `vite.config.ts` 中添加 Mock 插件:

``typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import { viteMockServe } from 'vite-plugin-mock-dev-server'

export default defineConfig(({ command }) => {
  return defineConfig({
    plugins: [
      vue(),
      vueJsx(),
      vueDevTools(),
      viteMockServe({
        mockPath: 'src/mock',
        enable: command === 'serve', // 仅开发环境启用
        watchFiles: true,            // 监听 Mock 文件变化
        logger: true,                // 打印日志
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      },
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3000', // 真实后端地址(可选)
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  })
})
```

**环境变量配置**:

创建 `.env.development`:
``env
# 开发环境配置
VITE_APP_TITLE=后台管理系统
VITE_API_BASE_URL=/api
VITE_USE_MOCK=true
```

创建 `.env.production`:
``env
# 生产环境配置
VITE_APP_TITLE=后台管理系统
VITE_API_BASE_URL=https://api.example.com
VITE_USE_MOCK=false
```

### 11.4 Mock 工具函数

**src/mock/_utils.ts**:
``typescript
import Mock from 'mockjs'

const { Random } = Mock

/**
 * 生成成功响应
 */
export function success(data: any, message = '操作成功') {
  return {
    code: 200,
    message,
    data,
  }
}

/**
 * 生成失败响应
 */
export function error(message = '操作失败', code = 500) {
  return {
    code,
    message,
    data: null,
  }
}

/**
 * 生成分页数据
 */
export function paginate(list: any[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize
  const end = start + pageSize
  return {
    total: list.length,
    page,
    pageSize,
    list: list.slice(start, end),
  }
}

/**
 * 生成随机用户数据
 */
export function generateUser(id?: number) {
  return {
    id: id || Random.increment(1000),
    username: Random.first() + Random.last(),
    realName: Random.cname(),
    email: Random.email(),
    phone: /^1[3-9]\d{9}$/.test(Random.string('number', 11)) 
      ? Random.string('number', 11) 
      : '13800138000',
    avatar: Random.image('100x100', Random.color(), '#fff', 'avatar'),
    status: Random.pick(['active', 'inactive', 'locked']),
    orgId: Random.integer(1, 10),
    roleIds: [Random.integer(1, 5)],
    createdAt: Random.datetime('yyyy-MM-dd HH:mm:ss'),
    updatedAt: Random.datetime('yyyy-MM-dd HH:mm:ss'),
    lastLoginAt: Random.datetime('yyyy-MM-dd HH:mm:ss'),
  }
}

/**
 * 生成随机组织数据
 */
export function generateOrganization(id?: number, level = 1) {
  return {
    id: id || Random.increment(100),
    name: Random.ctitle(4, 8),
    code: `ORG_${Random.string('upper', 6)}`,
    parentId: level > 1 ? Random.integer(1, 10) : 0,
    level,
    sort: Random.integer(1, 100),
    leaderId: Random.integer(1, 50),
    description: Random.cparagraph(1, 3),
    status: Random.pick(['active', 'inactive']),
    createdAt: Random.datetime('yyyy-MM-dd HH:mm:ss'),
    updatedAt: Random.datetime('yyyy-MM-dd HH:mm:ss'),
  }
}

/**
 * 生成随机角色数据
 */
export function generateRole(id?: number) {
  return {
    id: id || Random.increment(50),
    name: Random.ctitle(2, 6),
    code: `ROLE_${Random.string('upper', 6)}`,
    description: Random.cparagraph(1, 2),
    status: Random.pick(['active', 'inactive']),
    permissions: [],
    createdAt: Random.datetime('yyyy-MM-dd HH:mm:ss'),
    updatedAt: Random.datetime('yyyy-MM-dd HH:mm:ss'),
  }
}

/**
 * 生成随机权限数据
 */
export function generatePermission(id?: number, type = 'menu') {
  return {
    id: id || Random.increment(200),
    name: Random.ctitle(2, 8),
    code: `${type}:${Random.string('lower', 4, 10)}`,
    type,
    parentId: Random.integer(0, 10),
    path: `/${Random.string('lower', 5, 10)}`,
    icon: Random.pick(['HomeFilled', 'User', 'Setting', 'Menu']),
    sort: Random.integer(1, 100),
    children: [],
  }
}

/**
 * 生成随机菜单数据
 */
export function generateMenu(id?: number) {
  return {
    id: id || Random.increment(100),
    name: Random.string('lower', 5, 10),
    title: Random.ctitle(2, 6),
    parentId: Random.integer(0, 10),
    path: `/${Random.string('lower', 5, 10)}`,
    component: `${Random.string('lower', 5, 10)}/${Random.string('lower', 5, 10)}`,
    icon: Random.pick(['HomeFilled', 'User', 'OfficeBuilding', 'Key', 'Lock', 'Menu']),
    sort: Random.integer(1, 100),
    hidden: Random.boolean(),
    redirect: '',
    alwaysShow: false,
    meta: {
      title: Random.ctitle(2, 6),
      icon: Random.pick(['HomeFilled', 'User', 'Setting']),
      noCache: Random.boolean(),
      affix: Random.boolean(),
    },
    permissionCode: `${Random.string('lower', 4, 8)}:view`,
    children: [],
  }
}
```

### 11.5 认证模块 Mock

**src/mock/auth.ts**:
``typescript
import Mock from 'mockjs'
import { success, error } from './_utils'

const users = [
  {
    id: 1,
    username: 'admin',
    password: 'admin123',
    realName: '管理员',
    roles: ['admin'],
    permissions: ['*:*:*'],
  },
  {
    id: 2,
    username: 'user',
    password: 'user123',
    realName: '普通用户',
    roles: ['user'],
    permissions: ['user:view', 'org:view'],
  },
]

export default [
  // 登录接口
  {
    url: '/api/auth/login',
    method: 'post',
    timeout: 500, // 模拟网络延迟
    response: ({ body }: any) => {
      const { username, password } = body
      const user = users.find(u => u.username === username && u.password === password)
      
      if (!user) {
        return error('用户名或密码错误', 401)
      }
      
      return success({
        token: Mock.Random.guid(),
        refreshToken: Mock.Random.guid(),
        expiresIn: 7200,
        userInfo: {
          id: user.id,
          username: user.username,
          realName: user.realName,
          avatar: Mock.Random.image('100x100', '#4A90E2', '#fff', user.realName),
          roles: user.roles,
        },
      })
    },
  },
  
  // 获取用户信息
  {
    url: '/api/auth/userinfo',
    method: 'get',
    timeout: 300,
    response: () => {
      return success({
        id: 1,
        username: 'admin',
        realName: '管理员',
        email: 'admin@example.com',
        phone: '13800138000',
        avatar: Mock.Random.image('100x100', '#4A90E2', '#fff', '管理员'),
        roles: ['admin'],
        permissions: ['*:*:*'],
      })
    },
  },
  
  // 登出接口
  {
    url: '/api/auth/logout',
    method: 'post',
    timeout: 200,
    response: () => {
      return success(null, '登出成功')
    },
  },
  
  // 刷新 Token
  {
    url: '/api/auth/refresh',
    method: 'post',
    timeout: 300,
    response: () => {
      return success({
        token: Mock.Random.guid(),
        refreshToken: Mock.Random.guid(),
        expiresIn: 7200,
      })
    },
  },
]
```

### 11.6 用户管理 Mock

**src/mock/user.ts**:
``typescript
import { success, error, paginate, generateUser } from './_utils'

// 生成 50 个用户数据
const userList = Array.from({ length: 50 }, (_, i) => generateUser(i + 1))

export default [
  // 获取用户列表
  {
    url: '/api/users',
    method: 'get',
    timeout: 500,
    response: ({ query }: any) => {
      const { page = 1, pageSize = 10, username, realName, status, orgId } = query
      
      let filteredList = [...userList]
      
      // 筛选条件
      if (username) {
        filteredList = filteredList.filter(u => 
          u.username.toLowerCase().includes(username.toLowerCase())
        )
      }
      if (realName) {
        filteredList = filteredList.filter(u => 
          u.realName.includes(realName)
        )
      }
      if (status) {
        filteredList = filteredList.filter(u => u.status === status)
      }
      if (orgId) {
        filteredList = filteredList.filter(u => u.orgId === parseInt(orgId))
      }
      
      return success(paginate(filteredList, parseInt(page), parseInt(pageSize)))
    },
  },
  
  // 获取用户详情
  {
    url: '/api/users/:id',
    method: 'get',
    timeout: 300,
    response: ({ params }: any) => {
      const user = userList.find(u => u.id === parseInt(params.id))
      if (!user) {
        return error('用户不存在', 404)
      }
      return success(user)
    },
  },
  
  // 创建用户
  {
    url: '/api/users',
    method: 'post',
    timeout: 500,
    response: ({ body }: any) => {
      const newUser = generateUser(userList.length + 1)
      Object.assign(newUser, body)
      userList.push(newUser)
      return success(newUser, '创建成功')
    },
  },
  
  // 更新用户
  {
    url: '/api/users/:id',
    method: 'put',
    timeout: 500,
    response: ({ params, body }: any) => {
      const user = userList.find(u => u.id === parseInt(params.id))
      if (!user) {
        return error('用户不存在', 404)
      }
      Object.assign(user, body, { updatedAt: new Date().toISOString() })
      return success(user, '更新成功')
    },
  },
  
  // 删除用户
  {
    url: '/api/users/:id',
    method: 'delete',
    timeout: 300,
    response: ({ params }: any) => {
      const index = userList.findIndex(u => u.id === parseInt(params.id))
      if (index === -1) {
        return error('用户不存在', 404)
      }
      userList.splice(index, 1)
      return success(null, '删除成功')
    },
  },
  
  // 重置密码
  {
    url: '/api/users/:id/reset-password',
    method: 'post',
    timeout: 300,
    response: ({ params }: any) => {
      const user = userList.find(u => u.id === parseInt(params.id))
      if (!user) {
        return error('用户不存在', 404)
      }
      return success(null, '密码已重置为: 123456')
    },
  },
  
  // 修改用户状态
  {
    url: '/api/users/:id/status',
    method: 'patch',
    timeout: 300,
    response: ({ params, body }: any) => {
      const user = userList.find(u => u.id === parseInt(params.id))
      if (!user) {
        return error('用户不存在', 404)
      }
      user.status = body.status
      return success(null, '状态修改成功')
    },
  },
]
```

### 11.7 组织管理 Mock

**src/mock/organization.ts**:
``typescript
import { success, error, generateOrganization } from './_utils'

// 生成组织树数据
const orgList = [
  generateOrganization(1, 1),
  generateOrganization(2, 1),
  generateOrganization(3, 2),
  generateOrganization(4, 2),
  generateOrganization(5, 3),
]

// 设置父子关系
orgList[2].parentId = 1
orgList[3].parentId = 1
orgList[4].parentId = 2

export default [
  // 获取组织树
  {
    url: '/api/organizations',
    method: 'get',
    timeout: 500,
    response: () => {
      // 构建树形结构
      const tree = orgList.filter(org => org.parentId === 0).map(parent => ({
        ...parent,
        children: orgList.filter(child => child.parentId === parent.id),
      }))
      return success(tree)
    },
  },
  
  // 获取组织详情
  {
    url: '/api/organizations/:id',
    method: 'get',
    timeout: 300,
    response: ({ params }: any) => {
      const org = orgList.find(o => o.id === parseInt(params.id))
      if (!org) {
        return error('组织不存在', 404)
      }
      return success(org)
    },
  },
  
  // 创建组织
  {
    url: '/api/organizations',
    method: 'post',
    timeout: 500,
    response: ({ body }: any) => {
      const newOrg = generateOrganization(orgList.length + 1, body.level || 1)
      Object.assign(newOrg, body)
      orgList.push(newOrg)
      return success(newOrg, '创建成功')
    },
  },
  
  // 更新组织
  {
    url: '/api/organizations/:id',
    method: 'put',
    timeout: 500,
    response: ({ params, body }: any) => {
      const org = orgList.find(o => o.id === parseInt(params.id))
      if (!org) {
        return error('组织不存在', 404)
      }
      Object.assign(org, body, { updatedAt: new Date().toISOString() })
      return success(org, '更新成功')
    },
  },
  
  // 删除组织
  {
    url: '/api/organizations/:id',
    method: 'delete',
    timeout: 300,
    response: ({ params }: any) => {
      const index = orgList.findIndex(o => o.id === parseInt(params.id))
      if (index === -1) {
        return error('组织不存在', 404)
      }
      // 检查是否有子组织
      const hasChildren = orgList.some(o => o.parentId === parseInt(params.id))
      if (hasChildren) {
        return error('该组织下有子组织,无法删除', 400)
      }
      orgList.splice(index, 1)
      return success(null, '删除成功')
    },
  },
  
  // 获取组织成员
  {
    url: '/api/organizations/:id/members',
    method: 'get',
    timeout: 300,
    response: ({ params }: any) => {
      return success([
        {
          userId: 1,
          orgId: parseInt(params.id),
          position: '总经理',
          isLeader: true,
          joinedAt: '2023-01-01',
        },
      ])
    },
  },
]
```

### 11.8 角色和权限 Mock

**src/mock/role.ts**:
``typescript
import { success, error, generateRole } from './_utils'

const roleList = [
  generateRole(1),
  generateRole(2),
  generateRole(3),
]

roleList[0].name = '超级管理员'
roleList[0].code = 'admin'
roleList[1].name = '普通用户'
roleList[1].code = 'user'
roleList[2].name = '访客'
roleList[2].code = 'guest'

export default [
  // 获取角色列表
  {
    url: '/api/roles',
    method: 'get',
    timeout: 300,
    response: () => {
      return success(roleList)
    },
  },
  
  // 创建角色
  {
    url: '/api/roles',
    method: 'post',
    timeout: 500,
    response: ({ body }: any) => {
      const newRole = generateRole(roleList.length + 1)
      Object.assign(newRole, body)
      roleList.push(newRole)
      return success(newRole, '创建成功')
    },
  },
  
  // 更新角色
  {
    url: '/api/roles/:id',
    method: 'put',
    timeout: 500,
    response: ({ params, body }: any) => {
      const role = roleList.find(r => r.id === parseInt(params.id))
      if (!role) {
        return error('角色不存在', 404)
      }
      Object.assign(role, body)
      return success(role, '更新成功')
    },
  },
  
  // 删除角色
  {
    url: '/api/roles/:id',
    method: 'delete',
    timeout: 300,
    response: ({ params }: any) => {
      const index = roleList.findIndex(r => r.id === parseInt(params.id))
      if (index === -1) {
        return error('角色不存在', 404)
      }
      roleList.splice(index, 1)
      return success(null, '删除成功')
    },
  },
  
  // 分配权限
  {
    url: '/api/roles/:id/permissions',
    method: 'post',
    timeout: 500,
    response: ({ params, body }: any) => {
      const role = roleList.find(r => r.id === parseInt(params.id))
      if (!role) {
        return error('角色不存在', 404)
      }
      role.permissions = body.permissionIds
      return success(null, '权限分配成功')
    },
  },
]
```

**src/mock/permission.ts**:
``typescript
import { success, generatePermission } from './_utils'

// 生成权限树
const permissionList = [
  generatePermission(1, 'menu'),
  generatePermission(2, 'menu'),
  generatePermission(3, 'button'),
  generatePermission(4, 'button'),
]

permissionList[0].name = '系统管理'
permissionList[0].code = 'system'
permissionList[1].name = '用户管理'
permissionList[1].code = 'user'
permissionList[1].parentId = 1
permissionList[2].name = '新增用户'
permissionList[2].code = 'user:create'
permissionList[2].parentId = 2
permissionList[3].name = '删除用户'
permissionList[3].code = 'user:delete'
permissionList[3].parentId = 2

export default [
  // 获取权限树
  {
    url: '/api/permissions',
    method: 'get',
    timeout: 300,
    response: () => {
      const tree = permissionList
        .filter(p => p.parentId === 0)
        .map(parent => ({
          ...parent,
          children: permissionList.filter(child => child.parentId === parent.id),
        }))
      return success(tree)
    },
  },
]
```

### 11.9 菜单管理 Mock

**src/mock/menu.ts**:
``typescript
import { success, generateMenu } from './_utils'

const menuList = [
  generateMenu(1),
  generateMenu(2),
  generateMenu(3),
  generateMenu(4),
  generateMenu(5),
]

menuList[0].name = 'dashboard'
menuList[0].title = '仪表盘'
menuList[0].path = '/dashboard'
menuList[0].component = 'Dashboard'
menuList[0].icon = 'HomeFilled'
menuList[0].parentId = 0

menuList[1].name = 'user'
menuList[1].title = '用户管理'
menuList[1].path = '/user'
menuList[1].component = 'user/UserList'
menuList[1].icon = 'User'
menuList[1].parentId = 0

menuList[2].name = 'organization'
menuList[2].title = '组织管理'
menuList[2].path = '/organization'
menuList[2].component = 'org/OrgTree'
menuList[2].icon = 'OfficeBuilding'
menuList[2].parentId = 0

menuList[3].name = 'role'
menuList[3].title = '角色管理'
menuList[3].path = '/role'
menuList[3].component = 'permission/RoleList'
menuList[3].icon = 'Key'
menuList[3].parentId = 0

menuList[4].name = 'menu'
menuList[4].title = '菜单管理'
menuList[4].path = '/menu'
menuList[4].component = 'menu/MenuTree'
menuList[4].icon = 'Menu'
menuList[4].parentId = 0

export default [
  // 获取菜单树
  {
    url: '/api/menus',
    method: 'get',
    timeout: 300,
    response: () => {
      return success(menuList)
    },
  },
  
  // 获取用户菜单
  {
    url: '/api/menus/user/:userId',
    method: 'get',
    timeout: 300,
    response: ({ params }: any) => {
      // 根据用户ID返回不同菜单
      if (parseInt(params.userId) === 1) {
        return success(menuList) // 管理员看到所有菜单
      }
      return success(menuList.slice(0, 2)) // 普通用户只看到部分菜单
    },
  },
  
  // 创建菜单
  {
    url: '/api/menus',
    method: 'post',
    timeout: 500,
    response: ({ body }: any) => {
      const newMenu = generateMenu(menuList.length + 1)
      Object.assign(newMenu, body)
      menuList.push(newMenu)
      return success(newMenu, '创建成功')
    },
  },
  
  // 更新菜单
  {
    url: '/api/menus/:id',
    method: 'put',
    timeout: 500,
    response: ({ params, body }: any) => {
      const menu = menuList.find(m => m.id === parseInt(params.id))
      if (!menu) {
        return error('菜单不存在', 404)
      }
      Object.assign(menu, body)
      return success(menu, '更新成功')
    },
  },
  
  // 删除菜单
  {
    url: '/api/menus/:id',
    method: 'delete',
    timeout: 300,
    response: ({ params }: any) => {
      const index = menuList.findIndex(m => m.id === parseInt(params.id))
      if (index === -1) {
        return error('菜单不存在', 404)
      }
      menuList.splice(index, 1)
      return success(null, '删除成功')
    },
  },
]
```

### 11.10 Mock 入口文件

**src/mock/index.ts**:
```
import authMocks from './auth'
import userMocks from './user'
import orgMocks from './organization'
import roleMocks from './role'
import permissionMocks from './permission'
import menuMocks from './menu'

export default [
  ...authMocks,
  ...userMocks,
  ...orgMocks,
  ...roleMocks,
  ...permissionMocks,
  ...menuMocks,
]
```

### 11.11 使用示例

在组件中使用 Mock 接口:

```
// api/auth.ts
import request from '@/utils/request'

export function login(data: LoginRequest) {
  return request({
    url: '/api/auth/login',
    method: 'post',
    data,
  })
}

export function getUserInfo() {
  return request({
    url: '/api/auth/userinfo',
    method: 'get',
  })
}
```

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { login } from '@/api/auth'
import { ElMessage } from 'element-plus'

const form = ref({
  username: 'admin',
  password: 'admin123',
})

async function handleLogin() {
  try {
    const res = await login(form.value)
    ElMessage.success('登录成功')
    console.log('Token:', res.data.token)
  } catch (error) {
    ElMessage.error('登录失败')
  }
}
</script>
```

### 11.12 Mock 最佳实践

**1. 数据真实性**:
- 使用 Mock.js 的 Random 方法生成逼真的数据
- 保持数据间的关联性(如用户ID、组织ID)
- 模拟真实业务场景的数据格式

**2. 接口规范性**:
- 统一响应格式: `{ code, message, data }`
- 模拟真实的 HTTP 状态码(200, 401, 404, 500)
- 添加适当的网络延迟(300-1000ms)

**3. 错误场景模拟**:
```
// 模拟各种错误场景
response: ({ body }: any) => {
  if (!body.username) {
    return error('用户名不能为空', 400)
  }
  if (body.username.length < 3) {
    return error('用户名长度至少3位', 400)
  }
  // ... 其他验证
}
```

**4. 数据持久化**(可选):
```
// 使用 localStorage 模拟数据持久化
const STORAGE_KEY = 'mock_users'

function getUsers() {
  const data = localStorage.getItem(STORAGE_KEY)
  return data ? JSON.parse(data) : []
}

function saveUsers(users: any[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users))
}
```

**5. 环境切换**:
```
// utils/request.ts
const useMock = import.meta.env.VITE_USE_MOCK === 'true'

if (useMock) {
  console.log('🔧 Mock 模式已启用')
}
```

### 11.13 注意事项

**优点**:
- ✅ 前后端并行开发,无需等待后端接口
- ✅ 快速原型验证和演示
- ✅ 完整的测试数据覆盖
- ✅ 可模拟各种边界情况和错误

**局限性**:
- ⚠️ Mock 数据不能完全替代真实后端
- ⚠️ 复杂业务逻辑难以完全模拟
- ⚠️ 需要定期同步接口变更

**建议**:
1. 与后端约定好接口规范后再开始 Mock
2. 定期对比 Mock 接口和真实接口的差异
3. 保留 Mock 配置,便于后续开发和调试
4. 生产环境务必禁用 Mock

---

## 十二、实施计划

### 阶段一:基础架构搭建 (1-2天)
- [ ] 安装依赖(Element Plus、Axios、Mock.js等)
- [ ] 配置项目结构和 Vite
- [ ] 封装 Axios 请求和 Mock 拦截
- [ ] 创建基础 Layout 布局
- [ ] 配置路由和路由守卫
- [ ] 设置环境变量和 Mock 配置

### 阶段二:认证模块 (1天)
- [ ] 登录页面开发
- [ ] Token 管理
- [ ] 用户 Store 实现
- [ ] 路由鉴权
- [ ] Mock 登录接口测试

### 阶段三:用户管理 (2天)
- [ ] 用户列表页面
- [ ] 用户 CRUD 操作
- [ ] 搜索和筛选功能
- [ ] 分页组件
- [ ] Mock 用户数据验证

### 阶段四:组织管理 (2天)
- [ ] 组织树形组件
- [ ] 组织 CRUD
- [ ] 成员管理
- [ ] 拖拽排序
- [ ] Mock 组织数据验证

### 阶段五:权限管理 (2-3天)
- [ ] 角色管理
- [ ] 权限点管理
- [ ] 角色-权限关联
- [ ] 权限指令实现
- [ ] Mock 权限数据验证

### 阶段六:菜单管理 (1-2天)
- [ ] 菜单树管理
- [ ] 动态路由生成
- [ ] 菜单权限控制
- [ ] Mock 菜单数据验证

### 阶段七:优化和完善 (1-2天)
- [ ] 错误处理
- [ ] 加载状态
- [ ] 响应式适配
- [ ] 性能优化
- [ ] Mock 数据完善
- [ ] 文档编写

**预计总工期**: 10-14个工作日

---

## 十三、注意事项和风险点

### 9.1 技术风险
1. **动态路由刷新问题**: 需要在路由守卫中重新加载用户菜单
2. **权限缓存**: 需要合理设置权限缓存策略,避免频繁请求
3. **Token 刷新**: 实现无感刷新 Token 机制
4. **Mock 与真实接口差异**: 需定期同步接口规范

### 9.2 安全考虑
1. **密码加密**: 前端传输前进行加密(如 RSA)
2. **XSS 防护**: 对用户输入进行转义
3. **CSRF 防护**: 使用 Token 机制
4. **敏感信息**: 不在前端存储敏感数据
5. **Mock 数据泄露**: 生产环境务必禁用 Mock

### 9.3 性能优化
1. **路由懒加载**: 所有路由组件使用动态导入
2. **组件按需加载**: Element Plus 按需引入
3. **图片优化**: 使用 WebP 格式,懒加载
4. **接口防抖**: 搜索等操作添加防抖
5. **Mock 延迟模拟**: 合理设置网络延迟时间

---

## 十四、后续扩展建议

1. **数据可视化**: 集成 ECharts 实现图表展示
2. **日志管理**: 操作日志、登录日志
3. **消息通知**: WebSocket 实时通知
4. **国际化**: i18n 多语言支持
5. **主题定制**: 支持动态切换主题色
6. **打印功能**: 报表打印
7. **文件管理**: 上传下载、预览
8. **工作流**: 审批流程引擎
9. **API 文档**: 集成 Swagger/OpenAPI
10. **监控告警**: 前端性能监控和错误追踪

---

## 总结

本设计文档涵盖了后台管理系统的完整设计方案,包括:
- ✅ 5大核心功能模块(登录、用户、组织、权限、菜单)
- ✅ 完整的技术架构和目录结构
- ✅ 详细的 API 接口设计
- ✅ 权限控制方案(RBAC 模型)
- ✅ 数据库表设计
- ✅ Mock 数据方案(完整的开发环境支持)
  - Mock.js + vite-plugin-mock-dev-server 集成
  - 6大模块完整 Mock 实现
  - 工具函数和数据生成器
  - 环境变量配置
  - 最佳实践和注意事项
- ✅ 实施计划和风险评估

**下一步建议**:
1. 确认设计方案是否符合需求
2. 选择合适的 UI 组件库(Element Plus 推荐)
3. 安装 Mock.js 相关依赖并配置
4. 开始按阶段实施开发
5. 前后端并行开发,定期同步接口规范
