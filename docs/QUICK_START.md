# 🚀 VitePress 快速启动指南

## 5 分钟快速开始

### 1️⃣ 本地预览文档

```bash
# 在项目根目录执行
npm run docs:dev
```

浏览器自动打开 `http://localhost:5173`,你将看到:
- 📖 精美的文档首页
- 🧭 顶部导航栏
- 📑 左侧侧边栏
- 🔍 右上角搜索框

### 2️⃣ 编辑文档

打开任意 Markdown 文件,例如 `docs/01-architecture/system-overview.md`,修改内容后保存。

**VitePress 会自动热更新**,无需刷新浏览器!

### 3️⃣ 添加新页面

#### 步骤 1: 创建 Markdown 文件
```bash
# 在对应目录创建新文件
touch docs/01-architecture/new-feature.md
```

#### 步骤 2: 添加 Frontmatter(可选)
```markdown
---
title: 新功能说明
description: 介绍最新功能的使用方法
---

# 新功能

这里是内容...
```

#### 步骤 3: 更新侧边栏配置
编辑 `docs/.vitepress/config.ts`,在对应位置添加:
```typescript
{
  text: '新功能',
  link: '/01-architecture/new-feature'
}
```

#### 步骤 4: 完成!
保存后自动生效,访问新路径即可查看。

---

## 📝 Markdown 语法速查

### 基础语法

```markdown
# 一级标题
## 二级标题
### 三级标题

**粗体文本**
*斜体文本*
[链接文本](https://example.com)

- 无序列表项 1
- 无序列表项 2

1. 有序列表项 1
2. 有序列表项 2

> 引用文本

`行内代码`
```

### 代码块

```typescript
// TypeScript 代码示例
interface User {
  id: number
  name: string
  email: string
}

const user: User = {
  id: 1,
  name: '张三',
  email: 'zhangsan@example.com'
}
```

### 自定义容器

```markdown
::: tip 提示
这是一条提示信息
:::

::: warning 注意
这是一条警告信息
:::

::: danger 危险
这是一条危险信息
:::

::: details 详情
这是可折叠的详细信息
:::
```

### 表格

```markdown
| 功能 | 状态 | 说明 |
|------|------|------|
| 登录 | ✅ 已完成 | JWT 认证 |
| 用户管理 | 🚧 进行中 | CRUD 操作 |
| 权限控制 | ⏳ 待开发 | RBAC 模型 |
```

---

## 🎨 主题定制

### 修改品牌色

编辑 `docs/.vitepress/config.ts`:

```typescript
export default defineConfig({
  themeConfig: {
    // 自定义颜色
    colors: {
      brand: '#3eaf7c',      // 品牌色
      brandDark: '#42b883'   // 深色模式品牌色
    }
  }
})
```

### 添加自定义 CSS

创建 `docs/.vitepress/theme/custom.css`:

```css
:root {
  --vp-c-brand: #3eaf7c;
  --vp-c-brand-dark: #42b883;
}

.VPHomeHero {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
```

在 `docs/.vitepress/theme/index.ts` 中引入:

```typescript
import DefaultTheme from 'vitepress/theme'
import './custom.css'

export default DefaultTheme
```

---

## 🔍 常见问题

### Q1: 如何添加图片?

将图片放在 `docs/public/` 目录,然后在 Markdown 中引用:

```markdown
![图片描述](/logo.png)
```

### Q2: 如何在文档中使用 Vue 组件?

```markdown
<script setup>
import MyComponent from '../components/MyComponent.vue'
</script>

<MyComponent />
```

对于浏览器专属代码,使用 `<ClientOnly>`:

```markdown
<ClientOnly>
  <BrowserOnlyComponent />
</ClientOnly>
```

### Q3: 如何禁用某个页面的侧边栏?

在 Frontmatter 中添加:

```yaml
---
sidebar: false
---
```

### Q4: 如何设置页面标题?

```yaml
---
title: 自定义页面标题
titleTemplate: '%s - 后台管理系统'
---
```

### Q5: 构建失败怎么办?

1. 检查终端输出的错误信息
2. 确认所有内部链接路径正确
3. 尝试清除缓存:
   ```bash
   rm -rf docs/.vitepress/cache
   npm run docs:build
   ```

---

## 📚 更多资源

- [VitePress 官方文档](https://vitepress.dev/)
- [Markdown 扩展功能](https://vitepress.dev/guide/markdown)
- [主题配置参考](https://vitepress.dev/reference/default-theme-config)
- [部署指南](https://vitepress.dev/guide/deploy)

---

**祝你写作愉快!** ✨
