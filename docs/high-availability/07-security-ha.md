# 高可用方案 - 安全高可用

## 📖 文档说明

本文档介绍 DDoS 防护、数据安全、访问控制等安全高可用方案。

**前置阅读**: [06-automation-ops.md](./06-automation-ops.md)  
**后续阅读**: [08-cost-optimization.md](./08-cost-optimization.md)

---

## 1. DDoS 防护

### 1.1 防护层级

```
Layer 7 (应用层)
├── WAF(Web Application Firewall)
├── 速率限制(Rate Limiting)
└── IP 黑白名单

Layer 4 (传输层)
├── SYN Flood 防护
├── UDP Flood 防护
└── 连接数限制

Layer 3 (网络层)
├── ICMP Flood 防护
├── IP 碎片攻击防护
└── 云厂商 Anti-DDoS Pro
```

### 1.2 WAF 配置(阿里云)

```yaml
防护规则:
  SQL注入防护: 启用
  XSS防护: 启用
  CC攻击防护: 
    - 频率阈值: 100 次/秒/IP
    - 封禁时长: 10 分钟
  Bot管理:
    - 搜索引擎白名单: 允许
    - 恶意爬虫: 拦截
  
IP 黑名单:
  - 192.168.1.100 (已知攻击源)
  
地域封禁:
  - 海外流量: 限制(根据业务需求)
```

### 1.3 Nginx 速率限制

```nginx
http {
    # 定义限流区域
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_conn_zone $binary_remote_addr zone=conn:10m;
    
    server {
        location /api/ {
            # 请求频率限制
            limit_req zone=api burst=20 nodelay;
            
            # 连接数限制
            limit_conn conn 100;
            
            # 超限返回 429
            limit_req_status 429;
            limit_conn_status 429;
            
            proxy_pass http://backend;
        }
    }
}
```

---

## 2. 数据安全

### 2.1 HTTPS/TLS 配置

```nginx
server {
    listen 443 ssl http2;
    
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    
    # 强制 TLS 1.2+
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256';
    ssl_prefer_server_ciphers on;
    
    # HSTS(强制 HTTPS)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    
    # OCSP Stapling
    ssl_stapling on;
    ssl_stapling_verify on;
}
```

### 2.2 证书自动续期(Let's Encrypt)

```bash
# Certbot 安装
apt-get install certbot python3-certbot-nginx

# 申请证书
certbot --nginx -d example.com -d www.example.com

# 自动续期(Cron Job)
0 0 1 * * certbot renew --quiet && systemctl reload nginx
```

### 2.3 数据加密

#### **传输中加密**

```yaml
数据库连接:
  MySQL: SSL 模式 REQUIRE
  Redis: TLS 启用
  
内部服务通信:
  mTLS(双向认证)
  Istio Service Mesh 自动加密
```

#### **静态数据加密**

```yaml
磁盘加密:
  AWS EBS: 启用加密
  阿里云云盘: 启用加密
  
数据库加密:
  MySQL TDE(透明数据加密)
  字段级加密(敏感信息)
  
备份加密:
  AES-256 加密
  密钥管理: KMS
```

### 2.4 密钥管理(KMS)

```typescript
// 使用 AWS KMS 解密
import { KMSClient, DecryptCommand } from '@aws-sdk/client-kms'

const kms = new KMSClient({ region: 'cn-north-1' })

async function decryptSecret(ciphertext: string): Promise<string> {
  const command = new DecryptCommand({
    CiphertextBlob: Buffer.from(ciphertext, 'base64'),
  })
  
  const response = await kms.send(command)
  return response.Plaintext?.toString() || ''
}

// 使用示例
const dbPassword = await decryptSecret(process.env.ENCRYPTED_DB_PASSWORD)
```

---

## 3. 访问控制

### 3.1 RBAC(基于角色的访问控制)

```yaml
角色定义:
  Admin:
    - 所有权限
  
  Developer:
    - 读取日志
    - 部署应用
    - 查看监控
  
  Viewer:
    - 只读权限
    - 查看 Dashboard
```

**Kubernetes RBAC 配置**:

```yaml
# k8s/rbac.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  namespace: production
  name: developer-role
rules:
- apiGroups: ["apps"]
  resources: ["deployments", "pods"]
  verbs: ["get", "list", "watch", "create", "update"]
- apiGroups: [""]
  resources: ["pods/log"]
  verbs: ["get", "list"]

---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: developer-binding
  namespace: production
subjects:
- kind: User
  name: developer@example.com
  apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: developer-role
  apiGroup: rbac.authorization.k8s.io
```

### 3.2 网络策略(NetworkPolicy)

```yaml
# 只允许 Web Server 访问 App Server
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-web-to-app
  namespace: production
spec:
  podSelector:
    matchLabels:
      app: api-server
  
  policyTypes:
  - Ingress
  
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: web-server
    ports:
    - protocol: TCP
      port: 3000
```

---

## 4. 审计与合规

### 4.1 审计日志

```yaml
记录内容:
  - 用户登录/登出
  - 权限变更
  - 数据访问(敏感操作)
  - 配置修改
  - 部署操作
  
保留周期:
  - 至少 180 天
  - 金融行业: 至少 5 年
  
存储位置:
  - SIEM 系统(Splunk/ELK)
  - 不可篡改存储(WORM)
```

### 4.2 合规检查清单

```markdown
等保 2.0(三级):
  - [ ] 身份鉴别(双因素认证)
  - [ ] 访问控制(最小权限原则)
  - [ ] 安全审计(日志留存 6 个月)
  - [ ] 入侵防范(WAF + IDS)
  - [ ] 数据完整性(校验和)
  - [ ] 数据保密性(加密存储)
  - [ ] 备份恢复(定期演练)

GDPR:
  - [ ] 数据最小化
  - [ ] 用户同意管理
  - [ ] 数据删除权
  - [ ] 数据可携带权
  - [ ]  breach 通知(72 小时内)
```

---

## 5. 安全最佳实践

### ✅ Do's

1. **最小权限原则**: 只授予必要权限
2. **定期轮换密钥**: 每 90 天更换一次
3. **多因素认证(MFA)**: 关键操作必须 MFA
4. **漏洞扫描**: 每周自动扫描
5. **渗透测试**: 每季度一次
6. **安全培训**: 全员安全意识培训

### ❌ Don'ts

1. **不要硬编码密码**: 使用 Secret/KMS
2. **不要暴露敏感端口**: SSH/RDP 仅限堡垒机
3. **不要忽略安全告警**: 立即响应
4. **不要使用默认密码**: 强密码策略
5. **不要在日志中记录敏感信息**: 脱敏处理

---

## 6. 下一步

✅ **已完成**: 安全高可用设计  
➡️ **下一步**: 阅读 [08-cost-optimization.md](./08-cost-optimization.md) 学习成本优化  

---

**文档版本**: v1.0  
**最后更新**: 2026-05-13  
**维护者**: 技术架构团队
