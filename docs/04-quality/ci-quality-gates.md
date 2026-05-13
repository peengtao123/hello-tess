# 持续集成与质量门禁

> 本文档定义 CI/CD 流程、质量门禁配置和自动化报告生成策略，确保代码质量在交付前得到充分验证。

---

## 📋 目录

1. [CI/CD 流程设计](#cicd-流程设计)
2. [质量门禁配置](#质量门禁配置)
3. [SonarQube / CodeClimate 集成](#sonarqube--codeclimate-集成)
4. [自动化报告生成](#自动化报告生成)
5. [失败处理策略](#失败处理策略)

---

## CI/CD 流程设计

### 1. 完整 CI/CD 流程图

```
开发者提交代码
    ↓
触发 CI Pipeline
    ↓
┌─────────────────────┐
│  Stage 1: 代码检查   │
│  - ESLint           │
│  - TypeScript 检查   │
│  - Prettier 格式化   │
└─────────┬───────────┘
          ↓ 通过？
┌─────────────────────┐
│  Stage 2: 单元测试   │
│  - Vitest           │
│  - 覆盖率检查        │
└─────────┬───────────┘
          ↓ 通过？
┌─────────────────────┐
│  Stage 3: E2E 测试   │
│  - Playwright       │
│  - 关键路径测试      │
└─────────┬───────────┘
          ↓ 通过？
┌─────────────────────┐
│  Stage 4: 构建       │
│  - Vite Build       │
│  - Bundle 分析       │
└─────────┬───────────┘
          ↓ 通过？
┌─────────────────────┐
│  Stage 5: 质量扫描   │
│  - SonarQube        │
│  - 安全扫描          │
└─────────┬───────────┘
          ↓ 通过？
    合并到主分支
    ↓
触发 CD Pipeline
    ↓
部署到测试环境 → 自动化测试 → 部署到生产环境
```

### 2. GitHub Actions 配置

#### 基础 CI 流程

```yaml
# .github/workflows/ci.yml
name: CI Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  # Stage 1: 代码检查
  lint:
    name: Code Linting
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run ESLint
        run: npm run lint
      
      - name: Type check
        run: npm run type-check

  # Stage 2: 单元测试
  test-unit:
    name: Unit Tests
    runs-on: ubuntu-latest
    needs: lint
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run unit tests
        run: npm run test:unit -- --coverage
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          file: ./coverage/lcov.info
          flags: unittests
          name: codecov-umbrella

  # Stage 3: E2E 测试
  test-e2e:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: lint
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright browsers
        run: npx playwright install --with-deps
      
      - name: Build application
        run: npm run build
      
      - name: Run E2E tests
        run: npm run test:e2e
      
      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/

  # Stage 4: 构建
  build:
    name: Build Application
    runs-on: ubuntu-latest
    needs: [test-unit, test-e2e]
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build
        run: npm run build
      
      - name: Check bundle size
        uses: preactjs/compressed-size-action@v2
        with:
          pattern: './dist/**/*.{js,css,html}'
      
      - name: Upload build artifacts
        uses: actions/upload-artifact@v3
        with:
          name: dist
          path: dist/

  # Stage 5: 质量扫描
  quality-scan:
    name: Quality Scan
    runs-on: ubuntu-latest
    needs: build
    steps:
      - uses: actions/checkout@v3
        with:
          fetch-depth: 0
      
      - name: SonarQube Scan
        uses: SonarSource/sonarqube-scan-action@master
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
          SONAR_HOST_URL: ${{ secrets.SONAR_HOST_URL }}
```

### 3. 分支策略

```
main (生产分支)
  ↑
  | Merge (PR + CI 通过)
  |
develop (开发分支)
  ↑
  | Merge (PR + CI 通过)
  |
feature/* (功能分支)
  ↑
  | 开发中...
  |
hotfix/* (紧急修复分支)
```

**规则**:
- `main`: 保护分支，只能通过 PR 合并，必须通过所有 CI 检查
- `develop`: 日常开发分支，需要通过基础 CI 检查
- `feature/*`: 功能开发分支，自由提交
- `hotfix/*`: 紧急修复分支，快速通道

---

## 质量门禁配置

### 1. ESLint 门禁

```typescript
// eslint.config.ts
export default [
  {
    rules: {
      // 错误级别（阻止提交）
      'no-console': 'error',
      'no-debugger': 'error',
      'no-unused-vars': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-imports': 'error',
      'vue/no-parsing-error': 'error',
      
      // 警告级别（提醒但不阻止）
      'complexity': ['warn', { max: 10 }],
      'max-depth': ['warn', { max: 3 }],
      'max-lines-per-function': ['warn', { max: 50 }],
      'max-statements': ['warn', { max: 20 }],
    }
  }
]
```

### 2. 测试覆盖率门禁

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      thresholds: {
        global: {
          statements: 70,    // 语句覆盖率 ≥ 70%
          branches: 65,      // 分支覆盖率 ≥ 65%
          functions: 70,     // 函数覆盖率 ≥ 70%
          lines: 70          // 行覆盖率 ≥ 70%
        },
        // 特定文件的更高要求
        perFile: {
          'src/utils/**/*.ts': {
            statements: 90,
            branches: 85,
            functions: 90,
            lines: 90
          },
          'src/stores/**/*.ts': {
            statements: 80,
            branches: 75,
            functions: 80,
            lines: 80
          }
        }
      },
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.d.ts',
        '**/*.config.*',
        'e2e/**',
        '**/*.spec.ts'
      ]
    }
  }
})
```

### 3. TypeScript 类型检查门禁

```json
// tsconfig.app.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

```bash
# package.json scripts
{
  "scripts": {
    "type-check": "vue-tsc --noEmit"
  }
}
```

### 4. Bundle Size 门禁

```yaml
# .github/workflows/bundle-size.yml
name: Bundle Size Check

on: [pull_request]

jobs:
  size:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      
      - run: npm ci
      - run: npm run build
      
      - uses: preactjs/compressed-size-action@v2
        with:
          repo-token: ${{ secrets.GITHUB_TOKEN }}
          pattern: './dist/**/*.{js,css,html}'
          compression: 'gzip'
          
          # 设置大小限制
          maximum-size: '500kb'
          maximum-increase: '50kb'
```

### 5. 性能门禁（Lighthouse CI）

```yaml
# .github/workflows/lighthouse.yml
name: Lighthouse CI

on: [pull_request]

jobs:
  lighthouse:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
      
      - run: npm ci
      - run: npm run build
      
      - name: Serve dist folder
        run: npx serve -l 3000 dist &
      
      - name: Run Lighthouse CI
        uses: treosh/lighthouse-ci-action@v9
        with:
          urls: |
            http://localhost:3000/
          configPath: './lighthouserc.json'
          uploadArtifacts: true
          temporaryPublicStorage: true
```

```json
// lighthouserc.json
{
  "ci": {
    "collect": {
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", {"minScore": 0.9}],
        "categories:accessibility": ["error", {"minScore": 0.9}],
        "categories:best-practices": ["error", {"minScore": 0.9}],
        "categories:seo": ["warn", {"minScore": 0.8}],
        
        "first-contentful-paint": ["error", {"maxNumericValue": 1800}],
        "largest-contentful-paint": ["error", {"maxNumericValue": 2500}],
        "total-blocking-time": ["error", {"maxNumericValue": 200}],
        "cumulative-layout-shift": ["error", {"maxNumericValue": 0.1}]
      }
    }
  }
}
```

---

## SonarQube / CodeClimate 集成

### 1. SonarQube 配置

#### 项目配置

```properties
# sonar-project.properties
sonar.projectKey=my-vue-app
sonar.projectName=My Vue Application
sonar.projectVersion=1.0

# 源代码路径
sonar.sources=src
sonar.tests=src
sonar.test.inclusions=**/*.spec.ts

# TypeScript 配置
sonar.typescript.lcov.reportPaths=coverage/lcov.info
sonar.eslint.reportPaths=eslint-report.json

# 排除项
sonar.exclusions=**/node_modules/**,**/dist/**,**/*.config.*,**/*.d.ts
sonar.test.exclusions=**/*.spec.ts

# 编码
sonar.sourceEncoding=UTF-8
```

#### GitHub Actions 集成

```yaml
# .github/workflows/sonarqube.yml
name: SonarQube Scan

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  sonarqube:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
        with:
          fetch-depth: 0
      
      - name: SonarQube Scan
        uses: SonarSource/sonarqube-scan-action@master
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
          SONAR_HOST_URL: ${{ secrets.SONAR_HOST_URL }}
      
      - name: Wait for Quality Gate
        uses: SonarSource/sonarqube-quality-gate-action@master
        timeout-minutes: 5
        env:
          SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
```

#### 质量门禁规则

在 SonarQube 平台配置：

```
新代码质量门禁:
- 代码覆盖率 ≥ 70%
- 重复率 ≤ 3%
- 技术债务比率 ≤ 5%
- 严重问题 = 0
- 阻断问题 = 0

整体质量门禁:
- 可靠性评级 ≥ A
- 安全性评级 ≥ A
- 可维护性评级 ≥ A
```

### 2. CodeClimate 配置

```yaml
# .codeclimate.yml
version: "2"

# 检查配置
checks:
  argument-count:
    enabled: true
    config:
      threshold: 4
  
  complex-logic:
    enabled: true
    config:
      threshold: 4
  
  file-lines:
    enabled: true
    config:
      threshold: 300
  
  method-complexity:
    enabled: true
    config:
      threshold: 5
  
  method-lines:
    enabled: true
    config:
      threshold: 50
  
  nested-control-flow:
    enabled: true
    config:
      threshold: 4
  
  return-statements:
    enabled: true
    config:
      threshold: 4
  
  similar-code:
    enabled: true
    config:
      threshold: # 语言默认
  
  identical-code:
    enabled: true
    config:
      threshold: # 语言默认

# 插件配置
plugins:
  eslint:
    enabled: true
    channel: "eslint-8"
  
  duplication:
    enabled: true
    config:
      languages:
        typescript:
  
  fixme:
    enabled: true

# 排除模式
exclude_patterns:
  - "dist/"
  - "node_modules/"
  - "**/*.spec.ts"
  - "**/*.test.ts"
  - "**/*.d.ts"
  - "**/*.config.*"
  - "coverage/"
```

---

## 自动化报告生成

### 1. 测试报告

```yaml
# 在 CI 中生成并上传测试报告
- name: Generate test report
  if: always()
  run: |
    npm run test:unit -- --reporter=json --outputFile=test-results.json
  
- name: Upload test results
  if: always()
  uses: actions/upload-artifact@v3
  with:
    name: test-results
    path: |
      test-results.json
      coverage/
      playwright-report/
```

### 2. 覆盖率报告

```bash
# 生成 HTML 覆盖率报告
npm run test:unit -- --coverage --reporter=html

# 转换为 Badge
npx istanbul-badges-readme --readmeDir=.
```

在 README 中展示：

```markdown
## 测试覆盖率

| Statements | Branches | Functions | Lines |
|------------|----------|-----------|-------|
| ![Statements](https://img.shields.io/badge/statements-75%25-brightgreen.svg) | ![Branches](https://img.shields.io/badge/branches-68%25-yellow.svg) | ![Functions](https://img.shields.io/badge/functions-72%25-brightgreen.svg) | ![Lines](https://img.shields.io/badge/lines-74%25-brightgreen.svg) |
```

### 3. Bundle 分析报告

```yaml
- name: Bundle Analysis
  uses: webpack-contrib/webpack-bundle-analyzer@v1
  with:
    stats-file: 'dist/stats.json'
```

### 4. 综合质量报告

```yaml
# .github/workflows/quality-report.yml
name: Quality Report

on:
  workflow_run:
    workflows: ["CI Pipeline"]
    types:
      - completed

jobs:
  report:
    runs-on: ubuntu-latest
    if: ${{ github.event.workflow_run.conclusion == 'success' }}
    steps:
      - name: Download artifacts
        uses: actions/download-artifact@v3
      
      - name: Generate quality report
        run: |
          echo "## Quality Report" > report.md
          echo "" >> report.md
          echo "### Test Coverage" >> report.md
          cat coverage/summary.txt >> report.md
          echo "" >> report.md
          echo "### Bundle Size" >> report.md
          cat bundle-size.txt >> report.md
          echo "" >> report.md
          echo "### Lighthouse Scores" >> report.md
          cat lighthouse-scores.json >> report.md
      
      - name: Comment on PR
        uses: actions/github-script@v6
        with:
          script: |
            const fs = require('fs')
            const report = fs.readFileSync('report.md', 'utf8')
            github.rest.issues.createComment({
              issue_number: context.payload.workflow_run.pull_requests[0].number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: report
            })
```

---

## 失败处理策略

### 1. 分级处理机制

#### 🔴 阻断级别（必须立即修复）

**触发条件**:
- ESLint 错误
- TypeScript 类型错误
- 单元测试失败
- 构建失败

**处理方式**:
```yaml
# CI 配置
jobs:
  lint:
    continue-on-error: false  # 失败则停止
    
  test:
    needs: lint
    continue-on-error: false
```

**响应时间**: 立即修复，不得合并

#### 🟡 警告级别（需要关注）

**触发条件**:
- 测试覆盖率下降 > 5%
- Bundle 大小增长 > 10%
- Lighthouse 分数下降
- 代码复杂度超标

**处理方式**:
```yaml
# 允许继续但发出警告
jobs:
  coverage-check:
    continue-on-error: true  # 不阻断流程
    
  bundle-size:
    continue-on-error: true
```

**响应时间**: 24 小时内说明原因或修复

#### 🟢 提示级别（建议优化）

**触发条件**:
- 代码风格建议
- 性能优化建议
- 最佳实践提醒

**处理方式**: 在 PR 评论中提示，不阻断流程

### 2. 自动重试机制

```yaml
# 对于不稳定的测试，允许自动重试
jobs:
  test-e2e:
    runs-on: ubuntu-latest
    strategy:
      max-parallel: 1
      matrix:
        shardIndex: [1, 2, 3]
        shardTotal: [3]
    
    steps:
      - name: Run E2E tests with retry
        uses: nick-fields/retry@v2
        with:
          timeout_minutes: 10
          max_attempts: 3
          command: npm run test:e2e -- --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }}
```

### 3. 失败通知

```yaml
# Slack 通知
- name: Notify on failure
  if: failure()
  uses: slackapi/slack-github-action@v1
  with:
    payload: |
      {
        "text": "❌ CI Failed: ${{ github.repository }}\nBranch: ${{ github.ref }}\nAuthor: ${{ github.actor }}\nURL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}"
      }
  env:
    SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

### 4. 跳过 CI 的特殊情况

```bash
# 在 commit message 中添加 [skip ci] 跳过 CI
git commit -m "docs: update README [skip ci]"

# 或在 PR 描述中标记
<!-- [skip ci] -->
```

**适用场景**:
- 仅文档更新
- 配置文件微调
- 注释修改

---

## 📊 质量指标监控

### Dashboard 示例

```yaml
# 使用 GitHub Insights 或第三方工具
metrics:
  - name: Build Success Rate
    query: success_rate_30d
    threshold: 95%
  
  - name: Average Test Duration
    query: avg_test_duration
    threshold: < 10min
  
  - name: Code Coverage Trend
    query: coverage_trend_7d
    threshold: stable or increasing
  
  - name: PR Review Time
    query: avg_review_time
    threshold: < 24h
```

### 周报自动生成

```yaml
# .github/workflows/weekly-report.yml
name: Weekly Quality Report

on:
  schedule:
    - cron: '0 9 * * 1'  # 每周一上午 9 点

jobs:
  report:
    runs-on: ubuntu-latest
    steps:
      - name: Generate weekly report
        uses: actions/github-script@v6
        with:
          script: |
            // 收集本周数据
            const metrics = await getMetrics()
            
            // 生成报告
            const report = `
            ## Weekly Quality Report
            
            ### Summary
            - Total PRs: ${metrics.prs}
            - Merged PRs: ${metrics.merged}
            - Build Success Rate: ${metrics.buildRate}%
            - Average Coverage: ${metrics.coverage}%
            
            ### Issues
            ${metrics.issues.map(i => `- ${i}`).join('\n')}
            
            ### Recommendations
            ${metrics.recommendations.map(r => `- ${r}`).join('\n')}
            `
            
            // 发送到团队频道
            await sendToSlack(report)
```

---

## 🎯 实施建议

### 第一阶段：基础门禁（1周）
- [ ] 配置 ESLint 自动检查
- [ ] 配置 TypeScript 类型检查
- [ ] 运行单元测试并设置覆盖率阈值
- [ ] 配置 GitHub Actions 基础流程

### 第二阶段：进阶门禁（2周）
- [ ] 集成 SonarQube / CodeClimate
- [ ] 配置 Bundle Size 检查
- [ ] 添加 E2E 测试
- [ ] 设置 Lighthouse CI

### 第三阶段：完善优化（持续）
- [ ] 优化 CI 速度（缓存、并行）
- [ ] 完善失败通知机制
- [ ] 建立质量 Dashboard
- [ ] 定期回顾和调整门禁规则

---

## 📚 相关资源

- [GitHub Actions Docs](https://docs.github.com/en/actions)
- [SonarQube Documentation](https://docs.sonarqube.org/)
- [Code Climate Docs](https://docs.codeclimate.com/)
- [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci)
- [Codecov](https://docs.codecov.com/)

---

> 💡 **提示**: 质量门禁不是阻碍开发的障碍，而是保障质量的守护者！
