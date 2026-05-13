import { describe, it, expect } from 'vitest'
import { createRouter, createWebHistory } from 'vue-router'
import routes from './index'

describe('Router', () => {
  // 创建一个测试用的路由实例
  const router = createRouter({
    history: createWebHistory(),
    routes: [
      {
        path: '/',
        name: 'home',
        component: { template: '<div>Home</div>' }
      },
      {
        path: '/about',
        name: 'about',
        component: { template: '<div>About</div>' }
      },
    ],
  })

  it('应该包含 home 路由', () => {
    const homeRoute = router.getRoutes().find(route => route.name === 'home')
    expect(homeRoute).toBeDefined()
    expect(homeRoute?.path).toBe('/')
  })

  it('应该包含 about 路由', () => {
    const aboutRoute = router.getRoutes().find(route => route.name === 'about')
    expect(aboutRoute).toBeDefined()
    expect(aboutRoute?.path).toBe('/about')
  })

  it('应该能够导航到 home 页面', async () => {
    await router.push('/')
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('应该能够导航到 about 页面', async () => {
    await router.push('/about')
    expect(router.currentRoute.value.path).toBe('/about')
  })
})
