import { createApp } from 'vue'

import './app.scss'
import { ensureSession } from './services/auth'

const App = createApp({
  onLaunch() {
    // 启动即静默登录：选品、下单等接口都要求登录态，不能等用户手动点登录
    ensureSession()
  },
  onShow(/* options */) {
    // 小程序启动或从后台进入前台时触发
  },
  // 入口组件不需要实现 render 方法，即使实现了也会被 Taro 覆盖
})

export default App
