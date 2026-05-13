# 性能优化指南

> 本文档提供 Vue 3 + TypeScript 项目的性能优化策略、最佳实践和监控方法。

---

## 📋 目录

1. [性能指标说明](#性能指标说明)
2. [Vue 3 性能优化技巧](#vue-3-性能优化技巧)
3. [路由懒加载](#路由懒加载)
4. [组件按需加载](#组件按需加载)
5. [图片优化](#图片优化)
6. [缓存策略](#缓存策略)
7. [Bundle 分析](#bundle-分析)
8. [Lighthouse 使用指南](#lighthouse-使用指南)

---

## 性能指标说明

### Core Web Vitals（核心网页指标）

| 指标 | 缩写 | 含义 | 优秀标准 | 测量工具 |
|------|------|------|---------|---------|
| **首次内容绘制** | FCP | 首个内容元素渲染时间 | < 1.8s | Lighthouse |
| **最大内容绘制** | LCP | 最大内容元素渲染时间 | < 2.5s | Lighthouse |
| **首次输入延迟** | FID | 用户首次交互响应时间 | < 100ms | Chrome DevTools |
| **累积布局偏移** | CLS | 页面布局稳定性 | < 0.1 | Lighthouse |
| **交互到下次绘制** | INP | 所有交互的响应延迟 | < 200ms | Lighthouse |

### 其他重要指标

- **TTFB (Time to First Byte)**: 首字节时间，应 < 600ms
- **TTI (Time to Interactive)**: 可交互时间，应 < 3.8s
- **TBT (Total Blocking Time)**: 总阻塞时间，应 < 200ms

---

## Vue 3 性能优化技巧

### 1. 合理使用响应式 API

#### ✅ 推荐：使用 `shallowRef` 处理大型对象

```typescript
import { shallowRef, triggerRef } from 'vue'

// ❌ 不好：深度监听大型对象，性能开销大
const largeData = ref({ /* 大量嵌套数据 */ })

// ✅ 好：浅层监听，只在需要时触发更新
const largeData = shallowRef({ /* 大量嵌套数据 */ })

// 手动触发更新
function updateData() {
  largeData.value = newData
  triggerRef(largeData)
}
```

#### ✅ 推荐：使用 `markRaw` 标记不需要响应式的对象

```typescript
import { ref, markRaw } from 'vue'

// ❌ 不好：第三方库实例被转为响应式，性能浪费
const chart = ref(new Chart(ctx, options))

// ✅ 好：标记为非响应式
const chart = ref(markRaw(new Chart(ctx, options)))
```

### 2. 计算属性优化

#### ✅ 推荐：缓存昂贵的计算

```typescript
// ❌ 不好：每次渲染都重新计算
<template>
  <div>{{ expensiveCalculation(items) }}</div>
</template>

// ✅ 好：使用 computed 缓存结果
const filteredItems = computed(() => {
  return items.value.filter(item => item.active).sort((a, b) => a.priority - b.priority)
})

<template>
  <div>{{ filteredItems }}</div>
</template>
```

#### ⚠️ 注意：避免在 computed 中产生副作用

```typescript
// ❌ 不好：computed 中有副作用
const count = computed(() => {
  apiCall()  // 不应该在 computed 中调用 API
  return data.value.length
})

// ✅ 好：使用 watch 处理副作用
watch(data, async (newData) => {
  await apiCall()
}, { immediate: true })
```

### 3. 列表渲染优化

#### ✅ 推荐：使用唯一的 key

```vue
<!-- ❌ 不好：使用 index 作为 key -->
<div v-for="(item, index) in items" :key="index">
  {{ item.name }}
</div>

<!-- ✅ 好：使用唯一 ID -->
<div v-for="item in items" :key="item.id">
  {{ item.name }}
</div>
```

#### ✅ 推荐：大数据量使用虚拟滚动

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { RecycleScroller } from 'vue-virtual-scroller'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'

const items = ref(Array.from({ length: 10000 }, (_, i) => ({
  id: i,
  text: `Item ${i}`
})))
</script>

<template>
  <RecycleScroller
    class="scroller"
    :items="items"
    :item-size="50"
    key-field="id"
    v-slot="{ item }"
  >
    <div class="item">{{ item.text }}</div>
  </RecycleScroller>
</template>

<style scoped>
.scroller {
  height: 100vh;
}
.item {
  height: 50px;
  padding: 10px;
}
</style>
```

### 4. 条件渲染优化

#### ✅ 推荐：使用 `v-show` vs `v-if`

```vue
<!-- ✅ v-show: 频繁切换的场景 -->
<div v-show="isVisible">内容</div>

<!-- ✅ v-if: 不常显示或初始化成本高的场景 -->
<HeavyComponent v-if="shouldRender" />
```

**选择原则**:
- `v-show`: 切换频繁，初始渲染成本低
- `v-if`: 切换不频繁，或组件初始化成本高

### 5. 事件处理优化

#### ✅ 推荐：使用事件委托

```vue
<!-- ❌ 不好：每个按钮都有独立的事件监听器 -->
<button v-for="item in items" :key="item.id" @click="handleClick(item)">
  {{ item.name }}
</button>

<!-- ✅ 好：使用事件委托 -->
<ul @click="handleListClick">
  <li v-for="item in items" :key="item.id" :data-id="item.id">
    {{ item.name }}
  </li>
</ul>

<script setup lang="ts">
function handleListClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  const li = target.closest('li')
  if (li) {
    const id = li.dataset.id
    handleClick(getItemById(id))
  }
}
</script>
```

### 6. 避免不必要的重渲染

#### ✅ 推荐：使用 `v-once` 静态内容

```vue
<!-- ✅ 只渲染一次，后续不再更新 -->
<div v-once>
  <h1>{{ staticTitle }}</h1>
  <p>{{ staticDescription }}</p>
</div>
```

#### ✅ 推荐：拆分组件减少更新范围

```vue
<!-- ❌ 不好：整个大组件都会重渲染 -->
<template>
  <div>
    <Header />
    <Sidebar />
    <MainContent :data="dynamicData" />  <!-- 只有这里需要更新 -->
    <Footer />
  </div>
</template>

<!-- ✅ 好：只有 MainContent 会重渲染 -->
```

---

## 路由懒加载

### 1. 基本懒加载

```typescript
// router/index.ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // ✅ 推荐：所有路由都使用懒加载
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue')
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('@/views/AboutView.vue')
    },
    {
      path: '/users',
      name: 'users',
      component: () => import('@/views/user/UserList.vue')
    }
  ]
})

export default router
```

### 2. 分组懒加载（Webpack Chunk Name）

```typescript
// 将相关路由打包到一起
{
  path: '/user',
  component: () => import(/* webpackChunkName: "user" */ '@/views/user/UserList.vue')
},
{
  path: '/user/:id',
  component: () => import(/* webpackChunkName: "user" */ '@/views/user/UserDetail.vue')
},
{
  path: '/role',
  component: () => import(/* webpackChunkName: "permission" */ '@/views/permission/RoleList.vue')
},
{
  path: '/menu',
  component: () => import(/* webpackChunkName: "permission" */ '@/views/menu/MenuTree.vue')
}
```

### 3. 预加载策略

```typescript
// 使用魔法注释控制预加载
{
  path: '/dashboard',
  component: () => import(
    /* webpackPrefetch: true */  // 空闲时预加载
    '@/views/Dashboard.vue'
  )
},
{
  path: '/settings',
  component: () => import(
    /* webpackPreload: true */   // 父组件加载时立即预加载
    '@/views/Settings.vue'
  )
}
```

---

## 组件按需加载

### 1. Element Plus 按需导入

```typescript
// vite.config.ts
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig({
  plugins: [
    AutoImport({
      resolvers: [ElementPlusResolver()]
    }),
    Components({
      resolvers: [ElementPlusResolver()]
    })
  ]
})
```

### 2. 动态组件加载

```vue
<script setup lang="ts">
import { defineAsyncComponent } from 'vue'

// 按需加载重型组件
const HeavyChart = defineAsyncComponent(() => 
  import('@/components/HeavyChart.vue')
)

const showChart = ref(false)

function loadChart() {
  showChart.value = true
}
</script>

<template>
  <button @click="loadChart">加载图表</button>
  <HeavyChart v-if="showChart" />
</template>
```

### 3. 条件导入

```typescript
// 根据环境或条件导入不同模块
async function loadEditor() {
  if (isMobile.value) {
    return import('@/components/MobileEditor.vue')
  } else {
    return import('@/components/DesktopEditor.vue')
  }
}
```

---

## 图片优化

### 1. 使用现代格式

```vue
<!-- ✅ 推荐：使用 WebP 格式（带 fallback） -->
<picture>
  <source srcset="/images/photo.webp" type="image/webp" />
  <img src="/images/photo.jpg" alt="Photo" />
</picture>
```

### 2. 响应式图片

```vue
<!-- ✅ 根据屏幕尺寸加载不同尺寸的图片 -->
<img
  srcset="
    /images/small.jpg 480w,
    /images/medium.jpg 800w,
    /images/large.jpg 1200w
  "
  sizes="(max-width: 480px) 480px,
         (max-width: 800px) 800px,
         1200px"
  src="/images/medium.jpg"
  alt="Responsive image"
/>
```

### 3. 懒加载图片

```vue
<!-- ✅ 原生懒加载 -->
<img src="/images/photo.jpg" loading="lazy" alt="Photo" />

<!-- ✅ 或使用 Intersection Observer -->
<script setup lang="ts">
import { ref, onMounted } from 'vue'

const imageLoaded = ref(false)
const imgRef = ref<HTMLImageElement>()

onMounted(() => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target as HTMLImageElement
        img.src = img.dataset.src!
        imageLoaded.value = true
        observer.unobserve(img)
      }
    })
  })
  
  if (imgRef.value) {
    observer.observe(imgRef.value)
  }
})
</script>

<template>
  <img
    ref="imgRef"
    :data-src="imageUrl"
    :class="{ loaded: imageLoaded }"
    alt="Lazy loaded image"
  />
</template>
```

### 4. 图片压缩和优化

```bash
# 安装图片优化工具
npm install -g imagemin-cli

# 批量优化图片
imagemin src/assets/images/* --out-dir=src/assets/images/optimized
```

**在线工具**:
- [TinyPNG](https://tinypng.com/) - PNG/JPG 压缩
- [Squoosh](https://squoosh.app/) - Google 图片优化工具
- [ImageOptim](https://imageoptim.com/) - macOS 应用

---

## 缓存策略

### 1. HTTP 缓存

```nginx
# nginx.conf
location ~* \.(jpg|jpeg|png|gif|ico|svg|webp)$ {
  expires 1y;
  add_header Cache-Control "public, immutable";
}

location ~* \.(js|css)$ {
  expires 1y;
  add_header Cache-Control "public, immutable";
}

location ~* \.html$ {
  expires 1h;
  add_header Cache-Control "no-cache";
}
```

### 2. Service Worker 缓存

```typescript
// service-worker.js
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('v1').then((cache) => {
      return cache.addAll([
        '/',
        '/index.html',
        '/assets/main.js',
        '/assets/main.css'
      ])
    })
  )
})

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request)
    })
  )
})
```

### 3. API 数据缓存

```typescript
// utils/cache.ts
interface CacheItem<T> {
  data: T
  timestamp: number
  ttl: number  // Time To Live (毫秒)
}

class DataCache {
  private cache = new Map<string, CacheItem<any>>()

  set<T>(key: string, data: T, ttl = 5 * 60 * 1000): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  get<T>(key: string): T | null {
    const item = this.cache.get(key)
    
    if (!item) return null
    
    // 检查是否过期
    if (Date.now() - item.timestamp > item.ttl) {
      this.cache.delete(key)
      return null
    }
    
    return item.data as T
  }

  clear(): void {
    this.cache.clear()
  }
}

export const cache = new DataCache()
```

```typescript
// 使用缓存
import { cache } from '@/utils/cache'

async function fetchUserList() {
  // 尝试从缓存获取
  const cached = cache.get<User[]>('user-list')
  if (cached) {
    return cached
  }
  
  // 从 API 获取
  const response = await api.get('/users')
  const users = response.data
  
  // 存入缓存（5分钟）
  cache.set('user-list', users, 5 * 60 * 1000)
  
  return users
}
```

### 4. Keep-Alive 缓存组件

```vue
<template>
  <router-view v-slot="{ Component }">
    <keep-alive :include="['UserList', 'RoleList']">
      <component :is="Component" />
    </keep-alive>
  </router-view>
</template>
```

---

## Bundle 分析

### 1. 使用 Rollup Visualizer

```bash
# 安装插件
npm install rollup-plugin-visualizer -D
```

```typescript
// vite.config.ts
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  plugins: [
    vue(),
    visualizer({
      open: true,  // 自动打开报告
      gzipSize: true,
      brotliSize: true
    })
  ]
})
```

运行构建后会自动打开可视化报告：

```bash
npm run build
```

### 2. 分析结果优化

**常见优化方向**:

1. **移除未使用的依赖**
   ```bash
   # 检查未使用的依赖
   npm install depcheck -g
   depcheck
   ```

2. **替换大型库为轻量级替代**
   - `moment.js` (330KB) → `day.js` (2KB)
   - `lodash` (70KB) → `lodash-es` (按需导入)
   - `axios` (13KB) → 考虑使用 Fetch API

3. **代码分割**
   ```typescript
   // 将大型库单独打包
   export default defineConfig({
     build: {
       rollupOptions: {
         output: {
           manualChunks: {
             vendor: ['vue', 'vue-router', 'pinia'],
             element: ['element-plus'],
             utils: ['lodash-es', 'dayjs']
           }
         }
       }
     }
   })
   ```

### 3. Bundle 大小监控

```yaml
# .github/workflows/bundle-size.yml
name: Bundle Size Check
on: [pull_request]
jobs:
  bundle-size:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run build
      - uses: preactjs/compressed-size-action@v2
        with:
          pattern: './dist/**/*.{js,css,html}'
```

---

## Lighthouse 使用指南

### 1. 安装 Lighthouse CLI

```bash
npm install -g lighthouse
```

### 2. 运行审计

```bash
# 本地开发环境
lighthouse http://localhost:5173 --view

# 生产环境
lighthouse https://your-domain.com --view --output=json --output-path=./report.json
```

### 3. CI/CD 集成

```bash
# 安装 Lighthouse CI
npm install -g @lhci/cli

# 配置
lhci autorun
```

```yaml
# lighthouserc.json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:5173"],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", {"minScore": 0.9}],
        "categories:accessibility": ["error", {"minScore": 0.9}],
        "first-contentful-paint": ["warn", {"maxNumericValue": 1800}],
        "largest-contentful-paint": ["warn", {"maxNumericValue": 2500}]
      }
    }
  }
}
```

### 4. 关键指标解读

**Performance Score（性能分数）**:
- 90-100: 🟢 优秀
- 50-89: 🟡 需要改进
- 0-49: 🔴 差

**重点关注项**:
- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Total Blocking Time (TBT)
- Cumulative Layout Shift (CLS)

---

## 📊 性能优化检查清单

### 开发阶段
- [ ] 使用 Composition API
- [ ] 合理使用 `computed` 缓存计算
- [ ] 避免在模板中调用函数
- [ ] 使用 `v-show` vs `v-if` 适当
- [ ] 列表使用唯一 `key`
- [ ] 大型对象使用 `shallowRef` 或 `markRaw`

### 构建阶段
- [ ] 路由懒加载
- [ ] 组件按需加载
- [ ] Element Plus 按需导入
- [ ] 代码分割（manualChunks）
- [ ] Tree Shaking 生效
- [ ] 压缩和混淆代码

### 资源优化
- [ ] 图片使用 WebP 格式
- [ ] 图片懒加载
- [ ] 字体文件优化
- [ ] 移除未使用的依赖
- [ ] CDN 加速静态资源

### 缓存策略
- [ ] HTTP 缓存配置
- [ ] API 数据缓存
- [ ] Keep-Alive 组件缓存
- [ ] Service Worker（可选）

### 监控和分析
- [ ] Lighthouse 审计通过
- [ ] Bundle 分析报告检查
- [ ] 性能预算设置
- [ ] CI/CD 性能门禁

---

## 🎯 性能目标

### 基础目标
- **FCP**: < 1.8s
- **LCP**: < 2.5s
- **TTI**: < 3.8s
- **CLS**: < 0.1
- **Bundle Size**: < 500KB (gzip)

### 进阶目标
- **FCP**: < 1.0s
- **LCP**: < 1.5s
- **TTI**: < 2.5s
- **CLS**: < 0.05
- **Bundle Size**: < 300KB (gzip)

---

## 📚 相关资源

- [Vue Performance Best Practices](https://vuejs.org/guide/best-practices/performance.html)
- [Web Vitals](https://web.dev/vitals/)
- [Lighthouse Docs](https://developer.chrome.com/docs/lighthouse/)
- [Vite Build Optimization](https://vitejs.dev/guide/build.html)
- [Webpack Bundle Analyzer](https://github.com/webpack-contrib/webpack-bundle-analyzer)

---

> 💡 **提示**: 性能优化是一个持续的过程，定期审计和监控是关键！
