"""重新生成自托管字体与 src/styles/fonts.css。

仓库里已经带了生成结果，正常使用不需要执行本脚本。
只有在需要升级字体版本或调整切片范围时才需要：

    npm i -D --no-save @fontsource-variable/inter @fontsource-variable/rubik \\
        @fontsource-variable/noto-sans-sc @fontsource-variable/noto-serif-sc
    python3 scripts/build-fonts.py

依赖：python3 + fonttools + brotli（读 woff2 用）。

与直接照搬 fontsource 的 CSS 相比，这里多做了一步：
每个分片的 unicode-range 不取包里的声明，而是读该分片真实的 cmap 覆盖范围。
包里为了兼容 Google Fonts 的分片规则，会列出大量实际没有字形的码位（尤其 emoji 段），
照搬会让 fonts.css 膨胀到 220 KB；按 cmap 收敛之后只保留真正有字形的区间。

字体全部为 SIL Open Font License 1.1，许可证随文件写入 public/fonts/<family>/LICENSE.txt。
"""

from __future__ import annotations

import re
import shutil
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
NODE_MODULES = ROOT / "node_modules"
OUT_DIR = ROOT / "public" / "fonts"
CSS_OUT = ROOT / "src" / "styles" / "fonts.css"

# only: 只保留这些子集；None 表示保留全部分片
FAMILIES = [
    {"pkg": "@fontsource-variable/inter", "dir": "inter", "family": "Inter", "only": {"latin", "latin-ext"}},
    {"pkg": "@fontsource-variable/rubik", "dir": "rubik", "family": "Rubik", "only": {"latin", "latin-ext"}},
    {"pkg": "@fontsource-variable/noto-sans-sc", "dir": "noto-sans-sc", "family": "Noto Sans SC", "only": None},
    {"pkg": "@fontsource-variable/noto-serif-sc", "dir": "noto-serif-sc", "family": "Noto Serif SC", "only": None},
]

FACE_RE = re.compile(r"@font-face\s*{[^}]*}")
URL_RE = re.compile(r"url\(\./files/([^)]+\.woff2)\)")


def pick(face: str, name: str) -> str | None:
    match = re.search(rf"{name}:\s*([^;]+);", face)
    return match.group(1).strip() if match else None


def compact_ranges(path: Path) -> str:
    """把分片真实覆盖的码位压成连续的 unicode-range。"""
    cmap = TTFont(str(path), lazy=True).getBestCmap()
    codepoints = sorted(cmap)
    if not codepoints:
        return ""

    ranges: list[str] = []
    start = prev = codepoints[0]
    for code in codepoints[1:]:
        if code == prev + 1:
            prev = code
            continue
        ranges.append(format_range(start, prev))
        start = prev = code
    ranges.append(format_range(start, prev))
    return ",".join(ranges)


def format_range(start: int, end: int) -> str:
    return f"U+{start:x}" if start == end else f"U+{start:x}-{end:x}"


def main() -> int:
    blocks: list[str] = []
    total_bytes = 0

    for spec in FAMILIES:
        pkg_dir = NODE_MODULES / spec["pkg"]
        if not pkg_dir.exists():
            print(f"缺少 {spec['pkg']}，请先安装（见脚本顶部说明）", file=sys.stderr)
            return 1

        css = (pkg_dir / "wght.css").read_text(encoding="utf-8")
        out_dir = OUT_DIR / spec["dir"]
        if out_dir.exists():
            shutil.rmtree(out_dir)
        out_dir.mkdir(parents=True)

        kept = 0
        for face in FACE_RE.findall(css):
            url = URL_RE.search(face)
            if not url:
                continue
            filename = url.group(1)
            # 文件名形如 inter-latin-wght-normal.woff2 / noto-sans-sc-42-wght-normal.woff2
            subset = re.sub(r"^.*?-(?:sc-)?", "", filename)
            subset = re.sub(r"-wght-normal\.woff2$", "", subset)
            numeric = subset.isdigit()
            if spec["only"] is not None and (numeric or subset not in spec["only"]):
                continue

            target = out_dir / filename
            shutil.copyfile(pkg_dir / "files" / filename, target)
            total_bytes += target.stat().st_size
            kept += 1

            unicode_range = compact_ranges(target)
            if not unicode_range:
                continue

            weight = pick(face, "font-weight") or "100 900"
            stretch = pick(face, "font-stretch")
            lines = [
                "@font-face {",
                f"  font-family: '{spec['family']}';",
                "  font-style: normal;",
                "  font-display: swap;",
                f"  font-weight: {weight};",
            ]
            if stretch:
                lines.append(f"  font-stretch: {stretch};")
            lines.append(f"  src: url('/fonts/{spec['dir']}/{filename}') format('woff2-variations');")
            lines.append(f"  unicode-range: {unicode_range};")
            lines.append("}")
            blocks.append("\n".join(lines))

        license_file = pkg_dir / "LICENSE"
        if license_file.exists():
            shutil.copyfile(license_file, out_dir / "LICENSE.txt")
        print(f"{spec['family']:<14} {kept:>3} 个切片 -> public/fonts/{spec['dir']}")

    header = (
        "/*\n"
        " * 自托管字体 —— 由 scripts/build-fonts.py 生成，请勿手改。\n"
        " * Inter / Noto Sans SC / Noto Serif SC / Rubik 均为 SIL OFL 1.1 授权，\n"
        " * 许可证见 public/fonts/<family>/LICENSE.txt。\n"
        " * CJK 字体按 unicode-range 切片，浏览器只会下载当前页面实际用到的分片。\n"
        " */\n\n"
    )
    CSS_OUT.write_text(header + "\n\n".join(blocks) + "\n", encoding="utf-8")

    size_kb = CSS_OUT.stat().st_size / 1024
    print(
        f"fonts.css 已写入：{len(blocks)} 个 @font-face，{size_kb:.1f} KB，"
        f"字体总计 {total_bytes / 1024 / 1024:.2f} MB"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
