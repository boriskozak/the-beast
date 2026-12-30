// The game's hand-written shaders, in WebGPU's own language (WGSL). Each one mirrors the GLSL in ../js/ unless it says otherwise.
import { TSL } from './three.webgpu.min.js';
const { wgsl, wgslFn } = TSL;
export const lib = wgsl(`
fn h21(q:vec2f)->f32{ var p=fract(q*vec2f(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
fn vn2(p:vec2f)->f32{ let i=floor(p); var f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2f(1.,0.)),f.x),mix(h21(i+vec2f(0.,1.)),h21(i+1.),f.x),f.y); }
fn h31(q:vec3f)->f32{ var p=fract(q*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
fn cell2(p:vec2f)->vec2f{ let i=floor(p); let f=fract(p); var a=9.; var b=9.; var id=0.; for(var y=-1;y<=1;y++){ for(var x=-1;x<=1;x++){ let g=vec2f(f32(x),f32(y)); let q=g+vec2f(h21(i+g),h21(i+g+7.7))-f; let d=dot(q,q); if(d<a){ b=a; a=d; id=h21(i+g+3.1); } else if(d<b){ b=d; } } } return vec2f(sqrt(b)-sqrt(a),id); }
fn sel3(a:vec3f,b:vec3f,c:bool)->vec3f{ return select(a,b,c); }
// loose snow snaking along the ground with the wind; w: time, strength, direction
fn drift(p:vec2f,w:vec4f)->f32{ let d=w.zw; let q=vec2f(dot(p,d),dot(p,vec2f(-d.y,d.x))); let s=q.y+vn2(q*vec2f(.05,.12)+vec2f(w.x*-.35,0.))*7.; let a=vn2(vec2f(q.x*.16-w.x*1.9,s*1.15)); let b=vn2(vec2f(q.x*.42-w.x*4.2,s*3.1+9.)); let g=vn2(p*.035+vec2f(w.x*-.13,3.)); return smoothstep(.42,.95,a*.62+b*.45)*smoothstep(.28,.72,g)*w.y; }
// bumps drawn from a height that only exists on the surface
fn bumpN(n:vec3f,vp:vec3f,h:f32,k:f32)->vec3f{ let sx=dpdx(vp); let sy=dpdy(vp); let r1=cross(sy,n); let r2=cross(n,sx); let dt=dot(sx,r1); let g=sign(dt)*(dpdx(h)*r1+dpdy(h)*r2); return normalize(abs(dt)*n-g*k); }
`);
const F = c => wgslFn(c, [lib]);

// snow and rock. T: pressed snow slope in x and z, how pressed, how churned. returns colour, normal (world), glow
export const ground = (strata = '') => F(`fn groundF(base:vec3f, wp:vec3f, wn0:vec3f, cam:vec3f, uRock:vec3f, gl:f32, K:vec4f, W:vec4f, T:vec4f, tSn:texture_2d<f32>, sSn:sampler, tRk:texture_2d<f32>, sRk:sampler, tRkN:texture_2d<f32>, sRkN:sampler) -> mat3x3f {
 let dist=length(wp-cam); let nearK=1.-smoothstep(14.,70.,dist); let wn=normalize(wn0); let p=wp.xz;
 let a1=textureSample(tSn,sSn,p*.13).rgb; let a2=textureSample(tSn,sSn,p.yx*.43).rgb; let a3=textureSample(tSn,sSn,p*.021).rgb;
 let ax=abs(wn.x)>abs(wn.z); let uv=select(wp.xy,wp.zy,ax); let S=K.y;
 let r1=textureSample(tRk,sRk,uv*S).rgb; let r2=textureSample(tRk,sRk,uv*S*.19+.37).rgb; let rn=(textureSample(tRkN,sRkN,uv*S).rgb-.5)*2.+(textureSample(tRkN,sRkN,uv*S*.19+.37).rgb-.5)*1.4;
 var gRock=0.; if(K.w<.5){ gRock=1.-smoothstep(K.x-.1,K.x,wn.y+(a1.b-.5)*.3+(a2.b-.5)*.14); }
 let fine=textureSample(tSn,sSn,p*1.9).rgb; let fk=1.-smoothstep(3.,16.,dist);
 let dn=(a1.rg-.502)*.55+(a2.rg-.502)*.42*nearK+(a3.rg-.502)*.4+(fine.rg-.502)*.3*fk; var sn=normalize(wn+vec3f(dn.x,0.,-dn.y)*1.25-vec3f(T.x,0.,T.y));
 var c=base*(.9+.16*a1.b+.07*(a2.b-.5)*nearK+.08*(a3.b-.5)+.10*(fine.b-.5)*fk);
 let clump=vn2(p*17.)*.6+vn2(p*41.)*.4; c*=mix(vec3f(1.),vec3f(.70,.78,.90),T.z*.75); c*=1.+T.w*(clump-.5)*.34; sn=normalize(sn+vec3f(vn2(p*23.)-.5,0.,vn2(p*23.+7.)-.5)*T.w*.7);
 var nn=sn;
 if(gRock>.003){ var rk=uRock; let y=wp.y; ${strata}
  var rc=rk*r1*r2*2.5; let ledge=smoothstep(.2,.75,rn.y+wn.y*.9-.25)*K.z; rc=mix(rc,vec3f(.80,.85,.93),ledge);
  let n2=normalize(wn+select(vec3f(rn.x,rn.y,0.),vec3f(0.,rn.y,rn.x),ax)*.75); c=mix(c,rc,gRock); nn=normalize(mix(sn,n2,gRock)); }
 c=mix(c,vec3f(.93,.96,1.),drift(p,W)*.55*(1.-smoothstep(60.,160.,dist))*(1.-gRock));
 var e=vec3f(0.); if(dist<26.){ let q=wp.xz*46.; let g=h21(floor(q)+floor(cam.xz*2.)); e=vec3f(1.,1.02,1.08)*step(.998,g)*(1.-smoothstep(.1,.5,length(fract(q)-.5)))*(1.-gRock)*(1.-smoothstep(4.,26.,dist))*gl*.8; }
 return mat3x3f(c,nn,e); }`);

// asphalt: returns colour, grain normal, (wetness, 0, 0)
export const road = F(`fn roadF(base:vec3f, w3:vec3f, D:f32, W:vec4f) -> mat3x3f {
 var c=base; let nr=1.-smoothstep(3.,16.,D); let md=1.-smoothstep(14.,60.,D); let w=w3.xz; let lum=dot(c,vec3f(.333)); let snow=smoothstep(.34,.55,lum);
 let big=vn2(w*.23)*.6+vn2(w*.71+9.)*.4; let wetK=smoothstep(.4,.66,big+vn2(w*2.3)*.12)*(1.-snow); var gn=vec3f(0.);
 if(nr>.01){ let n2=1.-smoothstep(2.5,7.,D); let q=cell2(w*85.); let e=smoothstep(0.,.25,q.x); c*=mix(1.,(.8+.42*q.y*q.y+.1)*(.78+.22*e),n2*(1.-snow)); c*=mix(1.,.8+.4*vn2(w*31.),nr*(1.-snow)); gn=vec3f(q.y-.5,0.,h21(vec2f(q.y,3.))-.5)*n2*(1.-wetK*.8)*(1.-snow)*.3; }
 c*=mix(1.,.82+.36*vn2(w*5.),md*(1.-snow*.7)); let cr=cell2(w*.31+vn2(w*1.3)*.3+vn2(w*7.)*.05).x; c*=1.-.42*(1.-smoothstep(.004,.014,cr))*smoothstep(.35,.6,vn2(w*.5+20.))*md*(1.-snow); c*=mix(1.,.5,wetK);
 let sw=drift(w,vec4f(W.x,W.y*1.15,W.zw))*(1.-smoothstep(70.,170.,D)); c=mix(c,vec3f(.80,.84,.90),sw*.72);
 return mat3x3f(c,gn,vec3f(wetK*(1.-sw),0.,0.)); }`);

export const ice = F(`fn iceF(base:vec3f, wp:vec3f, W:vec4f, tSn:texture_2d<f32>, sSn:sampler) -> vec4f { let p=wp.xz; let a=textureSample(tSn,sSn,p*.012).b; let b=textureSample(tSn,sSn,p*.05+.4).b; let c=textureSample(tSn,sSn,p*.31).b; let k1=textureSample(tSn,sSn,p*.022+.2).b; let k2=textureSample(tSn,sSn,p.yx*.041).b;
 let iS=smoothstep(.42,.6,a*.65+b*.35+(c-.5)*.25); let cr=(1.-smoothstep(0.,.012,abs(k1-.5)))+.6*(1.-smoothstep(0.,.01,abs(k2-.47))); let ic=base*(.62+.5*b)+cr*.28; var o=mix(ic,vec3f(.80,.85,.92)*(.9+.2*c),iS); o=mix(o,vec3f(.93,.96,1.),drift(p,W)*.6); return vec4f(o,iS); }`);

export const leaf = F(`fn leafF(m:vec4f, at:f32, needle:f32, front:bool) -> vec4f { let w=max(fwidth(m.a),.02); let cut=clamp((m.a-at*.86)/w+.5,0.,1.); if(cut<.06){ discard; } var c=m.rgb;
 if(needle>.5){ let l=dot(c,vec3f(.33)); let sn=smoothstep(.12,.45,l); c=mix(c*vec3f(.86,1.,.9),c*1.06,sn); if(!front){ c=mix(c*.8,vec3f(.028,.05,.032),sn*.72); } } return vec4f(c,cut); }`);

// skin and cloth of the crew: colour + bump; zone 0 skin, 6 and up hair
export const skin = F(`fn skinF(c0:vec3f, z:f32, vR:vec3f, D:f32) -> vec4f { let skK=1.-step(.5,z); let hrK=step(5.5,z); let nr=1.-smoothstep(1.2,5.,D); let lum=dot(c0,vec3f(.3,.59,.11)); let b=lum*mix(.006,.0022,skK)*(1.-hrK); let a=h31(floor(vR*900.)); return vec4f(c0*mix(1.,mix(.9+.2*a,.97+.06*a,skK),nr),b); }`);
export const bump = F(`fn bumpF(n:vec3f, vp:vec3f, h:f32, k:f32) -> vec3f { return bumpN(n,vp,h,k); }`);

export const clap = F(`fn clapF(c0:vec3f, w:vec3f, B:f32) -> vec3f { var c=c0; let y=w.y/B; let f=fract(y); let fw=fwidth(y); let k=1.-smoothstep(.14,.5,fw); let id=floor(y); let al=w.x+w.z; c*=1.-k*.62*smoothstep(.86,.97,f); c*=1.-k*.16*(1.-smoothstep(0.,.5,f))+k*.05*(1.-smoothstep(0.,.12,f)); let s=h21(vec2f(id,2.))*9.; c*=1.+k*(h21(vec2f(id,floor(al/3.1+s)))-.5)*.1; let j=abs(fract(al/3.1+s)-.5)*3.1; c*=1.-k*.4*smoothstep(1.541,1.547,j); c*=.93+.1*h21(floor(vec2f(al*7.,w.y*60.)))*k+.035*(1.-k); return c; }`);
export const clapN = F(`fn clapNF(n:vec3f, w:vec3f, B:f32, up:vec3f) -> vec3f { let y=w.y/B; let f=fract(y); let k=1.-smoothstep(.12,.45,fwidth(y)); return normalize(n+up*k*(.16-.9*smoothstep(.86,.95,f))); }`);

export const room = F(`fn roomF(em:vec3f, dc:vec3f, vW:vec3f, wn:vec3f, cam:vec3f, u:vec2f) -> vec3f { let n=normalize(wn); if(abs(n.y)>=.5){ return vec3f(0.); } let T=normalize(vec3f(n.z,0.,-n.x)); let v=normalize(vW-cam); let d=vec3f(dot(v,T)*.8,v.y*.65,max(.05,-dot(v,n))*.45);
 let du=length(vec2f(dpdx(u.x),dpdy(u.x)))/max(1e-4,length(vec2f(dot(dpdx(vW),T),dot(dpdy(vW),T)))); let dv=length(vec2f(dpdx(u.y),dpdy(u.y)))/max(1e-4,length(vec2f(dpdx(vW.y),dpdy(vW.y))));
 let ctr=vW-T*(u.x-.5)/max(du,.05)-vec3f(0.,(u.y-.5)/max(dv,.05),0.); let r=h31(floor(ctr*.5+.25)); let r2=fract(r*17.3); let lit=step(.3,r);
 let p=u-.5; let dx=select(d.x,1e-3,abs(d.x)<1e-3); let dy=select(d.y,1e-3,abs(d.y)<1e-3); let t=vec3f((sign(d.x)*.5-p.x)/dx,(sign(d.y)*.5-p.y)/dy,1./d.z); let k=min(t.x,min(t.y,t.z)); let h=vec3f(p,0.)+d*k; let wall=mix(vec3f(1.,.78,.5),vec3f(.86,.88,.8),step(.7,r2)); var c=wall*select(select(select(.3,.95,d.y>0.),.5,k==t.x),.75,k==t.z);
 if(k==t.z){ c*=1.-.6*step(abs(h.x-(r2-.5)*.5),.12)*step(abs(h.y-.12),.13); c*=select(1.,.35,h.y<-.2+.1*sin(r*40.)); } let L=length(vec2f(h.x-(r-.5)*.5,h.y-.08)); c+=vec3f(1.,.72,.36)*exp(-L*L*26.)*1.5; let cu=smoothstep(.3,.36,abs(p.x)+.04*sin(p.y*7.+r*9.)); c=mix(c,vec3f(.9,.72,.5)*(.55+.25*sin(p.x*90.)),cu*step(.25,r2)); if(r2>.82&&p.y>r2-.95){ c=vec3f(.95,.74,.46)*.62; }
 return c*(vec3f(1.,.8,.55)*em.g*.62)*em.r*(lit*.95+.05)*(.75+.5*r2)+c*dc*.5; }`);

// Beast: road salt low down, fresh snow settling on whatever faces up. returns colour, how dirty
export const grime = holes => F(`fn grimeF(c0:vec3f, bp:vec3f, up:f32, door:f32, salt:f32, amt:f32, dry:f32, snow:f32, tSn:texture_2d<f32>, sSn:sampler) -> vec4f { var c=c0;
 ${holes ? `{ let bx=abs(bp.x); let by=bp.y; let bz=bp.z; let rt=2.66-(bz-1.52)*.968; var hole=false; if(bx>.55){ if(bz>1.2&&bz<2.2&&by>mix(1.52,1.62,smoothstep(1.9,2.24,bz))&&by<min(2.18,rt-.42)){ hole=true; } if((bp.x>0.||door<0.)&&bz>-.73&&bz<.8&&by>1.54&&by<2.18){ hole=true; } if(bz>-2.93&&bz<-2.17&&by>1.64&&by<2.14){ hole=true; } if(door>.5&&bp.x<0.&&bz>-.95&&bz<1.08&&by>.8&&by<2.39){ hole=true; } } if(bz>1.62&&bz<2.44&&by>rt-.2&&bx<.86){ hole=true; } if(hole){ discard; } }` : ''}
 let gu=select(bp.xy,bp.zy,abs(bp.x)>.7); let g1=textureSample(tSn,sSn,gu*vec2f(.23,.31)).b; let g2=textureSample(tSn,sSn,gu*vec2f(1.3,.35)+.3).b; let g3=textureSample(tSn,sSn,gu*2.9).b; let s1=textureSample(tSn,sSn,bp.xz*.55).b;
 if(dry>.5){ return vec4f(c,0.); }
 let arch=max(1.-smoothstep(.5,1.1,length(bp.zy-vec2f(2.2,.45))),1.-smoothstep(.5,1.2,length(bp.zy-vec2f(-2.4,.5)))); let ht=bp.y+(g1-.5)*.5+(g2-.5)*.28-arch*.3-(1.-smoothstep(-3.5,-3.2,bp.z))*.45; let dr=1.-smoothstep(.5,1.5,ht); var gS=clamp(dr*dr*.95+dr*(g3-.5)*.7,0.,1.)*salt*amt; c=mix(c,vec3f(.40,.395,.39)+(g3-.5)*.12,gS*.8);
 let sn=(1.-smoothstep(0.,.18,abs(up-1.)*.6+(1.-snow)*.42+(s1-.5)*.3))*step(.01,snow); c=mix(c,vec3f(.86,.90,.96),sn*.93); return vec4f(c,max(gS,sn)); }`);

export const carpaint = F(`fn carF(c0:vec3f, b:vec3f, tSn:texture_2d<f32>, sSn:sampler) -> vec4f { let gn=textureSample(tSn,sSn,b.zy*.9+b.x*.3).b*.6+textureSample(tSn,sSn,b.zy*3.1).b*.4; let d=(1.-smoothstep(.25,.8,b.y+(gn-.5)*.9))*.5; return vec4f(mix(c0,vec3f(.2,.195,.19),d),d); }`);

// ---------- the crowd: moves done per point ----------
const pose = wgsl(`
fn rx(m:mat3x3f,o:vec3f,a:f32)->mat3x3f{ let s=sin(a); let c=cos(a); let p=m[0]-o; let n=m[1]; return mat3x3f(vec3f(p.x,p.y*c-p.z*s,p.y*s+p.z*c)+o,vec3f(n.x,n.y*c-n.z*s,n.y*s+n.z*c),m[2]); }
fn rz(m:mat3x3f,o:vec3f,a:f32)->mat3x3f{ let s=sin(a); let c=cos(a); let p=m[0]-o; let n=m[1]; return mat3x3f(vec3f(p.x*c-p.y*s,p.x*s+p.y*c,p.z)+o,vec3f(n.x*c-n.y*s,n.x*s+n.y*c,n.z),m[2]); }
fn ry(m:mat3x3f,a:f32)->mat3x3f{ let s=sin(a); let c=cos(a); let p=m[0]; let n=m[1]; return mat3x3f(vec3f(p.x*c+p.z*s,p.y,-p.x*s+p.z*c),vec3f(n.x*c+n.z*s,n.y,-n.x*s+n.z*c),m[2]); }
`);
export const crowd = wgslFn(`fn crowdF(pos:vec3f, nor:vec3f, limb:vec4f, z:f32, act:vec4f, uT:f32, mA:vec4f, mB:vec4f, pl:f32, pS:vec3f, pE:vec3f, pH:vec3f, pK:vec3f, pN:vec3f, pY:vec3f) -> mat3x3f {
 var m=mat3x3f(pos,nor,vec3f(0.)); let t=uT*act.z+act.x; let md=act.y; let L=limb.x; let sd=select(-1.,1.,L==1.||L==3.); var armX=0.; var armZ=-.5; var el=.25; var legX=0.; var kn=.04; var bob=0.; var lean=0.; var yaw=0.; var hy=0.; var hx=0.; let S=sin(t); let beat=abs(sin(t)); let hp=select(0.,3.14,sd>0.);
 if(md<.5){ armX=.06*sin(t*.4)-.12; el=.5+.3*sin(act.x*7.); bob=.004*sin(t*.6); yaw=.18*sin(t*.23); hy=.4*sin(t*.31+act.x); }
 else if(md<1.5){ let v=fract(act.x*.37); armX=select(-.9-.5*sin(t+sd*1.5),-2.3-.4*sin(t+sd),v<.4); armZ=-.15; el=1.1+.5*sin(t+sd); bob=-.05*beat; legX=.16*sin(t+sd*1.57); kn=.25*beat+.12; yaw=.3*sin(t*.5); lean=.06; hx=.18*sin(t*2.); }
 else if(md<2.5){ armX=-2.75-.2*sin(t*2.); armZ=-.25; el=.25; bob=.09*max(0.,sin(t*2.)); }
 else if(md<3.5){ armX=sd*S*.72+.12; armZ=-.5; el=1.45; legX=-sd*S*.58-.2; kn=max(0.,sin(t+hp-1.1))*1.5+.15; bob=.05*abs(cos(t)); lean=.24; }
 else if(md<4.5){ let q=L==2.&&sin(t*.12)>0.; armX=select(-.95+.08*sin(t*2.+sd),-2.2,q); armZ=-.3; el=select(.75,2.2,q); bob=-.025*beat; hx=.22+.16*sin(t*2.); }
 else if(md<5.5){ lean=.75; legX=-1.15; kn=1.25; bob=-.22; armX=-.35; el=.35; hx=-.55; armZ=-.5; }
 else if(md>6.5){ armX=sd*S*.4; armZ=-.5; el=.38+.2*max(0.,-sd*S); legX=-sd*S*.4-.05; kn=max(0.,sin(t+hp-1.1))*.8+.09; bob=.02*abs(cos(t)); lean=.03; yaw=.05*S; }
 else { lean=1.45; bob=-.72; legX=.1; armX=-1.8; }
 let up=limb.y; let lo=limb.z; let sv=vec3f(sd,1.,1.);
 if(L==1.||L==2.){ m=rx(m,pE*sv,-el*lo); m=rz(m,pS*sv,sd*armZ*up); m=rx(m,pS*sv,armX*up); }
 else if(L==3.||L==4.){ m=rx(m,pK*sv,kn*lo); m=rx(m,pH*sv,legX*up); m=rz(m,pH*sv,-sd*select(select(select(.055,0.,md>4.5),.11,md>6.5),.15,md>2.5&&md<3.5)*up); }
 else if(L==5.){ m=rx(m,pN,hx*up); m=ry(m,hy*up); }
 let tor=(L>0.&&L<3.)||L==5.||md==6.; if(lean!=0.&&(L<3.||L==5.||md==6.)){ m=rx(m,vec3f(0.,.93,0.),lean*smoothstep(.8,1.05,select(pos.y,2.,tor))); } m[0].y+=bob; if(L<3.||L==5.){ m=ry(m,yaw); }
 let hat=pl>.5||fract(act.x*.917)<.6; if(z==4.&&!hat){ m[0]=vec3f(0.); } if(hat&&z==6.&&pos.y>pY.y){ let o=vec3f(0.,pY.x+.02,pY.z); m[0]-=(pos-o)*select(.13,.34,pl>.5)*smoothstep(pY.y,pY.y+.02,pos.y); }
 let p=m[0]; let n=m[1]; let k=length(mA.xz); return mat3x3f(vec3f(mA.x*p.x-mA.z*p.z,p.y*k,mA.z*p.x+mA.x*p.z)+mB.xyz,vec3f(mA.x*n.x-mA.z*n.z,n.y*k,mA.z*n.x+mA.x*n.z)/max(k,1e-5),vec3f(0.)); }`, [pose]);
// what each point wears: (colour, dye chance)
export const crowdCol = F(`fn crowdColF(z:f32, px:f32, act:vec4f, cTop:vec3f, cLeg:vec3f, cHat:vec4f, pl:f32) -> vec4f { var c=vec3f(1.); if(z==1.){ c=cTop; } else if(z==2.){ c=cLeg; } else if(pl>.5&&z==7.){ c=vec3f(.55); } else if(z==4.){ if(pl>.5){ c=mix(vec3f(.75),cHat.rgb,step(.022,abs(px))); } else { c=cHat.rgb; } } return vec4f(c,fract(act.x*.731+cTop.r*3.7+cLeg.g*5.1)); }`);
export const crowdSkin = F(`fn crowdSkinF(m:vec4f, zz:f32, vC:vec4f, uv:vec2f, vp:vec3f, uF:vec3f, pL:vec2f, pl:f32, fc:vec2f) -> mat4x4f { let z=floor(zz+.5); var c=m; let l=dot(c.rgb,vec3f(.3,.59,.11)); var b=select(l*select(.006,.002,z==0.),0.,z==6.);
 let k=abs(sin(uv.x*138.));
 if(pl>.5){ if(z==1.){ c=vec4f(vC.rgb*(.72+.28*min(1.6,l/pL.x)),c.a); } else if(z==2.){ c=vec4f(vC.rgb*(.72+.28*min(1.6,l/pL.y)),c.a); } else if(z==7.){ c=vec4f(vC.rgb,1.); } else if(z==4.){ c=vec4f(vC.rgb,1.); b=0.; } }
 else { if(z==1.){ c=vec4f(mix(c.rgb,vC.rgb*min(2.6,l/pL.x),step(.3,vC.a)*.86),c.a); } else if(z==2.){ c=vec4f(mix(c.rgb,vC.rgb*min(2.4,l/pL.y),step(.45,vC.a)*.8),c.a); } else if(z==4.){ c=vec4f(vC.rgb*(.55+.5*k)*select(1.,1.12,uv.y<.3),1.); b=.004*k; } }
 var nd=length(vp); let ft=clamp(dot(vp,uF)/max(1e-6,dot(uF,uF)),0.,1.); if(ft>.05&&ft<.86){ nd=min(nd,.6+1.2*length(vp-uF*ft)); } if(nd<1.7&&fract(52.98*fract(dot(fc,vec2f(.0671,.00584))))>smoothstep(.75,1.7,nd)){ discard; }
 return mat4x4f(c,vec4f(b,z,0.,0.),vec4f(0.),vec4f(0.)); }`);

// ---------- sky ----------
export const sky = F(`fn skyF(d:vec3f, top:vec3f, hor:vec3f, sun:vec3f, dir:vec3f, night:f32, t:f32, cov:f32, C:texture_2d<f32>, s:sampler) -> vec3f { let n=normalize(d); let y=max(n.y,0.); var c=mix(hor,top,pow(smoothstep(0.,.75,y),.6)); let sd0=max(dot(n,dir),0.); let low=1.-smoothstep(0.,.45,dir.y);
 c+=sun*(pow(sd0,6.)*.22*(1.-night)*(.35+low)+pow(sd0,60.)*.35*(1.-night*.7)); c+=sun*smoothstep(.9993,.9997,sd0)*mix(14.,2.4,night);
 if(night>.01){ var p=fract(floor(n*190.)*.3183+.1)*17.; let k=fract(p.x*p.y*p.z*(p.x+p.y+p.z)); c+=vec3f(.9,.95,1.)*step(.9972,k)*night*smoothstep(.02,.3,y)*(.4+k*.6); }
 let yy=max(n.y,.004); let uv=n.xz/(yy+.14); let L=normalize(dir.xz/(dir.y+.3)+1e-4)*.045; let hz=smoothstep(.004,.16,n.y);
 let ci=textureSample(C,s,uv*vec2f(.07,.21)+vec2f(t*.0006,.4)).g; let q=uv*.19+vec2f(t*.0021,t*.0004); let qw=q+(textureSample(C,s,uv*.6+t*.001).gb-.5)*.035; let th=mix(.60,.20,cov);
 var dd=vec3f(0.); for(var i=0;i<3;i++){ let p=qw+L*select(select(0.,1.,i==1),2.4,i==2); let a=textureSample(C,s,p).g*.62+textureSample(C,s,p*2.7+.3).g*.27+textureSample(C,s,p*7.1).b*.11; dd[i]=clamp((a-th)/(1.-th)*1.9,0.,1.); }
 if(n.y>.004){ c+=(sun*.2+hor*.12)*ci*.55*hz*(1.-cov)*(1.-night*.8); let lit=exp(-(dd.y*1.5+dd.z*1.3)); let rim=pow(sd0,10.)*exp(-dd.x*3.2)*1.6; let sk=mix(hor,top,.35); var cc=sk*mix(1.05,.72,dd.x)+vec3f(.12)*(1.-night)+sun*(lit*.62*mix(.5,1.,1.-cov)+rim)*mix(1.,.3,night); cc*=mix(1.,.34,night); c=mix(c,cc,smoothstep(0.,.42,dd.x)*hz*.97); }
 return c; }`);
// haze low down that glows towards the sun; in a storm it drifts in banks
export const air = F(`fn airF(c:vec3f, v:vec3f, cam:vec3f, fogC:vec3f, near:f32, far:f32, airD:vec3f, airS:vec3f, H:vec3f, W:vec4f) -> vec3f { let fD=length(v); let fR=v/max(fD,.001); var fY=fR.y*H.z; if(abs(fY)<1e-5){ fY=1e-5; } var fH=H.x*exp(-max(cam.y-H.y,-20.)*H.z)*(1.-exp(-clamp(fD*fY,-30.,30.)))/fY;
 let mid=cam+v*.6; let bank=vn2(mid.xz*.022+W.zw*W.x*-.11)*.65+vn2(mid.xz*.061+W.zw*W.x*-.3)*.35; fH*=1.+W.y*(bank-.45)*2.2;
 let fA=1.-(1.-smoothstep(near,far,fD))*exp(-max(fH,0.)); return mix(c,fogC+airS*pow(max(dot(fR,airD),0.),6.),clamp(fA,0.,1.)); }`);

export const ledWall = F(`fn ledF(v:vec2f, d:f32, t:f32, k:f32) -> vec3f { let g=vec2f(120.,60.); let q=(floor(v*g)+.5)/g; let f=fract(v*g)-.5; let b=t*124./60.; let bt=pow(.5+.5*cos(b*6.2832),3.); let sc=floor(b/16.)-3.*floor(floor(b/16.)/3.); let p=(q-.5)*vec2f(2.,1.); var c=vec3f(0.);
 if(sc<.5){ let x=floor(q.x*24.); let h=fract(sin(x*91.7)*4375.5); let e=.18+.7*pow(.5+.5*sin(t*(3.+h*5.)+h*20.),2.)*(.55+.45*bt); c=(.5+.5*cos(6.2832*(q.y*.35+t*.05+vec3f(0.,.33,.67))))*step(q.y,e)*step(.12,fract(q.x*24.)); }
 else if(sc<1.5){ let r=length(p); let a=atan2(p.y,p.x); c=(.5+.5*cos(6.2832*(r*.6-t*.12+vec3f(0.,.33,.67))))*smoothstep(.35,.9,sin(r*22.-t*5.+sin(a*6.)*1.2))*(1.2-r); }
 else { let y=q.y-.38; let z=.12/max(abs(y),1e-4); let gr=select(0.,max(smoothstep(.9,1.,sin(p.x*z*14.)),smoothstep(.88,1.,sin(z*9.+t*6.))),y<0.); let s=length(p-vec2f(0.,.12)); c=vec3f(.1,.9,1.)*gr*(1.-smoothstep(.4,3.,z))+mix(vec3f(1.,.25,.55),vec3f(1.,.8,.25),smoothstep(-.1,.4,p.y))*step(s,.3)*step(-.12,p.y)*step(.28,fract(p.y*16.+t*.4)+p.y); }
 c*=.6+.5*bt; let px=1.-smoothstep(.3,.5,max(abs(f.x),abs(f.y))); return c*mix(1.4*px,.85,smoothstep(6.,16.,d))*k; }`);

// ---------- finishing pass ----------
const depthP = wgsl(`fn aoP(d:texture_depth_multisampled_2d,u:vec2f,ip:vec2f,nf:vec2f,sz:vec2f)->vec3f{ let q=floor(clamp(u*sz,vec2f(0.),sz-1.)); let z=textureLoad(d,vec2i(q),0); let l=nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); return vec3f(((q+.5)/sz*2.-1.)*ip*l,-l); }`);
export const post = {
  ao: wgslFn(`fn aoF(v:vec2f, fc:vec2f, ip:vec2f, nf:vec2f, sz:vec2f, d:texture_depth_multisampled_2d) -> vec4f { let p=aoP(d,v,ip,nf,sz); let z=-p.z; if(z>70.){ return vec4f(1.); } let px=1./sz;
 let r=aoP(d,v+vec2f(px.x,0.),ip,nf,sz)-p; let l=p-aoP(d,v-vec2f(px.x,0.),ip,nf,sz); let u=aoP(d,v+vec2f(0.,px.y),ip,nf,sz)-p; let b=p-aoP(d,v-vec2f(0.,px.y),ip,nf,sz); let n=normalize(cross(select(l,r,abs(r.z)<abs(l.z)),select(b,u,abs(u.z)<abs(b.z))));
 let a=fract(52.9829189*fract(dot(fc,vec2f(.06711056,.00583715))))*6.2832; var o=0.; let R=.62; for(var i=0;i<10;i++){ let k=(f32(i)+.5)/10.; let an=a+f32(i)*2.39996; let q=v+vec2f(cos(an),sin(an))*k*R/z/ip*.5; let e=aoP(d,q,ip,nf,sz)-p; let L=length(e); o+=max(0.,dot(n,e)/(L+.001)-.12)*(1.-smoothstep(R*.3,R*1.6,L)); }
 return vec4f(mix(1.-clamp(o*.2,0.,.82),1.,smoothstep(35.,70.,z)),clamp(z/70.,0.,1.),0.,1.); }`, [depthP]),
  bl: F(`fn blF(v:vec2f, dir:vec2f, t:texture_2d<f32>, s:sampler) -> vec4f { let c=textureSampleLevel(t,s,v,0.); var a=c.x*.3; var w=.3; for(var i=-2;i<=2;i++){ if(i==0){ continue; } let q=textureSampleLevel(t,s,v+dir*f32(i),0.); let k=.175*step(abs(q.y-c.y),.012+c.y*.04); a+=q.x*k; w+=k; } return vec4f(a/w,c.y,0.,1.); }`),
  dn: F(`fn dnF(v:vec2f, px:vec2f, first:f32, t:texture_2d<f32>, s:sampler) -> vec4f { var c=vec3f(0.); for(var i=0;i<9;i++){ let e=array<vec3f,9>(vec3f(0.,0.,.25),vec3f(-1.,-1.,.125),vec3f(1.,-1.,.125),vec3f(-1.,1.,.125),vec3f(1.,1.,.125),vec3f(-2.,0.,.0625),vec3f(2.,0.,.0625),vec3f(0.,-2.,.0625),vec3f(0.,2.,.0625)); let k=e[i]; let q=min(textureSampleLevel(t,s,v+px*k.xy,0.).rgb,vec3f(24.)); c+=q/(1.+first*max(q.r,max(q.g,q.b))*.25)*k.z; } if(first>.5){ c*=smoothstep(.85,2.2,max(c.r,max(c.g,c.b))); } return vec4f(c,1.); }`),
  up: F(`fn upF(v:vec2f, px:vec2f, t:texture_2d<f32>, s:sampler) -> vec4f { var c=vec3f(0.); for(var x=-1;x<=1;x++){ for(var y=-1;y<=1;y++){ c+=textureSampleLevel(t,s,v+px*vec2f(f32(x),f32(y)),0.).rgb*select(1.,2.,x==0)*select(1.,2.,y==0); } } return vec4f(c/16.,1.); }`),
  rm: F(`fn rmF(v:vec2f, sp:vec2f, as1:f32, sz:vec2f, t:texture_2d<f32>, s:sampler, d:texture_depth_multisampled_2d) -> vec4f { let z=textureLoad(d,vec2i(clamp(v*sz,vec2f(0.),sz-1.)),0); let e=(v-sp)*vec2f(as1,1.); let f=1.-smoothstep(0.,.62,length(e)); let c=min(textureSampleLevel(t,s,v,0.).rgb,vec3f(6.)); return vec4f(c*step(.99999,z)*f*f,1.); }`),
  rb: F(`fn rbF(v:vec2f, sp:vec2f, k:f32, t:texture_2d<f32>, s:sampler) -> vec4f { let q=(sp-v)*k/9.; var p=v; var c=vec3f(0.); var w=0.; var g=1.; for(var i=0;i<9;i++){ c+=textureSampleLevel(t,s,p,0.).rgb*g; w+=g; p+=q; g*=.9; } return vec4f(c/w,1.); }`),
  fin: F(`fn finF(v:vec2f, fc:vec2f, px:vec2f, A:vec4f, B:vec4f, t:texture_2d<f32>, s:sampler, b:texture_2d<f32>, o:texture_2d<f32>, ray:texture_2d<f32>) -> vec4f { // A: exposure, glow, shading, night; B: grain, rays, speed
 var c=textureSampleLevel(t,s,v,0.).rgb; let q=(textureSampleLevel(t,s,v+vec2f(px.x,0.),0.).rgb+textureSampleLevel(t,s,v-vec2f(px.x,0.),0.).rgb+textureSampleLevel(t,s,v+vec2f(0.,px.y),0.).rgb+textureSampleLevel(t,s,v-vec2f(0.,px.y),0.).rgb)*.25; c=max(c+clamp((c-q)*.35,-.06-c*.12,.06+c*.12),vec3f(0.));
 if(B.z>.01){ let e=v-vec2f(.5,.48); let m=smoothstep(.05,.42,dot(e,e))*B.z; if(m>.004){ let n=fract(52.98*fract(dot(fc,vec2f(.0671,.00584)))); var q2=c; for(var i=1;i<6;i++){ q2+=min(textureSampleLevel(t,s,v-e*m*.11*(f32(i)-n)/5.,0.).rgb,vec3f(8.)); } c=q2/6.; } }
 let a=mix(1.,textureSampleLevel(o,s,v,0.).x,A.z); let lum=dot(c,vec3f(.3,.59,.11)); c*=mix(vec3f(a),vec3f(1.),smoothstep(1.4,3.,lum)); c+=textureSampleLevel(b,s,v,0.).rgb*A.y; if(B.y>.005){ c+=textureSampleLevel(ray,s,v,0.).rgb*B.y; }
 c=mat3x3f(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*(c*A.x/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); c=clamp(mat3x3f(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,vec3f(0.),vec3f(1.));
 let L=dot(c,vec3f(.2126,.7152,.0722)); c=mix(vec3f(L),c,1.08); c=mix(c,c*c*(3.-2.*c),.22); c*=mix(vec3f(.955,.985,1.045),vec3f(.995,1.,1.015),smoothstep(.05,.75,L)); let e=v-.5; c*=1.-dot(e,e)*(.42+.2*A.w);
 c=mix(c*12.92,1.055*pow(max(c,vec3f(.0031308)),vec3f(.41666))-.055,step(vec3f(.0031308),c)); let n=fract(sin(dot(fc+B.x,vec2f(12.9898,78.233)))*43758.5453)-.5; return vec4f(c+n*(.012+.014*A.w),1.); }`)
};
