// All color mixing in the sky and water is in display space.
// Surface heights mirror wave() in tide.js so the hull follows the swell.
import * as T from './three.mjs';
const v = () => new T.Vector3();
export const U = {
  time: { value: 0 },
  night: { value: 0 },
  storm: { value: 0 },
  sunDir: { value: v() },
  boat: { value: v() },
  forward: { value: v() },
  speed: { value: 0 },
  shore: { value: v() },
  flash: { value: 0 },
  winter: { value: 0 },
  sunset: { value: 0 },
};
const common = `
 uniform float time,night,storm,speed,flash,winter,sunset;
 uniform vec3 sunDir,boat,forward,shore;
 varying vec3 pos;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 const mat2 twist=mat2(.8,.6,-.6,.8);
 float fb(vec2 p){float f=noise(p);p=twist*p*2.12;f+=.48*noise(p);p=twist*p*2.05;f+=.24*noise(p);return f+.11*noise(twist*p*2.);}
 float wave(vec2 p){return (1.+storm*.55)*(.45*sin(dot(p,vec2(.224,.265))+time*1.43)+.23*sin(dot(p,vec2(-.452,.218))+time*1.77)+.115*sin(dot(p,vec2(.69,.56))+time*2.18)+.32*sin(p.y*.12+time*.9));}
 vec3 mist(){return mix(mix(mix(vec3(.81,.938,.946),vec3(1.,.62,.42),sunset),vec3(.20,.30,.52),night),vec3(.27,.37,.48),storm);}
`;
export function atmosphere(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(485, 32, 18),
    new T.ShaderMaterial({
      uniforms: U,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        common + `void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
      fragmentShader:
        common +
        `
  void main(){
   vec3 d=normalize(pos);
   float y=max(.001,d.y),s=max(0.,dot(d,sunDir)),az=atan(d.x,d.z);
   vec3 top=mix(vec3(.005,.34,.71),vec3(.14,.13,.37),sunset);
   top=mix(mix(top,vec3(.012,.025,.112),night),vec3(.025,.048,.126),storm);
   vec3 c=mix(mist(),top,1.-exp(-4.7*y));
   vec3 sun=mix(vec3(1.,.62,.21),vec3(.45,.74,1.),night);
   c+=sun*(.35*pow(s,9.)+.52*pow(s,80.)+.45*pow(s,380.))*(1.-storm);
   float stars=hash(floor(vec2(az,d.y)*390.));
   c+=night*step(.997,stars)*smoothstep(.04,.28,y)*(.75+.25*cos(stars*14000.+time));
   float aurora=.19+.055*sin(6.*az+time*.16)+.035*sin(12.*az-time*.18);
   c+=vec3(.08,.88,.73)*night*exp(-18.*abs(y-aurora))*(.32+.73*noise(vec2(az*125.,time*.16)));
   c=mix(c,vec3(1.,1.,.87),smoothstep(.99812,.99824,s)*(1.-storm));
   vec2 p=d.xz/(y+.115)*1.23+vec2(time*.023,-time*.009);
   float billow=fb(p+fb(p*.72)*.39)+.081*noise(p*26.)+.039*noise(p*48.);
   float shade=fb(p+vec2(.07,.14));
   float cloud=smoothstep(1.01-storm*.46,1.17-storm*.46,billow)*smoothstep(.018,.092,y);
   vec3 cotton=mix(vec3(.42,.63,.85),vec3(1.,.98,.85),smoothstep(.58,1.39,shade));
   cotton=mix(cotton,mix(vec3(.45,.21,.43),vec3(1.,.67,.45),shade*.7),sunset);
   cotton+=sun*pow(s,9.)*(1.-smoothstep(.93,1.24,billow));
   c=mix(c,cotton*(1.-night*.79)*(1.-storm*.75),cloud*.94);
   c=mix(c,vec3(1.,.991,.76),smoothstep(.99815,.9984,s)*(1.-.8*storm));
   c+=sun*pow(s,6.)*.07*noise(vec2(atan(d.x-sunDir.x,d.y-sunDir.y)*16.,time*.05))*(1.-storm);
   // Distant peaks in three layers with a snow line.
   for(int i=0;i<3;i++){
    float k=float(i);
    float ridges=fb(vec2(az*6.+k*13.,k*9.))+.22*noise(vec2(az*48.,k))+.094*noise(vec2(az*155.,k));
    float h=.015+(.156-k*.048)*ridges*ridges*.41;
    vec3 hill=mix(mist(),mix(vec3(.04,.20,.32),vec3(.09,.08,.23),night),.21+.21*k);
    float snow=smoothstep(.108,.125,y+.04*noise(vec2(az*129.,y*78.)));
    hill=mix(hill,vec3(.99,.90,.78)*(1.-night*.61),snow*(.22+winter*.48)*(1.-storm*.8));
    c=mix(c,hill,1.-smoothstep(h,h+.002,y));
   }
   gl_FragColor=vec4(c+flash*.37,1.);
  }`,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);
  // Dense near the hull, progressively larger triangles out to the horizon.
  let grid = new T.PlaneGeometry(2, 2, 168, 168).rotateX(-Math.PI / 2),
    att = grid.attributes.position;
  for (let i = 0; i < att.count; i++) {
    const spread = (u) => u * (34 + 410 * u ** 4);
    att.setXYZ(i, spread(att.getX(i)), 0, spread(att.getZ(i)));
  }
  const ocean = new T.Mesh(
    grid,
    new T.ShaderMaterial({
      uniforms: U,
      side: T.DoubleSide,
      vertexShader:
        common +
        `
 void main(){pos=(modelMatrix*vec4(position,1.)).xyz;pos.y=wave(pos.xz);gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
      fragmentShader:
        common +
        `
 void main(){
  vec2 p=pos.xz;vec3 ray=cameraPosition-pos;float dist=length(ray);ray/=dist;
  float w=wave(p);
  vec2 rip=vec2(noise(p*1.83+time*.66),noise(p*3.1-time*.68))-.5;
  vec3 N=normalize(vec3((w-wave(p+vec2(.14,0.)))*6.+.14*rip.x,1.,(w-wave(p+vec2(0.,.14)))*6.+.16*rip.y));
  float f=pow(1.-max(0.,dot(ray,N)),3.);
  float n=noise(p*.51+time*.32)+.43*noise(p*1.51-time*.48)+.16*rip.x;
  float coast=length(p-shore.xz)-shore.y;
  float shallow=1.-smoothstep(0.,24.,coast+w*3.);
  vec3 deep=mix(vec3(.009,.183,.312),vec3(.043,.114,.258),winter);
  vec3 teal=mix(vec3(.01,.64,.67),vec3(.16,.58,.79),winter);
  vec3 c=mix(deep,teal,smoothstep(-.65,1.65,w+.50*n+.68*shallow));
  c=mix(c,vec3(.13,.87,.71),shallow*.58);
  c=mix(c,mist(),f*.66);
  c*=mix(vec3(1.),vec3(.24,.37,.65),night)*(1.-storm*.55);
  float glint=max(0.,dot(reflect(-ray,N),sunDir));
  c+=mix(vec3(1.,.73,.39),vec3(.38,.79,1.),night)*(.33*pow(glint,42.)+1.16*smoothstep(.996,.999,glint))*(1.-storm*.9);
  float crest=smoothstep(1.63,1.78,n+w*.84);
  float white=crest*.58+shallow*smoothstep(.93,1.14,n+.22*sin(coast*2.+time*2.));
  vec2 delta=p-boat.xz;
  float behind=-dot(delta,forward.xz),crossing=abs(dot(delta,vec2(forward.z,-forward.x)));
  float spray=abs(crossing-.34*behind-.87);
  float foam=1.-smoothstep(.13,.94,spray+.42*n-.27);
  foam*=smoothstep(-2.1,.46,behind)*(1.-smoothstep(2.,12.,behind))*speed;
  c*=.54+.46*smoothstep(.35,1.48,length(vec2(crossing,behind*.42)));
  c=mix(c,mix(vec3(.89,1.,.98),vec3(.21,1.,.91),night),clamp(white+foam,0.,1.));
  c+=vec3(.06,.39,.63)*night*smoothstep(.98,1.25,n);
  gl_FragColor=vec4(mix(c,mist()*.69,smoothstep(85.,352.,dist))+flash*.19,1.);
 }`,
    }),
  );
  ocean.frustumCulled = false;
  scene.add(ocean);
  return { sky, ocean };
}
