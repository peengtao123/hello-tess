# 高性能设计方案 - CDN与静态资源优化

## 📋 文档信息

- **版本**: v1.0
- **创建日期**: 2026-05-14
- **适用范围**: CDN加速、静态资源优化
- **关联文档**: [01-概述与目标.md](./01-概述与目标.md)

---

## 1. CDN 加速策略

### 1.1 CDN 选型对比

| CDN供应商 | 优势 | 适用场景 | 价格区间 |
|----------|------|---------|---------|
| **阿里云CDN** | 国内节点多,备案方便 | 中国大陆用户 | 中等 |
| **Cloudflare** | 全球覆盖,免费套餐 | 国际用户,DDoS防护 | 低-中 |
| **腾讯云CDN** | 视频加速强 | 视频/直播 | 中等 |
| **AWS CloudFront** | 与AWS生态集成 | AWS用户 | 中高 |

### 1.2 CDN 配置最佳实践

```nginx
# Nginx作为CDN回源服务器
server {
  listen 443 ssl http2;
  server_name cdn.example.com;
  
  # SSL配置
  ssl_certificate /path/to/cert.pem;
  ssl_certificate_key /path/to/key.pem;
  ssl_protocols TLSv1.2 TLSv1.3;
  
  # 静态资源缓存
  location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 365d;
    add_header Cache-Control "public, immutable";
    add_header X-Cache-Status "$upstream_cache_status";
    
    # 启用gzip
    gzip_static on;
    brotli_static on;
  }
  
  # HTML不缓存
  location ~* \.html$ {
    expires -1;
    add_header Cache-Control "no-cache";
  }
}
```

### 1.3 CDN 预热与刷新

```javascript
// CDN API调用示例(阿里云)
import ALY from 'aliyun-sdk'

const cdn = new ALY.CDN({
  accessKeyId: process.env.ALIYUN_ACCESS_KEY,
  secretAccessKey: process.env.ALIYUN_SECRET_KEY,
  endpoint: 'https://cdn.aliyuncs.com',
  apiVersion: '2018-05-10'
})

// 预热URL(将资源推送到CDN节点)
async function preloadUrls(urls) {
  return new Promise((resolve, reject) => {
    cdn.PushObjectCache({
      ObjectPath: urls.join('\n'),
      ObjectType: 'File'
    }, (err, data) => {
      if (err) reject(err)
      else resolve(data)
    })
  })
}

// 刷新缓存(CDN节点删除旧资源)
async function refreshUrls(urls) {
  return new Promise((resolve, reject) => {
    cdn.RefreshObjectCaches({
      ObjectPath: urls.join('\n'),
      ObjectType: 'File'
    }, (err, data) => {
      if (err) reject(err)
      else resolve(data)
    })
  })
}

// 部署时自动预热
async function deployAndPreload() {
  // 1. 构建项目
  await buildProject()
  
  // 2. 上传到OSS
  await uploadToOSS()
  
  // 3. 预热关键资源
  const criticalAssets = [
    'https://cdn.example.com/js/app.js',
    'https://cdn.example.com/css/app.css',
    'https://cdn.example.com/images/logo.png'
  ]
  
  await preloadUrls(criticalAssets)
  console.log('CDN预热完成')
}
```

---

## 2. 资源压缩优化

### 2.1 Gzip vs Brotli

```javascript
// Vite配置启用Brotli压缩
import compression from 'vite-plugin-compression'

export default defineConfig({
  plugins: [
    // Gzip压缩
    compression({
      algorithm: 'gzip',
      threshold: 10240,
      ext: '.gz'
    }),
    
    // Brotli压缩(压缩率更高)
    compression({
      algorithm: 'brotliCompress',
      threshold: 10240,
      ext: '.br'
    })
  ]
})
```

**压缩率对比**:

```
原始文件:     100KB
Gzip压缩:     30KB  (压缩率70%)
Brotli压缩:   25KB  (压缩率75%)
```

### 2.2 Nginx压缩配置

```nginx
http {
  # Gzip配置
  gzip on;
  gzip_vary on;
  gzip_proxied any;
  gzip_comp_level 6;
  gzip_min_length 1024;
  gzip_types 
    text/plain
    text/css
    text/xml
    text/javascript
    application/json
    application/javascript
    application/xml+rss
    application/atom+xml
    image/svg+xml;
  
  # Brotli配置(需要安装ngx_brotli模块)
  brotli on;
  brotli_comp_level 6;
  brotli_types 
    text/plain
    text/css
    application/javascript
    application/json
    image/svg+xml;
}
```

---

## 3. 图片优化

### 3.1 现代图片格式

```vue
<!-- 使用<picture>提供多种格式 -->
<picture>
  <source srcset="/images/photo.avif" type="image/avif">
  <source srcset="/images/photo.webp" type="image/webp">
  <img src="/images/photo.jpg" alt="Photo" loading="lazy">
</picture>
```

**格式对比**:

| 格式 | 压缩率 | 兼容性 | 适用场景 |
|------|--------|--------|---------|
| JPEG | 基准 | 100% | 照片 |
| WebP | -25% | 95%+ | 通用 |
| AVIF | -50% | 80%+ | 高质量需求 |
| SVG | - | 100% | 图标/图形 |

### 3.2 图片懒加载

```vue
<template>
  <img
    :data-src="imageUrl"
    :alt="alt"
    class="lazy-image"
    loading="lazy"
    decoding="async"
  />
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

const props = defineProps<{
  imageUrl: string
  alt?: string
}>()

const imgRef = ref<HTMLImageElement>()

onMounted(() => {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && imgRef.value) {
          imgRef.value.src = imgRef.value.dataset.src || ''
          observer.unobserve(entry.target)
        }
      })
    })
    
    if (imgRef.value) {
      observer.observe(imgRef.value)
    }
  }
})
</script>
```

### 3.3 响应式图片

```html
<!-- 根据屏幕尺寸加载不同尺寸图片 -->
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

---

## 4. 版本控制与缓存失效

### 4.1 文件名哈希

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        entryFileNames: 'js/[name]-[hash].js',
        chunkFileNames: 'js/[name]-[hash].js',
        assetFileNames: '[ext]/[name]-[hash].[ext]'
      }
    }
  }
})
```

**输出示例**:
```
js/app-a1b2c3d4.js
css/app-e5f6g7h8.css
images/logo-i9j0k1l2.png
```

### 4.2 查询字符串版本

```html
<!-- 不推荐: 某些CDN不缓存带查询字符串的资源 -->
<link rel="stylesheet" href="/css/app.css?v=1.0.1">

<!-- ✅ 推荐: 使用文件名哈希 -->
<link rel="stylesheet" href="/css/app-a1b2c3d4.css">
```

---

## 5. 最佳实践总结

### 5.1 检查清单

```yaml
CDN配置:
  - [ ] 选择合适的CDN供应商
  - [ ] HTTPS启用
  - [ ] HTTP/2支持
  - [ ] 缓存策略配置
  - [ ] 预热关键资源

压缩优化:
  - [ ] Gzip/Brotli启用
  - [ ] 压缩级别合理(6级)
  - [ ] 最小文件大小阈值设置

图片优化:
  - [ ] WebP/AVIF格式支持
  - [ ] 图片懒加载
  - [ ] 响应式图片
  - [ ] 适当压缩质量(75-85%)

版本控制:
  - [ ] 文件名哈希
  - [ ] 长期缓存策略
  - [ ] 缓存失效机制
```

---

**最后更新**: 2026-05-14
