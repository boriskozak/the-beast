# preview.py SRC DEST URL : makes a copy of the game in SRC that can sit in a folder beside the live one, at URL, without sharing anything with it.
# It keeps its own save, settings and update number, its invite links lead back to itself, and it says Preview on the title screen. DEST must not exist yet.
import sys,os,re,shutil,subprocess
src,dest,url=sys.argv[1:4]; assert not os.path.exists(dest),dest+' is already there'; assert re.fullmatch(r'https://[\w./-]+/',url),'URL must start with https:// and end with /'
os.makedirs(dest)
for n in ('js','gpu','lib','tex','ppl','icons'): shutil.copytree(os.path.join(src,n),os.path.join(dest,n))
for n in ('game.css','index.html','share.jpg','THIRD-PARTY.md'): shutil.copy2(os.path.join(src,n),os.path.join(dest,n))
# pages in one site share their storage, so every key this copy uses gets a name of its own. This has to run before any other script
OWN='''<script>{const P=Storage.prototype,own=k=>String(k).replace(/^beast\\./,'beastpreview.');for(const n of ['getItem','setItem','removeItem']){const f=P[n];P[n]=function(k,...a){return f.call(this,own(k),...a)}}}</script>'''
def sub(s,a,b,n=1): assert s.count(a)==n,(a[:80],s.count(a)); return s.replace(a,b)
p=os.path.join(dest,'index.html'); s=open(p,encoding='utf-8').read(); live=re.search(r'og:url" content="([^"]+)"',s).group(1)
s=sub(s,'<head><meta charset="utf-8">','<head><meta charset="utf-8"><meta name="robots" content="noindex">'+OWN)
s=sub(s,'og:url" content="'+live+'"','og:url" content="'+url+'"'); s=sub(s,live+'share.jpg',url+'share.jpg',s.count(live+'share.jpg'))
s=sub(s,'<title>Beast: the road trip</title>','<title>Beast preview</title>'); s=sub(s,'apple-mobile-web-app-title" content="Beast"','apple-mobile-web-app-title" content="Beast preview"')
s,n=re.subn(r'(<div id="logo"><h1>Beast</h1><p>)[^<]*(</p>)',r'\1Preview. It keeps its own save, apart from the real game\2',s); assert n==1
open(p,'w',encoding='utf-8').write(s)
# links to the live game, such as the ones the game offers when a page can't go online, lead to this copy too
for f in ('js/online.js','js/howto.js'):
    q=os.path.join(dest,f); t=open(q,encoding='utf-8').read(); open(q,'w',encoding='utf-8').write(sub(t,"'"+live+"'","'"+url+"'"))
subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'stamp.py'),dest],check=True)
