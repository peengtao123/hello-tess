# Mock 数据方案设计

## 11.1 Mock 技术选型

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

## 11.2 Mock 目录结构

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

## 11.3 Vite 配置

在 `vite.config.ts` 中添加 Mock 插件:

```typescript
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
```env
# 开发环境配置
VITE_APP_TITLE=后台管理系统
VITE_API_BASE_URL=/api
VITE_USE_MOCK=true
```

创建 `.env.production`:
```env
# 生产环境配置
VITE_APP_TITLE=后台管理系统
VITE_API_BASE_URL=https://api.example.com
VITE_USE_MOCK=false
```

## 11.4 Mock 工具函数

**src/mock/_utils.ts**:

```typescript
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

## 11.5 认证模块 Mock

**src/mock/auth.ts**:

```typescript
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

## 11.6 用户管理 Mock

**src/mock/user.ts**:

```typescript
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

## 11.7 组织管理 Mock

**src/mock/organization.ts**:

```typescript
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

## 11.8 角色和权限 Mock

**src/mock/role.ts**:

```typescript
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

```typescript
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

## 11.9 菜单管理 Mock

**src/mock/menu.ts**:

```typescript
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

## 11.10 Mock 入口文件

**src/mock/index.ts**:

```typescript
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

## 11.11 使用示例

在组件中使用 Mock 接口:

```typescript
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

## 11.12 Mock 最佳实践

**1. 数据真实性**:
- 使用 Mock.js 的 Random 方法生成逼真的数据
- 保持数据间的关联性(如用户ID、组织ID)
- 模拟真实业务场景的数据格式

**2. 接口规范性**:
- 统一响应格式: `{ code, message, data }`
- 模拟真实的 HTTP 状态码(200, 401, 404, 500)
- 添加适当的网络延迟(300-1000ms)

**3. 错误场景模拟**:

```typescript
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

```typescript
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

```typescript
// utils/request.ts
const useMock = import.meta.env.VITE_USE_MOCK === 'true'

if (useMock) {
  console.log('🔧 Mock 模式已启用')
}
```

## 11.13 注意事项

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

## 相关文档
- [系统概述](./01-system-overview.md)
- [功能模块设计](./02-functional-modules.md)
- [路由设计](./03-router-design.md)
- [状态管理设计](./04-state-management.md)
- [目录结构设计](./05-project-structure.md)
- [关键技术实现](./06-key-implementations.md)
- [数据库表设计](./07-database-design.md)
- [实施计划](./08-implementation-plan.md)
- [注意事项和风险点](./09-risks-and-notes.md)
- [后续扩展建议](./10-future-expansion.md)
