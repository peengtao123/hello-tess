# 高可用方案 - 灾难恢复方案

## 📖 文档说明

本文档详细介绍灾难恢复(DR)策略,包括 RTO/RPO 目标定义、故障场景应急预案、数据备份与恢复流程。

**前置阅读**: [04-monitoring-alerting.md](./04-monitoring-alerting.md)  
**后续阅读**: [06-automation-ops.md](./06-automation-ops.md)

---

## 1. RTO/RPO 目标定义

### 1.1 基本概念

| 指标 | 全称 | 定义 | 示例 |
|-----|------|------|------|
| **RTO** | Recovery Time Objective | 从故障发生到系统恢复服务的最长时间 | RTO = 30 分钟 → 故障后 30 分钟内必须恢复 |
| **RPO** | Recovery Point Objective | 允许丢失的最大数据量(时间维度) | RPO = 5 分钟 → 最多丢失 5 分钟内的数据 |

### 1.2 分级目标

#### **P0 级故障(核心业务)**

```yaml
场景:
  - 数据库主库宕机
  - 应用服务完全不可用
  - 网络中断导致服务隔离

目标:
  RTO: < 5 分钟
  RPO: < 1 秒(同步复制,零数据丢失)

实现方案:
  - 数据库: MHA 自动切换(30s) + 人工确认(4.5min)
  - 应用: Kubernetes 自动重启 + HPA 扩容
  - 网络: BGP 多线接入 + DNS 快速切换
```

#### **P1 级故障(重要业务)**

```yaml
场景:
  - Redis 集群部分节点故障
  - 非核心接口响应缓慢
  - CDN 节点异常

目标:
  RTO: < 30 分钟
  RPO: < 5 分钟(异步复制)

实现方案:
  - Redis: Sentinel 自动选举新 Master
  - 应用: 降级策略(返回缓存数据)
  - CDN: DNS 切换到备用节点
```

#### **P2 级故障(一般业务)**

```yaml
场景:
  - 日志聚合系统延迟
  - 监控系统告警延迟
  - 批量任务执行失败

目标:
  RTO: < 2 小时
  RPO: < 30 分钟

实现方案:
  - 手动干预修复
  - 任务重试机制
  - 数据补录
```

### 1.3 业务影响分析(BIA)

| 业务模块 | 重要性 | RTO | RPO | 停机损失(每小时) |
|---------|-------|-----|-----|----------------|
| 用户登录 | P0 | 5min | 1s | ¥50,000 |
| 订单支付 | P0 | 5min | 1s | ¥100,000 |
| 商品浏览 | P1 | 30min | 5min | ¥10,000 |
| 评论互动 | P2 | 2h | 30min | ¥1,000 |
| 数据分析 | P3 | 24h | 24h | ¥100 |

---

## 2. 故障场景应急预案

### 2.1 数据库主库宕机

#### **故障现象**
- 应用报错: `Connection refused` / `Too many connections`
- 监控告警: MySQL Down, 主从同步延迟激增
- 业务影响: 写操作失败,读操作可能正常(如果配置读写分离)

#### **应急处理流程**

```mermaid
graph TD
    A[检测到主库宕机] --> B{MHA 自动切换}
    B -->|成功| C[提升 Slave 为 Master]
    B -->|失败| D[人工介入]
    C --> E[更新应用配置]
    D --> F[手动执行 failover]
    F --> E
    E --> G[验证数据一致性]
    G --> H[恢复服务]
    H --> I[根因分析]
```

**步骤详解**:

**Step 1: MHA 自动切换(30 秒内)**

```bash
# MHA Manager 自动执行
masterha_failover --conf=/etc/mha/app.conf

# 查看切换状态
masterha_check_status --conf=/etc/mha/app.conf
```

**Step 2: 验证新 Master**

```sql
-- 登录新 Master
mysql -h 192.168.2.1 -u root -p

-- 检查主从状态
SHOW MASTER STATUS;
SHOW SLAVE HOSTS;

-- 验证数据完整性
SELECT COUNT(*) FROM users;
SELECT MAX(created_at) FROM orders;
```

**Step 3: 更新应用配置**

```yaml
# Kubernetes ConfigMap
apiVersion: v1
kind: ConfigMap
metadata:
  name: db-config
data:
  DB_HOST: "192.168.2.1"  # 更新为新 Master IP
  DB_PORT: "3306"
```

```bash
# 滚动重启应用 Pod
kubectl rollout restart deployment/api-server
```

**Step 4: 数据一致性验证**

```python
# 对比主从数据差异
import mysql.connector

def compare_data(master_conn, slave_conn):
    tables = ['users', 'orders', 'products']
    
    for table in tables:
        master_count = execute_query(master_conn, f"SELECT COUNT(*) FROM {table}")
        slave_count = execute_query(slave_conn, f"SELECT COUNT(*) FROM {table}")
        
        if master_count != slave_count:
            print(f"⚠️ Data mismatch in {table}: Master={master_count}, Slave={slave_count}")
            # 触发数据修复流程
            repair_data(table, master_conn, slave_conn)
        else:
            print(f"✅ {table} data consistent")
```

**Step 5: 重建原主库为新 Slave**

```bash
# 在原主库上执行
mysql -h 192.168.1.1 -u root -p

# 停止旧的主服务
STOP SLAVE;
RESET SLAVE ALL;

# 从新 Master 同步数据
CHANGE MASTER TO
  MASTER_HOST='192.168.2.1',
  MASTER_USER='repl',
  MASTER_PASSWORD='password',
  MASTER_LOG_FILE='mysql-bin.000001',
  MASTER_LOG_POS=154;

START SLAVE;

# 验证同步状态
SHOW SLAVE STATUS\G
```

#### **预防措施**
- ✅ 定期演练主从切换(每月一次)
- ✅ 监控主从同步延迟(< 1s)
- ✅ 配置半同步复制(Semi-Sync Replication)
- ✅ 备份 Binlog 用于时间点恢复(PITR)

### 2.2 Redis 集群故障

#### **故障场景 A: Master 节点宕机**

**自动恢复流程**:
1. Sentinel 检测到 Master 下线(5s)
2. Sentinel 投票选举新 Master(10s)
3. 提升 Slave 为 Master
4. 其他 Slave 重新指向新 Master
5. 客户端自动重连(通过 Sentinel)

**手动干预**(如果自动失败):

```bash
# 1. 查看 Sentinel 状态
redis-cli -p 26379 SENTINEL masters
redis-cli -p 26379 SENTINEL slaves mymaster

# 2. 手动故障转移
redis-cli -p 26379 SENTINEL failover mymaster

# 3. 验证新 Master
redis-cli -h 192.168.2.1 INFO replication
```

#### **故障场景 B: 整个 Redis 集群不可用**

**降级策略**:

```typescript
// middleware/cacheFallback.ts
import { getFromDatabase } from './database'

const CACHE_TTL = 300 // 5 分钟

export async function getDataWithFallback(key: string) {
  try {
    // 1. 尝试从 Redis 读取
    const cached = await redis.get(key)
    if (cached) {
      return JSON.parse(cached)
    }
  } catch (error) {
    console.error('Redis error, fallback to database:', error)
  }
  
  // 2. Redis 失败,从数据库读取
  const data = await getFromDatabase(key)
  
  // 3. 写入本地缓存(短期应急)
  localCache.set(key, data, CACHE_TTL * 1000)
  
  return data
}

// 本地缓存实现
class LocalCache {
  private cache = new Map<string, { value: any; expire: number }>()
  
  set(key: string, value: any, ttl: number) {
    this.cache.set(key, {
      value,
      expire: Date.now() + ttl,
    })
  }
  
  get(key: string): any | null {
    const item = this.cache.get(key)
    if (!item || Date.now() > item.expire) {
      this.cache.delete(key)
      return null
    }
    return item.value
  }
}

const localCache = new LocalCache()
```

### 2.3 CDN 节点异常

#### **故障现象**
- 用户访问静态资源缓慢或 404
- CDN 提供商监控显示节点健康率下降

#### **应急处理**

**方案 A: DNS 切换到备用 CDN**

```yaml
# 阿里云 DNS 配置
记录类型: CNAME
主机记录: static
解析线路:
  - 默认: cdn-backup.example.com (备用 CDN)
  
TTL: 60 秒
```

**方案 B: 回源到 OSS/S3**

```nginx
# Nginx 配置
location /static/ {
  # 优先从 CDN 获取
  proxy_pass https://cdn-primary.example.com;
  
  # CDN 失败时回源
  proxy_next_upstream error timeout http_502 http_503;
  proxy_next_upstream_tries 2;
  
  # 最终回源到 OSS
  error_page 502 503 504 = @fallback;
}

location @fallback {
  proxy_pass https://oss.example.com;
}
```

### 2.4 机房级灾难

#### **场景描述**
- 地震、洪水、火灾等导致整个数据中心不可用
- 电力中断超过 UPS 续航时间
- 网络骨干中断

#### **异地灾备切换流程**

```mermaid
graph LR
    A[检测主站点不可用] --> B[DNS 切换流量]
    B --> C[启动备站点应用]
    C --> D[提升备库为 Master]
    D --> E[验证数据一致性]
    E --> F[对外提供服务]
    F --> G[持续监控]
```

**详细步骤**:

**Step 1: DNS 流量切换(1-2 分钟)**

```bash
# 更新 DNS 记录(阿里云控制台或 API)
aliyun alidns UpdateDomainRecord \
  --RecordId 123456 \
  --Value 2.2.2.2 \  # 备站点 IP
  --TTL 60

# 验证 DNS 传播
dig example.com @8.8.8.8
```

**Step 2: 启动备站点应用(5-10 分钟)**

```bash
# Kubernetes 扩容
kubectl scale deployment api-server --replicas=10 -n production

# 验证服务健康
curl https://api-backup.example.com/health
```

**Step 3: 数据库切换(1-2 分钟)**

```sql
-- 在备库执行
STOP SLAVE;
RESET SLAVE ALL;

-- 提升为 Master
SET GLOBAL read_only = OFF;

-- 验证可写
INSERT INTO test_table VALUES ('failover_test');
DELETE FROM test_table WHERE value = 'failover_test';
```

**Step 4: 数据一致性检查**

```python
# 对比主备数据差异(基于最后同步位点)
def verify_data_consistency():
    last_binlog_pos = get_last_sync_position()
    
    # 计算数据差异
    missing_transactions = fetch_missing_binlogs(last_binlog_pos)
    
    if missing_transactions:
        print(f"⚠️ Found {len(missing_transactions)} missing transactions")
        # 手动补录数据
        apply_missing_transactions(missing_transactions)
    else:
        print("✅ Data consistent")
```

**Step 5: 通知用户和业务方**

```markdown
【系统公告】

尊敬的客户:

由于主数据中心发生不可抗力故障,我们已紧急切换到备用数据中心。
期间可能出现短暂服务中断(预计 5-10 分钟)。

当前状态: ✅ 服务已恢复
影响范围: 最小化
数据完整性: 已验证,最多丢失 < 30 秒数据

我们将持续监控并尽快恢复主站点服务。

技术团队
2026-05-13 15:30
```

#### **恢复主站点(故障修复后)**

1. 修复主站点基础设施
2. 从备站点全量同步数据到新主库
3. 配置主从复制(原主库变为 Slave)
4. 测试验证
5. DNS 切回主站点(低峰期执行)
6. 监控稳定运行 24 小时后关闭备站点

### 2.5 应用服务崩溃

#### **Kubernetes 自动恢复**

```yaml
# Pod 重启策略
spec:
  restartPolicy: Always  # 始终重启
  
  containers:
  - name: api-server
    livenessProbe:
      httpGet:
        path: /health
        port: 3000
      failureThreshold: 3  # 失败 3 次后重启
      periodSeconds: 10
    
    readinessProbe:
      httpGet:
        path: /ready
        port: 3000
      failureThreshold: 3  # 失败 3 次后从 Service 移除
```

**手动干预**:

```bash
# 查看 Pod 状态
kubectl get pods -n production
kubectl describe pod api-server-xxx -n production

# 查看日志
kubectl logs api-server-xxx -n production --tail=100

# 强制删除卡住的 Pod
kubectl delete pod api-server-xxx -n production --grace-period=0 --force

# 回滚到上一版本
kubectl rollout undo deployment/api-server -n production

# 查看回滚历史
kubectl rollout history deployment/api-server -n production
```

---

## 3. 数据备份与恢复

### 3.1 备份策略

#### **MySQL 备份**

```yaml
全量备份:
  频率: 每日凌晨 2:00
  工具: mysqldump / Percona XtraBackup
  保留周期: 30 天
  存储位置: S3/OSS(跨区域)
  
增量备份:
  频率: 每小时
  工具: Binlog 实时同步
  保留周期: 7 天
  
备份验证:
  频率: 每周一次
  方法: 恢复到测试环境并验证数据完整性
```

**全量备份脚本**:

```bash
#!/bin/bash
# backup_mysql.sh

BACKUP_DIR="/backup/mysql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="myapp_db"
S3_BUCKET="s3://mysql-backups"

# 创建备份目录
mkdir -p $BACKUP_DIR

# 执行全量备份(XtraBackup)
innobackupex --user=root --password=$MYSQL_PASSWORD \
  --no-timestamp \
  $BACKUP_DIR/full_$DATE

# 压缩备份文件
tar -czf $BACKUP_DIR/full_$DATE.tar.gz -C $BACKUP_DIR full_$DATE

# 上传到 S3
aws s3 cp $BACKUP_DIR/full_$DATE.tar.gz $S3_BUCKET/

# 清理本地备份(保留最近 3 天)
find $BACKUP_DIR -name "*.tar.gz" -mtime +3 -delete

# 发送备份报告
echo "Backup completed: full_$DATE" | mail -s "MySQL Backup Report" admin@example.com
```

**Binlog 增量备份**:

```bash
# 实时同步 Binlog 到备份服务器
mysqlbinlog --read-from-remote-server --raw \
  --host=192.168.1.1 \
  --user=repl \
  --password=password \
  --result-file=/backup/binlogs/ \
  --stop-never \
  mysql-bin.000001
```

#### **Redis 备份**

```yaml
RDB 快照:
  频率: 每小时
  配置: save 3600 1
  保留周期: 7 天
  
AOF 日志:
  策略: everysec(每秒同步)
  保留周期: 3 天
  
备份存储: S3/OSS
```

```conf
# redis.conf

# RDB 快照
save 900 1     # 900s 内至少 1 次修改
save 300 10    # 300s 内至少 10 次修改
save 60 10000  # 60s 内至少 10000 次修改

dbfilename dump.rdb
dir /data

# AOF 持久化
appendonly yes
appendfsync everysec
auto-aof-rewrite-percentage 100
auto-aof-rewrite-min-size 64mb
```

**备份脚本**:

```bash
#!/bin/bash
# backup_redis.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backup/redis"
S3_BUCKET="s3://redis-backups"

# 触发 BGSAVE
redis-cli BGSAVE

# 等待备份完成
while [ "$(redis-cli LASTSAVE)" == "$(redis-cli LASTSAVE)" ]; do
  sleep 1
done

# 复制 RDB 文件
cp /data/dump.rdb $BACKUP_DIR/dump_$DATE.rdb

# 压缩并上传
gzip $BACKUP_DIR/dump_$DATE.rdb
aws s3 cp $BACKUP_DIR/dump_$DATE.rdb.gz $S3_BUCKET/

# 清理旧备份
find $BACKUP_DIR -name "*.gz" -mtime +7 -delete
```

### 3.2 恢复流程

#### **MySQL 时间点恢复(PITR)**

**场景**: 误删除数据,需要恢复到特定时间点

```bash
# Step 1: 恢复最近的全量备份
tar -xzf full_20260513_020000.tar.gz
innobackupex --apply-log full_20260513_020000
innobackupex --copy-back full_20260513_020000

# Step 2: 应用 Binlog 增量
mysqlbinlog --start-position=154 \
  --stop-datetime="2026-05-13 14:30:00" \
  mysql-bin.000001 mysql-bin.000002 | mysql -u root -p

# Step 3: 验证数据
mysql -u root -p -e "SELECT COUNT(*) FROM users;"
```

#### **Redis 恢复**

```bash
# Step 1: 停止 Redis
systemctl stop redis

# Step 2: 恢复 RDB 文件
aws s3 cp s3://redis-backups/dump_20260513_120000.rdb.gz .
gunzip dump_20260513_120000.rdb.gz
cp dump_20260513_120000.rdb /data/dump.rdb

# Step 3: 启动 Redis
systemctl start redis

# Step 4: 验证数据
redis-cli DBSIZE
redis-cli GET key_name
```

### 3.3 备份验证

**自动化验证脚本**:

```python
#!/usr/bin/env python3
# verify_backup.py

import subprocess
import boto3
import mysql.connector

def restore_and_verify(backup_file, db_name):
    """恢复备份并验证数据完整性"""
    
    # 1. 恢复到测试数据库
    test_db = f"{db_name}_test"
    subprocess.run([
        'mysql', '-u', 'root', '-e',
        f"CREATE DATABASE IF NOT EXISTS {test_db}"
    ])
    
    subprocess.run([
        'mysql', '-u', 'root', test_db, '<', backup_file
    ])
    
    # 2. 验证关键表数据
    conn = mysql.connector.connect(
        host='localhost',
        user='root',
        database=test_db
    )
    cursor = conn.cursor()
    
    tables_to_check = {
        'users': {'min_rows': 1000},
        'orders': {'min_rows': 5000},
        'products': {'min_rows': 100},
    }
    
    for table, config in tables_to_check.items():
        cursor.execute(f"SELECT COUNT(*) FROM {table}")
        count = cursor.fetchone()[0]
        
        if count < config['min_rows']:
            print(f"❌ {table}: Only {count} rows (expected >= {config['min_rows']})")
            return False
        else:
            print(f"✅ {table}: {count} rows")
    
    # 3. 验证数据一致性(抽样检查)
    cursor.execute("SELECT id, email FROM users ORDER BY RAND() LIMIT 10")
    for row in cursor.fetchall():
        print(f"  Sample user: id={row[0]}, email={row[1]}")
    
    cursor.close()
    conn.close()
    
    # 4. 清理测试数据库
    subprocess.run([
        'mysql', '-u', 'root', '-e',
        f"DROP DATABASE {test_db}"
    ])
    
    return True

if __name__ == '__main__':
    backup_file = '/backup/mysql/full_20260513_020000.sql'
    if restore_and_verify(backup_file, 'myapp_db'):
        print("✅ Backup verification passed")
    else:
        print("❌ Backup verification failed")
        # 发送告警
        send_alert("Backup verification failed!")
```

---

## 4. 灾备演练

### 4.1 演练计划

| 演练类型 | 频率 | 参与人员 | 时长 | 目标 |
|---------|------|---------|------|------|
| **桌面推演** | 月度 | 技术团队 | 2 小时 | 熟悉应急流程 |
| **局部演练** | 季度 | 运维+开发 | 4 小时 | 验证单组件故障恢复 |
| **全链路演练** | 半年度 | 全员 | 8 小时 | 验证整体灾备能力 |
| **突袭演练** | 年度 | 值班团队 | 随机 | 检验真实应急响应 |

### 4.2 演练场景示例

#### **场景: 数据库主库宕机演练**

**演练前准备**:
1. 通知相关团队(避免误报)
2. 准备监控 Dashboard
3. 准备回滚方案
4. 选择低峰期(凌晨 2-4 点)

**演练步骤**:

```bash
# 1. 模拟主库故障
ssh mysql-master "sudo systemctl stop mysql"

# 2. 观察 MHA 自动切换
tail -f /var/log/mha/manager.log

# 3. 验证新 Master
mysql -h 192.168.2.1 -e "SHOW MASTER STATUS;"

# 4. 验证应用连接
curl https://api.example.com/health

# 5. 记录切换耗时
echo "Failover time: $(($(date +%s) - START_TIME)) seconds"

# 6. 恢复原主库
ssh mysql-master "sudo systemctl start mysql"
# ... 重新配置为主从
```

**演练评估**:
- ✅ RTO: 实际 2 分钟 < 目标 5 分钟
- ✅ RPO: 数据零丢失
- ✅ 应用自动重连成功
- ⚠️ 告警延迟 30 秒(需优化)

**改进措施**:
1. 优化 MHA 检测间隔(5s → 3s)
2. 增加告警渠道冗余(短信 + 电话)
3. 完善自动化恢复脚本

### 4.3 演练报告模板

```markdown
# 灾备演练报告

## 基本信息
- 演练日期: 2026-05-13
- 演练类型: 数据库主库宕机
- 参与人员: 张三(运维)、李四(DBA)、王五(开发)
- 演练时长: 2 小时

## 演练目标
- 验证 MHA 自动切换功能
- 测试应用自动重连机制
- 评估 RTO/RPO 达标情况

## 演练过程
1. 14:00 - 开始演练,模拟主库宕机
2. 14:00:30 - MHA 检测到故障
3. 14:01:00 - 新 Master 选举完成
4. 14:01:30 - 应用配置更新
5. 14:02:00 - 服务恢复正常

## 关键指标
- RTO: 2 分钟(目标 < 5 分钟) ✅
- RPO: 0 秒(目标 < 1 秒) ✅
- 数据一致性: 100% ✅

## 发现的问题
1. 告警延迟 30 秒
2. 应用重连日志不清晰

## 改进措施
1. 优化 MHA 配置
2. 增强应用日志
3. 下次演练时间: 2026-08-13

## 结论
✅ 演练成功,灾备方案有效
```

---

## 5. 下一步

✅ **已完成**: 灾难恢复方案设计  
➡️ **下一步**: 阅读 [06-automation-ops.md](./06-automation-ops.md) 学习自动化运维  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
