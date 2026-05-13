import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HelloWorld from './HelloWorld.vue'

describe('HelloWorld', () => {
  it('应该正确渲染传入的 msg 属性', () => {
    const message = 'Hello Vue 3'
    const wrapper = mount(HelloWorld, {
      props: {
        msg: message
      }
    })
    
    expect(wrapper.text()).toContain(message)
  })

  it('应该包含 Vite 链接', () => {
    const wrapper = mount(HelloWorld, {
      props: {
        msg: 'Test'
      }
    })
    
    const viteLink = wrapper.find('a[href="https://vite.dev/"]')
    expect(viteLink.exists()).toBe(true)
    expect(viteLink.text()).toContain('Vite')
  })

  it('应该包含 Vue 链接', () => {
    const wrapper = mount(HelloWorld, {
      props: {
        msg: 'Test'
      }
    })
    
    const vueLink = wrapper.find('a[href="https://vuejs.org/"]')
    expect(vueLink.exists()).toBe(true)
    expect(vueLink.text()).toContain('Vue 3')
  })

  it('应该应用正确的 CSS 类', () => {
    const wrapper = mount(HelloWorld, {
      props: {
        msg: 'Test'
      }
    })
    
    const h1 = wrapper.find('h1')
    expect(h1.classes()).toContain('green')
  })
})
