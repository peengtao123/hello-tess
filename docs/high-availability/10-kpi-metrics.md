# 高可用方案 - 关键指标(KPI)

## 📖 文档说明

本文档定义高可用系统的关键性能指标,用于衡量系统健康状况和改进方向。

**前置阅读**: [09-implementation-roadmap.md](./09-implementation-roadmap.md)  
**后续阅读**: [11-risks-checklist.md](./11-risks-checklist.md)

---

## 1. 可用性指标

### 1.1 系统可用性

**定义**: 系统在指定时间内正常运行的百分比

**计算公式**:
```
可用性 = (总时间 - 停机时间) / 总时间 × 100%
```

**目标值**:

| 等级 | 目标 | 年允许停机 | 月允许停机 |
|-----|------|-----------|-----------|
| **基础** | 99.9% | < 8.76 小时 | < 43.8 分钟 |
| **进阶** | 99.95% | < 4.38 小时 | < 21.9 分钟 |
| **高级** | 99.99% | < 52.6 分钟 | < 4.38 分钟 |

**监控方式**:
```yaml
Prometheus 查询:
  up{job="api-server"} == 1

Grafana Dashboard:
  - 实时可用性百分比
  - 月度可用性趋势
  - 停机事件时间线
```

### 1.2 核心接口可用性

**定义**: 关键业务接口(登录、支付、下单)的可用率

**目标值**: ≥ 99.99%

**监控示例**:

```typescript
// 接口健康检查
const healthCheck = {
  endpoint: '/api/health',
  interval: 30000,  // 30s
  timeout: 5000,    // 5s
  thresholds: {
    availability: 99.99,
    responseTime: 500,  // ms
  },
}
```

### 1.3 MTTR(平均故障恢复时间)

**定义**: 从故障发生到完全恢复的平均时间

**计算公式**:
```
MTTR = Σ(恢复时间 - 故障时间) / 故障次数
```

**目标值**: < 10 分钟

**分级目标**:

| 故障等级 | MTTR 目标 | 示例场景 |
|---------|----------|---------|
| P0 | < 5 分钟 | 数据库宕机 |
| P1 | < 15 分钟 | Redis 集群故障 |
| P2 | < 30 分钟 | 应用服务异常 |
| P3 | < 2 小时 | 非核心功能故障 |

**改进措施**:
- ✅ 自动化故障检测和恢复
- ✅ 完善的应急预案
- ✅ 定期演练提升响应速度

### 1.4 MTBF(平均故障间隔时间)

**定义**: 两次故障之间的平均正常运行时间

**计算公式**:
```
MTBF = 总运行时间 / 故障次数
```

**目标值**: > 30 天

**意义**: MTBF 越长,系统越稳定

---

## 2. 性能指标

### 2.1 响应时间(Response Time)

#### **P95 响应时间**

**定义**: 95% 的请求在此时间内完成

**目标值**: < 500ms

**监控查询**:
```promql
histogram_quantile(0.95, rate(http_server_requests_seconds_bucket[5m]))
```

#### **P99 响应时间**

**定义**: 99% 的请求在此时间内完成

**目标值**: < 1s

**意义**: 反映长尾请求的性能

#### **平均响应时间**

**定义**: 所有请求的平均响应时间

**目标值**: < 200ms

**注意**: 平均值易受极端值影响,建议结合 P95/P99 使用

### 2.2 吞吐量(Throughput)

#### **QPS(每秒请求数)**

**单实例目标**: ≥ 1000 QPS

**集群目标**: ≥ 10,000 QPS(10 实例)

**监控查询**:
```promql
sum(rate(http_server_requests_seconds_count[5m]))
```

#### **并发用户数**

**定义**: 同时在线的用户数量

**目标值**: 根据业务规模设定

**监控方式**:
```sql
-- 活跃会话数
SELECT COUNT(*) FROM sessions WHERE last_active > NOW() - INTERVAL 5 MINUTE;
```

### 2.3 资源利用率

#### **CPU 使用率**

**目标范围**: 40-70%(预留缓冲空间)

**告警阈值**:
- 警告: > 80% 持续 10 分钟
- 紧急: > 90% 持续 5 分钟

#### **内存使用率**

**目标范围**: 50-75%

**告警阈值**:
- 警告: > 85% 持续 10 分钟
- 紧急: > 95% 持续 5 分钟

#### **磁盘 I/O**

**指标**:
- IOPS(每秒 IO 操作数)
- 吞吐量(MB/s)
- 延迟(ms)

**目标值**:
- IOPS: > 3000(SSD)
- 延迟: < 10ms

---

## 3. 质量指标

### 3.1 错误率(Error Rate)

**定义**: 失败请求占总请求的百分比

**计算公式**:
```
错误率 = 5xx 请求数 / 总请求数 × 100%
```

**目标值**: < 0.1%

**监控查询**:
```promql
sum(rate(http_server_requests_seconds_count{status=~"5.."}[5m])) 
/ 
sum(rate(http_server_requests_seconds_count[5m])) * 100
```

**分级告警**:
- P0: > 5% 持续 1 分钟
- P1: > 1% 持续 5 分钟
- P2: > 0.5% 持续 10 分钟

### 3.2 数据一致性

**定义**: 分布式系统中数据的一致性程度

**目标值**: 100%(最终一致性)

**监控方式**:

```python
# 数据一致性检查脚本
def check_data_consistency():
    # 对比主从数据库
    master_count = query_master("SELECT COUNT(*) FROM orders")
    slave_count = query_slave("SELECT COUNT(*) FROM orders")
    
    consistency_rate = (1 - abs(master_count - slave_count) / master_count) * 100
    
    if consistency_rate < 99.9:
        alert("Data inconsistency detected!")
    
    return consistency_rate
```

**指标**:
- 主从同步延迟: < 1s
- 数据差异率: < 0.1%

### 3.3 备份成功率

**定义**: 备份任务成功执行的比例

**目标值**: ≥ 99.9%

**监控内容**:
- 全量备份成功率
- 增量备份成功率
- 备份完整性验证通过率

**告警**:
- 备份失败立即告警
- 连续 2 次失败升级告警级别

### 3.4 部署成功率

**定义**: 成功部署次数占总部署次数的比例

**目标值**: ≥ 99%

**计算公式**:
```
部署成功率 = 成功部署次数 / 总部署次数 × 100%
```

**失败原因分析**:
- 代码质量问题(单元测试失败)
- 配置错误
- 资源不足
- 依赖冲突

---

## 4. 业务指标

### 4.1 用户满意度(NPS)

**定义**: Net Promoter Score,用户推荐意愿

**调查问题**: "您有多大可能向朋友推荐我们的产品?(0-10 分)"

**计算公式**:
```
NPS = (推荐者% - 贬损者%) × 100
```

**目标值**: > 50

**分类**:
- 推荐者(9-10 分): 忠诚用户
- 中立者(7-8 分): 满意但不忠诚
- 贬损者(0-6 分): 不满意用户

### 4.2 业务转化率

**电商场景**:
- 浏览 → 加购转化率: > 10%
- 加购 → 下单转化率: > 30%
- 下单 → 支付转化率: > 80%

**SaaS 场景**:
- 注册 → 试用转化率: > 40%
- 试用 → 付费转化率: > 10%

### 4.3 系统使用率

**指标**:
- DAU(日活跃用户)
- MAU(月活跃用户)
- 平均会话时长
- 页面浏览量(PV)

**目标**: 根据业务阶段设定增长目标

---

## 5. Grafana Dashboard 示例

### 5.1 概览 Dashboard

```json
{
  "dashboard": {
    "title": "High Availability Overview",
    "panels": [
      {
        "title": "System Availability",
        "type": "stat",
        "targets": [
          {
            "expr": "avg(up{job=~\"api-server|web-server\"}) * 100"
          }
        ],
        "thresholds": {
          "steps": [
            {"color": "red", "value": 99},
            {"color": "yellow", "value": 99.9},
            {"color": "green", "value": 99.99}
          ]
        }
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(http_server_requests_seconds_count{status=~\"5..\"}[5m])) / sum(rate(http_server_requests_seconds_count[5m])) * 100"
          }
        ]
      },
      {
        "title": "P95 Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_server_requests_seconds_bucket[5m]))"
          }
        ]
      },
      {
        "title": "QPS",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(http_server_requests_seconds_count[5m]))"
          }
        ]
      }
    ]
  }
}
```

### 5.2 数据库 Dashboard

```json
{
  "dashboard": {
    "title": "MySQL Monitoring",
    "panels": [
      {
        "title": "Replication Lag",
        "type": "graph",
        "targets": [
          {
            "expr": "mysql_slave_status_seconds_behind_master"
          }
        ],
        "thresholds": {
          "steps": [
            {"color": "green", "value": 0},
            {"color": "yellow", "value": 1},
            {"color": "red", "value": 5}
          ]
        }
      },
      {
        "title": "Connections",
        "type": "graph",
        "targets": [
          {
            "expr": "mysql_global_status_threads_connected"
          }
        ]
      },
      {
        "title": "QPS",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(mysql_global_status_queries[5m])"
          }
        ]
      }
    ]
  }
}
```

---

## 6. KPI 报告模板

```markdown
# 月度 KPI 报告

## 报告周期
2026-05-01 ~ 2026-05-31

## 可用性指标
- 系统可用性: 99.95% ✅ (目标 99.9%)
- 核心接口可用性: 99.99% ✅ (目标 99.99%)
- MTTR: 8 分钟 ✅ (目标 < 10 分钟)
- MTBF: 45 天 ✅ (目标 > 30 天)

## 性能指标
- P95 响应时间: 350ms ✅ (目标 < 500ms)
- P99 响应时间: 800ms ✅ (目标 < 1s)
- 平均 QPS: 2,500 ✅ (目标 > 1,000)
- CPU 使用率: 65% ✅ (目标 40-70%)

## 质量指标
- 错误率: 0.05% ✅ (目标 < 0.1%)
- 数据一致性: 100% ✅ (目标 100%)
- 备份成功率: 100% ✅ (目标 ≥ 99.9%)
- 部署成功率: 98% ⚠️ (目标 ≥ 99%)

## 业务指标
- DAU: 50,000 (+10% MoM)
- NPS: 62 ✅ (目标 > 50)
- 转化率: 3.5% (+0.5% MoM)

## 故障事件
- P0 故障: 0 次
- P1 故障: 1 次(Redis 哨兵切换,恢复时间 5 分钟)
- P2 故障: 3 次

## 改进措施
1. 优化部署流程,提升部署成功率
2. 加强 Redis 监控,提前预警
3. 下月重点: 降低 P99 延迟至 500ms

## 结论
✅ 整体表现良好,大部分指标达标
⚠️ 需关注部署成功率和 P99 延迟
```

---

## 7. 下一步

✅ **已完成**: 关键指标定义  
➡️ **下一步**: 阅读 [11-risks-checklist.md](./11-risks-checklist.md) 学习风险检查清单  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
