# 高可用方案 - 自动化运维

## 📖 文档说明

本文档详细介绍 CI/CD 流水线、混沌工程、配置管理等自动化运维实践,提升系统稳定性和交付效率。

**前置阅读**: [05-disaster-recovery.md](./05-disaster-recovery.md)  
**后续阅读**: [07-security-ha.md](./07-security-ha.md)

---

## 1. CI/CD 流水线设计

### 1.1 流水线架构

```mermaid
graph LR
    A[Code Commit] --> B[CI Pipeline]
    B --> C[Build & Test]
    C --> D[Security Scan]
    D --> E[Docker Build]
    E --> F[Push to Registry]
    F --> G[CD Pipeline]
    G --> H{Deploy Strategy}
    H -->|Blue-Green| I[Switch Traffic]
    H -->|Canary| J[Gradual Rollout]
    H -->|Rolling| K[Batch Update]
    I --> L[Health Check]
    J --> L
    K --> L
    L -->|Pass| M[Complete]
    L -->|Fail| N[Auto Rollback]
```

### 1.2 GitLab CI 配置示例

```yaml
# .gitlab-ci.yml

stages:
  - lint
  - test
  - build
  - security
  - deploy
  - verify

variables:
  DOCKER_REGISTRY: registry.example.com
  IMAGE_NAME: api-server
  K8S_NAMESPACE: production

# 代码检查
lint:
  stage: lint
  image: node:20-alpine
  script:
    - npm ci
    - npm run lint
    - npm run type-check
  rules:
    - if: $CI_COMMIT_BRANCH == "main"
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"

# 单元测试
unit-test:
  stage: test
  image: node:20-alpine
  script:
    - npm ci
    - npm run test:unit -- --coverage
  coverage: '/All files[^|]*\|[^|]*\s+([\d\.]+)/'
  artifacts:
    reports:
      coverage_report:
        coverage_format: cobertura
        path: coverage/cobertura-coverage.xml
  rules:
    - if: $CI_COMMIT_BRANCH == "main"

# 集成测试
integration-test:
  stage: test
  image: docker:latest
  services:
    - name: mysql:8.0
      alias: mysql
    - name: redis:7.0
      alias: redis
  variables:
    MYSQL_ROOT_PASSWORD: test
    REDIS_URL: redis://redis:6379
  script:
    - docker-compose -f docker-compose.test.yml up -d
    - npm ci
    - npm run test:integration
  rules:
    - if: $CI_COMMIT_BRANCH == "main"

# 安全扫描
security-scan:
  stage: security
  image: aquasec/trivy:latest
  script:
    # 依赖漏洞扫描
    - trivy fs --severity HIGH,CRITICAL --format table .
    # 镜像漏洞扫描(在 build 后执行)
  allow_failure: true
  rules:
    - if: $CI_COMMIT_BRANCH == "main"

# Docker 构建
build-image:
  stage: build
  image: docker:latest
  services:
    - docker:dind
  script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $DOCKER_REGISTRY
    - docker build -t $DOCKER_REGISTRY/$IMAGE_NAME:$CI_COMMIT_SHA .
    - docker tag $DOCKER_REGISTRY/$IMAGE_NAME:$CI_COMMIT_SHA $DOCKER_REGISTRY/$IMAGE_NAME:latest
    - docker push $DOCKER_REGISTRY/$IMAGE_NAME:$CI_COMMIT_SHA
    - docker push $DOCKER_REGISTRY/$IMAGE_NAME:latest
  rules:
    - if: $CI_COMMIT_BRANCH == "main"

# 部署到生产环境(蓝绿部署)
deploy-blue-green:
  stage: deploy
  image: bitnami/kubectl:latest
  script:
    - kubectl config use-context production
    
    # 部署新版本(绿色环境)
    - kubectl set image deployment/api-server-green api-server=$DOCKER_REGISTRY/$IMAGE_NAME:$CI_COMMIT_SHA -n $K8S_NAMESPACE
    
    # 等待滚动更新完成
    - kubectl rollout status deployment/api-server-green -n $K8S_NAMESPACE --timeout=300s
    
    # 健康检查
    - sleep 30
    - curl -f https://api-green.example.com/health || exit 1
    
    # 切换流量(修改 Service selector)
    - kubectl patch service api-service -n $K8S_NAMESPACE -p '{"spec":{"selector":{"version":"green"}}}'
    
    # 观察 5 分钟
    - sleep 300
    
    # 验证无错误后清理旧版本
    - kubectl set image deployment/api-server-blue api-server=$DOCKER_REGISTRY/$IMAGE_NAME:$CI_COMMIT_SHA -n $K8S_NAMESPACE
  environment:
    name: production
    url: https://api.example.com
  when: manual  # 手动触发部署
  rules:
    - if: $CI_COMMIT_BRANCH == "main"

# 自动回滚
rollback:
  stage: deploy
  image: bitnami/kubectl:latest
  script:
    - kubectl config use-context production
    - kubectl rollout undo deployment/api-server -n $K8S_NAMESPACE
    - kubectl rollout status deployment/api-server -n $K8S_NAMESPACE
  when: on_failure
  rules:
    - if: $CI_COMMIT_BRANCH == "main"

# 部署后验证
post-deploy-verify:
  stage: verify
  image: curlimages/curl:latest
  script:
    # 健康检查
    - curl -f https://api.example.com/health
    
    # 核心接口冒烟测试
    - curl -f https://api.example.com/api/users | jq '.status' | grep -q 'success'
    - curl -f https://api.example.com/api/products | jq '.status' | grep -q 'success'
    
    # 性能检查(P95 < 500ms)
    - |
      RESPONSE_TIME=$(curl -o /dev/null -s -w '%{time_total}' https://api.example.com/api/health)
      if (( $(echo "$RESPONSE_TIME > 0.5" | bc -l) )); then
        echo "❌ Response time too slow: ${RESPONSE_TIME}s"
        exit 1
      fi
  rules:
    - if: $CI_COMMIT_BRANCH == "main"
```

### 1.3 部署策略对比

#### **策略 A: 蓝绿部署(Blue-Green)**

**优点**:
- ✅ 零停机时间
- ✅ 快速回滚(秒级切换)
- ✅ 完整环境隔离测试

**缺点**:
- ❌ 资源消耗翻倍
- ❌ 数据库迁移需兼容两个版本

**适用场景**: 核心业务,要求零中断

**实现流程**:
```
1. 当前流量 → Blue (v1.2.2)
2. 部署 Green (v1.2.3)
3. 健康检查 Green
4. 切换流量 → Green
5. 观察 5-10 分钟
6. 更新 Blue 为 v1.2.3(待命)
```

#### **策略 B: 金丝雀发布(Canary)**

**优点**:
- ✅ 风险可控(小流量试错)
- ✅ 真实用户反馈
- ✅ 资源消耗低

**缺点**:
- ❌ 部署时间长(逐步放量)
- ❌ 需要精细的监控指标

**适用场景**: 新功能上线,需要验证稳定性

**实现流程**:
```yaml
# Istio VirtualService 金丝雀配置
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: api-canary
spec:
  hosts:
  - api.example.com
  
  http:
  # 第一阶段: 5% 流量
  - match:
    - headers:
        x-canary:
          exact: "true"
    route:
    - destination:
        host: api-service
        subset: v1.2.3
      weight: 100
  
  # 第二阶段: 5% 流量(随机)
  - route:
    - destination:
        host: api-service
        subset: v1.2.2
      weight: 95
    - destination:
        host: api-service
        subset: v1.2.3
      weight: 5
    
  # 第三阶段: 20% 流量(监控无异常后)
  # 第四阶段: 50% 流量
  # 第五阶段: 100% 流量
```

**自动化放量脚本**:

```bash
#!/bin/bash
# canary-release.sh

STAGES=(5 20 50 100)
MONITOR_INTERVAL=300  # 5 分钟

for percentage in "${STAGES[@]}"; do
  echo "Setting canary to ${percentage}%"
  
  # 更新 VirtualService
  kubectl patch virtualservice api-canary -p "{
    \"spec\": {
      \"http\": [{
        \"route\": [
          {\"destination\": {\"subset\": \"v1.2.2\"}, \"weight\": $((100 - percentage))},
          {\"destination\": {\"subset\": \"v1.2.3\"}, \"weight\": $percentage}
        ]
      }]
    }
  }"
  
  # 监控关键指标
  echo "Monitoring for ${MONITOR_INTERVAL}s..."
  sleep $MONITOR_INTERVAL
  
  # 检查错误率
  ERROR_RATE=$(curl -s https://prometheus.example.com/api/query?query=error_rate | jq '.data.result[0].value[1]')
  
  if (( $(echo "$ERROR_RATE > 5" | bc -l) )); then
    echo "❌ Error rate too high: ${ERROR_RATE}%"
    echo "Rolling back..."
    rollback_canary
    exit 1
  fi
  
  echo "✅ Stage passed, proceeding to next stage"
done

echo "🎉 Canary release completed!"
```

#### **策略 C: 滚动更新(Rolling Update)**

**优点**:
- ✅ 资源消耗最低
- ✅ Kubernetes 原生支持
- ✅ 配置简单

**缺点**:
- ❌ 部署期间存在版本混合
- ❌ 回滚速度较慢

**适用场景**: 非核心业务,常规迭代

**Kubernetes 配置**:

```yaml
spec:
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1        # 最多额外 1 个 Pod
      maxUnavailable: 0  # 最少保持所有 Pod 可用
  
  # 更新过程:
  # 初始: 3/3 Pods (v1.2.2)
  # Step 1: 创建 1 个 v1.2.3 → 4/3 Pods
  # Step 2: 删除 1 个 v1.2.2 → 3/3 Pods (2 old + 1 new)
  # Step 3: 重复直到全部更新
```

### 1.4 回滚机制

#### **自动回滚触发条件**

```yaml
# Prometheus 告警规则触发回滚
groups:
  - name: auto-rollback
    rules:
      - alert: HighErrorRateAfterDeploy
        expr: |
          sum(rate(http_server_requests_seconds_count{status=~"5..", version="new"}[5m])) 
          / 
          sum(rate(http_server_requests_seconds_count{version="new"}[5m])) * 100 > 10
        for: 2m
        labels:
          severity: critical
          action: rollback
        annotations:
          summary: "High error rate after deployment"
      
      - alert: HighLatencyAfterDeploy
        expr: |
          histogram_quantile(0.95, rate(http_server_requests_seconds_bucket{version="new"}[5m])) > 2
        for: 5m
        labels:
          severity: warning
          action: rollback
        annotations:
          summary: "High latency after deployment"
```

#### **一键回滚脚本**

```bash
#!/bin/bash
# rollback.sh

NAMESPACE=${1:-production}
DEPLOYMENT=${2:-api-server}

echo "🔄 Rolling back $DEPLOYMENT in $NAMESPACE..."

# 获取上一版本
PREVIOUS_REVISION=$(kubectl rollout history deployment/$DEPLOYMENT -n $NAMESPACE | tail -2 | head -1 | awk '{print $1}')

if [ -z "$PREVIOUS_REVISION" ]; then
  echo "❌ No previous revision found"
  exit 1
fi

echo "Rolling back to revision $PREVIOUS_REVISION"

# 执行回滚
kubectl rollout undo deployment/$DEPLOYMENT -n $NAMESPACE --to-revision=$PREVIOUS_REVISION

# 等待回滚完成
kubectl rollout status deployment/$DEPLOYMENT -n $NAMESPACE --timeout=300s

if [ $? -eq 0 ]; then
  echo "✅ Rollback successful"
  
  # 发送通知
  curl -X POST https://dingtalk-webhook/send \
    -H 'Content-Type: application/json' \
    -d "{
      \"msgtype\": \"text\",
      \"text\": {
        \"content\": \"✅ 自动回滚成功\\n应用: $DEPLOYMENT\\n版本: r$PREVIOUS_REVISION\\n时间: $(date)\"
      }
    }"
else
  echo "❌ Rollback failed"
  exit 1
fi
```

---

## 2. 混沌工程(Chaos Engineering)

### 2.1 为什么需要混沌工程?

**传统测试的局限**:
- ❌ 只能发现已知问题
- ❌ 测试环境与生产环境差异大
- ❌ 无法模拟真实故障场景

**混沌工程的价值**:
- ✅ 主动发现系统弱点
- ✅ 验证容错机制有效性
- ✅ 提升团队应急响应能力
- ✅ 建立系统韧性信心

### 2.2 Chaos Mesh 部署

#### **安装**

```bash
# Helm 安装
helm repo add chaos-mesh https://charts.chaos-mesh.org
helm install chaos-mesh chaos-mesh/chaos-mesh \
  --namespace chaos-testing \
  --create-namespace
```

#### **故障注入实验**

**实验 1: Pod 杀死(Pod Kill)**

```yaml
# pod-kill.yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: PodChaos
metadata:
  name: pod-kill-experiment
  namespace: production
spec:
  action: pod-kill
  mode: one  # 每次杀死 1 个 Pod
  selector:
    labelSelectors:
      app: api-server
  schedule: "@every 5m"  # 每 5 分钟执行一次
  duration: "30m"  # 持续 30 分钟
```

**预期行为**:
- Kubernetes 自动重启 Pod
- 服务不中断(Service 自动摘除故障 Pod)
- 监控显示短暂错误率上升(< 1%)

**实验 2: 网络延迟(Network Delay)**

```yaml
# network-delay.yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: NetworkChaos
metadata:
  name: network-delay-experiment
  namespace: production
spec:
  action: delay
  mode: all
  selector:
    labelSelectors:
      app: api-server
  delay:
    latency: "500ms"  # 增加 500ms 延迟
    jitter: "100ms"   # 抖动 ±100ms
  duration: "10m"
```

**预期行为**:
- P95 响应时间增加 ~500ms
- 超时重试机制生效
- 熔断器可能触发

**实验 3: CPU 压力(CPU Stress)**

```yaml
# cpu-stress.yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: StressChaos
metadata:
  name: cpu-stress-experiment
  namespace: production
spec:
  mode: one
  selector:
    labelSelectors:
      app: api-server
  stressors:
    cpu:
      workers: 2  # 2 个 CPU 工作线程
      load: 80    # 80% CPU 负载
  duration: "5m"
```

**预期行为**:
- HPA 触发扩容
- 请求排队或降级
- 监控系统告警

**实验 4: IO 故障(IO Chaos)**

```yaml
# io-error.yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: IOChaos
metadata:
  name: io-error-experiment
  namespace: production
spec:
  action: fault
  mode: all
  selector:
    labelSelectors:
      app: api-server
  volumePath: /var/log
  path: "/var/log/*.log"
  percent: 50  # 50% IO 请求失败
  duration: "3m"
```

**预期行为**:
- 日志写入失败
- 应用降级(跳过非关键日志)
- 错误捕获机制生效

### 2.3 实验管理

#### **实验工作流**

```mermaid
graph TD
    A[设计实验] --> B[评审实验方案]
    B --> C[小范围测试]
    C --> D[生产环境执行]
    D --> E[监控指标]
    E --> F{是否异常?}
    F -->|是| G[立即停止实验]
    F -->|否| H[继续观察]
    G --> I[根因分析]
    H --> J[实验完成]
    I --> K[改进系统]
    J --> K
    K --> L[编写实验报告]
```

#### **爆炸半径控制**

```yaml
# 逐步扩大实验范围

Phase 1: 单 Pod 测试
  mode: one
  selector:
    labelSelectors:
      app: api-server
      version: test

Phase 2: 部分 Pod 测试
  mode: fixed
  value: "2"  # 只影响 2 个 Pod

Phase 3: 全量测试
  mode: all
  selector:
    labelSelectors:
      app: api-server
```

### 2.4 实验报告模板

```markdown
# 混沌工程实验报告

## 实验信息
- 实验名称: Pod Kill 测试
- 执行时间: 2026-05-13 14:00-14:30
- 执行人: 张三
- 影响范围: api-server (3 Pods)

## 实验目标
验证 Kubernetes 自动重启机制和 Service 流量切换

## 实验过程
1. 14:00 - 启动 Pod Kill 实验
2. 14:05 - 第一个 Pod 被杀死
3. 14:05:10 - Kubernetes 检测到 Pod 异常
4. 14:05:30 - 新 Pod 启动
5. 14:06:00 - 新 Pod 通过健康检查
6. 14:06:30 - Service 恢复全部流量

## 监控数据
- 错误率峰值: 0.5%(持续 30s)
- P95 延迟峰值: 800ms(正常 200ms)
- Pod 重启次数: 6 次

## 发现的问题
1. ⚠️ 新 Pod 启动时间较长(30s),建议优化启动脚本
2. ✅ Service 流量切换正常
3. ✅ 自动扩缩容未误触发

## 改进措施
1. 优化应用启动速度(目标 < 10s)
2. 添加启动探针(Startup Probe)
3. 下次实验时间: 2026-06-13

## 结论
✅ 实验成功,系统韧性符合预期
```

---

## 3. 配置管理

### 3.1 ConfigMap vs Secret

| 特性 | ConfigMap | Secret |
|-----|-----------|--------|
| **用途** | 非敏感配置 | 敏感信息(密码、密钥) |
| **存储** | 明文 | Base64 编码(仍需加密) |
| **大小限制** | 1MB | 1MB |
| **挂载方式** | 环境变量/文件 | 环境变量/文件 |

### 3.2 ConfigMap 配置

```yaml
# k8s/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
  namespace: production
data:
  # 应用配置
  APP_ENV: "production"
  LOG_LEVEL: "info"
  REDIS_URL: "redis://redis-master:6379"
  
  # Nginx 配置
  nginx.conf: |
    worker_processes auto;
    events {
      worker_connections 1024;
    }
    http {
      include /etc/nginx/mime.types;
      server {
        listen 80;
        location / {
          proxy_pass http://api-server:3000;
        }
      }
    }
```

### 3.3 Secret 管理

#### **创建 Secret**

```bash
# 从字面量创建
kubectl create secret generic db-secret \
  --from-literal=DB_HOST=192.168.1.1 \
  --from-literal=DB_PASSWORD=secret123 \
  -n production

# 从文件创建
kubectl create secret generic tls-secret \
  --from-file=tls.crt=/path/to/cert.pem \
  --from-file=tls.key=/path/to/key.pem \
  -n production

# 从 .env 文件创建
kubectl create secret generic app-secret \
  --from-env-file=.env.production \
  -n production
```

#### **使用 Secret**

```yaml
# k8s/deployment.yaml
spec:
  containers:
  - name: api-server
    env:
    - name: DB_PASSWORD
      valueFrom:
        secretKeyRef:
          name: db-secret
          key: DB_PASSWORD
    
    volumeMounts:
    - name: tls-certs
      mountPath: /etc/ssl/certs
      readOnly: true
  
  volumes:
  - name: tls-certs
    secret:
      secretName: tls-secret
```

### 3.4 外部配置中心(可选)

**适用场景**: 配置频繁变更、多环境管理、动态刷新

#### **Apollo 配置中心**

```typescript
// 集成 Apollo
import { createApp } from '@apollo/client'

const apollo = createApp({
  appId: 'api-server',
  cluster: 'default',
  namespace: 'application',
})

// 监听配置变更
apollo.onConfigChanged('database.url', (newValue) => {
  console.log('Database URL changed:', newValue)
  // 动态更新连接池
  updateDatabaseConnection(newValue)
})
```

---

## 4. 日志轮转与清理

### 4.1 Logrotate 配置

```conf
# /etc/logrotate.d/api-server

/var/log/api-server/*.log {
    daily           # 每天轮转
    rotate 30       # 保留 30 天
    compress        # 压缩旧日志
    delaycompress   # 延迟一天压缩
    missingok       # 日志不存在不报错
    notifempty      # 空日志不轮转
    create 0640 www-data adm
    sharedscripts
    postrotate
        systemctl reload api-server > /dev/null 2>&1 || true
    endscript
}
```

### 4.2 Kubernetes 日志清理

```yaml
# 容器日志限制
spec:
  containers:
  - name: api-server
    resources:
      limits:
        ephemeral-storage: 1Gi  # 限制日志存储空间
```

```bash
# 清理旧日志
kubectl logs api-server-xxx --tail=1000 > recent.log

# 查看日志大小
du -sh /var/log/containers/*
```

---

## 5. 自动化运维最佳实践

### ✅ Do's

1. **一切皆代码(IaC)**: Terraform/K8s YAML 版本控制
2. **幂等性**: 多次执行结果一致
3. **自动化测试**: CI 流水线包含单元/集成/端到端测试
4. **灰度发布**: 避免一次性全量上线
5. **监控驱动**: 基于监控指标决策扩缩容
6. **定期演练**: 混沌工程 + 灾备演练
7. **文档化**: 运维手册、应急预案、Runbook

### ❌ Don'ts

1. **不要手动操作生产环境**: 所有变更通过 CI/CD
2. **不要忽略告警**: 每次告警都应记录和处理
3. **不要在高峰期部署**: 选择低峰期(凌晨 2-4 点)
4. **不要跳过测试**: 即使时间紧迫也要保证质量
5. **不要硬编码配置**: 使用 ConfigMap/Secret

---

## 6. 下一步

✅ **已完成**: 自动化运维设计  
➡️ **下一步**: 阅读 [07-security-ha.md](./07-security-ha.md) 学习安全高可用  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
