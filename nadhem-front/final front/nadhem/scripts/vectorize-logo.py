# Vectorise le logo JPEG et génère les variantes SVG + src/components/brand/logo-paths.ts
# Usage : python3 scripts/vectorize-logo.py public/brand/nadhem-original.jpg <dossier-sortie>  (requiert opencv-python, numpy)
import cv2, numpy as np, sys, os
src,out=sys.argv[1],sys.argv[2]
os.makedirs(out,exist_ok=True)
img=cv2.imread(src)
bg=np.array(img[10,10],float)
d=np.linalg.norm(img.astype(float)-bg,axis=2)
d=(d/d.max()*255).astype(np.uint8)
S=4
big=cv2.GaussianBlur(cv2.resize(d,None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC),(5,5),0)
_,m=cv2.threshold(big,115,255,cv2.THRESH_BINARY)
cs,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
cs=[c for c in cs if cv2.contourArea(c)>40]
def smooth(c):
    p=cv2.approxPolyDP(c,0.9,True).reshape(-1,2).astype(float)/S
    return "M"+"L".join(f"{a:.1f} {b:.1f}" for a,b in p)+"Z"
def bbox(cl):
    x,y,w,h=cv2.boundingRect(np.vstack(cl)); return x/S,y/S,w/S,h/S
box=[c for c in cs if cv2.boundingRect(c)[1]/S<310]
cal=[c for c in cs if cv2.boundingRect(c)[1]/S>=310]
P_all=''.join(map(smooth,cs)); P_box=''.join(map(smooth,box)); P_cal=''.join(map(smooth,cal))
def vb(cl,pad):
    x,y,w,h=bbox(cl); s=max(w,h)+2*pad
    return f"{x+w/2-s/2:.0f} {y+h/2-s/2:.0f} {s:.0f} {s:.0f}", (x,y,w,h)
def svg(viewbox,body,title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}" role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n'
VB_all,_=vb(cs,60)
VB_box,_=vb(box,24)
T="nadhem — نظّم"
# 1. mark currentColor (for React inline)
open(f'{out}/nadhem-mark.svg','w').write(svg(VB_all,f'<path fill="currentColor" fill-rule="evenodd" d="{P_all}"/>',T))
# 2. light/dark
open(f'{out}/nadhem-logo-light.svg','w').write(svg(VB_all,f'<path fill="#7E3274" fill-rule="evenodd" d="{P_all}"/>',T))
open(f'{out}/nadhem-logo-dark.svg','w').write(svg(VB_all,f'<path fill="#F5DFEE" fill-rule="evenodd" d="{P_all}"/>',T))
# 3. tile (original look, brand colors)
x,y,s=[float(v) for v in VB_all.split()[:3]]
tile=f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{s*0.22:.0f}" fill="#F5DFEE"/><path fill="#7E3274" fill-rule="evenodd" d="{P_all}"/>'
open(f'{out}/nadhem-tile.svg','w').write(svg(VB_all,tile,T))
# 4. icon: checkbox only, for favicon / small sizes
x,y,s=[float(v) for v in VB_box.split()[:3]]
fav=f'<style>path{{fill:#7E3274}}@media (prefers-color-scheme:dark){{path{{fill:#F5DFEE}}}}</style><path fill-rule="evenodd" d="{P_box}"/>'
open(f'{out}/favicon.svg','w').write(svg(VB_box,fav,"nadhem"))
open(f'{out}/nadhem-check.svg','w').write(svg(VB_box,f'<path fill="currentColor" fill-rule="evenodd" d="{P_box}"/>',"nadhem"))
# 5. horizontal lockup: mark + latin wordmark (separate files for parts, used by React component)
open(f'{out}/_parts.ts','w').write(
 "// Généré depuis le logo fourni (vectorisation). Ne pas éditer à la main.\n"
 f"export const MARK_VIEWBOX = \"{VB_all}\";\nexport const MARK_PATH = \"{P_all}\";\n"
 f"export const CHECK_VIEWBOX = \"{VB_box}\";\nexport const CHECK_PATH = \"{P_box}\";\n"
 f"export const CALLI_PATH = \"{P_cal}\";\n")
print(VB_all,VB_box,len(P_all))
# --- Checkbox redessinée géométriquement (traits nets aux petites tailles)
BOX_D="M560 153H460A20.5 20.5 0 0 0 439.5 173.5V276.5A20.5 20.5 0 0 0 460 297H563A20.5 20.5 0 0 0 583.5 276.5V246"
CHK_D="M499 222L525 248L592 181"
def boxg(color): return f'<g fill="none" stroke="{color}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"><path d="{BOX_D}"/><path d="{CHK_D}"/></g>'
def full(color,bgrect=''): return bgrect+boxg(color)+f'<path fill="{color}" fill-rule="evenodd" d="{P_cal}"/>'
open(f'{out}/nadhem-mark.svg','w').write(svg(VB_all,full("currentColor"),T))
open(f'{out}/nadhem-logo-light.svg','w').write(svg(VB_all,full("#7E3274"),T))
open(f'{out}/nadhem-logo-dark.svg','w').write(svg(VB_all,full("#F5DFEE"),T))
x,y,s=[float(v) for v in VB_all.split()[:3]]
open(f'{out}/nadhem-tile.svg','w').write(svg(VB_all,full("#7E3274",f'<rect x="{x}" y="{y}" width="{s}" height="{s}" rx="{s*0.22:.0f}" fill="#F5DFEE"/>'),T))
FVB="400 110 230 230"
fav=f'<style>.c{{stroke:#7E3274}}@media (prefers-color-scheme:dark){{.c{{stroke:#F5DFEE}}}}</style><g class="c" fill="none" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"><path d="{BOX_D}"/><path d="{CHK_D}"/></g>'
open(f'{out}/favicon.svg','w').write(svg(FVB,fav,"nadhem"))
open(f'{out}/nadhem-check.svg','w').write(svg(FVB,boxg("currentColor"),"nadhem"))
open(f'{out}/_parts.ts','w').write(
 "// Généré depuis le logo fourni (vectorisation + checkbox redessinée). Ne pas éditer à la main.\n"
 f"export const MARK_VIEWBOX = \"{VB_all}\";\nexport const CHECK_VIEWBOX = \"{FVB}\";\n"
 f"export const BOX_PATH = \"{BOX_D}\";\nexport const TICK_PATH = \"{CHK_D}\";\nexport const CALLI_PATH = \"{P_cal}\";\n")
