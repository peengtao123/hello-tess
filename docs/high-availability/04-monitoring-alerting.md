# 高可用方案 - 监控与告警体系

## 📖 文档说明

本文档详细介绍全链路监控体系设计,包括 APM 应用监控、日志聚合、指标监控、业务监控及分级告警策略。

**前置阅读**: [03-infrastructure-ha.md](./03-infrastructure-ha.md)  
**后续阅读**: [05-disaster-recovery.md](./05-disaster-recovery.md)

---

## 1. 监控体系全景图

### 1.1 监控金字塔

```
         ┌─────────────────┐
         │   业务监控       │ ← 订单量、支付成功率、用户活跃度
         ├─────────────────┤
         │   应用监控(APM)  │ ← 调用链、JVM/Node.js 指标
         ├─────────────────┤
         │   基础设施监控    │ ← CPU、Memory、Disk、Network
         ├─────────────────┤
         │   日志聚合       │ ← ELK / Loki
         └─────────────────┘
```

### 1.2 可观测性三大支柱

| 支柱 | 工具 | 作用 | 关键问题 |
|-----|------|------|---------|
| **Metrics(指标)** | Prometheus + Grafana | 量化系统状态 | "系统现在怎么样?" |
| **Logs(日志)** | ELK Stack / Loki | 记录事件详情 | "发生了什么?" |
| **Traces(追踪)** | SkyWalking / Jaeger | 调用链可视化 | "请求经过了哪些服务?" |

---

## 2. 应用监控(APM)

### 2.1 SkyWalking 部署

#### **架构**

```
┌──────────────┐     gRPC     ┌──────────────┐
│  Agent       │ ───────────▶ │  OAP Server  │
│ (Java/Node)  │              │  (Collector) │
└──────────────┘              └──────┬───────┘
                                     │
                              ┌──────▼───────┐
                              │  Elasticsearch│
                              │  (Storage)    │
                              └──────┬───────┘
                                     │
                              ┌──────▼───────┐
                              │  UI Dashboard │
                              └──────────────┘
```

#### **Docker Compose 部署**

```yaml
# docker-compose.skywalking.yml
version: '3.8'

services:
  elasticsearch:
    image: elasticsearch:8.11.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
    volumes:
      - es-data:/usr/share/elasticsearch/data
    ports:
      - "9200:9200"

  oap:
    image: apache/skywalking-oap-server:9.7.0
    environment:
      SW_STORAGE: elasticsearch
      SW_STORAGE_ES_CLUSTER_NODES: elasticsearch:9200
    ports:
      - "11800:11800"  # gRPC
      - "12800:12800"  # HTTP
    depends_on:
      - elasticsearch

  ui:
    image: apache/skywalking-ui:9.7.0
    environment:
      SW_OAP_ADDRESS: http://oap:12800
    ports:
      - "8080:8080"
    depends_on:
      - oap

volumes:
  es-data:
```

#### **Java Agent 接入**

```bash
# 下载 Agent
wget https://archive.apache.org/dist/skywalking/9.7.0/apache-skywalking-apm-9.7.0.tar.gz
tar -xzf apache-skywalking-apm-9.7.0.tar.gz

# 启动应用时附加 Agent
java -javaagent:/path/to/skywalking-agent.jar \
     -Dskywalking.agent.service_name=my-service \
     -Dskywalking.collector.backend_service=oap-server:11800 \
     -jar my-app.jar
```

#### **Node.js Agent 接入**

```bash
npm install skywalking-backend-js
```

```typescript
// app.ts
import agent from 'skywalking-backend-js'

agent.start({
  serviceName: 'api-server',
  collectorAddress: 'oap-server:11800',
})

// Express 中间件
import expressMiddleware from 'skywalking-backend-js/lib/plugins/express-plugin'
app.use(expressMiddleware())
```

### 2.2 关键监控指标

#### **JVM 指标**

```yaml
jvm_memory_used_bytes{area="heap"}
jvm_memory_used_bytes{area="nonheap"}
jvm_gc_collection_seconds_count
jvm_threads_live_threads
jvm_classes_loaded_classes
```

#### **Node.js 指标**

```yaml
nodejs_eventloop_lag_seconds
nodejs_active_handles_total
nodejs_heap_size_total_bytes
nodejs_heap_space_size_used_bytes
process_cpu_user_seconds_total
```

#### **HTTP 接口指标**

```yaml
http_server_requests_seconds_count{method="GET", uri="/api/users", status="200"}
http_server_requests_seconds_sum
http_server_requests_seconds_max
```

---

## 3. 日志聚合方案

### 3.1 ELK Stack vs Loki 对比

| 特性 | ELK Stack | Loki |
|-----|-----------|------|
| **存储引擎** | Elasticsearch | 对象存储(S3/GCS) |
| **索引方式** | 全文索引 | 标签索引 |
| **资源消耗** | 高(CPU/Memory) | 低 |
| **查询能力** | 强大(KQL) | 简化(LogQL) |
| **适用场景** | 复杂日志分析 | Kubernetes 日志聚合 |
| **学习曲线** | 陡峭 | 平缓 |

**推荐**: 
- 小型项目 → **Loki**(轻量级)
- 大型项目 → **ELK**(功能全面)

### 3.2 ELK Stack 部署

#### **架构**

```
┌──────────┐     Beats      ┌──────────┐
│ App Pods │ ─────────────▶ │ Logstash │
└──────────┘                │(Filter)  │
                            └────┬─────┘
                                 │
                            ┌────▼─────┐
                            │Elastic   │
                            │search    │
                            └────┬─────┘
                                 │
                            ┌────▼─────┐
                            │ Kibana   │
                            │(Dashboard)│
                            └──────────┘
```

#### **Filebeat 配置**

```yaml
# filebeat.yml
filebeat.inputs:
- type: container
  paths:
    - /var/log/containers/*.log
  processors:
    - add_kubernetes_metadata:
        host: ${NODE_NAME}
        matchers:
        - logs_path:
            logs_path: "/var/log/containers/"

output.elasticsearch:
  hosts: ["elasticsearch:9200"]
  indices:
    - index: "logs-%{[kubernetes.namespace]}-%{+yyyy.MM.dd}"

setup.kibana:
  host: "kibana:5601"
```

#### **Logstash 过滤配置**

```conf
# logstash.conf
input {
  beats {
    port => 5044
  }
}

filter {
  # 解析 JSON 日志
  json {
    source => "message"
  }
  
  # 添加时间戳
  date {
    match => ["timestamp", "ISO8601"]
  }
  
  # 删除不必要字段
  mutate {
    remove_field => ["host", "agent", "ecs"]
  }
  
  # 错误日志标记
  if [level] == "error" or [level] == "fatal" {
    mutate {
      add_tag => ["error"]
    }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "logs-%{+YYYY.MM.dd}"
  }
}
```

### 3.3 结构化日志规范

#### **JSON 日志格式**

```json
{
  "timestamp": "2026-05-13T15:30:00.000Z",
  "level": "ERROR",
  "service": "api-server",
  "trace_id": "abc123def456",
  "span_id": "xyz789",
  "message": "Database query failed",
  "error": {
    "type": "ConnectionTimeoutError",
    "message": "Connection timed out after 5000ms",
    "stack_trace": "Error: Connection timed out...\n    at ..."
  },
  "context": {
    "user_id": "user_123",
    "request_id": "req_456",
    "sql": "SELECT * FROM users WHERE id = ?",
    "duration_ms": 5000
  }
}
```

#### **Node.js 日志实现(Winston)**

```typescript
// utils/logger.ts
import winston from 'winston'
import 'winston-daily-rotate-file'

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'api-server',
  },
  transports: [
    // 控制台输出
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    
    // 文件轮转
    new winston.transports.DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      level: 'error',
      maxFiles: '30d',  // 保留 30 天
      maxSize: '20m',   // 单文件最大 20MB
    }),
    
    new winston.transports.DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      maxFiles: '30d',
      maxSize: '20m',
    }),
  ],
})

// Express 中间件: 自动注入 trace_id
import { v4 as uuidv4 } from 'uuid'

app.use((req, res, next) => {
  const traceId = req.headers['x-trace-id'] || uuidv4()
  res.setHeader('x-trace-id', traceId)
  
  // 将 trace_id 添加到所有日志
  req.logger = logger.child({ trace_id: traceId })
  next()
})

// 使用示例
req.logger.info('User logged in', { user_id: '123' })
req.logger.error('Payment failed', { order_id: '456', error: err })
```

---

## 4. 指标监控(Prometheus + Grafana)

### 4.1 Prometheus 部署

#### **Helm 安装**

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm install prometheus prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace
```

#### **自定义配置**

```yaml
# values.yaml
prometheus:
  prometheusSpec:
    retention: 30d  # 数据保留 30 天
    storageSpec:
      volumeClaimTemplate:
        spec:
          accessModes: ["ReadWriteOnce"]
          resources:
            requests:
              storage: 100Gi
    
    # 采集间隔
    scrapeInterval: 15s
    evaluationInterval: 15s
    
    # 额外 scrape 配置
    additionalScrapeConfigs:
      - job_name: 'api-server'
        kubernetes_sd_configs:
          - role: pod
        relabel_configs:
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
            action: keep
            regex: true
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
            action: replace
            target_label: __metrics_path__
            regex: (.+)
          - source_labels: [__address__, __meta_kubernetes_pod_annotation_prometheus_io_port]
            action: replace
            regex: ([^:]+)(?::\d+)?;(\d+)
            replacement: $1:$2
            target_label: __address__

grafana:
  adminPassword: "admin123"  # 生产环境使用 Secret
  
  # 预配置 Dashboard
  dashboardProviders:
    dashboardproviders.yaml:
      apiVersion: 1
      providers:
        - name: 'default'
          orgId: 1
          folder: ''
          type: file
          disableDeletion: false
          editable: true
          options:
            path: /var/lib/grafana/dashboards
  
  dashboards:
    default:
      node-exporter:
        gnetId: 1860
        revision: 30
        datasource: Prometheus
      kubernetes-cluster:
        gnetId: 6417
        revision: 1
        datasource: Prometheus
```

### 4.2 关键监控指标

#### **系统指标**

```yaml
# CPU 使用率
100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)

# 内存使用率
(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100

# 磁盘使用率
(1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100

# 网络流量
rate(node_network_receive_bytes_total[5m])
rate(node_network_transmit_bytes_total[5m])
```

#### **应用指标**

```yaml
# QPS(每秒请求数)
rate(http_server_requests_seconds_count[5m])

# 平均响应时间
rate(http_server_requests_seconds_sum[5m]) / rate(http_server_requests_seconds_count[5m])

# P95 响应时间
histogram_quantile(0.95, rate(http_server_requests_seconds_bucket[5m]))

# 错误率
sum(rate(http_server_requests_seconds_count{status=~"5.."}[5m])) 
/ 
sum(rate(http_server_requests_seconds_count[5m])) * 100

# 数据库连接池
mysql_global_status_threads_connected
redis_connected_clients
```

#### **K8s 指标**

```yaml
# Pod 重启次数
increase(kube_pod_container_status_restarts_total[1h])

# Deployment 可用副本数
kube_deployment_status_replicas_available

# HPA 当前副本数
kube_horizontalpodautoscaler_status_current_replicas

# 节点状态
kube_node_status_condition{condition="Ready", status="true"}
```

### 4.3 Grafana Dashboard 示例

#### **应用监控 Dashboard(JSON)**

```json
{
  "dashboard": {
    "title": "API Server Monitoring",
    "panels": [
      {
        "title": "QPS",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(http_server_requests_seconds_count[5m])",
            "legendFormat": "{{method}} {{uri}}"
          }
        ]
      },
      {
        "title": "P95 Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_server_requests_seconds_bucket[5m]))",
            "legendFormat": "{{uri}}"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "singlestat",
        "targets": [
          {
            "expr": "sum(rate(http_server_requests_seconds_count{status=~\"5..\"}[5m])) / sum(rate(http_server_requests_seconds_count[5m])) * 100"
          }
        ],
        "thresholds": "1,5"
      }
    ]
  }
}
```

---

## 5. 业务监控

### 5.1 核心业务指标

```yaml
电商业务:
  - 订单量: rate(orders_created_total[5m])
  - 支付成功率: successful_payments / total_payments * 100
  - GMV(成交总额): sum(order_amount) where status='paid'
  - 库存预警: stock_quantity < threshold

SaaS 业务:
  - DAU(日活): count(distinct user_id) where last_login > now() - 24h
  - MAU(月活): count(distinct user_id) where last_login > now() - 30d
  - 订阅转化率: paid_users / trial_users * 100
  - Churn Rate(流失率): cancelled_subscriptions / total_subscriptions

内容平台:
  - PV(Page View): page_views_total
  - UV(Unique Visitor): unique_visitors_total
  - 平均停留时长: avg(session_duration)
  - 内容发布量: articles_published_total
```

### 5.2 业务监控实现

```typescript
// middleware/businessMetrics.ts
import client from 'prom-client'

// 注册自定义指标
const ordersCreated = new client.Counter({
  name: 'orders_created_total',
  help: 'Total number of orders created',
  labelNames: ['status'],
})

const paymentAmount = new client.Histogram({
  name: 'payment_amount_usd',
  help: 'Payment amount distribution',
  buckets: [10, 50, 100, 500, 1000, 5000],
})

// Express 中间件
app.post('/api/orders', async (req, res) => {
  try {
    const order = await createOrder(req.body)
    
    // 记录业务指标
    ordersCreated.inc({ status: order.status })
    if (order.status === 'paid') {
      paymentAmount.observe(order.amount)
    }
    
    res.json(order)
  } catch (error) {
    ordersCreated.inc({ status: 'failed' })
    throw error
  }
})
```

---

## 6. 告警策略

### 6.1 分级告警定义

#### **P0 - 紧急(Critical)**

**触发条件**:
- 服务完全不可用 > 1 分钟
- 数据库主库宕机
- 核心接口错误率 > 50%
- 数据丢失或损坏

**通知渠道**: 
- 📞 电话通知(值班人员)
- 💬 短信通知
- 🔔 钉钉/企微 @所有人

**响应要求**: 
- 5 分钟内响应
- 30 分钟内恢复

**示例规则**:

```yaml
# prometheus/alerts.yml
groups:
  - name: critical_alerts
    rules:
      - alert: ServiceDown
        expr: up == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Service {{ $labels.instance }} is down"
          description: "Service has been down for more than 1 minute"
      
      - alert: HighErrorRate
        expr: sum(rate(http_server_requests_seconds_count{status=~"5.."}[5m])) / sum(rate(http_server_requests_seconds_count[5m])) * 100 > 50
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }}%"
```

#### **P1 - 重要(Warning)**

**触发条件**:
- 错误率 > 5%
- P95 响应时间 > 2s
- CPU/Memory 使用率 > 85%
- 磁盘使用率 > 90%

**通知渠道**:
- 💬 钉钉/企微群组
- 📧 邮件通知

**响应要求**:
- 30 分钟内响应
- 2 小时内解决

**示例规则**:

```yaml
groups:
  - name: warning_alerts
    rules:
      - alert: HighErrorRate
        expr: sum(rate(http_server_requests_seconds_count{status=~"5.."}[5m])) / sum(rate(http_server_requests_seconds_count[5m])) * 100 > 5
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Error rate above 5%"
      
      - alert: HighLatency
        expr: histogram_quantile(0.95, rate(http_server_requests_seconds_bucket[5m])) > 2
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "P95 latency above 2s"
      
      - alert: HighCPUUsage
        expr: 100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 85
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "CPU usage above 85%"
```

#### **P2 - 警告(Info)**

**触发条件**:
- P95 响应时间 > 1s
- CPU/Memory 使用率 > 70%
- Pod 重启次数 > 3 次/小时

**通知渠道**:
- 📧 邮件通知
- 📊 工单系统

**响应要求**:
- 4 小时内响应
- 24 小时内解决

#### **P3 - 提示(Debug)**

**触发条件**:
- 磁盘使用率 > 80%
- 日志量异常增长
- 非核心接口慢查询

**通知渠道**:
- 📊 Dashboard 展示
- 周报汇总

**响应要求**:
- 定期回顾优化

### 6.2 Alertmanager 配置

```yaml
# alertmanager.yml
global:
  resolve_timeout: 5m

route:
  group_by: ['alertname', 'severity']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'default-receiver'
  
  routes:
    - match:
        severity: critical
      receiver: 'critical-receiver'
      repeat_interval: 10m
    
    - match:
        severity: warning
      receiver: 'warning-receiver'
      repeat_interval: 1h

receivers:
  - name: 'default-receiver'
    email_configs:
      - to: 'team@example.com'
        send_resolved: true
  
  - name: 'critical-receiver'
    webhook_configs:
      - url: 'http://dingtalk-webhook/send'
        send_resolved: true
    phone_calls:
      - to: '+86-138xxxxxxx'
  
  - name: 'warning-receiver'
    dingtalk_configs:
      - webhook_url: 'https://oapi.dingtalk.com/robot/send?access_token=xxx'
        message:
          title: '告警通知'
          text: '{{ range .Alerts }}{{ .Annotations.summary }}\n{{ end }}'

inhibit_rules:
  - source_match:
      severity: 'critical'
    target_match:
      severity: 'warning'
    equal: ['alertname', 'instance']
```

### 6.3 告警收敛策略

#### **避免告警风暴**

```yaml
# 1. 分组聚合
group_by: ['alertname', 'cluster', 'service']
group_wait: 30s      # 等待 30s 收集同类告警
group_interval: 5m   # 每组间隔 5m

# 2. 抑制规则(Inhibition)
# 如果主机宕机,抑制该主机上所有服务的告警
inhibit_rules:
  - source_match:
      alertname: NodeDown
    target_match:
      severity: warning
    equal: ['instance']

# 3. 静默期(Silence)
# 维护期间临时静默告警
silences:
  - matchers:
      - alertname=~".*"
      - instance="node-1"
    startsAt: 2026-05-13T10:00:00Z
    endsAt: 2026-05-13T12:00:00Z
    createdBy: "admin"
    comment: "Scheduled maintenance"
```

---

## 7. 监控最佳实践

### ✅ Do's

1. **设置合理的告警阈值**: 基于历史数据基线,避免误报
2. **告警必须可操作**: 每条告警应有明确的处理步骤
3. **定期审查告警规则**: 删除无效告警,优化阈值
4. **建立 On-Call 轮值制度**: 确保 7×24 小时响应
5. **告警关联根因分析**: 避免重复告警
6. **监控数据长期存储**: 至少保留 30 天用于趋势分析
7. **Dashboard 分层设计**: 概览 → 应用 → 基础设施

### ❌ Don'ts

1. **不要设置过多告警**: 导致告警疲劳,忽略真正重要的
2. **不要忽略告警**: 每次告警都应记录和处理
3. **不要硬编码阈值**: 应基于动态基线(auto-baseline)
4. **不要只监控不行动**: 监控的目的是发现问题并解决
5. **不要忘记测试告警**: 定期演练确保告警渠道畅通

---

## 8. 下一步

✅ **已完成**: 监控与告警体系设计  
➡️ **下一步**: 阅读 [05-disaster-recovery.md](./05-disaster-recovery.md) 学习灾难恢复方案  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
