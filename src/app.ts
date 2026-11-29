import { createApp } from 'vue'

import './app.scss'

const App = createApp({
  onShow(/* options */) {
    // 小程序启动或从后台进入前台时触发
  },
  // 入口组件不需要实现 render 方法，即使实现了也会被 Taro 覆盖
})

export default App
