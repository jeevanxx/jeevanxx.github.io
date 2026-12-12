"""Insert (or refresh) the radio dead-zone feature into the source page.
Usage (from martian-guide/): python3 design/apply_radio.py design/index-base.html
Idempotent: replaces the code between // <radio> markers and the #w-radio panel section."""
import os, re, sys
p = sys.argv[1]; d = os.path.dirname(os.path.abspath(__file__))
s = open(p, encoding="utf-8").read()
js = open(os.path.join(d, "radio.js"), encoding="utf-8").read()
SEC = '''  <div id="w-radio" class="sec" hidden><h3>Radio contact</h3>
    <p class="note" style="margin-top:0">Purple areas: hills or crater walls block the radio path between the habitat's antenna and the astronaut's suit so much that the signal is lost. Red parts of the route have no direct contact.</p>
    <label class="sl" for="r-mast"><span>Habitat antenna mast</span><select id="r-mast"><option value="2">2 m</option><option value="10" selected>10 m</option><option value="30">30 m</option></select></label>
    <label class="check" for="r-on"><input id="r-on" type="checkbox" checked> Show dead zones on the map</label>
    <div id="r-out"></div>
  </div>
'''
# code: between markers, inside the planner block, before the helmet/HUD public hook
s = re.sub(r"// <radio>.*?// </radio>\n?", "", s, flags=re.S)
a = "window._hud={"
assert s.count(a) == 1, "anchor for code not found"
s = s.replace(a, js + a)
# panel section: right after the safety bubble section
s = re.sub(r'  <div id="w-radio" class="sec" hidden>.*?\n  </div>\n', "", s, flags=re.S)
i = s.find('<div id="w-bub" class="sec"'); assert i > 0, "safety bubble section not found"
j = s.find("\n  </div>\n", i); assert j > 0
s = s[:j + len("\n  </div>\n")] + SEC + s[j + len("\n  </div>\n"):]
open(p, "w", encoding="utf-8").write(s); print("ok", len(s))
