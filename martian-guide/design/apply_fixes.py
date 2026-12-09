"""Insert (or refresh) the UX-fixes block in the source page. Usage: python3 design/apply_fixes.py design/index-base.html, then rebuild index.html with design/editorial.py"""
import re, sys, os
p = sys.argv[1]; d = os.path.dirname(os.path.abspath(__file__))
s = open(p, encoding="utf-8").read()
s = re.sub(r'\n<!-- ux-fixes -->.*?<!-- /ux-fixes -->\n', '\n', s, flags=re.S)
css = open(os.path.join(d, "ux-fixes.css"), encoding="utf-8").read(); js = open(os.path.join(d, "ux-fixes.js"), encoding="utf-8").read()
blk = f'\n<!-- ux-fixes -->\n<style id="ux-fixes">\n{css}\n</style>\n<script id="ux-fixes-js">\n{js}\n</script>\n<!-- /ux-fixes -->\n'
i = s.rfind("</html>")
s = s[:i] + blk + s[i:] if i > 0 else s + blk
open(p, "w", encoding="utf-8").write(s); print("ok", len(s))
