"""Reproduce the two demo pairs from local exports of the stated portfolio commits."""
import argparse, io, json, urllib.parse
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument("--chromium",type=Path,required=True)
parser.add_argument("--refs-prefix",default="/tmp/framecheck-ref-")
args=parser.parse_args()
root=Path(__file__).resolve().parents[1]
cases={"overview":("346756d","8e4d47e","index.html","#arbeiten",.44,62),"contrast":("f729f1d","346756d","profil.html","main",.31,50)}
sizes={"desktop":(1280,790),"phone":(390,844)}
all_pairs={}
def shot(browser, ref, pagefile, selector, theme, w, h):
 directory=Path(args.refs_prefix+ref).resolve()
 assert (directory/pagefile).is_file()
 context=browser.new_context(viewport={"width":w,"height":h},device_scale_factor=1,is_mobile=w<500,has_touch=w<500,reduced_motion="reduce",color_scheme=theme)
 context.add_init_script(f'localStorage.setItem("jnstbr-theme","{theme}");')
 def route(r):
  u=urllib.parse.urlparse(r.request.url)
  p=(directory/u.path.lstrip("/")).resolve()
  # The old homepage embeds these two public images from the companion repo.
  # The portfolio snapshot includes identical local copies for reproducible capture.
  companion={"/strbjan/dotnet-portfolio/main/LabRelayDesktop/Assets/workbench.webp":"assets/workbench.webp",
             "/strbjan/dotnet-portfolio/main/ApplyDesk/docs/dashboard.png":"assets/dashboard.png"}
  if u.hostname=="raw.githubusercontent.com" and u.path in companion:
   return r.fulfill(path=directory/companion[u.path])
  if u.hostname=="capture.framecheck.local" and p.is_relative_to(directory) and p.is_file():
   return r.fulfill(path=p)
  return r.abort()
 context.route("**/*",route)
 p=context.new_page()
 p.goto("http://capture.framecheck.local/"+pagefile,wait_until="load")
 p.evaluate("document.fonts.ready")
 assert p.locator("html").get_attribute("data-theme")==theme
 if selector=="#arbeiten":
  p.evaluate("s=>{const el=document.querySelector(s);window.scrollTo({top:Math.max(0,el.getBoundingClientRect().top+scrollY-46),behavior:'instant'});}",selector)
 p.wait_for_timeout(200)
 with Image.open(io.BytesIO(p.screenshot(animations="disabled",caret="hide"))) as raw:
  img=raw.convert("RGB")
 context.close()
 return img

with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=args.chromium,args=["--no-sandbox","--disable-gpu","--disable-software-rasterizer","--disable-dev-shm-usage","--no-zygote"])
 for name,(first,last,page,selector,fy,fs) in cases.items():
  all_pairs[name]={}
  for device,(w,h) in sizes.items():
   all_pairs[name][device]={}
   for theme in ("light","dark"):
    files={s:f"captures/{name}-{device}-{theme}-{s}.webp" for s in ("before","after","diff")}
    a=shot(b,first,page,selector,theme,w,h); z=shot(b,last,page,selector,theme,w,h)
    r,g,bl=ImageChops.difference(a,z).split()
    mask=ImageChops.lighter(ImageChops.lighter(r,g),bl).point(lambda v: 255 if v>22 else 0)
    dim=z.convert("L").point(lambda x:int(x*.27)+15).convert("RGB")
    diff=Image.composite(Image.new("RGB",(w,h),(235,243,116)),dim,mask)
    for k,img in (("before",a),("after",z),("diff",diff)):
     img.save(root/"public"/files[k],quality=84,method=6)
    pct=100*mask.histogram()[255]/(w*h)
    all_pairs[name][device][theme]={**files,"w":w,"h":h,"pct":pct,"focusY":fy,"focusSplit":fs}
    print(name,device,theme,round(pct,3),flush=True)
(root/"src/captures.json").write_text(json.dumps(all_pairs,indent=2)+"\n")
