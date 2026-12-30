# writes index.html from the live game's page: same page, but it picks the graphics engine before loading the game
import re,sys
src,base,out=sys.argv[1:4]
h=open(src).read()
h=h.replace('<title>Beast: the road trip</title>','<title>Beast in WebGPU</title>')
if base: h=h.replace('<title>',f'<base href="{base}"><title>',1)
scripts=re.findall(r'<script src="(js/[^"]+)"></script>',h)
h=re.sub(r'<script src="[^"]+"></script>\s*','',h)
assert scripts[-1]=='js/game.js'
h=h.replace('</head>','<style>#eng{position:fixed;left:50%;top:max(6px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9;font:600 13px/1 "Barlow Condensed",Arial,sans-serif;color:#fff;text-shadow:0 1px 3px #000;opacity:.8;pointer-events:none;white-space:nowrap}#swap{margin-top:12px;min-height:44px;padding:0 18px;border-radius:12px;border:1.5px solid rgba(255,255,255,.5);background:rgba(12,14,18,.6);color:#fff;font-size:17px}#why{max-width:300px;font-size:15px;line-height:1.3;margin:12px 0 0;color:#fff;text-shadow:0 1px 3px #000}@media(orientation:landscape) and (max-height:520px){#swap,#why{margin:0 0 0 14px}}</style></head>')
h=h.replace('<div id="load"><i></i></div>','<button id="swap" hidden></button><p id="why" hidden></p><div id="load"><i></i></div>')
h=h.replace('</body>',f'<div id="eng"></div>\n<script src="gpu/start.js"></script>\n<script>startBeast({scripts!r});\n</script>\n</body>')
open(out,'w').write(h)
