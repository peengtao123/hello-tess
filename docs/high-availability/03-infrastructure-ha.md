# 高可用方案 - 基础设施高可用

## 📖 文档说明

本文档详细介绍基础设施层的高可用设计,包括多云/多区域部署、Kubernetes 容器化编排、网络架构等核心内容。

**前置阅读**: [02-architecture-design.md](./02-architecture-design.md)  
**后续阅读**: [04-monitoring-alerting.md](./04-monitoring-alerting.md)

---

## 1. 多云/多区域部署策略

### 1.1 为什么需要多云部署?

**优势**:
- ✅ **避免供应商锁定**: 不依赖单一云服务商
- ✅ **提升可用性**: 某云平台故障时可切换到备用云
- ✅ **成本优化**: 利用不同云的定价优势
- ✅ **合规要求**: 满足数据本地化存储法规

**挑战**:
- ❌ 运维复杂度增加
- ❌ 数据同步延迟
- ❌ 跨云网络成本高

### 1.2 部署架构对比

#### **方案 A: 单云多可用区(推荐初期使用)**

```
阿里云华东1 (上海)
├── 可用区 A (浦东)
│   ├── Web Server × 2
│   ├── App Server × 3
│   └── MySQL Slave × 1
├── 可用区 B (松江)
│   ├── Web Server × 2
│   ├── App Server × 3
│   └── MySQL Slave × 1
└── 可用区 C (杭州)
    ├── MySQL Master × 1
    └── Redis Sentinel × 3
```

**优点**:
- 内网延迟低(< 2ms)
- 配置简单,成本低
- 适合 99.9% 可用性目标

**缺点**:
- 仍依赖单一云服务商
- 地域级灾难无法应对

#### **方案 B: 多云主备(推荐中期使用)**

```
主站点: 阿里云华东1
├── 完整应用集群
├── MySQL Master + Slaves
└── Redis Cluster

备站点: 腾讯云华南1(广州)
├── 应用集群(最小化部署)
├── MySQL Slave(异步复制)
└── Redis Slave(异步复制)

DNS 智能解析:
- 正常情况: 100% 流量 → 阿里云
- 故障情况: 100% 流量 → 腾讯云
```

**切换流程**:
1. 监控检测到主站点不可用
2. DNS TTL 过期后切换到备站点 IP
3. 备站点提升 MySQL Slave 为 Master
4. 应用服务全量启动
5. 验证业务正常后对外提供服务

**RTO**: < 5 分钟  
**RPO**: < 30 秒(取决于异步复制延迟)

#### **方案 C: 多云多活(高级方案)**

```
阿里云华东1 ←→ 腾讯云华南1 ←→ AWS 东京
     │                │              │
     └──── 数据双向同步(GTID) ──────┘
     
全局负载均衡(GSLB):
- 中国用户 → 阿里云/腾讯云(就近接入)
- 海外用户 → AWS 东京
- 自动健康检查 + 故障隔离
```

**优点**:
- 最高可用性(99.99%+)
- 全球用户低延迟访问
- 抗地域级灾难能力强

**缺点**:
- 架构复杂,运维成本高
- 数据冲突解决困难
- 需要专业团队维护

### 1.3 DNS 智能解析配置

#### **阿里云 DNS 配置示例**

```yaml
# 域名: example.com

记录类型: A
主机记录: @
解析线路: 
  - 默认: 1.1.1.1 (阿里云主站点)
  - 电信: 1.1.1.1
  - 联通: 1.1.1.1
  - 移动: 1.1.1.1
  - 海外: 2.2.2.2 (AWS 备用站点)

TTL: 60 秒(故障时可快速切换)

健康检查:
  - 监控地址: https://api.example.com/health
  - 检查频率: 30 秒
  - 失败阈值: 3 次
  - 告警通知: 短信 + 电话
```

---

## 2. Kubernetes 容器化编排

### 2.1 K8s 核心概念回顾

```
Cluster (集群)
├── Control Plane (控制平面)
│   ├── API Server
│   ├── Scheduler
│   ├── Controller Manager
│   └── etcd (数据存储)
└── Worker Nodes (工作节点)
    ├── kubelet
    ├── kube-proxy
    └── Container Runtime (Docker/containerd)

资源对象:
- Pod: 最小调度单元
- Deployment: 无状态应用管理
- StatefulSet: 有状态应用管理
- Service: 服务发现与负载均衡
- ConfigMap/Secret: 配置管理
- Ingress: 外部访问入口
```

### 2.2 高可用 Deployment 配置详解

#### **完整配置示例**

```yaml
# k8s/api-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-server
  namespace: production
  labels:
    app: api-server
    version: v1.2.3
spec:
  # 副本数: 至少 3 个保证高可用
  replicas: 3
  
  # 选择器
  selector:
    matchLabels:
      app: api-server
  
  # 滚动更新策略
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1        # 更新时最多额外创建 1 个 Pod
      maxUnavailable: 0  # 更新时最少保持 0 个 Pod 不可用
  
  template:
    metadata:
      labels:
        app: api-server
        version: v1.2.3
      annotations:
        prometheus.io/scrape: "true"
        prometheus.io/port: "3000"
        prometheus.io/path: "/metrics"
    
    spec:
      # 反亲和性: 确保 Pod 分散在不同节点
      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
          - labelSelector:
              matchExpressions:
              - key: app
                operator: In
                values:
                - api-server
            topologyKey: "kubernetes.io/hostname"
      
      # 容忍污点: 允许调度到专用节点
      tolerations:
      - key: "dedicated"
        operator: "Equal"
        value: "api-server"
        effect: "NoSchedule"
      
      # 容器定义
      containers:
      - name: api-server
        image: registry.example.com/api-server:v1.2.3
        imagePullPolicy: Always
        
        # 端口暴露
        ports:
        - containerPort: 3000
          name: http
          protocol: TCP
        
        # 环境变量
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3000"
        - name: DB_HOST
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: host
        - name: REDIS_URL
          valueFrom:
            configMapKeyRef:
              name: app-config
              key: redis_url
        
        # 资源请求与限制
        resources:
          requests:
            cpu: 200m      # 请求 0.2 CPU
            memory: 256Mi  # 请求 256MB 内存
          limits:
            cpu: 500m      # 限制 0.5 CPU
            memory: 512Mi  # 限制 512MB 内存
        
        # 存活探针(Liveness Probe)
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
            scheme: HTTP
          initialDelaySeconds: 10  # 容器启动后 10s 开始检查
          periodSeconds: 5         # 每 5s 检查一次
          timeoutSeconds: 3        # 超时时间 3s
          successThreshold: 1      # 成功 1 次视为健康
          failureThreshold: 3      # 失败 3 次重启容器
        
        # 就绪探针(Readiness Probe)
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 3
          timeoutSeconds: 2
          successThreshold: 1
          failureThreshold: 3
        
        # 启动探针(Startup Probe) - K8s 1.18+
        startupProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 0
          periodSeconds: 5
          timeoutSeconds: 3
          failureThreshold: 30  # 给予 150s 启动时间
        
        # 挂载卷
        volumeMounts:
        - name: logs
          mountPath: /app/logs
        - name: config
          mountPath: /app/config
          readOnly: true
      
      # 卷定义
      volumes:
      - name: logs
        emptyDir: {}
      - name: config
        configMap:
          name: app-config
      
      # 镜像拉取密钥
      imagePullSecrets:
      - name: registry-secret
      
      # 终止宽限期
      terminationGracePeriodSeconds: 30
      
      # DNS 策略
      dnsPolicy: ClusterFirst
      
      # 重启策略
      restartPolicy: Always
```

### 2.3 PodDisruptionBudget (PDB)

**作用**: 防止自愿驱逐(如节点维护)导致过多 Pod 不可用。

```yaml
# k8s/api-pdb.yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api-server-pdb
  namespace: production
spec:
  minAvailable: 2  # 最少保持 2 个 Pod 可用
  # 或使用 maxUnavailable: 1
  
  selector:
    matchLabels:
      app: api-server
```

**使用场景**:
- 节点升级/维护
- 集群自动扩缩容
- 手动排水节点(`kubectl drain`)

### 2.4 Horizontal Pod Autoscaler (HPA)

**作用**: 根据 CPU/Memory 使用率自动调整 Pod 副本数。

```yaml
# k8s/api-hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-server-hpa
  namespace: production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-server
  
  # 副本数范围
  minReplicas: 3
  maxReplicas: 10
  
  # 扩缩容指标
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70  # CPU 使用率 > 70% 扩容
  
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80  # Memory 使用率 > 80% 扩容
  
  # 自定义指标(需安装 Metrics Server)
  - type: Pods
    pods:
      metric:
        name: http_requests_per_second
      target:
        type: AverageValue
        averageValue: "1000"  # 每秒请求数 > 1000 扩容
  
  # 扩缩容行为
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 60  # 扩容稳定窗口 60s
      policies:
      - type: Percent
        value: 50  # 每次最多扩容 50%
        periodSeconds: 60
      - type: Pods
        value: 2   # 每次最多增加 2 个 Pod
        periodSeconds: 60
      selectPolicy: Max  # 取最大值
    
    scaleDown:
      stabilizationWindowSeconds: 300  # 缩容稳定窗口 300s(避免抖动)
      policies:
      - type: Percent
        value: 25  # 每次最多缩容 25%
        periodSeconds: 60
      selectPolicy: Min  # 取最小值
```

### 2.5 Vertical Pod Autoscaler (VPA)

**作用**: 自动调整 Pod 的资源请求和限制。

```yaml
# k8s/api-vpa.yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: api-server-vpa
  namespace: production
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-server
  
  updatePolicy:
    updateMode: "Auto"  # Auto/Initial/Off
  
  resourcePolicy:
    containerPolicies:
    - containerName: api-server
      minAllowed:
        cpu: 100m
        memory: 128Mi
      maxAllowed:
        cpu: 1000m
        memory: 1Gi
```

⚠️ **注意**: VPA 与 HPA 不能同时用于同一资源(CPU/Memory),建议:
- HPA 控制副本数
- VPA 控制单个 Pod 资源配置

### 2.6 Cluster Autoscaler

**作用**: 当节点资源不足时自动增加节点,空闲时减少节点。

```yaml
# 安装 Cluster Autoscaler(Helm)
helm install cluster-autoscaler \
  --set autoDiscovery.clusterName=my-cluster \
  --set awsRegion=cn-north-1 \
  stable/cluster-autoscaler
```

**节点组配置(AWS EKS 示例)**

```yaml
# 节点组标签
labels:
  - key: "k8s.io/cluster-autoscaler/enabled"
    value: "true"
  - key: "k8s.io/cluster-autoscaler/node-template/resources/cpu"
    value: "4"
  - key: "k8s.io/cluster-autoscaler/node-template/resources/memory"
    value: "8Gi"

# 扩缩容范围
autoscaling:
  minSize: 3
  maxSize: 10
```

---

## 3. 网络架构设计

### 3.1 VPC 网络规划

#### **子网划分**

```
VPC: 10.0.0.0/16
├── Public Subnet (公有子网): 10.0.1.0/24
│   ├── NAT Gateway
│   ├── Load Balancer
│   └── Bastion Host (跳板机)
│
├── Private Subnet App (应用子网): 10.0.2.0/24
│   ├── Web Server Pods
│   └── App Server Pods
│
├── Private Subnet Data (数据子网): 10.0.3.0/24
│   ├── MySQL Master/Slaves
│   ├── Redis Cluster
│   └── RabbitMQ Cluster
│
└── Private Subnet Management (管理子网): 10.0.4.0/24
    ├── Monitoring (Prometheus/Grafana)
    ├── Logging (ELK)
    └── CI/CD Runners
```

#### **安全组规则**

```yaml
# Web Server 安全组
WebServerSG:
  Inbound:
    - Protocol: TCP
      Port: 443
      Source: 0.0.0.0/0 (HTTPS)
    - Protocol: TCP
      Port: 80
      Source: 0.0.0.0/0 (HTTP → Redirect to HTTPS)
  
  Outbound:
    - Protocol: TCP
      Port: 3000
      Destination: AppServerSG (后端 API)

# App Server 安全组
AppServerSG:
  Inbound:
    - Protocol: TCP
      Port: 3000
      Source: WebServerSG
  
  Outbound:
    - Protocol: TCP
      Port: 3306
      Destination: DataSubnet (MySQL)
    - Protocol: TCP
      Port: 6379
      Destination: DataSubnet (Redis)
    - Protocol: TCP
      Port: 5672
      Destination: DataSubnet (RabbitMQ)

# Database 安全组
DataSG:
  Inbound:
    - Protocol: TCP
      Port: 3306
      Source: AppServerSG
    - Protocol: TCP
      Port: 6379
      Source: AppServerSG
    - Protocol: TCP
      Port: 5672
      Source: AppServerSG
  
  Outbound:
    - Protocol: All
      Destination: 0.0.0.0/0 (允许出站更新)
```

### 3.2 Ingress 控制器配置

#### **Nginx Ingress 配置**

```yaml
# k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api-ingress
  namespace: production
  annotations:
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/proxy-body-size: "10m"
    nginx.ingress.kubernetes.io/rate-limit: "100"
    nginx.ingress.kubernetes.io/rate-limit-window: "1m"
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - api.example.com
    secretName: api-tls-secret
  
  rules:
  - host: api.example.com
    http:
      paths:
      - path: /api
        pathType: Prefix
        backend:
          service:
            name: api-service
            port:
              number: 3000
      
      - path: /health
        pathType: Exact
        backend:
          service:
            name: api-service
            port:
              number: 3000
```

### 3.3 Service Mesh (Istio) - 可选

**适用场景**: 微服务架构,需要细粒度流量控制、熔断、链路追踪。

#### **虚拟服务配置**

```yaml
# istio/virtual-service.yaml
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: api-vs
  namespace: production
spec:
  hosts:
  - api.example.com
  
  http:
  - match:
    - uri:
        prefix: /api
    
    route:
    - destination:
        host: api-service
        subset: v1
      weight: 90  # 90% 流量到 v1
    - destination:
        host: api-service
        subset: v2
      weight: 10  # 10% 流量到 v2(金丝雀发布)
    
    fault:
      delay:
        percentage:
          value: 0.1  # 0.1% 请求
        fixedDelay: 5s  # 延迟 5s(混沌测试)
    
    retries:
      attempts: 3
      perTryTimeout: 2s
      retryOn: 5xx,reset,connect-failure
```

---

## 4. 存储高可用

### 4.1 持久卷(PersistentVolume) 配置

```yaml
# k8s/mysql-pv.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: mysql-data-pvc
  namespace: production
spec:
  accessModes:
  - ReadWriteOnce  # RWO: 单节点读写
  
  storageClassName: gp3  # AWS EBS gp3
  
  resources:
    requests:
      storage: 100Gi
  
  # 启用备份
  annotations:
    backup.velero.io/backup-volumes: mysql-data
```

### 4.2 分布式存储(Ceph/Rook)

**适用场景**: 需要跨节点数据共享、高可用文件存储。

```yaml
# rook-ceph 存储类
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: rook-ceph-block
provisioner: rook-ceph.rbd.csi.ceph.com
parameters:
  clusterID: rook-ceph
  pool: replicapool
  imageFormat: "2"
  imageFeatures: layering
reclaimPolicy: Retain
allowVolumeExpansion: true
```

---

## 5. 基础设施监控

### 5.1 节点监控指标

```yaml
# Prometheus 节点 exporter 关键指标

node_cpu_usage_percent
node_memory_usage_percent
node_disk_usage_percent
node_network_receive_bytes_total
node_network_transmit_bytes_total
node_load1 / node_load5 / node_load15
```

### 5.2 K8s 集群监控

```yaml
# kube-state-metrics 关键指标

kube_node_status_condition
kube_pod_status_phase
kube_deployment_status_replicas_available
kube_deployment_status_replicas_unavailable
kube_horizontalpodautoscaler_status_current_replicas
```

---

## 6. 最佳实践总结

### ✅ Do's

1. **始终设置资源限制**: 避免单个 Pod 耗尽节点资源
2. **使用反亲和性**: 确保 Pod 分散在不同节点
3. **配置 PDB**: 防止维护时服务不可用
4. **定期更新基础镜像**: 修复安全漏洞
5. **使用私有镜像仓库**: 加速拉取,避免 Docker Hub 限流
6. **启用网络策略**: 限制 Pod 间通信
7. **定期备份 etcd**: K8s 控制平面数据

### ❌ Don'ts

1. **不要在生产环境使用 latest 标签**: 版本不可控
2. **不要忽略健康检查**: 导致故障 Pod 继续接收流量
3. **不要设置过小的 HPA 稳定窗口**: 引起频繁扩缩容抖动
4. **不要在公共子网部署数据库**: 安全风险高
5. **不要硬编码敏感信息**: 使用 Secret 管理

---

## 7. 下一步

✅ **已完成**: 基础设施高可用设计  
➡️ **下一步**: 阅读 [04-monitoring-alerting.md](./04-monitoring-alerting.md) 学习监控与告警体系  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
