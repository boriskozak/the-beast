# stamp.py FOLDER : gives this release a number and every code file a short code, in index.html and version.json. Nothing changes when no file did. Tests, tools, media, a preview copy and .md files don't count.
import sys,os,re,json,hashlib,time
D=sys.argv[1]; H=lambda b:hashlib.sha256(b).hexdigest()
p=D+'/index.html'; s=open(p).read(); s=re.sub(r'\?h=[0-9a-f]{8}"','"',s); s,n=re.subn(r'window\.BUILD=\{v:\d+,f:\{[^}]*\}\}','window.BUILD={v:0,f:{}}',s); assert n==1
allf={}
for d,_,f in os.walk(D):
    r=os.path.relpath(d,D)
    if r.split('/')[0] in ('media','.git','.github','tests','tools','preview'): continue
    for x in f:
        q=os.path.normpath(os.path.join(r,x))
        if q in ('index.html','version.json') or x.endswith('.md'): continue
        allf[q]=H(open(os.path.join(D,q),'rb').read())
dig=H((s+json.dumps(sorted(allf.items()))).encode())[:16]
try: old=json.load(open(D+'/version.json'))
except Exception: old={}
v=old['v'] if old.get('d')==dig else max(int(time.strftime('%Y%m%d%H%M',time.gmtime())),old.get('v',0)+1)
code={k:h[:8] for k,h in sorted(allf.items()) if re.match(r'(js|gpu|lib)/[^/]+\.js$|game\.css$',k)}
s=s.replace('window.BUILD={v:0,f:{}}','window.BUILD={v:%d,f:%s}'%(v,json.dumps(code,separators=(',',':'))))
for t in ('href="game.css"','src="js/update.js"','src="js/howto.js"','src="gpu/start.js"'):
    a,u=t[:-1].split('="'); assert s.count(t)==1,t; s=s.replace(t,'%s="%s?h=%s"'%(a,u,code[u]))
open(p,'w').write(s); json.dump({'v':v,'d':dig},open(D+'/version.json','w')); print('release',v,'same' if old.get('v')==v else 'new')
