# 功能模块设计

## 2.1 登录模块 (Login)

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
```typescript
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

## 2.2 用户管理模块 (User Management)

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
```typescript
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

## 2.3 组织管理模块 (Organization Management)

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
```typescript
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

## 2.4 权限管理模块 (Permission Management)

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
```typescript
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

## 2.5 菜单管理模块 (Menu Management)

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
```typescript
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

## 相关文档
- [系统概述](./01-system-overview.md)
- [路由设计](./03-router-design.md)
- [状态管理设计](./04-state-management.md)
- [目录结构设计](./05-project-structure.md)
- [关键技术实现](./06-key-implementations.md)
- [数据库表设计](./07-database-design.md)
- [实施计划](./08-implementation-plan.md)
- [注意事项和风险点](./09-risks-and-notes.md)
- [后续扩展建议](./10-future-expansion.md)
- [Mock数据方案设计](./11-mock-data-design.md)
