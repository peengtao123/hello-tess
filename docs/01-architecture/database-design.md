# 数据库表设计 (参考)

## 用户表

```sql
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
```

## 组织表

```sql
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
```

## 角色表

```sql
CREATE TABLE sys_role (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  status TINYINT DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

## 权限表

```sql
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
```

## 菜单表

```sql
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
```

## 用户-角色关联表

```sql
CREATE TABLE sys_user_role (
  user_id BIGINT NOT NULL,
  role_id BIGINT NOT NULL,
  assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id)
);
```

## 角色-权限关联表

```sql
CREATE TABLE sys_role_permission (
  role_id BIGINT NOT NULL,
  permission_id BIGINT NOT NULL,
  granted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id)
);
```

## 用户-组织关联表

```sql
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

## 相关文档
- [系统概述](./01-system-overview.md)
- [功能模块设计](./02-functional-modules.md)
- [路由设计](./03-router-design.md)
- [状态管理设计](./04-state-management.md)
- [目录结构设计](./05-project-structure.md)
- [关键技术实现](./06-key-implementations.md)
- [实施计划](./08-implementation-plan.md)
- [注意事项和风险点](./09-risks-and-notes.md)
- [后续扩展建议](./10-future-expansion.md)
- [Mock数据方案设计](./11-mock-data-design.md)
