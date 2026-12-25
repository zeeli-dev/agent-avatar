// The programs. `NET` puts the net of triangles that mesh.js sewed over the tips of the hair, and `TOY` looks from
// there down through the hair to the skin and paints what it meets. `FLOOR` is the shadow under it and `NOISE` makes
// the block of random things that hairs and cloth come from. Nothing here knows any character.
//
// Nobody is sewn again to move. Every knot of the net knows where it was sewn, and `bent` and `swung` say where that
// is now that the toy bends, sinks, gets poked or swings its limbs. Hair, seams and face are drawn where they were
// sewn, so they go along with the skin. motion.js makes the numbers.
import { MOST_COLORS, MOST_PARTS } from './shapes.js';

/** How far the camera looks down, in radians. */
export const TILT = 0.16;

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
`;

/** Covers everything, for a program that only fills a picture. */
export const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;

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

/** Shapes that the shadow on the floor comes from, at most. */
export const SHAPES = 10;

/**
 * Everything that one picture is drawn from, in one buffer: a line for each list of numbers, with how many there are
 * and how many of four each one is. The names are those of motion.js and face.js, and a few of stage.js.
 */
export const NUMBERS = [
  ['uTurn', 3, 3], // from the character to the room
  ['uMoved', 1, 3], // where in the room the character's own zero is
  ['uAway', 1, 1], // how far the camera is
  ['uFloor', 1, 2], // the height of the ground, and of the character's own soles
  ['uHead', 1, 3], // how the upper end is turned
  ['uNeck', 1, 4], // where that starts, where it is all of it, and the middle: x, z
  ['uSink', 1, 4], // how far it sank into itself, the height where that ends, how much wider, how tall
  ['uBelly', 1, 2], // how far the soft middle swung
  ['uPoke', 1, 4], // where a finger is, how wide
  ['uPush', 1, 3], // how deep, pointing out
  ['uHard', 8, 4], // what is hard on the soft body: where it is sewn on, how wide it is
  ['uSlid', 8, 3], // and how a finger moves
  ['uTipped', 8, 3], // and turns it, in one piece
  ['uSwingA', 4, 3], // how the limbs are turned,
  ['uSwingB', 4, 3],
  ['uRootA', 4, 3], // around what as they were sewn,
  ['uRootB', 4, 3],
  ['uJointA', 4, 3], // and where that is now
  ['uJointB', 4, 3],
  ['uBentA', 1, 4], // how much of the head's turn each goes along with
  ['uBentB', 1, 4],
  ['uTrail', 1, 3], // the way the hairs are blown
  ['uEyes', 1, 4], // middle, height, distance from the middle, size
  ['uKeep', 1, 2], // eyes stay round when the body under them does not
  ['uLids', 1, 4], // left, right, how much they arch, how big
  ['uLook', 1, 4], // where they look, white around the pupil, one eye
  ['uMouth', 1, 4], // height, width, curve, open
  ['uBrow', 1, 4], // shown, inner end, outer end, cat mouth
  ['uCheek', 1, 4], // colour and strength
  ['uFace', 1, 4], // ink, and 1 when it glows
  ['uGlint', 1, 2], // where the lamp shows in the eyes
  ['uFang', 1, 1],
  ['uMore', 1, 4], // units in a pixel, half the width of the picture, how far apart hairs may be, how many hard things
  ['uFine', 1, 4], // whether hairs show, how many steps the eye takes through them at most, how much longer those are,
  // and 1 when alpha alone says how much of a pixel is covered
  ['uCoat', 1, 1], // how much of the hair is a haze: all of it, or only what is under the hairs that are drawn one by one
  ['uInk', MOST_COLORS * 3, 3],
  ['uShape', SHAPES, 3], // what throws a shadow: where it is now,
  ['uGirth', SHAPES, 4], // and how big: an egg, or a drum: its ends, its height, and how much its edges are rounded
];
const PICTURE = `layout(std140) uniform Picture{${NUMBERS.map(([name, many]) => `vec4 ${name}${many > 1 ? `[${many}]` : ''};`).join('')}};
`;

const POSE = `
// One number out of four. Never v[i]: Windows' graphics cannot build a vertex shader that counts inside a vector
// once the net's packed numbers come in, and the graphics process ends.
float nth(vec4 v,int i){return i<2?i<1?v.x:v.y:i<3?v.z:v.w;}
// A turn is its axis, as long as the tangent of half its angle.
vec3 spun(vec3 w,vec3 v){vec3 c=cross(w,v);return v+(c+cross(w,c))*(2./(1.+dot(w,w)));}
// What the finger does at a point of the toy as it was sewn: the dent, and the stuffing that has to go somewhere.
vec3 dent(vec3 p){
  vec3 q=p-uPoke.xyz,away=p-vec3(uNeck.z,60,uNeck.w);float r=dot(q,q)/(uPoke.w*uPoke.w);
  vec3 poke=uPush.xyz*exp(-r)-normalize(away+1e-4)*length(uPush.xyz)*.16*r*exp(-r*.6);
  // An eye or a button does not bend: it goes along whole.
  for(int i=0;i<int(uMore.w);i++){vec3 c=p-uHard[i].xyz;float w=uHard[i].w,l=length(c);
    if(l<w*1.7)poke=mix(poke,uSlid[i].xyz+cross(uTipped[i].xyz,c),smoothstep(w*1.7,w,l));}
  return poke;}
// From where a point was sewn to where it is: the finger, the sinking, the head.
vec3 bent(vec3 p,out float share){
  share=smoothstep(uNeck.x,uNeck.y,p.y);
  if(uMore.w>=0.)p-=dent(p);
  float h=uFloor.y-p.y,t=h/uSink.w-.34,bulge=1./(1.+11.*t*t);
  p.xz=uNeck.zw+(p.xz-uNeck.zw)*(1.+uSink.z*bulge)+uBelly.xy*bulge;p.y+=uSink.x*smoothstep(3.,uSink.y,h);
  vec3 neck=vec3(uNeck.z,uNeck.x,uNeck.w);return spun(uHead.xyz*share,p-neck)+neck;}
// The same for a limb, which is stiff from its joint on. \`by\` is how much of its swing this point goes along with.
void swing(int limb,float by,out vec3 turn,out vec3 nod,out vec3 root,out vec3 joint){
  bool a=limb<4;int i=a?limb:limb-4;
  turn=(a?uSwingA[i]:uSwingB[i]).xyz*by;nod=uHead.xyz*nth(a?uBentA:uBentB,i);
  root=(a?uRootA[i]:uRootB[i]).xyz;joint=(a?uJointA[i]:uJointB[i]).xyz;}

// The camera stands a little higher than the toy, so there is a floor to stand on.
const mat3 VIEW=mat3(1,0,0, 0,${Math.cos(TILT).toFixed(5)},${Math.sin(TILT).toFixed(5)}, 0,${(-Math.sin(TILT)).toFixed(5)},${Math.cos(TILT).toFixed(5)});
vec4 seen(vec3 at){
  vec3 v=(at-vec3(60,60,0))*VIEW;float far=uAway.x-v.z,k=uAway.x/uMore.y;
  return vec4(v.x*k,-v.y*k-far/uMore.y,(far-uAway.x)*far/130.,far);}
const vec3 KEY=normalize(vec3(-.58,-.74,.5)),FILL=normalize(vec3(.8,.1,.55)),BACK=normalize(vec3(.72,-.5,-.62));
`;

// What a knot of the net knows, and a hair at its root.
const KNOT = `
layout(location=0) in vec4 aAt;    // where it was sewn, and how long the hair is there
layout(location=1) in vec4 aWay;   // which way is out, and how dark the seams make it
layout(location=2) in vec4 aLampA; // what the lamp reaches from eight sides
layout(location=3) in vec4 aLampB;
layout(location=4) in uvec4 aParts;// the parts that can be seen on this triangle, counted from 1; of a hair its stuff,
                                   // and three random numbers
layout(location=5) in uvec4 aKnot; // the limb, how much of the hair the net is put over, how much of the limb's swing
                                   // it gets, and whether longer hair is right beside it
// Something that is known for eight ways around, for a way in between.
float eighth(float angle){return fract(angle/6.28318531+1.)*8.;}
float between(vec4 a,vec4 b,float side){
  int one=int(side)&7,two=(one+1)&7;return mix(nth(one<4?a:b,one&3),nth(two<4?a:b,two&3),fract(side));}
// Where a knot is now, in the character's own space, and how it is turned.
void stand(vec3 p,vec3 n,out vec3 at,out vec3 n1,out vec3 turn,out vec3 nod){
  int limb=int(aKnot.x);vec3 root,joint;turn=vec3(0);
  if(limb>7){float share;at=bent(p,share);nod=uHead.xyz*share;n1=n;
    if(uMore.w>=0.){ // A dent turns the skin too.
      vec3 a=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),b=cross(n,a),here=dent(p);
      n1=normalize(cross(a-(dent(p+a*.8)-here)/.8,b-(dent(p+b*.8)-here)/.8));}
    n1=spun(nod,n1);}
  else{swing(limb,float(aKnot.z)/255.,turn,nod,root,joint);at=spun(nod,spun(turn,p-root))+joint;n1=spun(nod,spun(turn,n));}}
// How light it is, the light from behind, and the edge. \`behind\` is how much it stands up behind the outline.
vec3 light(vec3 p,vec3 here,vec3 nw,vec3 dir,vec3 turn,vec3 nod,mat3 room,float behind){
  // One lamp, up on the left. The rest is the room: a little from the right, more from above than below.
  vec3 lamp=spun(-turn,spun(-nod,KEY*room));
  float shade=between(aLampA,aLampB,eighth(atan(lamp.x,lamp.z)));shade=mix(shade,1.,behind*.8);
  float occ=aWay.w*mix(1.,smoothstep(-6.,26.,uFloor.x-here.y),.45*max(nw.y*.5+.5,0.));
  float key=clamp((dot(nw,KEY)+.2)/1.2,0.,1.),fill=max(dot(nw,FILL),0.),back=pow(max(dot(nw,BACK)*.7+.3,0.),2.);
  float rim=pow(1.-clamp(-dot(nw,dir),0.,1.),2.5);
  float lit=1.4*pow(key,1.2)*mix(.25,1.,shade)*mix(.4,1.,occ)+(.12-.15*nw.y+fill*.1)*occ-.4*(1.-key)*(.55+.45*nw.y)-.2*(1.-occ);
  if(uMore.w>=0.){vec3 q=p-uPoke.xyz;lit-=.036*length(uPush.xyz)*exp(-dot(q,q)/(uPoke.w*uPoke.w*.6));}
  return vec3(lit,back,rim);}
`;

/** A knot of the net: where it is, and what the light does there. */
export const NET = `${HEAD}${PICTURE}${POSE}${KNOT}
layout(location=6) in vec4 aRoundA;// how round it is, going eight ways from here
layout(location=7) in vec4 aRoundB;
uniform float uLayer;              // 1 for the net over the hair, 0 for the skin under it
out vec3 vAt,vWay,vSight;          // as it was sewn: where, which way is out, where the camera is
out vec4 vLight;                   // how light it is, the light from behind, the edge, how long the hair is
out vec3 vOver;                    // how far out the net is, how round it is there, whether longer hair is right beside it
flat out uvec4 vParts;
// The coat keeps away from the eyes.
float eyeNear(vec3 p){
  if(p.z<0.||aKnot.x<8u)return 0.;
  vec2 e=(p.xy-uEyes.xy)*uKeep.xy;if(uLook.w<.5)e.x=abs(e.x)-uEyes.z;
  return smoothstep(1.7,1.1,length(e/(uEyes.w*uLids.w*(uLook.z>.5?vec2(10.5,11.):vec2(6.8,8.3)))));}
void main(){
  vec3 p=aAt.xyz/200.,n=normalize(aWay.xyz),n1,at,turn,nod;float full=aAt.w/200.;
  stand(p,n,at,n1,turn,nod);
  // The net is put over the hair, and lies on the skin around the eyes.
  float out_=full>.4?full*float(aKnot.y)/255.*(uFine.x<.5?1.-eyeNear(p):1.)*uLayer:0.;
  at+=n1*out_;
  mat3 room=mat3(uTurn[0].xyz,uTurn[1].xyz,uTurn[2].xyz);
  vec3 here=room*at+uMoved.xyz,nw=room*n1,eye=VIEW*vec3(0,0,uAway.x)+vec3(60,60,0),dir=normalize(here-eye);
  gl_Position=seen(here);
  // Hair is as light as the place where the eye enters it, so its outline is not that of the skin.
  // Hair that stands up behind the outline is lit from the front, too.
  float behind=0.;
  if(full>.4){float r=(aKnot.x>7u?30.:9.)+out_,deep=max(full-out_,0.),c=-dot(nw,dir)*r;behind=smoothstep(.4,0.,c/r);
    nw=normalize(nw*r-dir*(sqrt(c*c+deep*(2.*r+deep))-c));}
  vSight=spun(-turn,spun(-nod,-dir*room));
  // Round as it is the way the eye goes.
  vec3 u=normalize(cross(abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),n)),v=cross(n,u);
  float goes=eighth(atan(-dot(vSight,v),-dot(vSight,u))),round_=between(aRoundA,aRoundB,goes);
  vLight=vec4(light(p,here,nw,dir,turn,nod,room,behind),full);vAt=p;vWay=n;vOver=vec3(out_,round_,float(aKnot.w)/255.);
  vParts=aParts;}`;

/** Lists of the parts of a character: place and shape, size, turn, and what it is made of. */
export const LISTS = 4;
// How far a point is from a part, the same as in mesh.js.
const DRUM = `float drum(vec3 p,float h,float r1,float r2){
  vec2 q=vec2(length(p.xz),p.y),k1=vec2(r2,h),k2=vec2(r2-r1,2.*h),ca=vec2(q.x-min(q.x,(q.y<0.)?r1:r2),abs(q.y)-h),
  cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.);
  return((cb.x<0.&&ca.y<0.)?-1.:1.)*sqrt(min(dot(ca,ca),dot(cb,cb)));}
`;
const PARTS = `layout(std140) uniform Parts{vec4 uAt[${MOST_PARTS}],uSize[${MOST_PARTS}],uSpin[${MOST_PARTS}],uStuff[${MOST_PARTS}];};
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
${DRUM}float part(int i,vec3 p){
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

const FACE = `// The face is drawn on the front, so it turns with the head.
float bar(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
vec2 eyeAt(vec2 q,out float side){
  if(uLook.w>.5){side=1.;return(q-uEyes.xy)*uKeep.xy;}
  side=q.x<uEyes.x?-1.:1.;return(q-uEyes.xy-vec2(side*uEyes.z,0))*uKeep.xy;}
vec2 eyeSize(){return uEyes.w*uLids.w*(uLook.z>.5?vec2(10.5,11.):vec2(6.8,8.3));}
float lidOf(float side){return side<0.?uLids.x:uLids.y;}
float eyeEdge(vec2 q){
  float side;vec2 e=eyeAt(q,side),r=eyeSize();float open=lidOf(side);
  float w=r.x*(uLook.z>.5?.8:1.05),x=clamp(e.x/w,-1.,1.);
  float a=length(vec2(e.x-x*w,e.y-uLids.z*w*(.5-x*x)*.9))-1.55*sqrt(uEyes.w);
  vec2 s=vec2(r.x,max(r.y*open,.5));float l=length(e/s),b=l*(l-1.)/max(length(e/(s*s)),1e-3);
  return open<.12?a:open<.35?mix(a,b,(open-.12)/.23):b;}
float mouthLine(vec2 q){
  vec2 m=(q-vec2(uEyes.x,uMouth.x))*uKeep.xy;float w=uMouth.y;
  if(uBrow.w>.5&&uMouth.w<.1){m.x=abs(m.x)-w*.5;w*=.5;}
  float c=uMouth.z*(uBrow.w>.5?.55:1.),bend=-2.*c/(w*w),x=clamp(m.x,-w,w);
  for(int i=0;i<3;i++){float off=c*(1.-x*x/(w*w))-m.y,up=bend*x;x=clamp(x-(x-m.x+off*up)/max(1.+up*up+off*bend,.35),-w,w);}
  return length(vec2(m.x-x,m.y-c*(1.-x*x/(w*w))));}
float mouthHole(vec2 q){
  vec2 m=(q-vec2(uEyes.x,uMouth.x))*uKeep.xy;vec2 s=vec2(uMouth.y*.95,uMouth.w*8.+.01);
  m.y-=uMouth.z*.35;float top=-m.y-s.y*.25*uMouth.z*.2;vec2 e=m/vec2(s.x,m.y>0.?s.y:s.y*(uMouth.z>2.5?.22:1.));
  return max((length(e)-1.)*min(s.x,s.y),uMouth.z>2.5?top-1.:-99.);}
float brow(vec2 q){
  if(uBrow.x<.02)return 99.;float s=uEyes.w;vec2 e=vec2(abs(q.x-uEyes.x)-uEyes.z,q.y-uEyes.y+(uLook.z>.5?16.:13.5)*s);
  if(uLook.w>.5)return 99.;return bar(e,vec2(-4.5*s,uBrow.y),vec2(4.5*s,uBrow.z))+2.*(1.-uBrow.x);}
float faceEdge(vec2 q){return min(min(eyeEdge(q),brow(q)-1.3),min(mouthLine(q)-1.3,uMouth.w>.05?mouthHole(q):99.));}
bool nearFace(vec3 p){return p.z>0.&&abs(p.x-uEyes.x)<uEyes.z+16.*uEyes.w&&p.y>uEyes.y-20.*uEyes.w&&p.y<max(uMouth.x,uEyes.y)+16.*uEyes.w;}

vec3 ramp(int i,float v){
  // Light gets less and less brighter: a coat that is all white at the top looks like a hole.
  if(v>.5)v=.5+.44*(1.-exp(-(v-.5)*1.9));
  vec3 a=uInk[i*3].xyz,b=uInk[i*3+1].xyz,c=uInk[i*3+2].xyz;
  return v<.0?c*max(1.+v,.0):v<.5?mix(c,b,v*2.):mix(b,a,v*2.-1.);}
vec3 cheeks(vec3 c,vec3 p,float v,float front,float ahead){
  if(p.z<0.||ahead<0.||uCheek.w<=0.)return c;
  float side;vec2 e=eyeAt(p.xy,side)-vec2(uLook.w>.5?(p.x<uEyes.x?-18.:18.):side*8.*uEyes.w,11.5*uEyes.w);
  return mix(c,uCheek.rgb*clamp(.80+.34*v,.72,1.12),uCheek.w*smoothstep(1.,.25,length(e/vec2(7.4,5.2)/sqrt(uEyes.w)))*(1.-front)*smoothstep(.05,.45,ahead));}
`;

const PAINT = `${HEAD}${PICTURE}${PARTS}
uniform sampler3D uNoise;
in vec3 vAt,vWay,vSight,vOver;in vec4 vLight;flat in uvec4 vParts;
layout(location=0) out vec4 o;
const vec3 KEY=normalize(vec3(-.58,-.74,.5));
${FACE}
// Locks of hair, for pictures too small for hairs. Aslant, or they stand in rows.
float lockAt(vec3 p,float full){return texture(uNoise,p*mat3(.8,.36,.48,-.6,.48,.64,0,-.8,.6)/(uMore.z*(full>5.?26.:18.)),-1.5).r;}
// Which of the parts that can be seen around here is seen right here, as mesh.js finds it out: a part covers what came
// before it wherever it is nearer, paint wherever it reaches. Every one of them gets the distance to the edge of the
// patch of its stuff. So the ink, and how much of another one shows through right on the edge.
int ink,ink2,mat;float ink2By,own;
void stuffAt(vec3 root,vec3 tip,float high){
  vec4 about=uStuff[int(vParts.x)-1];ink=int(about.x)%16;mat=int(about.x)/16;ink2By=0.;own=about.z;if(vParts.y==0u)return;
  vec4 score=vec4(-12),stuff=vec4(-1,-2,-3,-4);vec4 ragged=vec4(0),furs=vec4(0);
  // Paint that comes first has skin under it, which is as far away as the hair is high.
  float best=about.y>.5?0.:24.;
  for(int i=0;i<4&&vParts[i]>0u;i++){
    int k=int(vParts[i])-1;about=uStuff[k];float won;stuff[i]=about.x;ragged[i]=about.w;furs[i]=about.z;
    if(about.y>.5)won=.3+high*.1-part(k,root);
    else{float e=part(k,tip);e+=6.*max(e-about.z-.3,0.)-min(about.z,high);won=(best-e)*.5+.1*min(high,1.);best=min(best,e);}
    won=clamp(won,-12.,12.);bvec4 own=equal(stuff,vec4(about.x));
    score=mix(min(score,vec4(-won)),max(score,vec4(won)),own);}
  int a=0,b=-1;for(int i=1;i<4;i++)if(stuff[i]>=0.&&score[i]>score[a])a=i;
  for(int i=0;i<4;i++)if(stuff[i]>=0.&&stuff[i]!=stuff[a]&&(b<0||score[i]>score[b]))b=i;
  if(b<0)return;
  // Ragged the same way from both sides.
  float e=(score[a]-score[b])*.5,edge=ragged[max(a,b)];if(edge>0.)e+=(a<b?-edge:edge)*(texture(uNoise,root*.05).g-.5);
  if(e<0.){int c=a;a=b;b=c;}
  own=furs[a];ink=int(stuff[a])%16;mat=int(stuff[a])/16;ink2=int(stuff[b])%16;ink2By=.5*smoothstep(max(uMore.x*.8,min(high*.16,.5)),0.,abs(e));}
vec3 inkAt(float v){vec3 c=ramp(ink,v);return ink2By>0.?mix(c,ramp(ink2,v),ink2By):c;}
// Wool winds this way and that.
vec3 curls(vec3 p){return(vec3(textureLod(uNoise,p*.07,0.).gb,textureLod(uNoise,p*.07+.4,0.).g).xzy-.5)*5.;}
`;

/** The toy itself: its hair, the skin under it and its face. */
export const TOY = `${PAINT}
vec3 eyes(vec3 c,vec2 q,float ee,float px){
  float side;vec2 e=eyeAt(q,side),r=eyeSize();float open=lidOf(side);
  float cover=smoothstep(px*.7,-px*.7,ee);if(cover<=0.)return c;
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
    vec2 li=vec2(.30,-.36)+uGlint.xy*-.35;
    float w1=length((g-li)*vec2(1.,.92)),w2=length(g-vec2(-.34,.42)+uGlint.xy*.2);
    float aa=px/(r.x)*1.2;
    f=mix(f,vec3(1),smoothstep(.36+aa,.30-aa,w1));f=mix(f,vec3(1),.75*smoothstep(.17+aa,.12-aa,w2));
    f*=mix(1.,.84,smoothstep(-.3,-1.,e.y/r.y)*white);
  }
  return mix(c,f,cover);}
vec3 lines(vec3 c,vec2 q,float lit,float px){
  float brows=brow(q),line=min(mouthLine(q),brows)-1.25*mix(1.,1.15,uEyes.w-1.);
  float thread=texture(uNoise,vec3(q.x*.35,q.y*.12,.3)).g-.5;
  if(uMouth.w<.1||brows<2.)c=mix(c,uFace.rgb*(1.+thread*.6)+max(thread,0.)*.12,smoothstep(px*.7,-px*.7,uMouth.w<.1?line:brows-1.25));
  if(uMouth.w>.05&&vWay.z>.2){float hole=mouthHole(q);vec2 m=q-vec2(uEyes.x,uMouth.x+uMouth.w*7.5+uMouth.z*.2);
    vec3 f=mix(uFace.w>.5?uFace.rgb:vec3(.20,.05,.13),vec3(1.,.43,.56),uFace.w>.5?0.:smoothstep(1.1,.9,length(m/vec2(uMouth.y*.62,uMouth.w*4.6+.01))));
    c=mix(c,f,smoothstep(px*.7,-px*.7,hole));}
  if(uFang.x>.5&&uMouth.w<.3){vec2 m=q-vec2(uEyes.x+uMouth.y*.45,uMouth.x+uMouth.z*.75+.6);
    float f=max(abs(m.x)*1.5+m.y*.62-2.6,-m.y);c=mix(c,vec3(1.,.99,.96)*mix(.8,1.,lit),smoothstep(px,-px,f*.6));}
  return c;}
void main(){
  float px=uMore.x,lit=vLight.x,back=vLight.y,rim=vLight.z,full=vLight.w,high=vOver.x,calm=smoothstep(.4,1.15,px);
  vec3 n=normalize(vWay),sight=normalize(vSight);
  // From here the eye looks down through the hair, and the skin under it is part of a ball, wide from its middle.
  // The way ends at the skin, or past something round where it comes out of the hair again. Where the skin rises the
  // eye goes down to it soon, however flat it looks along.
  float wide=2./max(vOver.y*vOver.y,.006),up=wide+high,sees=max(dot(n,sight),0.),
    // How deep it comes into the hair before something flat ends.
    deep=48.*max(1.-vOver.y/.12,0.)*sees/max(high,.4),
    flat_=max(smoothstep(.15,.5,deep),smoothstep(.02,0.,vOver.y)),steep=max(sees,.04+.36*max(vOver.z*smoothstep(0.,.08,sees),flat_*smoothstep(.02,.3,sees))),
    tips=(1.-vOver.z)*.7*smoothstep(.02,.03,vOver.y)*clamp((steep-sees)*8.,0.,1.),fall=steep*up,open_=fall*fall-high*(up+wide);
  float way=open_>0.?high*(up+wide)/(fall+sqrt(open_)):2.*fall;
  vec3 along=sight-n*dot(n,sight),look=n*steep+along*sqrt((1.-min(steep*steep,1.))/max(dot(along,along),1e-4));
  vec3 from_=n*up,mid=vAt-n*wide,p=from_-look*min(way,fall);float low=length(p)-wide;p=mid+p-n*low;
  float front=0.,edge=99.,ee=99.,a=0.,met=0.;vec3 col=vec3(0);
  // The face is no part of long hair that stands up beside it, seen from behind or against what is further away.
  bool face=nearFace(p)&&vWay.z>-.1&&(sight.z>0.||full<2.)&&(open_>0.||high<1.5||vOver.y<.13);
  // Where the way is long it is only roughly known where it ends.
  vec2 q=vAt.xy+(p.xy-vAt.xy)*min(1.,(2.3*high+.5)/max(length(p-vAt),1e-3));
  stuffAt(vAt,vAt+n*high*.94,high*.94);
  if(face){
    ee=eyeEdge(q);
    if(ee<3.){float dome=uLook.z>.5?3.:2.2;vec2 by=sight.xy/max(steep,.25),at=q;
      // Eyes are a little round. Going down to the skin, where does the eye that looks meet that dome?
      for(int i=0;i<5;i++){float h=dome*(1.-float(i)*.25);q=at+by*h;ee=eyeEdge(q);
        float e=dome*sqrt(clamp(-ee/(4.*uEyes.w),0.,1.));if(e>=h){q=at+by*min(e,h+dome*.25);ee=eyeEdge(q);break;}}}
    edge=min(min(ee,brow(q)-1.3),min(mouthLine(q)-1.3,uMouth.w>.05?mouthHole(q):99.));
    front=uCoat.x<1.?1.-smoothstep(full*.03,1.2+full*.12,edge):1.-smoothstep(full*.09,2.6+full*.27,edge);if(edge<.4)front=1.;}
  // Between short hair and long the net rises over the short one: down there it is as short as ever.
  float reach=min(full,own*1.3+.4)*(1.-front)*uCoat.x;
  if((uFine.x<.5||high<.01)&&full>.4&&front<1.){
    // Smaller than a pixel a hair is only a colour: the coat is one soft skin of locks, uneven where it ends.
    // Where parts meet, the eye that finds its way past one of them would see through the toy.
    float lock=lockAt(p,full);a=smoothstep(-.04,.16,(vParts.y>0u?1.2:.5)+.5*lock-low/full);if(a<.04)discard;
    float v=lit*.86+((texture(uNoise,p*(mat==1?.045:.028)).g-.5)*.16+(lock-.5)*(.16+lit*.2))*smoothstep(.8,4.,full)+back*.2+rim*.06-.05;
    col=cheeks(inkAt(v),p,v,front,vWay.z-vOver.x*.03)*a;}
  else{
    if(reach>.12&&full>.4){
      float from=reach<high?(high-reach)/max(steep,.2):0.;
      if(from<way){
        // Hairs. Each is a cell of the noise, followed from its root to its tip.
        // What grows on the way down is known at both ends of it, and in between in between; on a long way it is
        // looked up at every step.
        float size=mat==1?.045:.028;vec4 soft=texture(uNoise,vAt*size),softer=(texture(uNoise,p*size)-soft)/min(way,fall);
        bool long_=min(way,fall)*sqrt(1.-steep*steep)>2.5;vec3 curl=vec3(0);vec2 now=soft.gb,then=now;float next=-1.;
        float spread=16.*(mat==1?uMore.z*1.9:mat==2?uMore.z*.8:uMore.z);
        // Past a corner there is often more of the same coat than a ball has: a short one stays close until right before its end.
        float shut=open_>0.?0.:smoothstep(7.,3.5,full)*smoothstep(.12,.42,sees),long2=smoothstep(5.,12.,full),many=uFine.y,step_=clamp(full*.085,.16,.55)*uFine.z*(1.+.6*(1.-steep)),v=0.;
        // On a long way the steps grow: most is seen where it begins.
        float grows=max((way-from)/(step_*many)-1.,0.)*2./many;
        float s=from-.8*step_+.35*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        for(float i=0.;i<many&&s<way&&a<.96;i++){
          float long1=step_*(1.+grows*i),thick=long1*(mat==1?3.4:3.);s+=long1;if(s>way)break;
          vec3 at=from_-look*s;float far=length(at);
          if(long_&&s>next){now=then;next=s+2.;vec3 on=from_-look*next;then=textureLod(uNoise,(mid+on-n*(length(on)-wide))*size,0.).gb;}
          vec2 tufts=long_?mix(then,now,(next-s)*.5):soft.gb+softer.gb*s;float tuft=tufts.x,hh=max(far-wide,0.)/(reach*mix(.62,1.,smoothstep(.25,.75,tuft)));if(hh>1.)continue;
          vec3 out_=at/far,down=vec3(0,.55,0)+uTrail.xyz+vec3(tufts-.5,0.)*1.5,lay=(down-out_*dot(down,out_))*full*(mat==1?.25:.62);
          if(mat==1)curl=curls(mid+at);
          vec4 hair=textureLod(uNoise,(mid+out_*wide+curl-lay*hh*hh)/spread,0.);
          float thin=mix(.22,.80-.24*shut,hh),dens=smoothstep(thin-.11,thin+.18,hair.r);
          if(mat==2)dens=max(dens,.3*(1.-hh));
          // Tips let light through, so the outline stays soft.
          float al=(1.-a)*(1.-exp(-dens*thick*mix(1.+.5*shut,.22+.5*shut,hh*hh)));
          float tone=(hair.a-.5)*mix(.15,.24,long2)*(1.-calm)+(tuft-.5)*mix(.18,.34,long2),lies=mix(hh,1.,tips),deep=mix(mix(mix(.5,.36,long2),.7,calm),1.,smoothstep(0.,.9,lies));
          v+=al*(lit*deep*1.08+tone*(.35+.65*lies)*mix(.5,1.,lit)+back*.4*lies*lies+rim*(.05+.12*lit)*lies+hh*.05-.06);a+=al;if(a<.5)met=s;}
        if(a>0.){v/=a;col=cheeks(inkAt(v),p,v,front,vWay.z-vOver.x*.03)*a;}}}
    // Skin, thread and glass: what is under the hair, and the face.
    // In a corner beside something short there is more fur behind: no eye gets past it there, but under a hem it does.
    if((open_>0.||vOver.z>.08+.9*max(n.y,0.)*max(n.y,0.))&&a<.96){
      vec3 c;float fibre=texture(uNoise,p*vec3(.5,.14,.5)).r,grain=(texture(uNoise,p*.21).g-.5)*(1.-.5*calm);
      if(mat==4)c=inkAt(lit*.86+grain*.05+rim*.12+pow(max(dot(reflect(-sight,n),KEY),0.),14.)*.22);
      else if(mat==3){vec3 v=p*vec3(.95,.8,.95);float st=abs(fract(v.y+abs(fract(atan(v.x-57.,v.z)*9.)-.5))-.5)*2.;
        c=inkAt(lit*.78+(st-.5)*.3+grain*.12);}
      else c=inkAt(lit*mix(mat==2?.8:.5,1.,tips)+grain*.14+(fibre-.4)*(mat==2?.12:.1)+rim*.1);
      if(face&&edge<px*1.5)c=lines(eyes(c,q,ee,px),q,lit,px);
      col+=(1.-a)*c;if(a<.5)met=min(way,fall);a=1.;}
    if(a<.04)discard;
    // Hairs that are drawn one by one make the soft edge. A haze that is seen through would hide those behind it.
    if(uCoat.x<1.){if(a<.5)discard;col/=a;a=1.;}}
  // The net is put over the tips. Where two coats meet it is the hairs that are in front of each other, not the nets,
  // and the skin that is drawn as well stays behind it.
  gl_FragDepth=gl_FragCoord.z+max(min(met,high*1.3)*.9-.35,0.)*(1.-vOver.z)/260.;
  // Alpha decides how many samples of the pixel it covers, too, so half of it goes into that.
  o=vec4(min(col,vec3(a)),a)/(uFine.w<1.?sqrt(max(a,1e-3)):1.);}`;

// How many pieces a hair is made of, in a picture so many pixels wide, and in a smaller one.
const [WIDE, PIECES, FEWER] = [360, 5, 2];
export const piecesFor = (px) => (px < WIDE ? FEWER : PIECES);
/**
 * One hair, for pictures big enough to see one: it grows out of the skin, bends the way the coat is combed and gets
 * thinner to its tip. It is a band that always faces the camera.
 */
export const HAIR = `${HEAD}${PICTURE}${POSE}${KNOT}uniform sampler3D uNoise;uniform float uLayer; // how thick hairs are, in units
out vec4 vColor;
${FACE}
void main(){
  vec3 p=aAt.xyz/200.,n=normalize(aWay.xyz),n1,at,turn,nod;float full=aAt.w/200.;
  int ink=int(aParts.x)%16,mat=int(aParts.x)/16;vec3 rnd=vec3(aParts.yzw)/255.;
  gl_Position=vec4(0,0,2,1);vColor=vec4(0);
  stand(p,n,at,n1,turn,nod);
  mat3 room=mat3(uTurn[0].xyz,uTurn[1].xyz,uTurn[2].xyz);
  vec3 eye=VIEW*vec3(0,0,uAway.x)+vec3(60,60,0),foot=room*at+uMoved.xyz,nw=room*n1,dir=normalize(foot-eye);
  // Nobody sees those on the far side.
  float faces=-dot(nw,dir);if(faces<-.45)return;
  // Combed down, in locks that lean this way and that; every hair goes its own way a little.
  vec2 tufts=textureLod(uNoise,p*(mat==1?.045:.028),0.).gb-.5;
  vec3 u=normalize(cross(abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),n)),w=cross(n,u);
  float turns=rnd.x*6.2832,long_=full*(.72+.4*rnd.y+.5*tufts.x)*(mat==2?.7:1.);
  vec3 stray=u*cos(turns)+w*sin(turns),down=vec3(0,.55,0)+uTrail.xyz+vec3(tufts,0.)*1.5;
  vec3 lay=(down-n*dot(down,n))*(mat==1?.35:.75)+stray*(mat==1?.42:mat==2?.5:.22);
  // No hair hangs over the face.
  bool face=nearFace(p)&&n.z>-.1;
  if(face){
    float edge=faceEdge(p.xy);long_*=smoothstep(-.4,1.2+full*.12,edge);
    if(edge<0.||long_<.15)return;}
  int side=gl_VertexID&1;float t=float(gl_VertexID>>1)/(uMore.y*2./uMore.x<${WIDE}.-.5?${FEWER}.:${PIECES}.);
  // Wool curls.
  float wind=turns+t*(mat==1?5.5:1.5),curl=long_*(mat==1?.16:.03)*t;
  vec3 off=(n*t*(1.-.22*t*dot(lay,lay))+lay*t*t)*long_+(u*cos(wind)+w*sin(wind))*curl;
  vec3 now=p+off,goes=(n*(1.-.44*t*dot(lay,lay))+lay*2.*t)*long_+(w*cos(wind)-u*sin(wind))*curl*(mat==1?5.5:1.5);
  // And where one would still be in front of it, it is cut.
  float cut=1.;
  if(face){vec3 sight=spun(-turn,spun(-nod,-dir*room));cut=smoothstep(full*.06-.1,full*.1+.6,faceEdge(now.xy-sight.xy*dot(off,n)/max(dot(sight,n),.3)));}
  off=room*spun(nod,spun(turn,off));goes=normalize(room*spun(nod,spun(turn,goes)));
  vec3 here=foot+off;
  // Thinner than a pixel it is a pixel wide, and fainter instead.
  float thick=uLayer*(1.-t*t*.85)*(.75+.5*rnd.z),shown=max(thick,uMore.x*1.1);
  here+=normalize(cross(goes,dir))*shown*(side==0?-.5:.5);
  vec3 l=light(p,here,normalize(nw+goes*.25*t),dir,turn,nod,room,smoothstep(.4,0.,faces));
  // Dark between the roots, light where it ends; and a sheen across the hair, as silk has.
  vec3 half_=normalize(KEY-dir);float along=dot(goes,half_),sheen=pow(max(1.-along*along,0.),14.)*t;
  float v=l.x*(l.x>0.?mix(.62,1.06,t):mix(1.1,.6,t))-.07*(1.-t)+(rnd.z-.5)*.16+tufts.x*.24+l.y*.4*t*t+l.z*(.05+.12*l.x)*t+sheen*max(l.x,0.)*.1;
  vColor=vec4(cheeks(ramp(ink,v),now,v,0.,n.z),min(1.,thick/shown)*cut);
  gl_Position=seen(here);}`;
export const BAND = `${HEAD}in vec4 vColor;out vec4 o;void main(){o=vec4(vColor.rgb*vColor.a,vColor.a)/sqrt(max(vColor.a,1e-3));}`;

// What the toy takes from the light on the floor under it: dark where it touches, soft where it hovers. It is so
// soft that a net of some knots is enough, and the toy only an egg or a drum for each of its bigger parts.
export const FLOOR = `${HEAD}${PICTURE}${POSE}${DRUM}uniform float uLayer; // how many squares the net has each way
out float vDark;
float toy(vec3 p){
  float best=60.;
  for(int i=0;i<${SHAPES};i++){vec3 r=uGirth[i].xyz;if(r.x<=0.)break;
    vec3 q=p-uShape[i].xyz;float round_=uGirth[i].w;
    if(round_>0.){best=min(best,drum(q,r.z,r.x,r.y)-round_);continue;}
    float a=length(q/r),b=length(q/(r*r));best=min(best,a*(a-1.)/max(b,1e-4));}
  return best;}
void main(){
  int row=int(uLayer)+1;vec2 at=vec2(gl_VertexID%row,gl_VertexID/row)*2./uLayer-1.;
  at*=74.*(.5+.5*at*at); // finer in the middle, where the feet are
  mat3 room=mat3(uTurn[0].xyz,uTurn[1].xyz,uTurn[2].xyz);
  vec2 mid=(room*vec3(uNeck.z,uFloor.y,uNeck.w)+uMoved.xyz).xz;
  vec3 here=vec3(mid.x+at.x,uFloor.x,mid.y+at.y);gl_Position=seen(here);vDark=0.;
  float edge=1.-smoothstep(38.,74.,length(at));if(edge<=0.)return;
  vec3 p=(here-uMoved.xyz)*room,up=vec3(0,-1,0)*room,key=KEY*room;
  // Under a small one the light is simpler: its shadow stays close.
  float near=0.,sun=1.,u=4.;int step_=uFine.x<.5?2:1;
  for(int i=step_-1;i<7;i+=step_){float h=1.5+float(i*i)*5.;
    float e=toy(p+(i<3?up*h:key*u))/(i<3?h*.9+3.:u*.42+2.);
    if(i<3)near+=clamp(1.-e,0.,1.)*(step_>1?.9:i<1?.4:.3);else{sun=min(sun,.5+.5*e);u*=2.1;}}
  near=min(near,1.);vDark=(1.-(1.-.62*near*near)*(1.-.34*(1.-smoothstep(0.,1.,sun))))*edge;}`;
export const DARK = `${HEAD}${PICTURE}in float vDark;out vec4 o;void main(){o=vec4(uInk[2].xyz*.10*vDark,vDark);}`;
