# Drives Chrome without a window through the DevTools protocol: open a page, run JavaScript, click, take a screenshot.
# Only for the development tools (tools/guide_shots.py), not part of the program.
import socket,os,base64,json,struct,subprocess,time,urllib.request,tempfile
class Page:
    def __init__(s,url,w=1536,h=864):
        for _ in range(50):   # the previous Chrome may still be closing
            try: socket.create_connection(("127.0.0.1",9377),timeout=.5).close()
            except OSError: break
            time.sleep(.2)
        else: raise RuntimeError("Port 9377 is busy: an earlier headless Chrome is still running, close it first")
        s.p=subprocess.Popen([r"C:\Program Files\Google\Chrome\Application\chrome.exe","--headless=new","--remote-debugging-port=9377","--remote-allow-origins=*",f"--user-data-dir={tempfile.mkdtemp()}",f"--window-size={w},{h}","about:blank"],stderr=subprocess.DEVNULL)
        for _ in range(60):
            try:
                t=[x for x in json.load(urllib.request.urlopen("http://127.0.0.1:9377/json")) if x["type"]=="page"][0];break
            except Exception: time.sleep(.25)
        path=t["webSocketDebuggerUrl"].split("9377",1)[1]
        s.s=socket.create_connection(("127.0.0.1",9377));s.f=s.s.makefile("rb")
        s.s.sendall(f"GET {path} HTTP/1.1\r\nHost: 127.0.0.1:9377\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n".encode())
        while s.f.readline()!=b"\r\n":pass
        s.n=0;s.events=[]
        s.call("Runtime.enable");s.call("Page.enable");s.size(w,h)
        s.call("Page.navigate",url=url);time.sleep(2)
    def size(s,w,h): s.call("Emulation.setDeviceMetricsOverride",width=w,height=h,deviceScaleFactor=1,mobile=False)
    def call(s,m,**k):
        s.n+=1;d=json.dumps({"id":s.n,"method":m,"params":k}).encode()
        L=len(d);hd=b"\x81"+(bytes([128|L]) if L<126 else b"\xfe"+struct.pack(">H",L));s.s.sendall(hd+b"\0\0\0\0"+d)
        while 1:
            b=b""
            while 1:
                h=s.f.read(2);L=h[1]&127
                if L==126:L=struct.unpack(">H",s.f.read(2))[0]
                elif L==127:L=struct.unpack(">Q",s.f.read(8))[0]
                b+=s.f.read(L)
                if h[0]&128:break
            r=json.loads(b)
            if r.get("id")==s.n:
                if "error" in r: raise Exception(r)
                return r["result"]
            if r.get("method") in("Runtime.exceptionThrown","Runtime.consoleAPICalled"):s.events.append(json.dumps(r["params"])[:600])
    def js(s,e):
        r=s.call("Runtime.evaluate",expression=e,returnByValue=True,awaitPromise=True)
        return r["exceptionDetails"] if "exceptionDetails" in r else r["result"].get("value")
    def key(s,ch,code="",name=None):
        k=dict(key=name or ch,code=code or name or "")
        if name: s.call("Input.dispatchKeyEvent",type="keyDown",windowsVirtualKeyCode={"ArrowRight":39,"Enter":13,"Backspace":8,"Tab":9}[name],**k)
        else: s.call("Input.dispatchKeyEvent",type="keyDown",text=ch,**k)
        s.call("Input.dispatchKeyEvent",type="keyUp",**k);time.sleep(.03)
    def type(s,t):
        for c in t:s.key(c)
    def click(s,sel):
        x,y=s.js(f"(()=>{{const e=({sel});e.scrollIntoView({{block:'nearest'}});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()")
        for t in("mousePressed","mouseReleased"):s.call("Input.dispatchMouseEvent",type=t,x=x,y=y,button="left",clickCount=1)
        time.sleep(.1)
    def shot(s,f):
        time.sleep(.3);open(f,"wb").write(base64.b64decode(s.call("Page.captureScreenshot",format="png")["data"]))
