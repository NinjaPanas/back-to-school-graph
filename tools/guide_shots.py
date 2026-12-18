# Pictures for the guide (docs/img/uk, docs/img/en): opens the built program in Chrome without a window
# and takes screenshots. Needs Google Chrome and Pillow, which lives in the project's own .venv:
#   python -m venv .venv && .venv/Scripts/python -m pip install -r tools/requirements.txt   (once)
# Run python build.py first, then:
#   .venv/Scripts/python tools/guide_shots.py docs/img/uk uk        — all pictures in Ukrainian
#   .venv/Scripts/python tools/guide_shots.py docs/img/en en phone  — only a part: desktop, graphs,
#                                                    squares or phone; «cut» — the two heart pictures
import sys,os,time,base64,json,pathlib;D=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,D)
sys.stdout.reconfigure(encoding="utf-8")
from cdp import Page
from PIL import Image,ImageDraw,ImageFont
OUT=os.path.abspath(sys.argv[1])
LANG=sys.argv[2]
ONLY=set(sys.argv[3:])
os.makedirs(OUT,exist_ok=True)
ROOT=pathlib.Path(D).parent
sys.path.insert(0,str(ROOT));import build
URL=(ROOT/f"{build.SHORT}.{build.VERSION}.html").as_uri()
S=2  # sharpness

def page(w,h):
    p=Page(URL,w,h)
    p.call("Emulation.setDeviceMetricsOverride",width=w,height=h,deviceScaleFactor=S,mobile=False)
    time.sleep(.8)
    p.js(f"changeSetting('theme','light');changeSetting('lang','{LANG}');changeSetting('grid','fine')")
    time.sleep(.3)
    return p

def setf(p,*formulas,consts=None):
    js="while(rows.length>1){rows[0].box.remove();rows.splice(0,1)};"
    for f in formulas:
        js+=f"rows[rows.length-1].field.setValue({json.dumps(f)});update();"
    p.js(js);time.sleep(.3)
    if consts:
        for k,v in consts.items(): p.js(f"sliders['{k}'].set({v})")
    p.js("document.activeElement&&document.activeElement.blur();plot.pointer=null;plot.draw()");time.sleep(.6)

def grab(p):
    time.sleep(.4)
    f=OUT+"/_raw.png";open(f,"wb").write(base64.b64decode(p.call("Page.captureScreenshot",format="png")["data"]))
    im=Image.open(f).convert("RGB");os.remove(f);return im

def rect(p,sel):
    return p.js(f"(()=>{{const r={sel}.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]}})()")
def union(*rs): return [min(r[0] for r in rs),min(r[1] for r in rs),max(r[2] for r in rs),max(r[3] for r in rs)]

def shot(p,name,box=None,pad=6,marks=None):
    im=grab(p)
    if marks: annotate(im,[(n,rect(p,sel) if isinstance(sel,str) else sel) for n,sel in marks])
    if box:
        if isinstance(box,str): box=rect(p,box)
        x0,y0,x1,y1=box
        im=im.crop((max(0,int((x0-pad)*S)),max(0,int((y0-pad)*S)),min(im.width,int((x1+pad)*S)),min(im.height,int((y1+pad)*S))))
    im.save(OUT+"/"+name+".png",optimize=True)
    print("saved",name,im.size)

FONT=ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf",15*S)
def annotate(im,marks):
    d=ImageDraw.Draw(im,"RGBA")
    for n,(x0,y0,x1,y1) in marks:
        d.rounded_rectangle([x0*S+2,y0*S+2,x1*S-2,y1*S-2],radius=8*S,outline=(230,80,0,255),width=2*S)
    for n,(x0,y0,x1,y1) in marks:
        cx,cy=x0*S+4*S,y0*S+4*S;r=12*S
        d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=(230,80,0,255),outline=(255,255,255,255),width=2*S)
        d.text((cx,cy),str(n),font=FONT,fill="white",anchor="mm")

def point_label(p,x,y):
    p.js(f"plot.pointer={{x:plot.px({x}),y:plot.py({y}),reach:30}};plot.draw()");time.sleep(.5)

def want(k): return not ONLY or k in ONLY

# ---------- computer: the general view with numbers ----------
if want("desktop"):
    p=page(1280,760)
    try:
        setf(p,"y=x^2-3","y=x+1","y=kx+c",consts={"k":-0.5,"c":2})
        time.sleep(1.5)
        shot(p,"desktop",marks=[(1,"$('brand')"),(2,"$('rows')"),(3,"$('keys')"),(4,"$('side')"),(5,"$('plot')"),(6,"$('view')")])
        shot(p,"desktop-keys","$('keys')")
        p.js("rows[rows.length-1].field.focus();setArc(true)");time.sleep(.4)
        shot(p,"desktop-keys-arc","$('keys')")
        p.js("setArc(false)")
        setf(p,"y=\\frac{1}{\\placeholder{}}")
        shot(p,"error-desktop","rows[0].box")
    finally:p.p.terminate()

# ---------- graphs — in the phone view: the digits are relatively larger ----------
def graph_page():
    p=page(390,800);p.js("showKeys(false)");time.sleep(.4);return p
def square(p):
    r=rect(p,"$('plot')");side=min(r[2]-r[0],r[3]-r[1]);cx=(r[0]+r[2])/2;cy=(r[1]+r[3])/2
    return [cx-side/2,cy-side/2,cx+side/2,cy+side/2]
def view(p,cx,cy,half):
    p.js(f"plot.cx={cx};plot.cy={cy};plot.half={half};plot.draw()");time.sleep(1.3)
if want("graphs"):
    p=graph_page()
    try:
        for name,f,half in [("ex-circle","x^2+y^2=9",4.5),("ex-heart","\\left(x^2+y^2-1\\right)^3=x^2y^3",1.6),
                            ("ex-folium","x^3+y^3=3xy",3),("ex-sin","\\sin\\left(x\\right)=\\cos\\left(y\\right)",8),
                            ("ex-abs","\\left|x\\right|+\\left|y\\right|=4",5),("ex-arcsin","y=\\arcsin\\left(x\\right)",2),
                            ("ex-sqrt","y=\\sqrt{x}",5),("ex-log","y=\\log_2\\left(x\\right)",5)]:
            setf(p,f);view(p,0,0,half);shot(p,name,square(p),pad=0)
        setf(p,"y=x^2-3","y=x+1");view(p,0,0,5)
        point_label(p,(1+17**.5)/2,(3+17**.5)/2);shot(p,"points",square(p),pad=0)
        setf(p,"y=x^2","y=2x-1");view(p,1,1,3)
        point_label(p,1,1);shot(p,"touch",square(p),pad=0)
        setf(p,"y=kx+c",consts={"k":0.5,"c":-1});view(p,0,0,5);shot(p,"slider-a",square(p),pad=0)
        setf(p,"y=kx+c",consts={"k":2,"c":1});view(p,0,0,5);shot(p,"slider-b",square(p),pad=0)
        for g in ["fine","coarse"]:
            p.js(f"changeSetting('grid','{g}')");setf(p,"y=x^2-3");view(p,0,0,10);shot(p,"grid-"+g,square(p),pad=0)
        p.js("changeSetting('grid','fine')")
    finally:p.p.terminate()

# ---------- a product equal to zero: sin(πx)·sin(πy) = 0 draws a grid of squares ----------
if want("squares"):
    p=graph_page()
    try:
        p.js("changeSetting('points','hide')")   # the dots would hide the squares
        setf(p,"\\sin\\left(\\pi x\\right)\\sin\\left(\\pi y\\right)=0");view(p,0,0,4);shot(p,"ex-squares",square(p),pad=0)
        p.js("changeSetting('points','show')")
    finally:p.p.terminate()

# ---------- a curve cut by another one: the sine only inside the heart (only on request: «cut») ----------
if "cut" in ONLY:
    p=graph_page()
    try:
        setf(p,"\\left(x^2+y^2-1\\right)^3=x^2y^3","y=a\\sin\\left(kx\\right)+0\\cdot\\sqrt{x^2y^3-\\left(x^2+y^2-1\\right)^3}",
             consts={"a":0.6,"k":6})
        p.js("paintRow(rows[0],COLORS[1]);paintRow(rows[1],COLORS[0]);redraw()")   # red heart, blue sine
        view(p,0,0.1,1.5);shot(p,"ex-heart-sine",square(p),pad=0)
        # the sine fitted into a heart from edge to edge (beats); the dots would hide the waves
        p.js("changeSetting('points','hide')")
        setf(p,"y=\\sqrt[3]{x^2}+\\sqrt{1-x^2}","y=\\sqrt[3]{x^2}-\\sqrt{1-x^2}",
             "y=\\sqrt[3]{x^2}+\\sqrt{1-x^2}\\sin\\left(kx\\right)",consts={"k":30})
        p.js("paintRow(rows[0],COLORS[1]);paintRow(rows[1],COLORS[1]);paintRow(rows[2],COLORS[0]);redraw()")
        view(p,0,0.4,1.4);shot(p,"ex-heart-beat",square(p),pad=0)
        p.js("changeSetting('points','show')")
    finally:p.p.terminate()

# ---------- phone ----------
if want("phone"):
    p=page(390,800)
    try:
        setf(p,"y=x^2-3","y=x+1")
        time.sleep(1.2)
        shot(p,"phone",marks=[(1,"$('graph')"),(2,"$('tabs')"),(3,"$('rows')"),(4,"$('keys')"),(5,"$('view')")])
        # typing y = 1/x: «before» (empty denominator) and «after» — the same screen picture
        setf(p)
        for name,f in [("phone-typing","y=\\\\frac{1}{\\\\placeholder{}}"),("phone-typed","y=\\\\frac{1}{x}")]:
            p.js(f"rows[0].field.setValue('{f}');update();rows[0].field.focus();showKeys(true);$('keys').dataset.page='123'");time.sleep(1.2)
            shot(p,name)
        for pg in ["123","abc","sin"]:
            p.js(f"$('keys').dataset.page='{pg}'");time.sleep(.3)
            shot(p,"phone-keys-"+pg,"$('keys')")
        p.js("setArc(true)");time.sleep(.4)
        shot(p,"phone-keys-arc","$('keys')")
        p.js("setArc(false)")
        setf(p,"y=kx+c","y=a\\sin\\left(x\\right)",consts={"k":0.5,"c":-1,"a":2})
        p.js("showTab('sliders')");time.sleep(.6)
        shot(p,"phone-sliders")
        shot(p,"slider-one","sliders['k']")
        p.js("showTab('formulas')")
        setf(p,"y=x^2-3","y=x+1")
        p.js("showPalette(rows[0])");time.sleep(.4)
        shot(p,"palette",union(rect(p,"$('palette')"),rect(p,"rows[0].box")))
        p.js("$('palette').hidden=true");time.sleep(.3)
        p.js("document.querySelector('#tabs .file').click()");time.sleep(.4)
        shot(p,"phone-file","$('files')")
        p.js("$('files').close();document.querySelector('#tabs .gear').click()");time.sleep(.4)
        shot(p,"phone-settings","$('settings')")
        p.js("$('settings').close()")
    finally:p.p.terminate()
