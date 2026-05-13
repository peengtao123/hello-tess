import { describe, it, expect } from 'vitest'

import { mount } from '@vue/test-utils'
import HelloWorld from '../HelloWorld.vue'

describe('HelloWorld', () => {
  it('renders properly', () => {
    const wrapper = mount(HelloWorld, { props: { msg: 'Hello Vitest' } })
    expect(wrapper.text()).toContain('Hello Vitest')

    expect(wrapper.find('h1').text()).toBe('Hello Vitest')
    expect(wrapper.find('p').text()).toBe('Welcome to your Vue.js + TypeScript app')
    expect(wrapper.find('button').text()).toBe('count is 0')

    wrapper.find('button').trigger('click')
    expect(wrapper.find('button').text()).toBe('count is 1')
    wrapper.find('button').trigger('click')
    expect(wrapper.find('button').text()).toBe('count is 2')
  })
})
