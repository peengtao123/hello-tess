import { mount } from "@vue/test-utils";
import { describe,expect,it } from "vitest";
import FormHello from "../FormHello.vue";

describe("HelloForm", ()=>{
    it("should render", ()=>{
        const aa = mount(FormHello)
        expect(aa.text()).toContain("Hello World")
    })
})