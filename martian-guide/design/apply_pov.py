"""Insert (or refresh) the helmet view (Phase 2b) in the source page.
Usage (from martian-guide/): python3 design/apply_pov.py design/index-base.html
Then rebuild: python3 design/editorial.py design/index-base.html <out.html>"""
import re, sys, os
p = sys.argv[1]; d = os.path.dirname(os.path.abspath(__file__))
s = open(p, encoding="utf-8").read()
js = open(os.path.join(d, "emergency.js"), encoding="utf-8").read() + "\n" + open(os.path.join(d, "radio-plus.js"), encoding="utf-8").read() + "\n" + open(os.path.join(d, "demo.js"), encoding="utf-8").read() + "\n" + open(os.path.join(d, "challenges.js"), encoding="utf-8").read() + "\n" + open(os.path.join(d, "pov.js"), encoding="utf-8").read()
css = open(os.path.join(d, "pov.css"), encoding="utf-8").read()
s = re.sub(r"\n// <pov>.*?// </pov>\n", "\n", s, flags=re.S)
s = re.sub(r'\n<style id="pov-css">.*?</style>\n', "\n", s, flags=re.S)
anchor = "window._hud={state:HUD"
assert s.count(anchor) == 1, "anchor missing"
s = s.replace(anchor, "// <pov>\n" + js + "\n// </pov>\n" + anchor)
a2 = '<style id="hud-css">'
assert s.count(a2) == 1
s = s.replace(a2, '<style id="pov-css">\n' + css + '\n</style>\n' + a2)
open(p, "w", encoding="utf-8").write(s)
print("pov inserted", len(s))
