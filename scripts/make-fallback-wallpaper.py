"""生成内置回退壁纸 public/wallpapers/fallback.jpg。

只在 Bing 接口读不到时使用，所以它必须足够安静：低饱和、低对比、没有可辨认的形状，
像一张失焦的雾景。脚本是确定性的（固定随机种子），重新运行会得到同样的图。

用法: python3 scripts/make-fallback-wallpaper.py
"""

from pathlib import Path

import numpy as np
from PIL import Image

W, H = 2560, 1440
OUT = Path(__file__).resolve().parent.parent / "public" / "wallpapers" / "fallback.jpg"

rng = np.random.default_rng(7)


def fbm(octaves: int = 5, base: int = 4) -> np.ndarray:
    """分形噪声：多个尺度的平滑随机叠加，得到云雾般的起伏。"""
    out = np.zeros((H, W))
    amplitude = 1.0
    total = 0.0
    for octave in range(octaves):
        gh = max(2, base * 2**octave)
        gw = max(2, int(gh * W / H))
        grid = rng.random((gh, gw))
        layer = Image.fromarray((grid * 255).astype("uint8")).resize((W, H), Image.BICUBIC)
        out += np.asarray(layer, dtype=float) / 255 * amplitude
        total += amplitude
        amplitude *= 0.5
    return out / total


noise = fbm()
y = np.linspace(0, 1, H)[:, None]

# 上暗下亮的柔和过渡 + 云雾起伏，整体落在中低亮度
lum = 0.40 - 0.20 * y + 0.22 * (noise - 0.5)
# 地平线附近稍微提亮一点，像远处的雾光
lum += 0.07 * np.exp(-(((y - 0.62) / 0.16) ** 2))

# 低饱和的冷灰偏蓝
r = lum * 0.90 + 0.015
g = lum * 0.96 + 0.030
b = lum * 1.05 + 0.050
image = np.stack([r, g, b], axis=-1)

# 细颗粒，避免大面积色带
image = np.clip(image + rng.normal(0, 0.011, (H, W, 1)), 0, 1)

OUT.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray((image * 255).astype("uint8")).save(OUT, quality=82, optimize=True)

print(f"{OUT} 已生成，平均亮度 {float(lum.mean()):.3f}")
