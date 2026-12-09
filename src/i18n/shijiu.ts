import { createI18n } from 'vue-i18n'
import messages from './zh-CN'

export const shijiuI18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  messages: { 'zh-CN': messages },
})
