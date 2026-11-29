import { ref } from 'vue'

import { getAppConfig } from './api'

/**
 * 品牌信息以服务端 app-config 为准，前端不写死品牌名。
 * 接口不可用（H5 跨域 / 未配置）时用兜底值，保证页面不出现空白品牌。
 */
export const BRAND_FALLBACK = '水到家'

export const brandName = ref(BRAND_FALLBACK)
export const brandHotline = ref('')
export const brandDeliveryNotice = ref('')

let loaded = false
let pending: Promise<void> | null = null

/** 多次调用只请求一次，页面可放心在 onMounted 里调 */
export function loadBrand(force = false): Promise<void> {
  if (loaded && !force) return Promise.resolve()
  if (pending && !force) return pending

  pending = getAppConfig()
    .then((cfg) => {
      if (!cfg) return
      if (cfg.appName) brandName.value = cfg.appName
      if (cfg.serviceHotline) brandHotline.value = cfg.serviceHotline
      if (cfg.deliveryNotice) brandDeliveryNotice.value = cfg.deliveryNotice
      loaded = true
    })
    .finally(() => {
      pending = null
    })

  return pending
}
