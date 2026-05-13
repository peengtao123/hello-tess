import { defineConfig } from 'vitepress'

export default defineConfig({
  title: '后台管理系统文档',
  description: 'Vue 3 + TypeScript 后台管理系统技术文档',
  
  base: process.env.NODE_ENV === 'production' ? '/hello/' : '/',
  
  // 忽略死链接检查(临时配置,待文档链接修复后可移除)
  ignoreDeadLinks: true,
  
  // 排除不需要构建的文件
  srcExclude: ['**/backend-system-design.md'],
  
  themeConfig: {
    // 顶部导航栏
    nav: [
      { text: '首页', link: '/' },
      { text: '系统架构', link: '/01-architecture/system-overview' },
      { text: '功能模块', link: '/02-modules/functional-modules' },
      { text: '技术实现', link: '/03-implementation/key-implementations' },
      { text: '质量管理', link: '/04-quality/code-quality-guide' },
      { text: '项目管理', link: '/05-management/implementation-plan' }
    ],
    
    // 侧边栏配置
    sidebar: {
      '/01-architecture/': [
        {
          text: '系统架构',
          items: [
            { text: '系统概述', link: '/01-architecture/system-overview' },
            { text: '功能模块设计', link: '/02-modules/functional-modules' },
            { text: '路由设计', link: '/01-architecture/router-design' },
            { text: '状态管理', link: '/01-architecture/state-management' },
            { text: '目录结构', link: '/01-architecture/project-structure' }
          ]
        },
        {
          text: '数据库与实施',
          items: [
            { text: '数据库设计', link: '/01-architecture/database-design' },
            { text: 'Mock 数据方案', link: '/01-architecture/mock-data-design' },
            { text: '实施计划', link: '/01-architecture/implementation-plan' }
          ]
        }
      ],
      '/02-modules/': [
        {
          text: '功能模块',
          items: [
            { text: '模块概览', link: '/02-modules/functional-modules' }
          ]
        }
      ],
      '/03-implementation/': [
        {
          text: '技术实现',
          items: [
            { text: '关键实现', link: '/03-implementation/key-implementations' }
          ]
        }
      ],
      '/04-quality/': [
        {
          text: '代码质量',
          items: [
            { text: '编码规范', link: '/04-quality/code-quality-guide' },
            { text: '测试策略', link: '/04-quality/testing-strategy' },
            { text: '性能优化', link: '/04-quality/performance-optimization' },
            { text: 'Code Review', link: '/04-quality/code-review-guidelines' },
            { text: 'CI 质量门禁', link: '/04-quality/ci-quality-gates' },
            { text: '质量检查清单', link: '/04-quality/quality-checklist' }
          ]
        }
      ],
      '/05-management/': [
        {
          text: '项目管理',
          items: [
            { text: '实施计划', link: '/05-management/implementation-plan' },
            { text: '风险与注意事项', link: '/05-management/risks-and-notes' },
            { text: '后续扩展', link: '/05-management/future-expansion' }
          ]
        }
      ]
    },
    
    // 搜索配置
    search: {
      provider: 'local'
    },
    
    // 社交链接
    socialLinks: [
      { icon: 'github', link: 'https://github.com/your-repo' }
    ],
    
    // 页脚
    footer: {
      message: 'Released under MIT License.',
      copyright: 'Copyright © 2024-present'
    },
    
    // 编辑链接
    editLink: {
      pattern: 'https://github.com/your-repo/edit/main/docs/:path',
      text: '在 GitHub 上编辑此页'
    },
    
    // 最后更新时间
    lastUpdated: {
      text: '最后更新于',
      formatOptions: {
        dateStyle: 'short',
        timeStyle: 'medium'
      }
    },
    
    // 上一页/下一页
    docFooter: {
      prev: '上一页',
      next: '下一页'
    }
  },
  
  // Markdown 配置
  markdown: {
    lineNumbers: true,
    theme: {
      light: 'github-light',
      dark: 'github-dark'
    }
  }
})
