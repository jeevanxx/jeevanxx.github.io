"""Martian sunset redesign: turns martian-guide/index.html into a re-skinned page.
Usage: python3 sunset.py IN.html OUT.html
Only changes looks and wording; every feature, id and data file stays the same."""
import re, sys

src, out = sys.argv[1], sys.argv[2]
THEME = sys.argv[3] if len(sys.argv) > 3 else "sunset"
s = open(src, encoding="utf-8").read()

def rep(a, b, count=1, where=None):
    global s
    n = s.count(a)
    assert n >= 1, f"not found: {a[:80]}"
    if count == 1:
        assert n == 1, f"{n} matches: {a[:80]}"
    s = s.replace(a, b)

# ---------- 1. palette + fonts, only inside <style> blocks (JS colours for map drawings stay)
COL = {
    # backgrounds
    "#0e1013": "#17110f", "#0b0f14": "#17110f", "#0b0e14": "#17110f", "#030508": "#120d0c", "#07050a": "#120d0c",
    "#0a0f1d": "#1d1614", "#02121a": "#17110f",
    # panels and raised surfaces
    "#16191f": "#2b2321", "#141a21": "#352a27", "#1f232b": "#3a2f2b", "#182028": "#352a27", "#222b33": "#3a2f2b",
    # lines
    "#242830": "#4a3c36", "#3a404b": "#6a574e",
    # text
    "#e2e8f0": "#efe6dc", "#e1e2eb": "#efe6dc", "#e9eef7": "#efe6dc", "#c9d1d9": "#dccdbd", "#bac9cc": "#dccdbd",
    "#8b949e": "#b9a08a", "#849396": "#b9a08a", "#93a0b4": "#b9a08a",
    # the one highlight: sunset blue (was orange / cyan)
    "#e05a2b": "#7fa3cc", "#ff5722": "#7fa3cc", "#e64a19": "#6c8fb8", "#ff4d2a": "#7fa3cc", "#c2481d": "#6c8fb8",
    "#d85a3a": "#7fa3cc", "#388bfd": "#7fa3cc", "#00e5ff": "#7fa3cc", "#00f0ff": "#7fa3cc", "#56e0cf": "#7fa3cc",
    "#ff7a59": "#9bb8d9", "#ff8a6c": "#9bb8d9",
    # status colours (only for state, never decoration)
    "#2ea043": "#8dbf9e", "#01872e": "#7fa3cc", "#f85149": "#e0705a", "#d29922": "#e2b45c", "#ffb300": "#e2b45c", "#ffd166": "#e2b45c",
}
if THEME == "cinema":
    # monochrome interface: neutral darks, white for actions, Mars supplies the colour; status colours stay
    NEUT = {"#17110f": "#08090b", "#120d0c": "#050607", "#1d1614": "#0d0f12", "#2b2321": "#14161a", "#352a27": "#1b1e23", "#3a2f2b": "#1f2228",
            "#4a3c36": "#2a2e35", "#6a574e": "#3c414a", "#efe6dc": "#f4f2ef", "#dccdbd": "#d9d6d1", "#b9a08a": "#9c9892",
            "#7fa3cc": "#f4f2ef", "#6c8fb8": "#d9d6d1", "#9bb8d9": "#f4f2ef", "#8dbf9e": "#7bd3a0", "#e0705a": "#ff6b5b", "#e2b45c": "#f2c14e"}
    COL = {k: NEUT.get(v, v) for k, v in COL.items()}
RGBA = {"0,229,255": "127,163,204", "0,240,255": "127,163,204", "255,77,42": "224,112,90"}
if THEME == "cinema":
    RGBA = {"0,229,255": "244,242,239", "0,240,255": "244,242,239", "255,77,42": "255,107,91"}
FONTS = [r'"Space Grotesk"', r'"Inter"', r'"IBM Plex Sans"', r'"Hanken Grotesk"', r'"Saira Condensed"', r'"JetBrains Mono"']

FONT = '"Instrument Sans"' if THEME == "cinema" else '"Archivo"'
def restyle(css):
    for a, b in COL.items():
        css = re.sub(re.escape(a) + r"\b", b, css, flags=re.I)
    for a, b in RGBA.items():
        css = re.sub(r"rgba\(\s*" + a.replace(",", r",\s*") + r"\s*,", f"rgba({b},", css)
    for f in FONTS:
        css = css.replace(f, FONT)
    return css

s = re.sub(r"(<style[^>]*>)(.*?)(</style>)", lambda m: m.group(1) + restyle(m.group(2)) + m.group(3), s, flags=re.S)

# fonts: Archivo (variable width + weight) replaces the five old families; Material Symbols icons stay
s = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com/css2\?family=Saira[^"]*">',
           ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:ital,wdth,wght@0,75..100,400..700;1,75..100,400..700&display=swap">' if THEME == "cinema" else '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,300..800;1,62..125,400..600&display=swap">'), s)

# ---------- 2. the globe's edge: warm dust haze at the ground, sunset blue further out
rep("col+=vec3(1.,.52,.28)*g*.85*(1.-sky*.7);",
    "col+=mix(vec3(.95,.68,.46),vec3(.50,.66,.92),clamp((d-1.)/.035,0.,1.))*g*.85*(1.-sky*.7);" if THEME != "cinema" else
    "col+=mix(vec3(1.,.74,.55),vec3(.62,.72,.86),clamp((d-1.)/.03,0.,1.))*g*.6*(1.-sky*.7);")

# ---------- 3. wording: plain sentence case, no codes or dot strings
rep("<span>Interplanetary Survival Guide</span>", "<span>A survival map of Mars</span>")
rep('<div class="kick">NASA Space Apps 2026 · Martian Map challenge</div>', '<div class="kick">Made for NASA Space Apps 2026, Martian Map challenge</div>')
rep('<nav class="sitebar chrome" aria-label="Jump to a famous place"><span>Jump to</span>', '<nav class="sitebar chrome" aria-label="Fly to a famous place"><span>Fly to</span>')
rep('<span>SIM:</span><button type="button" class="on" data-q="">Nominal</button>',
    '<span>Practice a situation</span><button type="button" class="on" data-q="">Normal day</button>')
rep('clk.innerHTML=`<i></i>MSD ${Math.floor(mt.msd).toLocaleString("en-US")} · MTC ${String(H).padStart(2,"0")}:${String(M).padStart(2,"0")}:${String(S).padStart(2,"0")}`',
    'clk.innerHTML=`<i></i>${String(H).padStart(2,"0")}:${String(M).padStart(2,"0")} Mars time, sol ${Math.floor(mt.msd).toLocaleString("en-US")}`')

# menu: 4 groups with plain names (the click handlers still find items by data-k)
rep(' rail.innerHTML=`<div class="rh"><span>Subsystem nodes</span><em><i></i>UP</em></div>`+NAV.map(([tag,l,b],k)=>`<button class="ri" type="button" data-k="${k}"><span>${String(k+1).padStart(2,"0")}. ${l}</span><small>${tag}</small></button>`).join("")+\n  `<div class="rh" style="margin-top:10px"><span>Sensors · real data</span></div><div id="rail-sens"></div>`;',
    ''' const GRP=[["Explore",[0,4,6,9,10]],["Plan a walk",[1,8,7]],["Stay alive",[2,3,5]],["About",[11]]],NM={0:"Globe",1:"Plan a Marswalk",2:"Weather and season",3:"Places to build a base",4:"Map layers",5:"Ask the assistant",6:"Close-ups",7:"Compare places",8:"Measure a distance",9:"Rover routes",10:"Rover photos",11:"About the data"};
 rail.innerHTML=GRP.map(([g,ks])=>`<div class="grp${g==="About"?" grp-about":""}"><div class="gh">${g}</div>`+ks.map(k=>`<button class="ri" type="button" data-k="${k}"><span>${NM[k]}</span></button>`).join("")+`</div>`).join("")+
  `<div class="grp grp-now"><div class="gh">Right now on Mars</div><div id="rail-sens"></div></div>`;''')
rep('hb.innerHTML="<span>00. Home page</span><small>HOME</small>";hb.onclick=()=>window.goHome();r1.before(hb)',
    'hb.innerHTML="<span>Home page</span>";hb.onclick=()=>window.goHome();const ga=document.querySelector(".rail .grp-about");if(ga)ga.appendChild(hb);else r1.before(hb)')
rep('f.textContent="Gale = measured by Curiosity at Gale crater only. "+[s[0].replace(/\\s*Measured at Gale crater only\\.?/,""),s[2]].map(x=>x.replace(/\\.$/,"")).filter(Boolean).join(" · ")+(s[3]?" · Season: "+s[3]+".":"")',
    'f.textContent="Weather and radiation were measured by Curiosity at Gale crater. "+[s[0].replace(/\\s*Measured at Gale crater only\\.?/,""),s[2]].map(x=>x.replace(/\\.$/,"")).filter(Boolean).join("; ")+"."+(s[3]?" Season: "+s[3]+".":"")')

# more wording: no dot strings in the places people read most
rep('sm.insertAdjacentHTML("beforeend",` · <a href="#" id="go-about">What\'s real here?</a>`)', 'sm.insertAdjacentHTML("beforeend",` <a href="#" id="go-about">What\'s real here?</a>`)')
rep('$("a-ctx").textContent=`Looking at ${P.name} · ${R?`Route ${fmtKm(R.km)}`:"No route yet"} · ${L.ov?L.ov.lab+" overlay":"No overlay"}`',
    '$("a-ctx").textContent=`Looking at ${P.name}. ${R?`Your route: ${fmtKm(R.km)}`:"No route yet"}. ${L.ov?L.ov.lab+" overlay on.":"No overlay."}`')
for n in range(1,6):
    rep(f'k:"Demo · {n} of 5"', f'k:"Demo, step {n} of 5"')

# walk planner: say plainly whether it's a go or a no-go
rep('$("w-verdict").innerHTML=(over?`<p class="verdict bad">', '$("w-verdict").innerHTML=(over?`<p class="verdict bad nogo">')
rep(':`<p class="verdict"><b>Doable in one EVA.</b>', ':`<p class="verdict go"><b>Doable in one EVA.</b>')

# weather chart: warm line for daily highs, sunset blue for lows
k = s.find("daily high and low</text>")
seg = s[max(0, k - 4000):k]
s = s[:max(0, k - 4000)] + seg.replace("#ffc078", "#d9a76f").replace("#56e0cf", "#7fa3cc") + s[k:]

# practice mode + phone sheet handle (small script, added once)
EXTRA_JS = open(__file__.replace("sunset.py", "sunset.js"), encoding="utf-8").read()
if THEME == "cinema": EXTRA_JS += "\n" + open(__file__.replace("sunset.py", "cinema.js"), encoding="utf-8").read()

# no more "A · B · C": tour step names become "A: B", everything else becomes "A, B"
s = s.replace("6 · e^", "6 \u22c5 e^")                      # keep the maths "times" sign (different character)
s = re.sub(r'(k:"[^"]{2,40}?) · ', r"\1: ", s)
s = s.replace(">Drag to move · Right-drag or Shift-drag to tilt and turn · Scroll to zoom · Click a place<",
              ">Drag to move. Right-drag or Shift-drag to tilt and turn. Scroll to zoom. Click a place.<")
s = s.replace(" · ", ", ")

# ---------- 4. final style layer
LAYER = open(__file__.replace("sunset.py", "sunset.css" if THEME != "cinema" else "cinema.css"), encoding="utf-8").read()
i = s.rfind("</html>")
s = (s[:i] if i > 0 else s) + '\n<style id="sunset">\n' + LAYER + '\n</style>\n<script id="sunset-js">\n' + EXTRA_JS + '\n</script>\n' + (s[i:] if i > 0 else "")
open(out, "w", encoding="utf-8").write(s)
print("wrote", out, len(s))
