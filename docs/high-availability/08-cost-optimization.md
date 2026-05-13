# 高可用方案 - 成本优化建议

## 📖 文档说明

本文档提供在保证高可用的前提下,优化云资源成本的策略和实践。

**前置阅读**: [07-security-ha.md](./07-security-ha.md)  
**后续阅读**: [09-implementation-roadmap.md](./09-implementation-roadmap.md)

---

## 1. 资源利用率提升

### 1.1 HPA 自动缩容

**问题**: 夜间低峰期资源闲置浪费

**解决方案**: HPA 自动调整副本数

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-server-hpa
spec:
  minReplicas: 2   # 夜间最低 2 副本
  maxReplicas: 10  # 高峰最多 10 副本
  
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        averageUtilization: 60  # 降低阈值,更积极缩容
  
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300  # 5 分钟稳定窗口
      policies:
      - type: Percent
        value: 50  # 每次最多缩减 50%
        periodSeconds: 60
```

**预期节省**: 夜间成本降低 40-60%

### 1.2 预留实例券(RI)

**适用场景**: 长期稳定运行的基础服务

| 类型 | 折扣 | 灵活性 | 适用场景 |
|-----|------|--------|---------|
| **标准 RI** | 40-60% | 低(不可修改) | 数据库、缓存等核心服务 |
| **可转换 RI** | 30-40% | 中(可换系列) | 应用服务器 |
| **计划 RI** | 20-30% | 高(部分时段) | 批处理任务 |

**购买建议**:

```yaml
MySQL Master:
  实例类型: r5.xlarge
  期限: 1 年
  付款方式: 全额预付
  节省: ~45%

Redis Cluster:
  实例类型: r5.large × 3
  期限: 1 年
  付款方式: 部分预付
  节省: ~35%

应用服务器:
  使用按需实例 + Spot 实例混合
```

### 1.3 Spot 实例(抢占式实例)

**特点**:
- ✅ 价格低廉(按需实例的 10-30%)
- ❌ 可能被回收(提前 2 分钟通知)

**适用场景**:
- 无状态应用(Pod 可快速重建)
- 批处理任务
- 开发/测试环境
- CI/CD Runner

**Kubernetes 配置**:

```yaml
# k8s/spot-node-group.yaml
apiVersion: eks.amazonaws.com/v1
kind: NodeGroup
metadata:
  name: spot-nodes
spec:
  instanceTypes:
    - t3.medium
    - t3.large
  capacityType: SPOT
  
  labels:
    node-type: spot
  
  taints:
    - key: "spot-instance"
      value: "true"
      effect: "NO_SCHEDULE"
```

```yaml
# 容忍 Spot 节点的 Pod
spec:
  tolerations:
  - key: "spot-instance"
    operator: "Equal"
    value: "true"
    effect: "NO_SCHEDULE"
  
  affinity:
    nodeAffinity:
      preferredDuringSchedulingIgnoredDuringExecution:
      - weight: 50
        preference:
          matchExpressions:
          - key: node-type
            operator: In
            values:
            - spot
```

**预期节省**: 非核心负载成本降低 70-90%

---

## 2. 存储优化

### 2.1 冷热数据分层

```yaml
热数据(频繁访问):
  存储类型: SSD/NVMe
  示例: 
    - 最近 30 天订单
    - 用户会话数据
    - 热门商品
  
冷数据(偶尔访问):
  存储类型: HDD/对象存储
  示例:
    - 历史订单(> 1 年)
    - 日志归档
    - 备份文件
```

**MySQL 分区表示例**:

```sql
-- 按时间分区
ALTER TABLE orders PARTITION BY RANGE (YEAR(created_at)) (
    PARTITION p2024 VALUES LESS THAN (2025),
    PARTITION p2025 VALUES LESS THAN (2026),
    PARTITION p2026 VALUES LESS THAN (2027),
    PARTITION p_future VALUES LESS THAN MAXVALUE
);

-- 将旧分区移动到廉价存储
ALTER TABLE orders REORGANIZE PARTITION p2024 INTO (
    PARTITION p2024_archive VALUES LESS THAN (2025)
) TABLESPACE archive_ts;
```

### 2.2 日志采样

**问题**: 全量日志存储成本高

**解决方案**: 非核心日志采样存储

```typescript
// 日志采样中间件
import winston from 'winston'

const sampler = winston.format((info) => {
  // INFO 级别: 10% 采样
  if (info.level === 'info' && Math.random() > 0.1) {
    return false  // 丢弃
  }
  
  // DEBUG 级别: 1% 采样
  if (info.level === 'debug' && Math.random() > 0.01) {
    return false
  }
  
  // ERROR/WARN: 100% 保留
  return info
})

const logger = winston.createLogger({
  format: winston.format.combine(
    sampler,
    winston.format.json()
  ),
})
```

**预期节省**: 日志存储成本降低 60-80%

### 2.3 指标聚合降精度

**Prometheus 降采样配置**:

```yaml
# prometheus.yml
global:
  scrape_interval: 15s  # 原始数据采集间隔

# 长期存储(Thanos/Cortex)
thanos:
  downsampling:
    - resolution: 5m    # 5 分钟粒度,保留 90 天
      retention: 90d
    - resolution: 1h    # 1 小时粒度,保留 1 年
      retention: 365d
```

**预期节省**: 长期存储成本降低 50%

---

## 3. 网络成本优化

### 3.1 CDN 流量优化

**策略**:
1. **合理设置缓存 TTL**: 减少回源流量
2. **启用 Brotli 压缩**: 减少传输体积 20-30%
3. **图片优化**: WebP 格式 + 自适应尺寸
4. **视频转码**: 多码率适配

**阿里云 CDN 配置**:

```yaml
缓存规则:
  - JS/CSS: 1 年(文件名哈希)
  - HTML: 0(不缓存)
  - 图片: 30 天
  - API 响应: 根据 Cache-Control

压缩:
  - Gzip: 启用
  - Brotli: 启用(优先)
  
智能压缩:
  - 最小文件大小: 1KB
  - 最大文件大小: 10MB
```

**预期节省**: CDN 流量成本降低 30-40%

### 3.2 跨区域传输优化

**问题**: 跨地域数据传输费用高

**解决方案**:
1. **内网通信优先**: 同 VPC 内免费
2. **数据压缩**: gzip/zstd 压缩后传输
3. **增量同步**: 只传输变化数据
4. **就近访问**: GeoDNS 引导用户到最近节点

```typescript
// 数据压缩传输
import zlib from 'zlib'
import axios from 'axios'

async function sendCompressedData(data: any, url: string) {
  const json = JSON.stringify(data)
  const compressed = zlib.gzipSync(json)
  
  await axios.post(url, compressed, {
    headers: {
      'Content-Encoding': 'gzip',
      'Content-Type': 'application/json',
    },
  })
}
```

---

## 4. 监控成本控制

### 4.1 告警去重

**问题**: 相同告警重复发送,增加通知成本

**解决方案**: Alertmanager 告警分组

```yaml
# alertmanager.yml
route:
  group_by: ['alertname', 'cluster', 'service']
  group_wait: 30s      # 等待 30s 收集同类告警
  group_interval: 5m   # 每组间隔 5m
  repeat_interval: 4h  # 重复告警间隔 4h
```

**预期节省**: 通知成本降低 50-70%

### 4.2 监控数据保留策略

```yaml
短期数据(详细):
  粒度: 15s
  保留: 7 天
  用途: 实时故障排查
  
中期数据(汇总):
  粒度: 1min
  保留: 30 天
  用途: 趋势分析
  
长期数据(聚合):
  粒度: 1h
  保留: 1 年
  用途: 容量规划
```

---

## 5. 成本监控与预算

### 5.1 成本看板

**关键指标**:

```yaml
每日成本:
  - 计算资源(EC2/ECS): ¥XXX
  - 存储(EBS/OSS): ¥XXX
  - 网络(CDN/流量): ¥XXX
  - 数据库(RDS): ¥XXX
  - 其他服务: ¥XXX

月度预算:
  - 预算总额: ¥50,000
  - 已使用: ¥32,000 (64%)
  - 预计月底: ¥48,000 (96%)
  
异常检测:
  - 单日成本突增 > 20% → 告警
  - 未标记资源 → 告警
  - 闲置资源 > 7 天 → 告警
```

### 5.2 预算告警

```bash
# AWS Budgets 配置
aws budgets create-budget \
  --account-id 123456789012 \
  --budget file://budget.json \
  --notifications-with-subscribers file://notifications.json
```

```json
// budget.json
{
  "BudgetName": "MonthlyBudget",
  "BudgetLimit": {
    "Amount": "50000",
    "Unit": "CNY"
  },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST"
}
```

```json
// notifications.json
{
  "Notifications": [
    {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 80,
      "ThresholdType": "PERCENTAGE",
      "Subscribers": [
        {
          "SubscriptionType": "EMAIL",
          "Address": "finance@example.com"
        }
      ]
    }
  ]
}
```

---

## 6. 资源标签与成本分摊

### 6.1 标签规范

```yaml
必选标签:
  - project: 项目名称
  - environment: 环境(prod/staging/dev)
  - owner: 负责人邮箱
  - cost-center: 成本中心
  
可选标签:
  - version: 版本号
  - team: 所属团队
  - backup: 是否备份(true/false)
```

### 6.2 成本分摊报告

```markdown
# 月度成本分摊报告

## 按项目
- 电商平台: ¥25,000 (50%)
- 后台管理: ¥15,000 (30%)
- 数据分析: ¥10,000 (20%)

## 按环境
- Production: ¥40,000 (80%)
- Staging: ¥7,500 (15%)
- Development: ¥2,500 (5%)

## 按团队
- 前端团队: ¥12,000
- 后端团队: ¥20,000
- 运维团队: ¥8,000
- 数据团队: ¥10,000

## 优化建议
1. 关闭闲置开发环境(预计节省 ¥1,000/月)
2. 购买 RI 覆盖核心服务(预计节省 ¥5,000/月)
3. 迁移冷数据到廉价存储(预计节省 ¥2,000/月)
```

---

## 7. 成本优化检查清单

### ✅ 每月执行

- [ ] 审查未使用的 EIP/EBS
- [ ] 清理旧快照和镜像
- [ ] 检查 RI 覆盖率
- [ ] 分析成本异常波动
- [ ] 更新成本预测报告

### ✅ 每季度执行

- [ ] 评估 Spot 实例适用场景
- [ ] 优化 HPA 策略
- [ ] 审查存储分层策略
- [ ] 谈判云服务商折扣
- [ ] 成本优化回顾会议

---

## 8. 下一步

✅ **已完成**: 成本优化建议  
➡️ **下一步**: 阅读 [09-implementation-roadmap.md](./09-implementation-roadmap.md) 学习实施路线图  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
