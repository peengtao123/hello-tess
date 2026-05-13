# 高可用方案 - 系统架构设计

## 📖 文档说明

本文档详细介绍高可用系统的整体架构设计,包括前端层、后端层、数据层的高可用方案及具体配置示例。

**前置阅读**: [01-overview-and-goals.md](./01-overview-and-goals.md)  
**后续阅读**: [03-infrastructure-ha.md](./03-infrastructure-ha.md)

---

## 1. 整体架构原则

### 1.1 架构设计目标

- **消除单点故障(SPOF)**: 任何单一组件故障不影响整体服务
- **水平扩展能力**: 通过增加实例数提升系统吞吐量
- **故障自动恢复**: 检测到故障后自动切换或重启
- **数据一致性保证**: 分布式环境下保证最终一致性
- **可观测性**: 完善的监控、日志、追踪体系

### 1.2 架构分层

```
┌─────────────────────────────────────┐
│         用户层 (Users)               │
└──────────────┬──────────────────────┘
               │ HTTPS
┌──────────────▼──────────────────────┐
│      接入层 (CDN + WAF + DNS)       │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│     前端层 (Vue 3 SPA + Nginx)      │
└──────────────┬──────────────────────┘
               │ API Calls
┌──────────────▼──────────────────────┐
│   负载均衡层 (Nginx + Keepalived)   │
└──────────────┬──────────────────────┘
               │
┌──────────────▼──────────────────────┐
│   应用层 (Node.js/Java Cluster)     │
└──────┬──────────┬──────────┬────────┘
       │          │          │
┌──────▼───┐ ┌───▼────┐ ┌───▼──────┐
│ MySQL    │ │ Redis  │ │ RabbitMQ │
│ Master   │ │ Master │ │ Cluster  │
│ + Slaves │ │Slaves  │ │          │
└──────────┘ └────────┘ └──────────┘
```

---

## 2. 前端层高可用设计

### 2.1 CDN 加速方案

#### **为什么需要 CDN?**
- ✅ 静态资源就近访问,降低延迟(从 200ms → 20ms)
- ✅ 减轻源站压力,提升并发能力
- ✅ 抵御部分 DDoS 攻击
- ❌ 缓存更新有延迟,需注意版本控制

#### **CDN 配置示例(阿里云 CDN)**

```yaml
# CDN 加速配置
domain: cdn.example.com

cache_rules:
  # JS/CSS 文件: 强缓存 1 年(文件名含哈希)
  - pattern: "*.js, *.css"
    ttl: 31536000  # 1 年
    cache_control: "public, max-age=31536000, immutable"
  
  # HTML 文件: 不缓存或短缓存
  - pattern: "*.html"
    ttl: 0
    cache_control: "no-cache, no-store, must-revalidate"
  
  # 图片资源: 缓存 30 天
  - pattern: "*.jpg, *.png, *.gif, *.svg"
    ttl: 2592000  # 30 天
    cache_control: "public, max-age=2592000"
  
  # 字体文件: 缓存 1 年
  - pattern: "*.woff, *.woff2, *.ttf"
    ttl: 31536000
    cache_control: "public, max-age=31536000"

optimization:
  http2: true
  brotli_compression: true
  image_optimization: true
  video_transcoding: false
  
security:
  https_redirect: true
  tls_version: "TLSv1.2,TLSv1.3"
  referer_whitelist:
    - "*.example.com"
  ip_blacklist: []
```

#### **Vite 构建配置优化**

```typescript
// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    // 启用文件名哈希(用于 CDN 长期缓存)
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]',
      },
    },
    // 代码分割优化
    chunkSizeWarningLimit: 1000,
    // Sourcemap 生产环境关闭
    sourcemap: false,
  },
})
```

### 2.2 错误边界组件(Error Boundary)

#### **作用**
捕获子组件渲染错误,防止整个应用崩溃,提供降级展示。

#### **实现示例**

```vue
<!-- components/ErrorBoundary.vue -->
<template>
  <div v-if="hasError" class="error-boundary">
    <h2>😕 页面加载失败</h2>
    <p>抱歉,该模块暂时无法加载。您可以:</p>
    <button @click="retry">重试</button>
    <button @click="goHome">返回首页</button>
  </div>
  <slot v-else />
</template>

<script setup lang="ts">
import { ref, onErrorCaptured } from 'vue'
import { useRouter } from 'vue-router'

const hasError = ref(false)
const router = useRouter()

onErrorCaptured((error, instance, info) => {
  console.error('Component Error:', error, info)
  hasError.value = true
  
  // 上报错误到 Sentry
  if (window.Sentry) {
    window.Sentry.captureException(error)
  }
  
  return false // 阻止错误继续传播
})

const retry = () => {
  hasError.value = false
  location.reload()
}

const goHome = () => {
  router.push('/')
}
</script>

<style scoped>
.error-boundary {
  padding: 40px;
  text-align: center;
  background: #fff3cd;
  border-radius: 8px;
}
</style>
```

#### **使用方式**

```vue
<!-- App.vue 或路由视图 -->
<template>
  <ErrorBoundary>
    <router-view />
  </ErrorBoundary>
</template>
```

### 2.3 降级策略

#### **接口失败降级流程**

```typescript
// composables/useApiWithFallback.ts
import { ref } from 'vue'

export function useApiWithFallback<T>(
  apiCall: () => Promise<T>,
  fallbackData?: T
) {
  const data = ref<T | null>(null)
  const loading = ref(true)
  const error = ref<Error | null>(null)
  const fromCache = ref(false)

  const fetchData = async () => {
    loading.value = true
    error.value = null
    
    try {
      // 1. 尝试从缓存读取
      const cached = localStorage.getItem('api_cache')
      if (cached) {
        data.value = JSON.parse(cached)
        fromCache.value = true
      }
      
      // 2. 调用真实接口
      const response = await apiCall()
      data.value = response
      fromCache.value = false
      
      // 3. 更新缓存
      localStorage.setItem('api_cache', JSON.stringify(response))
    } catch (err) {
      error.value = err as Error
      
      // 4. 如果缓存存在,使用缓存数据(降级)
      if (!data.value && fallbackData) {
        data.value = fallbackData
        fromCache.value = true
      }
      
      // 5. 上报错误
      console.error('API Error:', err)
    } finally {
      loading.value = false
    }
  }

  return { data, loading, error, fromCache, fetchData }
}
```

### 2.4 Service Worker 离线支持

#### **作用**
在网络断开时,仍能提供基本的页面访问和缓存数据展示。

#### **注册 Service Worker**

```typescript
// main.ts
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('SW registered:', registration.scope)
      })
      .catch(error => {
        console.error('SW registration failed:', error)
      })
  })
}
```

#### **Service Worker 脚本**

```javascript
// public/sw.js
const CACHE_NAME = 'app-v1'
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/assets/main.css',
  '/assets/main.js',
]

// 安装阶段:缓存静态资源
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(STATIC_ASSETS)
    })
  )
})

// 拦截请求:优先网络,失败则返回缓存
self.addEventListener('fetch', event => {
  event.respondWith(
    fetch(event.request)
      .then(response => {
        // 克隆响应并缓存
        const responseClone = response.clone()
        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, responseClone)
        })
        return response
      })
      .catch(() => {
        // 网络失败,返回缓存
        return caches.match(event.request)
      })
  )
})
```

### 2.5 前端监控集成(Sentry)

#### **安装依赖**

```bash
npm install @sentry/vue @sentry/tracing
```

#### **初始化配置**

```typescript
// main.ts
import * as Sentry from '@sentry/vue'
import { BrowserTracing } from '@sentry/tracing'

createApp(App).use(router).mount('#app')

Sentry.init({
  app,
  dsn: 'https://your-dsn@sentry.io/project-id',
  integrations: [
    new BrowserTracing({
      routingInstrumentation: Sentry.vueRouterInstrumentation(router),
      tracePropagationTargets: ['localhost', /^https:\/\/api\.example\.com/],
    }),
  ],
  tracesSampleRate: 0.1, // 采样率 10%
  trackComponents: true,
})
```

---

## 3. 后端层高可用设计

### 3.1 Nginx 负载均衡配置

#### **基础配置**

```nginx
# /etc/nginx/nginx.conf

http {
    # 上游服务器组
    upstream backend_servers {
        # 加权轮询算法
        server 192.168.1.10:3000 weight=3;
        server 192.168.1.11:3000 weight=2;
        server 192.168.1.12:3000 weight=1;
        
        # 健康检查
        keepalive 32;
    }
    
    # HTTPS 配置
    server {
        listen 443 ssl http2;
        server_name api.example.com;
        
        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        
        # 反向代理
        location /api/ {
            proxy_pass http://backend_servers;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            
            # 超时设置
            proxy_connect_timeout 5s;
            proxy_send_timeout 10s;
            proxy_read_timeout 30s;
            
            # 重试机制
            proxy_next_upstream error timeout http_502 http_503;
            proxy_next_upstream_tries 3;
        }
        
        # 健康检查端点
        location /health {
            access_log off;
            return 200 'OK';
            add_header Content-Type text/plain;
        }
    }
}
```

### 3.2 Keepalived VIP 漂移

#### **作用**
当主 Nginx 节点故障时,VIP 自动漂移到备用节点,实现无缝切换。

#### **Keepalived 配置**

```conf
# /etc/keepalived/keepalived.conf

global_defs {
    notification_email {
        admin@example.com
    }
    smtp_server 127.0.0.1
    router_id LVS_DEVEL
}

vrrp_instance VI_1 {
    state MASTER  # 主节点,备节点改为 BACKUP
    interface eth0
    virtual_router_id 51
    priority 100  # 主节点优先级高,备节点设为 90
    advert_int 1
    
    authentication {
        auth_type PASS
        auth_pass 1111
    }
    
    virtual_ipaddress {
        192.168.1.100/24 dev eth0 label eth0:vip
    }
    
    # 健康检查脚本
    track_script {
        check_nginx
    }
}

vrrp_script check_nginx {
    script "/etc/keepalived/check_nginx.sh"
    interval 2
    weight -20
}
```

#### **健康检查脚本**

```bash
#!/bin/bash
# /etc/keepalived/check_nginx.sh

if ! pgrep nginx > /dev/null; then
    systemctl restart nginx
    sleep 2
    if ! pgrep nginx > /dev/null; then
        exit 1
    fi
fi
exit 0
```

### 3.3 PM2 Cluster 模式(Node.js)

#### **启动配置**

```json
// ecosystem.config.json
{
  "apps": [
    {
      "name": "api-server",
      "script": "./dist/server.js",
      "instances": "max",  // 使用所有 CPU 核心
      "exec_mode": "cluster",
      "watch": false,
      "max_memory_restart": "500M",
      "env": {
        "NODE_ENV": "production",
        "PORT": 3000
      },
      "error_file": "./logs/error.log",
      "out_file": "./logs/out.log",
      "merge_logs": true,
      "log_date_format": "YYYY-MM-DD HH:mm:ss"
    }
  ]
}
```

#### **启动命令**

```bash
pm2 start ecosystem.config.json
pm2 save
pm2 startup systemd
```

### 3.4 Kubernetes Pod 管理

#### **Deployment 配置**

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-server
spec:
  replicas: 3  # 最小 3 副本
  selector:
    matchLabels:
      app: api-server
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: api-server
    spec:
      containers:
      - name: api-server
        image: registry.example.com/api-server:v1.2.3
        ports:
        - containerPort: 3000
        
        # 资源限制
        resources:
          requests:
            cpu: 200m
            memory: 256Mi
          limits:
            cpu: 500m
            memory: 512Mi
        
        # 健康检查
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
          timeoutSeconds: 3
          failureThreshold: 3
        
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 3
          timeoutSeconds: 2
          failureThreshold: 3
        
        # 环境变量
        env:
        - name: NODE_ENV
          value: "production"
        - name: DB_HOST
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: host
```

### 3.5 熔断限流实现

#### **Redis 令牌桶限流**

```typescript
// middleware/rateLimiter.ts
import Redis from 'ioredis'

const redis = new Redis(process.env.REDIS_URL)

export async function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const key = `rate_limit:${req.ip}`
  const limit = 100  // 每分钟 100 次
  const window = 60  // 时间窗口 60 秒
  
  const current = await redis.incr(key)
  
  if (current === 1) {
    await redis.expire(key, window)
  }
  
  if (current > limit) {
    res.status(429).json({
      error: 'Too Many Requests',
      retryAfter: await redis.ttl(key)
    })
    return
  }
  
  next()
}
```

#### **断路器模式(Circuit Breaker)**

```typescript
// utils/circuitBreaker.ts

enum CircuitState {
  CLOSED = 'CLOSED',      // 正常状态
  OPEN = 'OPEN',          // 熔断状态
  HALF_OPEN = 'HALF_OPEN' // 半开状态
}

class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED
  private failureCount = 0
  private successCount = 0
  private lastFailureTime = 0
  
  constructor(
    private threshold: number = 5,    // 失败阈值
    private timeout: number = 30000,  // 熔断超时 30s
    private halfOpenMax: number = 3   // 半开状态最大测试次数
  ) {}
  
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = CircuitState.HALF_OPEN
        this.successCount = 0
      } else {
        throw new Error('Circuit breaker is OPEN')
      }
    }
    
    try {
      const result = await fn()
      
      if (this.state === CircuitState.HALF_OPEN) {
        this.successCount++
        if (this.successCount >= this.halfOpenMax) {
          this.state = CircuitState.CLOSED
          this.failureCount = 0
        }
      }
      
      return result
    } catch (error) {
      this.failureCount++
      this.lastFailureTime = Date.now()
      
      if (this.failureCount >= this.threshold) {
        this.state = CircuitState.OPEN
      }
      
      throw error
    }
  }
  
  getState(): CircuitState {
    return this.state
  }
}

// 使用示例
const dbBreaker = new CircuitBreaker()

async function queryDatabase(sql: string) {
  return dbBreaker.execute(() => db.query(sql))
}
```

---

## 4. 数据层高可用设计

### 4.1 MySQL 主从复制

#### **拓扑结构**

```
        ┌─────────────┐
        │  Master     │ ← 写操作
        │ 192.168.1.1 │
        └──────┬──────┘
               │ Binlog 同步
      ┌────────┼────────┐
      ▼        ▼        ▼
┌──────────┐ ┌────────┐ ┌──────────┐
│ Slave 1  │ │ Slave 2│ │ Slave 3  │ ← 读操作
│192.168.2 │ │192.168.3│ │192.168.4 │
└──────────┘ └────────┘ └──────────┘
```

#### **Master 配置**

```ini
# /etc/mysql/my.cnf

[mysqld]
server-id = 1
log-bin = mysql-bin
binlog-format = ROW
binlog-do-db = myapp_db
expire-logs-days = 7
max-binlog-size = 100M

# 并行复制优化
slave-parallel-workers = 4
slave-parallel-type = LOGICAL_CLOCK
```

#### **Slave 配置**

```ini
# /etc/mysql/my.cnf

[mysqld]
server-id = 2  # 每个 Slave 唯一
relay-log = relay-bin
read-only = 1
log-slave-updates = 1
```

#### **主从切换(MHA)**

```yaml
# mha/app.conf
[server default]
manager_workdir=/var/log/mha
manager_log=/var/log/mha/manager.log
ssh_user=root
repl_user=repl
repl_password=password
ping_interval=1

[server1]
hostname=192.168.1.1
candidate_master=1

[server2]
hostname=192.168.2.1
candidate_master=1

[server3]
hostname=192.168.3.1
no_master=1
```

### 4.2 Redis Sentinel 哨兵模式

#### **架构**

```
┌──────────────┐
│  Sentinel 1  │
└──────┬───────┘
       │
┌──────▼───────┐     ┌──────────────┐
│  Sentinel 2  │────▶│  Redis Master│
└──────┬───────┘     │  192.168.1.1 │
       │             └──────┬───────┘
┌──────▼───────┐            │
│  Sentinel 3  │      ┌─────┴──────┐
└──────────────┘      │            │
                 ┌────▼────┐ ┌────▼────┐
                 │ Slave 1 │ │ Slave 2 │
                 └─────────┘ └─────────┘
```

#### **Sentinel 配置**

```conf
# sentinel.conf

port 26379
sentinel monitor mymaster 192.168.1.1 6379 2
sentinel down-after-milliseconds mymaster 5000
sentinel failover-timeout mymaster 60000
sentinel parallel-syncs mymaster 1
```

#### **客户端连接**

```typescript
import Redis from 'ioredis'

const redis = new Redis({
  sentinels: [
    { host: '192.168.1.1', port: 26379 },
    { host: '192.168.1.2', port: 26379 },
    { host: '192.168.1.3', port: 26379 },
  ],
  name: 'mymaster',
  password: 'redis-password',
})
```

### 4.3 消息队列高可用(RabbitMQ)

#### **镜像队列配置**

```bash
# 设置镜像队列策略(所有节点同步)
rabbitmqctl set_policy ha-all ".*" '{"ha-mode":"all"}'
```

#### **死信队列处理**

```typescript
// queue/consumer.ts
import amqp from 'amqplib'

async function setupDeadLetterQueue() {
  const connection = await amqp.connect('amqp://localhost')
  const channel = await connection.createChannel()
  
  // 死信交换机
  await channel.assertExchange('dlx', 'direct', { durable: true })
  
  // 死信队列
  await channel.assertQueue('dead-letter-queue', {
    durable: true,
    arguments: {
      'x-dead-letter-exchange': 'dlx',
    },
  })
  
  // 业务队列(绑定死信交换机)
  await channel.assertQueue('task-queue', {
    durable: true,
    arguments: {
      'x-message-ttl': 60000,  // 消息 TTL 60s
      'x-dead-letter-exchange': 'dlx',
    },
  })
  
  // 消费死信队列(人工处理或重试)
  channel.consume('dead-letter-queue', msg => {
    console.error('Dead Letter:', msg.content.toString())
    // 发送告警或记录日志
  })
}
```

---

## 5. 架构决策记录(ADR)

### ADR-001: 选择 MySQL 而非 PostgreSQL

**背景**: 需要选择关系型数据库  
**决策**: 选择 MySQL 8.0  
**理由**:
- ✅ 团队熟悉度高,学习成本低
- ✅ 主从复制配置简单,生态工具成熟
- ✅ 云服务商支持完善(AWS RDS、阿里云 RDS)
- ❌ 复杂查询性能略逊于 PostgreSQL

### ADR-002: 选择 Redis 而非 Memcached

**背景**: 需要缓存解决方案  
**决策**: 选择 Redis 7.0  
**理由**:
- ✅ 支持多种数据结构(String、Hash、List、Set、ZSet)
- ✅ 持久化支持(RDB + AOF)
- ✅ Sentinel/Cluster 高可用方案成熟
- ❌ 内存占用略高于 Memcached

### ADR-003: 选择 Kubernetes 而非 Docker Swarm

**背景**: 需要容器编排平台  
**决策**: 选择 Kubernetes 1.28+  
**理由**:
- ✅ 行业标准,社区活跃
- ✅ 生态丰富(Helm、Istio、Prometheus)
- ✅ 多云兼容性好
- ❌ 学习曲线陡峭,运维复杂度高

---

## 6. 下一步

✅ **已完成**: 系统架构设计(前端/后端/数据层)  
➡️ **下一步**: 阅读 [03-infrastructure-ha.md](./03-infrastructure-ha.md) 学习基础设施高可用方案  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
