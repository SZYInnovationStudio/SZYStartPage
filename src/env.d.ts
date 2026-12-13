/// <reference types="vite/client" />

// 商店版只请求浏览器默认搜索接口，不读取标签页或浏览记录。
declare const chrome: {
  search: { query(options: { text: string; disposition: 'NEW_TAB' }): Promise<void> }
}
