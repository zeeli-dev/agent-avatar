// Two small programs. `BAKE` turns a character's parts into a block of distances, once; `DRAW` sends
// a ray per pixel through that block and grows hairs on it. Nothing here knows any character.
//
// Nobody is baked again to move. `DRAW` walks through the room the toy stands in, and `sewn` says where
// each point of that room was before the toy bent, sank or got poked, `swung` where it was before a limb
// swung. Shape, hair, face and light all come from there, so whatever moves stays one solid thing: limbs are
// baked beside the body and melt into it wherever they hang now. motion.js makes the numbers.
import { MOST_COLORS, MOST_PARTS } from './shapes.js';

const LOW = 'vec3(-12.,-14.,-60.)';
const SPAN = 'vec3(144.,144.,120.)';

/** How far the camera looks down, in radians. */
export const TILT = 0.16;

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

// Fills blocks of [how far away, how long the hair is]: one for the body, one for its limbs 0 to 3 and one for its
// limbs 4 to 7. Two coarser ones say which limb of each four is the nearest, and how far out along it a point is: a
// limb bends more towards its tip.
export const BAKE = `${HEAD}uniform float uLayer;uniform vec3 uGrid;uniform vec2 uLimb[${MOST_PARTS}];uniform vec4 uRoot[8],uWay[8];
layout(location=0) out vec4 o;layout(location=1) out vec4 limbsA;layout(location=2) out vec4 limbsB;layout(location=3) out vec4 near;layout(location=4) out vec4 far;${PARTS}
void main(){
  vec3 p=${LOW}+${SPAN}*vec3(gl_FragCoord.xy,uLayer+.5)/uGrid;
  vec2 all[3];all[0]=all[1]=all[2]=vec2(60,0);float limb[8];for(int i=0;i<8;i++)limb[i]=60.;
  for(int i=0;i<uCount;i++){
    float e=part(i,p),k=max(uMore[i].x,.01);int b=int(uLimb[i].x),own=b<1?0:b<5?1:2;
    if(uMore[i].w>.5)for(int j=0;j<3;j++){float d=all[j].x;
      if(uMore[i].w>1.5)all[j].y=mix(all[j].y,uMore[i].y,smoothstep(1.5,-1.5,e));
      else{float h=clamp(.5-.5*(d+e)/k,0.,1.);all[j].x=mix(d,-e,h)+k*h*(1.-h);}}
    else{float d=all[own].x,h=clamp(.5+.5*(d-e)/k,0.,1.);
      all[own]=vec2(mix(d,e,h)-k*h*(1.-h),mix(all[own].y,uMore[i].y,h));if(b>0)limb[b-1]=min(limb[b-1],e);}
  }
  float w[8];
  for(int b=0;b<8;b++){float rest=60.;for(int j=0;j<8;j++)if(j!=b&&j/4==b/4)rest=min(rest,limb[j]);
    w[b]=smoothstep(-2.,2.,rest-limb[b])*(.55+.45*smoothstep(0.,1.3,dot(p-uRoot[b].xyz,uWay[b].xyz)/uRoot[b].w));}
  o=vec4(all[0],0,1);limbsA=vec4(all[1],0,1);limbsB=vec4(all[2],0,1);near=vec4(w[0],w[1],w[2],w[3]);far=vec4(w[4],w[5],w[6],w[7]);}`;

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

const PICTURE = `out vec4 o;
uniform sampler3D uBody,uLimbsA,uLimbsB,uNoise,uNear,uFar;${PARTS}
uniform vec3 uInk[${MOST_COLORS * 3}];
uniform vec4 uTile;      // units in a pixel, half the width of the picture, and its corner on the canvas
uniform float uAway;     // how far the camera is
uniform mat3 uTurn;      // from the character to the room
uniform vec3 uMoved;     // where in the room the character's own zero is
uniform vec3 uLow,uHigh; // the box it fits in
uniform vec2 uFloor;     // the height of the ground, and of the character's own soles
uniform vec3 uHead;      // how the upper end is turned
uniform vec4 uNeck;      // where that starts, where it is all of it, and the middle: x, z
uniform vec4 uSink;      // how far it sank into itself, the height where that ends, how much wider, how tall
uniform vec2 uBelly;     // how far the soft middle swung
uniform vec4 uPoke;      // where a finger is, how wide
uniform vec3 uPush;      // how deep, pointing out
uniform vec4 uHard[8];   // what is hard on the soft body: where it is sewn on, how wide it is
uniform vec3 uSlid[8],uTipped[8]; // and how a finger moves and turns it, in one piece
uniform int uHards;
uniform mat4x3 uSwingA,uSwingB; // how the limbs are turned,
uniform mat4x3 uRootA,uRootB,uJointA,uJointB; // around what as they were sewn, and where that is now
uniform vec4 uBentA,uBentB; // how much of the head's turn each goes along with
uniform vec4 uJoinA,uJoinB; // how softly each melts into the body
uniform vec4 uLongA,uLongB; // how far each reaches
uniform vec2 uLimb[${MOST_PARTS}]; // which one a part belongs to, 0 is the body, and how far from its place it reaches
uniform vec3 uTrail;     // the way the hairs are blown
uniform float uCare;     // how far a step may go: shorter the more it is bent
uniform float uHair;     // how far apart hairs may be at this size
uniform vec4 uEyes;      // middle, height, distance from the middle, size
uniform vec2 uKeep;      // eyes stay round when the body under them does not
uniform vec4 uLids;      // left, right, how much they arch, how big
uniform vec4 uLook;      // where they look, white around the pupil, one eye
uniform vec4 uMouth;     // height, width, curve, open
uniform vec4 uBrow;      // shown, inner end, outer end, cat mouth
uniform vec4 uCheek;     // colour and strength
uniform vec4 uFace;      // ink, and 1 when it glows
uniform vec2 uGlint;     // where the lamp shows in the eyes
uniform float uFang;

// A turn is its axis, as long as the tangent of half its angle. That way it takes no sines.
vec3 spun(vec3 w,vec3 v){vec3 c=cross(w,v);return v+(c+cross(w,c))*(2./(1.+dot(w,w)));}
// From where a point is to where it was sewn: undo the head, then the sinking, then the finger.
vec3 sewn(vec3 p){
  vec3 neck=vec3(uNeck.z,uNeck.x,uNeck.w);
  p=spun(-uHead*smoothstep(uNeck.x,uNeck.y,p.y),p-neck)+neck;
  float h=uFloor.y-p.y;h+=uSink.x*smoothstep(3.,uSink.y,h);
  float t=h/uSink.w-.34,bulge=1./(1.+11.*t*t);
  p.xz=uNeck.zw+(p.xz-uNeck.zw-uBelly*bulge)/(1.+uSink.z*bulge);p.y=uFloor.y-h;
  if(uHards<0)return p;
  // The dent, and the stuffing that has to go somewhere.
  vec3 q=p-uPoke.xyz,away=p-vec3(uNeck.z,60,uNeck.w);float r=dot(q,q)/(uPoke.w*uPoke.w);
  vec3 poke=uPush*exp(-r)-normalize(away+1e-4)*length(uPush)*.16*r*exp(-r*.6);
  // An eye or a button does not bend: it goes along whole.
  for(int i=0;i<uHards;i++){vec3 c=p-uHard[i].xyz;float w=uHard[i].w,l=length(c);
    if(l<w*1.7)poke=mix(poke,uSlid[i]+cross(uTipped[i],c),smoothstep(w*1.7,w,l));}
  return p+poke;}
vec3 nodded,swayed;     // the turns that a limb was brought back with
// The same for the nearest limb of a four, which is stiff from its joint on. Beyond its reach there is nothing of it.
vec3 swung(vec3 p,vec4 w,mat4x3 swing,mat4x3 roots,mat4x3 now,vec4 bent,vec4 joins,vec4 reach,out float soft,out float past){
  float all=dot(w,vec4(1))+1e-3;soft=dot(w,joins)/all+.01;
  nodded=-uHead*dot(w,bent)/all;swayed=-(swing*w);
  p=spun(nodded,p-now*w/all);past=length(p)-dot(w,reach)/all;
  // Halfway between two limbs is neither of them.
  past=max(past,22.*(1.-max(max(w.x,w.y),max(w.z,w.w))/all)-1.);return spun(swayed,p)+roots*w/all;}
vec3 cell(vec3 p){return clamp((p-${LOW})/${SPAN},.01,.99);}
vec2 cloth(sampler3D block,vec3 p){
  vec3 u=(p-${LOW})/${SPAN};vec2 v=texture(block,clamp(u,.01,.99)).xy;v.x+=length(max(abs(u-.5)-.49,0.)*${SPAN});return v;}
int whose;               // what the last point looked up belongs to: 0 the body, 1 and 2 the limbs of each four,
bool between;             // whether it is just where a bare limb leaves the hair
vec3 seam,first,second;  // where it was sewn, and the turns that brought it there
// Where a limb meets what is there already. The skins melt into each other; the hair is that of the one whose coat
// is nearer, so fur hangs over a shoe and a shoe does not shave it.
void meet(inout vec2 v,vec2 b,vec3 at,float k,int which){
  // Long hair closes around something bare: whichever coat ends nearer. With other hair it mixes.
  float more=v.y-b.y;bool bare=b.y<2.&&more>2.;if(bare)k=min(k,.8);
  float h=clamp(.5+.5*(v.x-b.x-more*(bare?1.:.5))/k,0.,1.);
  if(bare&&h>.01&&h<.99)between=true;
  if(h>.5){whose=which;seam=at;first=nodded;second=swayed;}
  v=mix(v,b,h);v.x-=k*h*(1.-h);}
vec2 body(vec3 p){
  vec3 a=sewn(p),u=cell(a);vec2 v=cloth(uBody,a),b;whose=0;between=false;seam=a;first=-uHead*smoothstep(uNeck.x,uNeck.y,p.y);second=vec3(0);
  float k,past;
  a=swung(p,texture(uNear,u),uSwingA,uRootA,uJointA,uBentA,uJoinA,uLongA,k,past);
  b=cloth(uLimbsA,a);b.x=max(b.x,past);meet(v,b,a,k,1);
  a=swung(p,texture(uFar,u),uSwingB,uRootB,uJointB,uBentB,uJoinB,uLongB,k,past);
  b=cloth(uLimbsB,a);b.x=max(b.x,past);meet(v,b,a,k,2);
  return v;}

// The face is drawn on the front, so it turns with the head.
float bar(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
vec2 eyeAt(vec2 q,out float side){
  if(uLook.w>.5){side=1.;return(q-uEyes.xy)*uKeep;}
  side=q.x<uEyes.x?-1.:1.;return(q-uEyes.xy-vec2(side*uEyes.z,0))*uKeep;}
vec2 eyeSize(){return uEyes.w*uLids.w*(uLook.z>.5?vec2(10.5,11.):vec2(6.8,8.3));}
float lidOf(float side){return side<0.?uLids.x:uLids.y;}
float eyeEdge(vec2 q){
  float side;vec2 e=eyeAt(q,side),r=eyeSize();float open=lidOf(side);
  float w=r.x*(uLook.z>.5?.8:1.05),x=clamp(e.x/w,-1.,1.);
  float a=length(vec2(e.x-x*w,e.y-uLids.z*w*(.5-x*x)*.9))-1.55*sqrt(uEyes.w);
  vec2 s=vec2(r.x,max(r.y*open,.5));float l=length(e/s),b=l*(l-1.)/max(length(e/(s*s)),1e-3);
  return open<.12?a:open<.35?mix(a,b,(open-.12)/.23):b;}
float mouthLine(vec2 q){
  vec2 m=(q-vec2(uEyes.x,uMouth.x))*uKeep;float w=uMouth.y;
  if(uBrow.w>.5&&uMouth.w<.1){m.x=abs(m.x)-w*.5;w*=.5;}
  float c=uMouth.z*(uBrow.w>.5?.55:1.),bend=-2.*c/(w*w),x=clamp(m.x,-w,w);
  for(int i=0;i<3;i++){float off=c*(1.-x*x/(w*w))-m.y,up=bend*x;x=clamp(x-(x-m.x+off*up)/max(1.+up*up+off*bend,.35),-w,w);}
  return length(vec2(m.x-x,m.y-c*(1.-x*x/(w*w))));}
float mouthHole(vec2 q){
  vec2 m=(q-vec2(uEyes.x,uMouth.x))*uKeep;vec2 s=vec2(uMouth.y*.95,uMouth.w*8.+.01);
  m.y-=uMouth.z*.35;float top=-m.y-s.y*.25*uMouth.z*.2;vec2 e=m/vec2(s.x,m.y>0.?s.y:s.y*(uMouth.z>2.5?.22:1.));
  return max((length(e)-1.)*min(s.x,s.y),uMouth.z>2.5?top-1.:-99.);}
float brow(vec2 q){
  if(uBrow.x<.02)return 99.;float s=uEyes.w;vec2 e=vec2(abs(q.x-uEyes.x)-uEyes.z,q.y-uEyes.y+(uLook.z>.5?16.:13.5)*s);
  if(uLook.w>.5)return 99.;return bar(e,vec2(-4.5*s,uBrow.y),vec2(4.5*s,uBrow.z))+2.*(1.-uBrow.x);}
float faceEdge(vec2 q){return min(min(eyeEdge(q),brow(q)-1.3),min(mouthLine(q)-1.3,uMouth.w>.05?mouthHole(q):99.));}

vec3 ramp(int i,float v){
  vec3 a=uInk[i*3],b=uInk[i*3+1],c=uInk[i*3+2];
  return v<.0?c*max(1.+v,.0):v<.5?mix(c,b,v*2.):mix(b,a,min(v*2.-1.,1.12));}

// Which part a hair belongs to: its colour and what it is made of. Paint is looked up at the root.
int blendInk;float blendBy;
int stuffAt(vec3 p,vec3 root,int of){
  blendBy=0.;
  float best=1e3;int which=0;float wild=texture(uNoise,root*.05).g-.5;
  for(int i=0;i<uCount;i++){
    float op=uMore[i].w;if(op>.5&&op<1.5||op<.5&&(uLimb[i].x<.5?0:uLimb[i].x<4.5?1:2)!=of)continue;
    vec3 far=p-uAt[i].xyz;if(dot(far,far)>uLimb[i].y)continue; // most parts are nowhere near
    if(op>1.5){float e=part(i,root)+wild*min(uMore[i].y*.9,2.4),soft=uMore[i].x;
      if(soft>0.){blendInk=int(uMore[i].z)%16;blendBy=smoothstep(soft,-soft,e);}else if(e<.3)which=i;continue;}
    // A part whose hairs do not reach this far cannot be what we see.
    float e=part(i,p);e+=6.*max(e-uMore[i].y-.3,0.);if(e<best+(uMore[i].x>1.?wild*2.:0.)){best=e;which=i;}
  }
  return int(uMore[which].z);}

vec3 inkAt(int i,float v){vec3 c=ramp(i,v);return blendBy>0.?mix(c,ramp(blendInk,v),blendBy):c;}

vec3 cheeks(vec3 c,vec3 p,vec3 n,float v,int of,float front){
  if(of>0||p.z<0.||n.z<0.||uCheek.w<=0.)return c;
  float side;vec2 e=eyeAt(p.xy,side)-vec2(uLook.w>.5?(p.x<uEyes.x?-18.:18.):side*8.*uEyes.w,11.5*uEyes.w);
  return mix(c,uCheek.rgb*clamp(.80+.34*v,.72,1.12),uCheek.w*smoothstep(1.,.25,length(e/vec2(7.4,5.2)/sqrt(uEyes.w)))*(1.-front)*smoothstep(.05,.45,n.z));}

const vec3 KEY=normalize(vec3(-.58,-.74,.5)),FILL=normalize(vec3(.8,.1,.55)),BACK=normalize(vec3(.72,-.5,-.62));
// The camera stands a little higher than the toy, so there is a floor to stand on.
const mat3 VIEW=mat3(1,0,0, 0,${Math.cos(TILT).toFixed(5)},${Math.sin(TILT).toFixed(5)}, 0,${(-Math.sin(TILT)).toFixed(5)},${Math.cos(TILT).toFixed(5)});

// What the toy takes from the light on the floor under it: dark where it touches, soft where it hovers.
vec4 ground(vec3 eye,vec3 dir){
  float t=(uFloor.x-eye.y)/dir.y;if(t<0.)return vec4(0);
  vec3 at=eye+dir*t;vec2 mid=(uTurn*vec3(uNeck.z,uFloor.y,uNeck.w)+uMoved).xz;
  float edge=1.-smoothstep(38.,74.,length(at.xz-mid));if(edge<=0.)return vec4(0);
  vec3 p=(at-uMoved)*uTurn,up=vec3(0,-1,0)*uTurn,key=KEY*uTurn;
  float near=0.,sun=1.;
  float u=4.;
  for(int i=GROUND;i<7;i+=GROUND+1){float h=1.5+float(i*i)*5.;
    float e=body(p+(i<3?up*h:key*u)).x/(i<3?h*.9+3.:u*.42+2.);
    if(i<3)near+=clamp(1.-e,0.,1.)*(GROUND>0?.9:i<1?.4:.3);else{sun=min(sun,.5+.5*e);u*=2.1;}}
  near=min(near,1.);float a=1.-(1.-.62*near*near)*(1.-.34*(1.-smoothstep(0.,1.,sun)));
  return vec4(uInk[2]*.10*a,a)*edge;}

void main(){
  vec2 pixel=gl_FragCoord.xy-uTile.zw,s=vec2(pixel.x*uTile.x-uTile.y,uTile.y-pixel.y*uTile.x-1.);
  vec3 eyeAt_=VIEW*vec3(0,0,uAway)+vec3(60,60,0),dirAt=normalize(VIEW*vec3(s,-uAway));
  vec3 ro=(eyeAt_-uMoved)*uTurn,rd=dirAt*uTurn,dir=dirAt;
  vec3 ta=(uLow-ro)/rd,tb=(uHigh-ro)/rd,tl=min(ta,tb),th=max(ta,tb);
  float t=max(max(tl.x,tl.y),tl.z),end=min(min(th.x,th.y),th.z);
  float jit=fract(52.9829*fract(dot(pixel,vec2(.06711056,.00583715))));
  vec3 col=vec3(0);float a=0.;bool in_=false;vec3 n=vec3(0,0,1),nw=n;int ink=0,mat=0;float shade=1.,occ=1.,fuzz=1.;
  float px=uTile.x,calm=smoothstep(.4,1.15,px); // few pixels: less grain
  for(int i=0;i<150&&t<end&&a<.985;i++){
    vec3 at_=ro+rd*t;vec2 b=body(at_);vec3 p=seam;int of=whose;float d=b.x,full=b.y;
    float front=0.,edge=99.;
    if(of==0&&d<full+8.&&p.z>0.&&abs(p.x-uEyes.x)<uEyes.z+16.*uEyes.w&&p.y>uEyes.y-20.*uEyes.w&&p.y<max(uMouth.x,uEyes.y)+16.*uEyes.w){vec2 q=p.xy;edge=faceEdge(q);
      front=1.-smoothstep(full*.09,2.6+full*.27,edge);
      if(edge<0.&&eyeEdge(q)<0.)d-=(uLook.z>.5?3.:2.2)*sqrt(clamp(-eyeEdge(q)/(4.*uEyes.w),0.,1.));}
    if(edge<.4)front=1.;
    float reach=max(full*(1.-front),.02);
#ifdef SMALL
    // Locks of hair instead of hairs: they make the coat and its outline uneven.
    float lock=reach>.5&&d<reach*1.2?texture(uNoise,p/(uHair*(full>5.?26.:18.))).r:.5;d+=(.5-lock)*reach*.75;
#endif
    if(d>reach*COAT+.03){in_=false;t+=max((d-reach*COAT)*uCare,.12);continue;}
    // Another part began: its hairs are longer, or shorter.
    if(!in_||abs(full-fuzz)>2.2){
      in_=true;bool edgy=between;vec3 turn1=first,turn2=second,k=KEY*uTurn,nm=vec3(1e-6);
      // One loop asks everything about the place: its slope, the light that other parts keep away, the dark of seams.
      float g=1.,u=5.,r=4.;occ=1.;
      for(int j=0;j<11;j+=j<4?1:ASKS){
        vec3 way=j<4?vec3(j==0||j==3,j==2||j==3,j==1||j==3)*2.-1.:j<8?nm*2.+k*u:nm*r;
        vec2 to=body(at_+way*(j<4?.7:1.));float e=whose==of&&!edgy&&!between?to.x:to.x-to.y+full; // to a neighbour's coat, not to its skin
        if(j<4){nm+=way*e;if(j==3)nm=normalize(nm);}
        else if(j<8){g=min(g,.5+.5*e/(u*.32));u*=ASKS>1?3.4:1.85;}
        else{occ-=max(0.,r-e)*(ASKS>1?1.3:.66)/r;r+=5.;}}
      n=spun(turn2,spun(turn1,nm)); // the slope of the cloth as it was sewn, for the hairs
      nw=uTurn*nm;int s_=stuffAt(p,p-n*max(d,0.),of);ink=s_%16;mat=s_/16;shade=smoothstep(0.,1.,g);
      // The floor keeps light away too.
      occ=clamp(occ,.15,1.)*mix(1.,smoothstep(-6.,26.,uFloor.x-(uTurn*at_+uMoved).y),.45*max(nw.y*.5+.5,0.));fuzz=full;
      if(reach>.5)t+=jit*.35;}
    float h=clamp(d/reach,0.,1.);
    // What the light does here.
    // One lamp, up on the left. The rest is the room: a little from the right, more from above than below.
    float key=clamp((dot(nw,KEY)+.2)/1.2,0.,1.),fill=max(dot(nw,FILL),0.),back=pow(max(dot(nw,BACK)*.7+.3,0.),2.);
    float rim=pow(1.-clamp(-dot(nw,dir),0.,1.),2.5);
    float lit=1.4*pow(key,1.2)*mix(.25,1.,shade)*mix(.4,1.,occ)+(.12-.15*nw.y+fill*.1)*occ-.4*(1.-key)*(.55+.45*nw.y)-.2*(1.-occ);
    vec3 dent=p-uPoke.xyz;lit-=.036*length(uPush)*exp(-dot(dent,dent)/(uPoke.w*uPoke.w*.6));
    if(d<=.03||reach<.12){
      // Skin, thread and glass.
      vec3 c;vec2 q=p.xy;
      float grain=(texture(uNoise,p*.21).g-.5)*(1.-.5*calm),fibre=texture(uNoise,p*vec3(.5,.14,.5)).r;
      if(mat==4)c=inkAt(ink,lit*.86+grain*.05+rim*.12+pow(max(dot(reflect(dir,nw),KEY),0.),14.)*.22);
      else if(mat==3){vec3 v=p*vec3(.95,.8,.95);float st=abs(fract(v.y+abs(fract(atan(v.x-57.,v.z)*9.)-.5))-.5)*2.;
        c=inkAt(ink,lit*.78+(st-.5)*.3+grain*.12);}
      else c=inkAt(ink,lit*(mat==2?.8:.5)+grain*.22+(fibre-.4)*(mat==2?.16:.1)+rim*.1);
      if(p.z>0.&&edge<px*1.5&&n.z>-.1){
        float ee=eyeEdge(q),side;vec2 e=eyeAt(q,side),r=eyeSize();float open=lidOf(side);
        float cover=smoothstep(px*.7,-px*.7,ee);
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
            vec2 li=vec2(.30,-.36)+uGlint*-.35;
            float w1=length((g-li)*vec2(1.,.92)),w2=length(g-vec2(-.34,.42)+uGlint*.2);
            float aa=px/(r.x)*1.2;
            f=mix(f,vec3(1),smoothstep(.36+aa,.30-aa,w1));f=mix(f,vec3(1),.75*smoothstep(.17+aa,.12-aa,w2));
            f*=mix(1.,.84,smoothstep(-.3,-1.,e.y/r.y)*white);
          }
          c=mix(c,f,cover);}
        float line=min(mouthLine(q),brow(q))-1.25*mix(1.,1.15,uEyes.w-1.);
        float thread=texture(uNoise,vec3(p.x*.35,p.y*.12,.3)).g-.5;
        if(uMouth.w<.1||brow(q)<2.)c=mix(c,uFace.rgb*(1.+thread*.6)+max(thread,0.)*.12,smoothstep(px*.7,-px*.7,uMouth.w<.1?line:brow(q)-1.25));
        if(uMouth.w>.05&&n.z>.2){float hole=mouthHole(q);vec2 m=q-vec2(uEyes.x,uMouth.x+uMouth.w*7.5+uMouth.z*.2);
          vec3 f=mix(uFace.w>.5?uFace.rgb:vec3(.20,.05,.13),vec3(1.,.43,.56),uFace.w>.5?0.:smoothstep(1.1,.9,length(m/vec2(uMouth.y*.62,uMouth.w*4.6+.01))));
          c=mix(c,f,smoothstep(px*.7,-px*.7,hole));}
        if(uFang>.5&&uMouth.w<.3){vec2 m=q-vec2(uEyes.x+uMouth.y*.45,uMouth.x+uMouth.z*.75+.6);
          float f=max(abs(m.x)*1.5+m.y*.62-2.6,-m.y);c=mix(c,vec3(1.,.99,.96)*mix(.8,1.,lit),smoothstep(px,-px,f*.6));}
      }
      col+=(1.-a)*c;a=1.;break;}
#ifdef SMALL
    // Smaller than a pixel a hair is only a colour: the coat is one soft skin.
    float v=lit*.83+(texture(uNoise,p*(mat==1?.045:.028)).g-.5)*.3+(lock-.5)*(.3+lit*.35)+back*.24-rim*key*.4-.05;
    col+=(1.-a)*cheeks(inkAt(ink,v),p,n,v,of,front);a=1.;break;
#else
    // Hairs. Each is a cell of the noise, followed from its root to its tip.
    vec3 root=p-n*d;
    float tuft=texture(uNoise,root*(mat==1?.045:.028)).g,tuft2=texture(uNoise,root*(mat==1?.045:.028)+.37).b;
    vec3 down=vec3(0,1,0)*.55+uTrail+vec3(tuft-.5,tuft2-.5,0.)*2.4;vec3 lay=down-n*dot(down,n);
    float long_=mix(.62,1.,smoothstep(.25,.75,tuft));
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
    float v=lit*deep*1.08+tone*(.35+.65*hh)*mix(.5,1.,lit)+back*.62*hh*hh-rim*key*.5+hh*.05-.06;
    vec3 c=inkAt(ink,v);
    c=cheeks(c,p,n,v,of,front);
    float step_=clamp(full*.085,.16,.55)*(1.+.6*(1.-abs(dot(n,rd))));
    float al=1.-exp(-dens*step_*(mat==1?3.4:3.));
    // Tips let light through, so the outline stays soft.
    al*=mix(1.,.72,hh);
    col+=(1.-a)*al*c;a+=(1.-a)*al;t+=step_;
#endif
  }
  a=clamp(a,0.,1.);col=min(col,vec3(a));
  if(a<.985)o=vec4(col,a)+(1.-a)*ground(eyeAt_,dirAt);else o=vec4(col,a);}`;

// How far into the coat a ray stops, how many questions about light it skips, and how many about the floor.
/** Every hair. */
export const DRAW = `${HEAD}#define COAT 1.
#define ASKS 1
#define GROUND 0
${PICTURE}`;
/** For pictures too small to see a hair: the same toy for a third of the work. */
export const SMALL = `${HEAD}#define SMALL
#define COAT .55
#define ASKS 2
#define GROUND 1
${PICTURE}`;
