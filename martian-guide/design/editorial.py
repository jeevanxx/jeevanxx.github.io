"""Editorial redesign (point 8): obsidian surfaces, amber for actions, cyan for data, crimson only for emergencies.
Usage (from martian-guide/): python3 design/editorial.py design/index-base.html index.html
index-base.html is the source page (edit that one, never index.html); apply_fixes.py also targets index-base.html.
Only changes looks. Every feature, id, wording and data file stays the same.
1. swaps the old palette inside <style> blocks (JS colours for map drawings are left alone)
2. adds editorial.css + editorial.js as the final layer"""
import re, sys, os

src, out = sys.argv[1], sys.argv[2]
d = os.path.dirname(os.path.abspath(__file__))
s = open(src, encoding="utf-8").read()

LINE, LINE2 = "rgba(148,163,184,.16)", "rgba(148,163,184,.30)"
COL = {
    # canvas
    "#0e1013": "#06080F", "#0b0f14": "#06080F", "#0b0e14": "#06080F", "#030508": "#06080F", "#07050a": "#06080F", "#0a0f1d": "#0A0F1C",
    # raised surfaces
    "#16191f": "#0B101B", "#141a21": "#0B101B", "#1f232b": "#111827", "#182028": "#111827", "#222b33": "#131C2E",
    # hairlines
    "#242830": LINE, "#3a404b": LINE2,
    # text: bright readouts, soft body, muted labels
    "#e2e8f0": "#F8FAFC", "#e1e2eb": "#F8FAFC", "#e9eef7": "#F8FAFC", "#c9d1d9": "#CBD5E1", "#bac9cc": "#CBD5E1",
    "#8b949e": "#94A3B8", "#849396": "#94A3B8", "#93a0b4": "#94A3B8",
    # Martian amber: tour and navigation actions
    "#e05a2b": "#E87A3E", "#ff5722": "#E87A3E", "#ff4d2a": "#E87A3E", "#d85a3a": "#E87A3E", "#e64a19": "#CF6630", "#c2481d": "#CF6630",
    # telemetry cyan: routes, overlays, selected metrics
    "#388bfd": "#38BDF8", "#00e5ff": "#38BDF8", "#00f0ff": "#38BDF8", "#56e0cf": "#38BDF8",
    # state colours
    "#2ea043": "#34D399", "#01872e": "#38BDF8", "#f85149": "#EF4444", "#d29922": "#F2B84B", "#ffb300": "#F2B84B",
}
RGBA = {"0,229,255": "56,189,248", "0,240,255": "56,189,248", "255,77,42": "239,68,68", "46,160,67": "52,211,153", "56,139,253": "56,189,248"}

def restyle(css):
    for a, b in COL.items():
        css = re.sub(re.escape(a) + r"\b", b, css, flags=re.I)
    for a, b in RGBA.items():
        css = re.sub(r"rgba\(\s*" + a.replace(",", r",\s*") + r"\s*,", f"rgba({b},", css)
    return css

s = re.sub(r"(<style[^>]*>)(.*?)(</style>)", lambda m: m.group(1) + restyle(m.group(2)) + m.group(3), s, flags=re.S)

def rep(a, b):
    global s
    n = s.count(a)
    assert n == 1, f"{n} matches: {a[:90]}"
    s = s.replace(a, b)

# ---------- fix 1: fewer globe labels. Names are sorted biggest first, so a cap keeps the important ones
rep("if(n>=POOL.length)break;", "if(n>=Math.min(POOL.length,CAM.range>1.2?12:CAM.range>.3?18:28))break;")
rep('if(px<(ft.area?150:ft.type==="Crater"?46:70))continue;', 'if(px<(ft.area?150:ft.type==="Crater"?70:110))continue;')
rep("""const big=px>520,font=big?"600 13px 'Hanken Grotesk'":"12px 'Hanken Grotesk'\"""", """const big=px>520,font=big?"600 13px 'Inter'":"12px 'Inter'\"""")

# ---------- fix 2: side menu in plain groups with icons, no codes or numbers (data-k stays, so every click handler still works)
rep(""" rail.innerHTML=`<div class="rh"><span>Subsystem nodes</span><em><i></i>UP</em></div>`+NAV.map(([tag,l,b],k)=>`<button class="ri" type="button" data-k="${k}"><span>${String(k+1).padStart(2,"0")}. ${l}</span><small>${tag}</small></button>`).join("")+
  `<div class="rh" style="margin-top:10px"><span>Sensors · real data</span></div><div id="rail-sens"></div>`;""",
""" const GRP=[["Explore",[0,4,6,9,10]],["Plan a walk",[1,8,7]],["Stay alive",[2,3,5]]],NM={0:"Globe",1:"Marswalk planner",2:"Conditions",3:"Survival sites",4:"Layers",5:"Mission assistant",6:"Close-ups",7:"Compare places",8:"Measure",9:"Rover routes",10:"Rover photos",11:"About the data"},IC={0:"explore",1:"hiking",2:"device_thermostat",3:"health_and_safety",4:"layers",5:"forum",6:"zoom_in_map",7:"compare_arrows",8:"straighten",9:"route",10:"photo_library",11:"info"};
 const RI=k=>`<button class="ri" type="button" data-k="${k}"><span class="ms" aria-hidden="true">${IC[k]}</span><span>${NM[k]}</span></button>`;
 rail.innerHTML=GRP.map(([g,ks])=>`<div class="grp"><div class="gh">${g}</div>${ks.map(RI).join("")}</div>`).join("")+`<div class="grp grp-about">${RI(11)}</div>`+
  `<div class="grp grp-now"><div class="gh">Right now on Mars</div><div id="rail-sens"></div></div>`;""")
rep('hb.innerHTML="<span>00. Home page</span><small>HOME</small>"', 'hb.innerHTML=`<span class="ms" aria-hidden="true">home</span><span>Home</span>`')

# ---------- fix 3: the planet's edge glow becomes a pale, thinner haze so amber buttons don't compete with it
rep("col+=vec3(1.,.52,.28)*g*.85*(1.-sky*.7);", "col+=mix(vec3(1.,.72,.52),vec3(.66,.76,.9),clamp((d-1.)/.03,0.,1.))*g*.55*(1.-sky*.7);")

css = open(os.path.join(d, "editorial.css"), encoding="utf-8").read()
js = open(os.path.join(d, "editorial.js"), encoding="utf-8").read()
blk = f'\n<style id="editorial">\n{css}\n</style>\n<script id="editorial-js">\n{js}\n</script>\n'
i = s.rfind("</html>")
s = s[:i] + blk + s[i:] if i > 0 else s + blk
open(out, "w", encoding="utf-8").write(s)
print("wrote", out, len(s))
