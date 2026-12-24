// Two small programs. `BAKE` turns a character's parts into a block of distances, once; `DRAW` sends
// a ray per pixel through that block and grows hairs on it. Nothing here knows any character.
import { MOST_COLORS, MOST_PARTS } from './shapes.js';

const LOW = 'vec3(-12.,-14.,-60.)';
const SPAN = 'vec3(144.,144.,120.)';

const HEAD = `#version 300 es
precision highp float;precision highp sampler3D;
`;

export const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;

// The parts, and how far a point is from them.
const PARTS = `
uniform int uCount;uniform vec4 uAt[${MOST_PARTS}],uSize[${MOST_PARTS}],uSpin[${MOST_PARTS}],uMore[${MOST_PARTS}];
vec3 unspin(vec4 q,vec3 v){vec3 u=-q.xyz;return v+2.*cross(u,cross(u,v)+q.w*v);}
float limb(vec3 p,vec3 a,vec3 b,float r1,float r2){
  vec3 ba=b-a;float l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba),z=y-l2;
  vec3 xx=pa*l2-ba*y;float x2=dot(xx,xx),y2=y*y*l2,z2=z*z*l2,k=sign(rr)*rr*rr*x2;
  if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;
  if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;
  return(sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float heart(vec2 p){p.x=abs(p.x);
  if(p.y+p.x>1.)return length(p-vec2(.25,.75))-.35355;
  vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.);
  return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float drum(vec3 p,float h,float r1,float r2){
  vec2 q=vec2(length(p.xz),p.y),k1=vec2(r2,h),k2=vec2(r2-r1,2.*h),ca=vec2(q.x-min(q.x,(q.y<0.)?r1:r2),abs(q.y)-h),
  cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.);
  return((cb.x<0.&&ca.y<0.)?-1.:1.)*sqrt(min(dot(ca,ca),dot(cb,cb)));}
float part(int i,vec3 p){
  vec4 at=uAt[i],s=uSize[i];int t=int(at.w);
  if(t==1)return limb(p,at.xyz,s.xyz,s.w,uSpin[i].x);
  p=unspin(uSpin[i],p-at.xyz);
  if(t==0){float a=length(p/s.xyz),b=length(p/(s.xyz*s.xyz));return a*(a-1.)/max(b,1e-4);}
  if(t==2){vec3 q=abs(p)-s.xyz+s.w;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-s.w;}
  if(t==3)return length(vec2(length(p.xy)-s.x,p.z))-s.y;
  if(t==4){float r=s.x*(1.-s.w*(.5-.5*cos(atan(p.x,-p.y)*s.z)));vec2 q=vec2(length(p.xy)/r,p.z/s.y);
    float a=length(q),b=length(q/vec2(r,s.y));return a*(a-1.)/max(b,1e-4)*.8;}
  if(t==5){float d=heart(vec2(p.x,-p.y)/(s.x*1.62)+vec2(0,.55))*s.x*1.62;return length(vec2(max(d+s.y,0.),p.z))+min(d+s.y,0.)*.6-s.y;}
  return drum(p,s.z-s.w,s.x-s.w,s.y-s.w)-s.w;}
`;

export const BAKE = `${HEAD}uniform float uLayer;uniform vec3 uGrid;out vec4 o;${PARTS}
void main(){
  vec3 p=${LOW}+${SPAN}*vec3(gl_FragCoord.xy,uLayer+.5)/uGrid;
  float d=60.,l=0.;
  for(int i=0;i<uCount;i++){
    float e=part(i,p),k=max(uMore[i].x,.01);
    if(uMore[i].w>1.5){l=mix(l,uMore[i].y,smoothstep(1.5,-1.5,e));continue;}
    if(uMore[i].w>.5){float h=clamp(.5-.5*(d+e)/k,0.,1.);d=mix(d,-e,h)+k*h*(1.-h);continue;}
    float h=clamp(.5+.5*(d-e)/k,0.,1.);d=mix(d,e,h)-k*h*(1.-h);l=mix(l,uMore[i].y,h);
  }
  o=vec4(d,l,0,0);}`;

// A block of random things, repeated for ever: hairs (r), soft clouds (g, b) and a number per hair (a).
export const NOISE_SIZE = 64;
export const NOISE = `${HEAD}uniform float uLayer;out vec4 o;
vec3 hash(vec3 p){p=fract(mod(p,64.)*vec3(.1031,.1030,.0973)+.013);p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float cloud(vec3 p,float n,float s){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float v=0.;
  for(int k=0;k<8;k++){vec3 c=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,c);v+=w.x*w.y*w.z*hash(mod(i+c,n)+s).x;}return v;}
void main(){vec3 u=vec3(gl_FragCoord.xy,uLayer+.5)/64.,p=u*16.,i=floor(p),f=fract(p);float d=9.,id=0.;
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=vec3(x,y,z),h=hash(mod(i+c,16.));
    float e=length(c+.15+.7*h-f);if(e<d){d=e;id=h.z;}}
  o=vec4(clamp(1.-d*1.15,0.,1.),cloud(u*8.,8.,0.)*.65+cloud(u*16.,16.,7.)*.35,cloud(u*8.,8.,19.),id);}`;

export const DRAW = `${HEAD}out vec4 o;
uniform sampler3D uBody,uNoise;${PARTS}
uniform vec3 uInk[${MOST_COLORS * 3}];
uniform vec2 uTile;      // units in a pixel, and half the width of the picture
uniform mat3 uTurn;      // from the character to you
uniform vec3 uLag;       // how far the soft ends trail behind a movement
uniform float uHair;     // how far apart hairs may be at this size
uniform vec4 uEyes;      // middle, height, distance from the middle, size
uniform vec4 uLids;      // left, right, how much they arch, how big
uniform vec4 uLook;      // where they look, white around the pupil, one eye
uniform vec4 uMouth;     // height, width, curve, open
uniform vec4 uBrow;      // shown, inner end, outer end, cat mouth
uniform vec4 uCheek;     // colour and strength
uniform vec4 uFace;      // ink, and 1 when it glows
uniform float uFang;
const vec3 MID=vec3(60,62,0);

// Soft ends trail behind a movement.
vec3 swayed(vec3 p){vec3 q=p-MID;return p-uLag*min(dot(q,q)/2600.,2.2);}
vec2 body(vec3 p){
  p=swayed(p);
  vec3 u=(p-${LOW})/${SPAN};vec3 out3=max(abs(u-.5)-.49,0.)*${SPAN};
  vec2 v=texture(uBody,clamp(u,.01,.99)).xy;v.x+=length(out3);return v;}

// The face is drawn on the front, so it turns with the head.
float bar(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
vec2 eyeAt(vec2 q,out float side){
  if(uLook.w>.5){side=1.;return q-uEyes.xy;}
  side=q.x<uEyes.x?-1.:1.;return q-uEyes.xy-vec2(side*uEyes.z,0);}
vec2 eyeSize(){return uEyes.w*uLids.w*(uLook.z>.5?vec2(10.5,11.):vec2(6.8,8.3));}
float lidOf(float side){return side<0.?uLids.x:uLids.y;}
float eyeEdge(vec2 q){
  float side;vec2 e=eyeAt(q,side),r=eyeSize();float open=lidOf(side);
  float w=r.x*(uLook.z>.5?.8:1.05),x=clamp(e.x/w,-1.,1.);
  float a=length(vec2(e.x-x*w,e.y-uLids.z*w*(.5-x*x)*.9))-1.55*sqrt(uEyes.w);
  vec2 s=vec2(r.x,max(r.y*open,.5));float l=length(e/s),b=l*(l-1.)/max(length(e/(s*s)),1e-3);
  return open<.12?a:open<.35?mix(a,b,(open-.12)/.23):b;}
float mouthLine(vec2 q){
  vec2 m=q-vec2(uEyes.x,uMouth.x);float w=uMouth.y;
  if(uBrow.w>.5&&uMouth.w<.1){m.x=abs(m.x)-w*.5;w*=.5;}
  float c=uMouth.z*(uBrow.w>.5?.55:1.),bend=-2.*c/(w*w),x=clamp(m.x,-w,w);
  for(int i=0;i<3;i++){float off=c*(1.-x*x/(w*w))-m.y,up=bend*x;x=clamp(x-(x-m.x+off*up)/max(1.+up*up+off*bend,.35),-w,w);}
  return length(vec2(m.x-x,m.y-c*(1.-x*x/(w*w))));}
float mouthHole(vec2 q){
  vec2 m=q-vec2(uEyes.x,uMouth.x);vec2 s=vec2(uMouth.y*.95,uMouth.w*8.+.01);
  m.y-=uMouth.z*.35;float top=-m.y-s.y*.25*uMouth.z*.2;vec2 e=m/vec2(s.x,m.y>0.?s.y:s.y*(uMouth.z>2.5?.22:1.));
  return max((length(e)-1.)*min(s.x,s.y),uMouth.z>2.5?top-1.:-99.);}
float brow(vec2 q){
  if(uBrow.x<.02)return 99.;float s=uEyes.w;vec2 e=vec2(abs(q.x-uEyes.x)-uEyes.z,q.y-uEyes.y+(uLook.z>.5?16.:13.5)*s);
  if(uLook.w>.5)return 99.;return bar(e,vec2(-4.5*s,uBrow.y),vec2(4.5*s,uBrow.z))+2.*(1.-uBrow.x);}
float faceEdge(vec2 q){return min(min(eyeEdge(q),brow(q)-1.3),min(mouthLine(q)-1.3,uMouth.w>.05?mouthHole(q):99.));}

vec3 ramp(int i,float v){
  vec3 a=uInk[i*3],b=uInk[i*3+1],c=uInk[i*3+2];
  return v<.0?c*max(1.+v,.0):v<.5?mix(c,b,v*2.):mix(b,a,min(v*2.-1.,1.4));}

// Which part a hair belongs to: its colour and what it is made of. Paint is looked up at the root.
int blendInk;float blendBy;
int stuffAt(vec3 p,vec3 root){
  blendBy=0.;
  p=swayed(p);root=swayed(root);
  float best=1e3;int which=0;float wild=texture(uNoise,root*.05).g-.5;
  for(int i=0;i<uCount;i++){
    float op=uMore[i].w;if(op>.5&&op<1.5)continue;
    if(op>1.5){float e=part(i,root)+wild*min(uMore[i].y*.9,2.4),soft=uMore[i].x;
      if(soft>0.){blendInk=int(uMore[i].z)%16;blendBy=smoothstep(soft,-soft,e);}else if(e<.3)which=i;continue;}
    // A part whose hairs do not reach this far cannot be what we see.
    float e=part(i,p);e+=6.*max(e-uMore[i].y-.3,0.);if(e<best+(uMore[i].x>1.?wild*2.:0.)){best=e;which=i;}
  }
  return int(uMore[which].z);}

vec3 inkAt(int i,float v){vec3 c=ramp(i,v);return blendBy>0.?mix(c,ramp(blendInk,v),blendBy):c;}

const vec3 KEY=normalize(vec3(-.5,-.72,.62)),FILL=normalize(vec3(.8,.1,.55)),BACK=normalize(vec3(.35,-.75,-.75));

void main(){
  vec2 s=vec2(gl_FragCoord.x*uTile.x-uTile.y,uTile.y-gl_FragCoord.y*uTile.x-2.);
  vec3 eye=vec3(0,0,400),dir=normalize(vec3(s,0)-eye);
  vec3 ro=eye*uTurn+MID,rd=dir*uTurn;
  float t=400.-84.,end=400.+84.;
  float jit=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 col=vec3(0);float a=0.;bool in_=false;vec3 n=vec3(0,0,1),nw=n;int ink=0,mat=0;float L=1.,shade=1.,occ=1.,fuzz=1.;
  float px=uTile.x,calm=smoothstep(.4,1.15,px); // few pixels: less grain
  for(int i=0;i<150&&t<end&&a<.985;i++){
    vec3 p=ro+rd*t;vec2 b=body(p);float d=b.x,full=b.y;
    float front=0.,edge=99.;
    if(d<full+8.&&p.z>0.){vec2 q=p.xy;edge=faceEdge(q);
      front=1.-smoothstep(.0,2.6+full*.25,edge);
      if(edge<0.&&eyeEdge(q)<0.)d-=(uLook.z>.5?3.:2.2)*sqrt(clamp(-eyeEdge(q)/(4.*uEyes.w),0.,1.));}
    if(edge<.4)front=1.;
    float reach=max(full*(1.-front),.02);
    if(d>reach+.03){in_=false;t+=max((d-reach)*.82,.12);continue;}
    // Another part began: its hairs are longer, or shorter.
    if(!in_||abs(full-fuzz)>1.2){
      in_=true;const vec2 h=vec2(1.7,0);
      n=normalize(vec3(body(p+h.xyy).x-body(p-h.xyy).x,body(p+h.yxy).x-body(p-h.yxy).x,body(p+h.yyx).x-body(p-h.yyx).x)+1e-5);
      nw=uTurn*n;int s_=stuffAt(p,p-n*max(d,0.));ink=s_%16;mat=s_/16;
      // Light that other parts keep away, and the dark of the seams.
      vec3 k=KEY*uTurn;float g=1.;float u=5.;
      for(int j=0;j<7;j++){float e=body(p+n*2.+k*u).x;g=min(g,.5+.5*e/(u*.32));u+=5.5;}
      shade=smoothstep(0.,1.,g);
      occ=1.;for(int j=1;j<5;j++){float r=float(j)*4.;occ-=max(0.,r-body(p+n*r).x)*.05/float(j)*1.6;}
      occ=clamp(occ,.15,1.);fuzz=full;
      if(reach>.5)t+=jit*.35;}
    float h=clamp(d/reach,0.,1.);
    // What the light does here.
    float key=dot(nw,KEY)*.5+.5,fill=max(dot(nw,FILL),0.),back=pow(max(dot(nw,BACK)*.6+.4,0.),2.);
    float rim=pow(1.-clamp(-dot(nw,dir),0.,1.),2.5);
    float lit=(.05+1.05*smoothstep(.10,1.,key))*mix(.45,1.,shade)*mix(.30,1.,occ)+fill*.10*occ;
    lit*=mix(1.,.72,smoothstep(.1,1.,nw.y));
    if(d<=.03||reach<.12){
      // Skin, thread and glass.
      vec3 c;vec3 q3=p;vec2 q=p.xy;
      float grain=(texture(uNoise,p*.21).g-.5)*(1.-.5*calm),fibre=texture(uNoise,p*vec3(.5,.14,.5)).r;
      if(mat==4)c=inkAt(ink,lit*.86+grain*.05+rim*.12+pow(max(dot(reflect(dir,nw),KEY),0.),14.)*.22);
      else if(mat==3){vec3 v=p*vec3(.95,.8,.95);float st=abs(fract(v.y+abs(fract(atan(v.x-57.,v.z)*9.)-.5))-.5)*2.;
        c=inkAt(ink,lit*.78+(st-.5)*.3+grain*.12);}
      else c=inkAt(ink,lit*(mat==2?.8:.5)+grain*.22+(fibre-.4)*(mat==2?.16:.1)+rim*.1);
      if(p.z>0.&&edge<px*1.5&&n.z>-.1){
        float ee=eyeEdge(q),side;vec2 e=eyeAt(q,side),r=eyeSize();float open=lidOf(side);
        float cover=smoothstep(px*.7,-px*.7,ee);
        vec3 lit3=vec3(1);
        if(cover>0.){
          vec3 f;bool glow=uFace.w>.5;vec2 g=e/r;
          if(glow)f=uFace.rgb*(1.05+.25*(1.-dot(g,g)));
          else if(open<.2)f=uFace.rgb;
          else{
            vec2 sight=uLook.xy*uEyes.w;float white=0.;
            if(uLook.z>.5){vec2 pe=(e-sight*1.1)/(uEyes.w*uLids.w*vec2(6.4,7.2));white=smoothstep(1.-.12,1.+.12,length(pe));g=pe;}
            else g=(e-sight*.3)/r;
            float bot=smoothstep(.1,1.,g.y);
            f=mix(uFace.rgb,uFace.rgb*1.6+vec3(.16,.10,.24),bot*.75);
            f=mix(f,vec3(.97,.97,1.)*mix(.62,1.,clamp(1.05-length(e/r-vec2(-.1,.15))*.45,0.,1.)),white);
            vec2 li=vec2(.30,-.36)+vec2(uTurn[2].x,uTurn[2].y)*-.35;
            float w1=length((g-li)*vec2(1.,.92)),w2=length(g-vec2(-.34,.42)+vec2(uTurn[2].x,uTurn[2].y)*.2);
            float aa=px/(r.x)*1.2;
            f=mix(f,vec3(1),smoothstep(.36+aa,.30-aa,w1));f=mix(f,vec3(1),.75*smoothstep(.17+aa,.12-aa,w2));
            f*=mix(1.,.84,smoothstep(-.3,-1.,e.y/r.y)*white);
          }
          c=mix(c,f,cover);}
        float line=min(mouthLine(q),brow(q))-1.25*mix(1.,1.15,uEyes.w-1.);
        float thread=texture(uNoise,vec3(p.x*.35,p.y*.12,.3)).g-.5;
        if(uMouth.w<.1||uMouth.z>2.5&&uMouth.w<.1||brow(q)<2.)c=mix(c,uFace.rgb*(1.+thread*.6)+max(thread,0.)*.12,smoothstep(px*.7,-px*.7,uMouth.w<.1?line:brow(q)-1.25));
        if(uMouth.w>.05){float hole=mouthHole(q);vec2 m=q-vec2(uEyes.x,uMouth.x+uMouth.w*7.5+uMouth.z*.2);
          vec3 f=mix(uFace.w>.5?uFace.rgb:vec3(.20,.05,.13),vec3(1.,.43,.56),uFace.w>.5?0.:smoothstep(1.1,.9,length(m/vec2(uMouth.y*.62,uMouth.w*4.6+.01))));
          c=mix(c,f,smoothstep(px*.7,-px*.7,hole));}
        if(uFang>.5&&uMouth.w<.3){vec2 m=q-vec2(uEyes.x+uMouth.y*.45,uMouth.x+uMouth.z*.75+.6);
          float f=max(abs(m.x)*1.5+m.y*.62-2.6,-m.y);c=mix(c,vec3(1.,.99,.96)*mix(.8,1.,lit),smoothstep(px,-px,f*.6));}
      }
      vec3 cheekless=c;
      col+=(1.-a)*c;a=1.;break;}
    // Hairs. Each is a cell of the noise, followed from its root to its tip.
    vec3 root=p-n*d;
    float tuft=texture(uNoise,root*(mat==1?.045:.028)).g,tuft2=texture(uNoise,root*(mat==1?.045:.028)+.37).b;
    vec3 down=vec3(0,1,0)*.55+uLag*-.25+vec3(tuft-.5,tuft2-.5,0.)*2.4;vec3 lay=down-n*dot(down,n);
    float long_=mix(.62,1.,smoothstep(.25,.75,tuft))*(mat==2?1.:1.);
    float hh=h/long_;
    float dens,tone,spread=mat==1?uHair*1.9:mat==2?uHair*.8:uHair;
    vec3 at=root-lay*hh*hh*full*(mat==1?.25:.42);
    if(mat==1)at+=(vec3(texture(uNoise,p*.07).g,texture(uNoise,p*.07+.4).g,texture(uNoise,p*.07+.7).b)-.5)*7.;
    vec4 hair=texture(uNoise,at/(spread*16.));
    float thin=mix(.22,.80,hh);
    dens=smoothstep(thin-.10,thin+.16,hair.r)*step(hh,1.);
    if(mat==2)dens=max(dens,.3*(1.-hh));
    tone=(hair.a-.5)*.26*(1.-calm)+(tuft-.5)*.34;
    float deep=mix(mix(.26,.62,calm),1.,smoothstep(0.,.9,hh));
    float v=lit*deep*1.08+tone*(.35+.65*hh)*mix(.5,1.,lit)+rim*.16*hh*mix(.3,1.,lit)+back*.34*hh+hh*.05-.06;
    vec3 c=inkAt(ink,v);
    if(p.z>0.&&n.z>0.&&uCheek.w>0.){float side;vec2 e=eyeAt(p.xy,side)-vec2(uLook.w>.5?(p.x<uEyes.x?-18.:18.):side*8.*uEyes.w,11.5*uEyes.w);
      c=mix(c,uCheek.rgb*clamp(.80+.34*v,.72,1.12),uCheek.w*smoothstep(1.,.25,length(e/vec2(7.4,5.2)/sqrt(uEyes.w)))*(1.-front)*smoothstep(.05,.45,n.z));}
    float step_=clamp(full*.085,.16,.55)*(1.+.6*(1.-abs(dot(n,rd))));
    float al=1.-exp(-dens*step_*(mat==1?3.4:3.));
    // Tips let light through, so the outline stays soft.
    al*=mix(1.,.72,hh);
    col+=(1.-a)*al*c;a+=(1.-a)*al;t+=step_;
  }
  a=clamp(a,0.,1.);o=vec4(min(col,vec3(a)),a);}`;
