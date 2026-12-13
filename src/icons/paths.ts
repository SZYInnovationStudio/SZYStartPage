/**
 * 图标：24×24 网格、1.6 描边、圆头圆角，全站统一。
 * 全部是手写路径，不依赖图标库，字体切换也不会影响它们。
 */
export const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  /** 滑杆：设置入口 */
  sliders:
    '<path d="M4 7.5h6.5"/><path d="M15.5 7.5H20"/><circle cx="13" cy="7.5" r="2.5"/><path d="M4 16.5h3.5"/><path d="M12.5 16.5H20"/><circle cx="10" cy="16.5" r="2.5"/>',
  /** 图片：壁纸模式 */
  image:
    '<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17.5l4.6-4.6 3.4 3.4 2.4-2.4 4.6 4.6"/>',
  /** 放大镜：简洁模式 */
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  translate:
    '<path d="M4 6.5h9"/><path d="M8.5 4v2.5"/><path d="M12 6.5c-.7 3.4-2.9 6-6.5 7.5"/><path d="M6.5 9.5c1.3 2.1 3.2 3.8 5.6 4.9"/><path d="M13.5 20l3.2-7.5 3.2 7.5"/><path d="M14.7 17.3h4"/>',
  x: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  /** 图钉（描边） */
  pin: '<path d="M9 3.5h6"/><path d="M10 3.5v5.2L7.5 12h9L14 8.7V3.5"/><path d="M12 12v8.5"/>',
  /** 图钉（已固定，实心） */
  pinFilled:
    '<path d="M9 3.5h6" /><path d="M10 3.5v5.2L7.5 12h9L14 8.7V3.5z" fill="currentColor"/><path d="M12 12v8.5"/>',
  trash:
    '<path d="M4.5 7h15"/><path d="M9.5 7V4.8c0-.5.4-.8.8-.8h3.4c.5 0 .8.3.8.8V7"/><path d="M6.5 7l.9 11.2c.05.5.45.8.95.8h7.3c.5 0 .9-.3.95-.8L17.5 7"/>',
  chevronUp: '<path d="M6 14.5l6-6 6 6"/>',
  chevronDown: '<path d="M6 9.5l6 6 6-6"/>',
  external:
    '<path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M18 14v3.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 17.5v-9A1.5 1.5 0 0 1 7.5 7H11"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.2h-4.2"/>',
  upload:
    '<path d="M12 15.5V5"/><path d="M7.5 9.5L12 5l4.5 4.5"/><path d="M5 16.5v2A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M13 6.5l6 5.5-6 5.5"/>',
  /** 回车键提示 */
  enter: '<path d="M18 6v6.5a2 2 0 0 1-2 2H6"/><path d="M9.5 11L6 14.5 9.5 18"/>',
  more: '<circle cx="6" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18" cy="12" r="1.2" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.8v.4"/>',
  bookmark: '<path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-4-6 4V5.5a1 1 0 0 1 1-1z"/>',
  type: '<path d="M5 6.5V5h14v1.5"/><path d="M12 5v14"/><path d="M9 19h6"/>',
  globe:
    '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.2 2.3 3.4 5.2 3.4 8.5s-1.2 6.2-3.4 8.5c-2.2-2.3-3.4-5.2-3.4-8.5S9.8 5.8 12 3.5z"/>',
} as const

export type IconName = keyof typeof ICONS
