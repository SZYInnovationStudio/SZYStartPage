import type { Engine, EngineId } from '../types'
import { storeBuild } from './site'
import googleIcon from '../../icons/www.google.com.ico'
import bingIcon from '../../icons/www.bing.com.ico'
import baiduIcon from '../../icons/www.baidu.com.ico'
import duckduckgoIcon from '../../icons/duckduckgo.com.ico'
import yandexIcon from '../../icons/yandex.com.ico'
import sogouIcon from '../../icons/www.sogou.com.png'

// 图标随应用一起打包，切换引擎时不向搜索服务发送请求。
export const ENGINES: Engine[] = storeBuild ? [] : [
  {
    id: 'google',
    name: 'Google',
    icon: googleIcon,
    build: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'bing',
    name: 'Bing',
    icon: bingIcon,
    build: (q) => `https://www.bing.com/search?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'baidu',
    name: '百度',
    icon: baiduIcon,
    build: (q) => `https://www.baidu.com/s?wd=${encodeURIComponent(q)}`,
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    icon: duckduckgoIcon,
    build: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  },
  {
    id: 'yandex',
    name: 'Yandex',
    icon: yandexIcon,
    build: (q) => `https://yandex.com/search/?text=${encodeURIComponent(q)}`,
  },
  {
    id: 'sogou',
    name: '搜狗',
    icon: sogouIcon,
    build: (q) => `https://www.sogou.com/web?query=${encodeURIComponent(q)}`,
  },
]

export function getEngine(id: EngineId): Engine {
  return ENGINES.find((engine) => engine.id === id) ?? ENGINES[0]
}
