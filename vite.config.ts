import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { existsSync, readFileSync } from 'node:fs'

// base 用相对路径：构建产物可以直接丢到 GitHub Pages 子路径、任意静态目录，甚至本地双击打开。
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    vue(),
    {
      name: 'local-start-page',
      apply: 'build',
      // 只给网页版附带自用版 ZIP，避免扩展包内递归包含旧包。
      generateBundle() {
        if (mode === 'extension' || mode === 'store') return
        const fileName = 'plugin.zip'
        if (existsSync(fileName)) this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) })
      },
      // file:// 无法跨源导入 ES 模块。构建时仅生成一个经典脚本，保留 defer 的执行时机。
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          return html
            .replace('<script type="module" crossorigin src=', '<script defer src=')
            .replaceAll('<link rel="stylesheet" crossorigin href=', '<link rel="stylesheet" href=')
        },
      },
    },
  ],
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
    cssTarget: 'safari14',
    chunkSizeWarningLimit: 400,
  },
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
}))
