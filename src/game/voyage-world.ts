/** Authored space vistas for the copied flight frame. Original procedural
 * materials with an optional user-supplied Earth map; no simulation objects or clocks.
 * Rays, spheres and ring planes share one world coordinate system, so nearby
 * material passes the camera while distant moons retain their slower parallax.
 *
 * Every world is lit by one sun with a soft terminator, an atmosphere that
 * scatters on the day limb and beyond the disc, and a night side that keeps a
 * little of its own light. The solar tour turns the sun further behind each
 * planet as the route leaves it: Mercury is seen almost full, Neptune as a
 * crescent with the Sun reduced to the brightest star in the sky. That phase
 * progression is the journey's distance, drawn.
 */
export const VOYAGE_SHADER = `
// These envelopes come from real gameplay. They displace existing material;
// there is no oscillator driving a scene-wide light gain and no reward clock.
float voyageFront(float radius,float envelope,float start,float span,float width){
  float phase=uVoyageCue.z>0.5?1.0-envelope:0.36;
  float d=(radius-(start+span*phase))/width;
  return exp(-d*d)*envelope;
}
vec2 voyageResponsePosition(vec2 pixel,vec2 size){
  if(uVoyageCue.z<0.5)return pixel;
  vec2 p=(pixel-uOuterCenter)/size.y;float r=length(p);
  vec2 normal=p/max(r,0.001);
  float hole=uVoyageForce.z;
  if(hole>0.001){
    float pull=hole*exp(-r*3.8),a=pull*0.62;
    p=mat2(cos(a),-sin(a),sin(a),cos(a))*p*(1.0+pull*0.24);
    return uOuterCenter+p*size.y;
  }
  float orbit=voyageFront(r,uVoyagePower.y,0.10,0.70,0.038);
  float release=voyageFront(r,uVoyagePower.z,0.08,1.08,0.115);
  float twist=uVoyagePower.x*0.027*exp(-r*1.8);
  p=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*p;
  p+=normal*(orbit*0.018+release*0.043);
  vec2 local=(pixel-uVoyageCue.xy)/size.y;
  p+=local*uVoyageForce.x*0.19*exp(-dot(local,local)*23.0);
  return uOuterCenter+p*size.y;
}
vec3 voyageResponseColor(vec3 color,vec2 pixel,vec2 size){
  float r=length((pixel-uOuterCenter)/size.y);
  if(uVoyageForce.z>0.001)return color*(1.0-uVoyageForce.z*0.36*exp(-r*3.6));
  float release=voyageFront(r,uVoyagePower.z,0.08,1.08,0.115);
  float orbit=voyageFront(r,uVoyagePower.y,0.10,0.70,0.038);
  float light=max(0.07,dot(color,vec3(0.26,0.58,0.16)));
  color=mix(color,vec3(1.0,0.70,0.22)*light*1.35,release*0.60);
  color=mix(color,vec3(0.20,0.83,0.97)*light*1.20,orbit*0.34);
  vec2 local=(pixel-uVoyageCue.xy)/size.y;
  float heat=uVoyageForce.y*exp(-dot(local,local)*38.0);
  return mix(color,vec3(0.92,0.29,0.07)*light*1.25,heat*0.52);
}
vec3 voyageSurfaceResponse(vec3 color,vec3 n){
  float front=voyageFront(n.y,uVoyagePower.z,-0.96,1.92,0.19);
  float orbit=voyageFront(n.y,uVoyagePower.y,-0.94,1.88,0.085);
  float light=max(0.10,dot(color,vec3(0.26,0.58,0.16)));
  color=mix(color,vec3(0.30,0.84,0.80)*light*1.35,uVoyagePower.x*0.11);
  color=mix(color,vec3(0.24,0.79,0.97)*light*1.30,orbit*0.42);
  return mix(color,vec3(1.0,0.72,0.27)*light*1.45,front*0.72);
}
float voyageHash(vec3 p){
  p=fract(p*0.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
}
vec3 voyageHash3(vec3 p){
  p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
float voyageNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(voyageHash(i),voyageHash(i+vec3(1,0,0)),f.x),
    mix(voyageHash(i+vec3(0,1,0)),voyageHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(voyageHash(i+vec3(0,0,1)),voyageHash(i+vec3(1,0,1)),f.x),
    mix(voyageHash(i+vec3(0,1,1)),voyageHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float voyageFbm(vec3 p){
  float f=0.0,a=0.54;
  for(int i=0;i<4;i++){f+=voyageNoise(p)*a;p=p*2.03+vec3(7.1,3.7,9.2);a*=0.48;}
  return f;
}
float voyageFbm2(vec3 p){
  return voyageNoise(p)*0.64+voyageNoise(p*2.07+vec3(7.1,3.7,9.2))*0.36;
}
mat2 voyageTurn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float voyageSphere(vec3 ro,vec3 rd,vec3 center,float radius){
  vec3 oc=ro-center;float b=dot(oc,rd),c=dot(oc,oc)-radius*radius;
  float d=b*b-c;if(d<0.0)return -1.0;
  float near=-b-sqrt(d),far=-b+sqrt(d);return near>0.0?near:(far>0.0?far:-1.0);
}
vec3 voyageStars(vec2 uv,float scale,float gain){
  vec2 cell=floor(uv*scale),f=fract(uv*scale);
  float h=voyageHash(vec3(cell,17.8));
  vec2 pos=vec2(voyageHash(vec3(cell,3.1)),voyageHash(vec3(cell,8.6)));
  vec2 delta=f-pos;float d=dot(delta,delta);
  float light=exp(-d*850.0)*step(0.67,h)+exp(-d*80.0)*step(0.974,h)*0.22;
  return mix(vec3(0.49,0.67,0.95),vec3(0.98,0.88,0.72),h)*light*gain;
}
// A point of light with four fine diffraction spikes. Used sparingly: a
// newborn star, or the Sun once the route has left it far behind.
float voyageGlint(vec2 d,float size){
  float r=length(d)/size;
  float core=exp(-r*r*2.2)+0.085/(1.0+r*r*1.6);
  float spikes=exp(-abs(d.x)/(size*0.085))*exp(-abs(d.y)/(size*3.4))
    +exp(-abs(d.y)/(size*0.085))*exp(-abs(d.x)/(size*3.4));
  return core+spikes*0.55;
}
// Nearest and second-nearest cell distances with the nearest cell's identity.
// Used by one world only: a neighbour search is too dear to spend twice.
vec4 voyageCells(vec3 p){
  vec3 base=floor(p),f=fract(p);
  float d1=8.0,d2=8.0;vec3 id=vec3(0.0);
  for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec3 cell=vec3(float(x),float(y),float(z));
    vec3 seed=voyageHash3(base+cell);
    vec3 delta=cell+seed-f;float d=dot(delta,delta);
    if(d<d1){d2=d1;d1=d;id=seed;}else if(d<d2){d2=d;}
  }
  return vec4(sqrt(d2)-sqrt(d1),id);
}
// Crater relief answers the same sun as the globe: the wall facing the light
// is bright, the wall beneath it is in shadow, and the raised rim reverses.
float voyageCraters(vec3 n,vec3 sun,float scale){
  vec2 uv=vec2(atan(n.z,n.x),asin(clamp(n.y,-1.0,1.0)))*scale;
  vec3 east=normalize(cross(vec3(0.0,1.0,0.0),n)+vec3(0.0001,0.0,0.0)),north=cross(n,east);
  vec2 light=vec2(dot(sun,east),dot(sun,north));
  vec2 cell=floor(uv);float rock=1.0;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 id=cell+vec2(float(x),float(y));
    vec2 center=id+vec2(voyageHash(vec3(id,2.7)),voyageHash(vec3(id,8.4)));
    vec2 delta=uv-center;float size=0.13+voyageHash(vec3(id,4.1))*0.30;
    float r=length(delta)/size;
    vec2 away=delta/max(length(delta),0.001);
    float wall=smoothstep(0.25,0.92,r)*(1.0-smoothstep(0.92,1.02,r));
    float skirt=smoothstep(1.0,1.06,r)*(1.0-smoothstep(1.06,1.55,r));
    rock+=(skirt*0.55-wall)*dot(away,light)*0.46;
    rock-=(1.0-smoothstep(0.0,0.9,r))*0.10;
  }
  return max(rock,0.25);
}
// Ring optical depth between an inner and outer radius. Style 0 is a broad
// bright system with one great division; style 1 is a few narrow dark hoops.
float voyageRingDensity(float r,float style){
  float orbit=voyageFront(r,uVoyagePower.y,1.60,1.65,0.12);
  float release=voyageFront(r,uVoyagePower.z,1.60,1.65,0.26);
  r+=(uVoyagePower.x*sin(r*8.0)*0.023+orbit*0.038+release*0.092)*uVoyageCue.z;
  if(style>0.5){
    float hoops=exp(-pow((r-2.02)/0.018,2.0))+exp(-pow((r-2.17)/0.012,2.0))*0.8
      +exp(-pow((r-2.36)/0.030,2.0))+exp(-pow((r-2.62)/0.014,2.0))*0.7;
    return clamp(hoops,0.0,1.0)*0.62;
  }
  if(style<-0.5){
    // Broad soft lanes of dust and ice: no ruled lines at any distance.
    float reach=smoothstep(1.55,1.78,r)*(1.0-smoothstep(2.85,3.25,r));
    float lanes=0.30+0.70*voyageNoise(vec3(r*8.5,3.0,1.0));
    return reach*lanes*(0.72+0.28*voyageNoise(vec3(r*41.0,1.0,5.0)));
  }
  float edge=smoothstep(1.52,1.60,r)*(1.0-smoothstep(3.18,3.26,r));
  float inner=mix(0.30,1.0,smoothstep(1.86,1.96,r));
  float bands=0.78+0.12*sin(r*91.0)+0.07*sin(r*217.0)+0.05*sin(r*487.0);
  float division=1.0-0.94*(smoothstep(2.49,2.52,r)*(1.0-smoothstep(2.58,2.60,r)));
  float gap=1.0-0.80*(smoothstep(3.02,3.03,r)*(1.0-smoothstep(3.045,3.055,r)));
  float outer=mix(1.0,0.62,smoothstep(2.60,2.66,r));
  return edge*inner*bands*division*gap*outer;
}
// Albedo for one world, plus what its surface does with light: how mirror-like
// it is, what it emits on its own, and how a facet tilts the shading normal.
vec3 voyageSurface(vec3 n,float chapter,float time,vec3 sun,out float gloss,out vec3 glow,out vec3 tilt){
  gloss=0.0;glow=vec3(0.0);tilt=vec3(0.0);
  float turn=uVoyagePower.x*0.095*uVoyageCue.z+time*0.011;
  n.xz=voyageTurn(turn)*n.xz;
  float orbit=voyageFront(n.y,uVoyagePower.y,-0.94,1.88,0.085);
  n=normalize(n+vec3(0.0,orbit*0.023*uVoyageCue.z,0.0));
  vec3 lit=vec3(voyageTurn(turn)*sun.xz,sun.y).xzy;
  if(chapter==6.0){
    // Mercury: bare stone under a close sun.
    float terrain=voyageFbm(n*4.6),fine=voyageNoise(n*36.0);
    vec3 stone=mix(vec3(0.24,0.21,0.20),vec3(0.68,0.60,0.52),smoothstep(0.18,0.82,terrain));
    stone=mix(stone,vec3(0.80,0.74,0.66),smoothstep(0.62,0.78,voyageFbm2(n*2.3+4.0))*0.45);
    return stone*(0.86+0.26*fine)*voyageCraters(n,lit,6.2)*mix(1.0,voyageCraters(n,lit,15.0),0.55);
  }
  if(chapter==7.0){
    // Venus: a sulphur cloud deck sheared into its chevron by the upper winds.
    vec3 q=n;q.xz=voyageTurn(-abs(n.y)*2.3+time*0.004)*q.xz;
    float deck=voyageFbm(q*vec3(2.1,5.6,2.1)+vec3(3.0,0.0,1.0));
    float curl=voyageFbm(q*5.4+vec3(deck*2.2,0.0,deck));
    float cloud=smoothstep(0.22,0.80,deck*0.62+curl*0.44);
    vec3 color=mix(vec3(0.62,0.40,0.16),vec3(1.0,0.93,0.72),cloud);
    return mix(color,vec3(0.90,0.62,0.30),smoothstep(0.55,0.9,curl)*0.25);
  }
  if(chapter==8.0){
    // Mars: rust plains, dark basalt provinces, a canyon scar and bright caps.
    float terrain=voyageFbm(n*3.1+vec3(8.1,2.4,0.0)),grit=voyageFbm(n*11.0);
    vec3 rust=mix(vec3(0.50,0.21,0.10),vec3(0.96,0.56,0.29),smoothstep(0.20,0.76,terrain));
    rust=mix(rust,vec3(0.20,0.10,0.085),smoothstep(0.50,0.68,voyageFbm2(n*1.9+vec3(3.0,1.0,5.0)))*0.72);
    float longitude=atan(n.x,n.z);
    float canyon=(1.0-smoothstep(0.0,0.014,abs(n.y+0.10+0.05*sin(longitude*3.0+grit*4.0)+0.03*(terrain-0.5))))
      *smoothstep(0.55,0.85,sin(longitude+0.6));
    rust*=(0.80+0.40*grit)*(1.0-canyon*0.42)*mix(1.0,voyageCraters(n,lit,7.0),0.5);
    return mix(rust,vec3(0.95,0.93,0.90),smoothstep(0.80,0.89,abs(n.y)+0.06*grit));
  }
  if(chapter==9.0||chapter==0.0){
    // Jupiter and Saturn share one weather model: zonal jets whose edges are
    // folded by turbulence. Saturn is the same sky seen through more haze.
    float saturn=chapter==0.0?1.0:0.0;
    float turbulence=voyageFbm(vec3(n.x*3.0,n.y*8.0,n.z*3.0)+vec3(0.0,0.0,time*0.003));
    float eddy=voyageFbm(vec3(n.x*9.0,n.y*21.0,n.z*9.0)+turbulence*2.0);
    float latitude=n.y+0.030*(turbulence-0.5)+mix(0.020,0.008,saturn)*(eddy-0.5)
      +0.008*sin(atan(n.x,n.z)*7.0+turbulence*5.0+n.y*30.0);
    float jets=0.5+0.5*sin(latitude*mix(23.0,29.0,saturn)+0.6);
    float fine=sin(latitude*mix(61.0,83.0,saturn)+turbulence*2.6);
    float streak=voyageFbm2(vec3(n.x*4.0,latitude*44.0,n.z*4.0));
    vec3 belt=mix(vec3(0.64,0.39,0.23),vec3(0.80,0.67,0.44),saturn);
    vec3 zone=mix(vec3(0.95,0.88,0.75),vec3(0.97,0.89,0.67),saturn);
    vec3 color=mix(belt,zone,smoothstep(mix(0.26,0.05,saturn),mix(0.74,0.95,saturn),jets+0.13*fine));
    color=mix(color,mix(vec3(0.52,0.25,0.13),vec3(0.84,0.72,0.50),saturn),
      smoothstep(0.55,1.0,sin(latitude*11.5+1.9))*mix(0.46,0.20,saturn));
    color*=0.86+0.26*streak+0.10*(eddy-0.5);
    color=mix(color,mix(vec3(0.42,0.46,0.52),vec3(0.60,0.62,0.55),saturn),smoothstep(0.66,0.97,abs(n.y))*0.75);
    if(saturn<0.5){
      // The storm rolls: its interior is wound, and a pale collar surrounds it.
      vec2 storm=(vec2(atan(n.x,n.z),n.y)-vec2(-0.55,-0.34))*vec2(3.3,7.4);
      float radius=length(storm);
      float wound=0.5+0.5*sin(atan(storm.y,storm.x)*2.0+radius*9.0-time*0.05);
      color=mix(color,vec3(0.93,0.86,0.76),(1.0-smoothstep(1.0,1.45,radius))*0.55);
      color=mix(color,mix(vec3(0.62,0.19,0.09),vec3(0.80,0.33,0.16),wound),1.0-smoothstep(0.62,1.0,radius));
    }
    return color;
  }
  if(chapter==10.0){
    // Uranus: a pale methane haze banded around its sideways axis.
    float axis=dot(n,normalize(vec3(0.84,0.17,0.53)));
    float haze=voyageFbm2(n*2.6+vec3(1.0,4.0,2.0));
    vec3 color=mix(vec3(0.36,0.70,0.78),vec3(0.70,0.93,0.92),0.52+0.20*sin(axis*10.0+haze*1.5)+0.16*haze);
    return mix(color,vec3(0.86,0.97,0.95),smoothstep(0.45,1.0,axis)*0.42);
  }
  if(chapter==3.0){
    // Neptune: deep azure, fast white cirrus and one great dark storm.
    float turbulence=voyageFbm(vec3(n.x*2.2,n.y*6.5,n.z*2.2));
    float latitude=n.y+0.03*(turbulence-0.5);
    vec3 color=mix(vec3(0.025,0.085,0.40),vec3(0.15,0.42,0.88),0.5+0.5*sin(latitude*17.0+turbulence*3.0));
    color=mix(color,vec3(0.07,0.25,0.72),0.35*sin(latitude*47.0)*0.5+0.18);
    vec2 storm=(vec2(atan(n.x,n.z),n.y)-vec2(-0.30,-0.24))*vec2(4.2,9.5);
    color*=1.0-(1.0-smoothstep(0.55,1.0,length(storm)))*0.62;
    float cirrus=pow(voyageFbm2(vec3(n.x*3.2,latitude*52.0,n.z*3.2)),4.0)*smoothstep(0.42,0.60,turbulence);
    cirrus+=(1.0-smoothstep(0.0,0.20,length(storm-vec2(0.35,1.12))))*0.5;
    return mix(color,vec3(0.86,0.94,1.0),clamp(cirrus*2.6,0.0,0.85));
  }
  if(chapter==5.0){
    // Pelagic: one ocean, violet archipelagos, and shallows that carry their
    // own light. Calm water is the only mirror on the route.
    vec3 q=n*2.5+vec3(4.2,1.3,7.7);
    float swell=voyageFbm(q),land=voyageFbm(q*1.9+swell*1.5);
    float isle=smoothstep(0.615,0.655,land),shallows=smoothstep(0.535,0.615,land)*(1.0-isle);
    float depth=voyageFbm2(n*3.6+swell*2.0);
    vec3 sea=mix(vec3(0.008,0.055,0.19),vec3(0.015,0.27,0.40),depth);
    float bloom=pow(max(0.0,sin(depth*17.0+swell*10.0)),5.0)*smoothstep(0.34,0.58,swell);
    sea+=vec3(0.03,0.42,0.36)*bloom*0.55;
    sea=mix(sea,vec3(0.10,0.80,0.74),shallows*0.88);
    vec3 shore=mix(vec3(0.26,0.19,0.38),vec3(0.70,0.64,0.78),voyageFbm2(n*13.0));
    float cyclone=voyageFbm(n*4.6+vec3(swell*2.4,0.0,time*0.006));
    float cloud=smoothstep(0.55,0.74,cyclone);
    gloss=(1.0-isle)*(1.0-cloud);
    glow=(vec3(0.05,0.78,0.70)*shallows+vec3(0.02,0.38,0.34)*bloom)*(1.0-cloud);
    return mix(mix(sea,shore,isle),vec3(0.93,0.95,1.0),cloud*0.86);
  }
  if(chapter==11.0){
    // Crystal Reach: every facet is its own small mirror with its own lean,
    // and the seams between them hold a cold light.
    vec4 facet=voyageCells(n*7.2+vec3(2.0,6.0,1.0));
    float seam=1.0-smoothstep(0.0,0.055,facet.x);
    vec3 lean=facet.yzw-0.5;
    // Growth lines run across each facet along its own direction.
    float growth=0.5+0.5*sin(dot(n,normalize(lean+vec3(0.01)))*74.0+facet.y*40.0);
    float frost=voyageFbm2(n*15.0);
    vec3 gem=mix(vec3(0.14,0.10,0.34),vec3(0.46,0.44,0.84),facet.y);
    gem=mix(gem,vec3(0.28,0.70,0.88),smoothstep(0.74,0.82,facet.z)*0.66);
    gem*=(0.78+0.26*frost)*(0.90+0.14*growth);
    tilt=lean*0.95;
    gloss=(1.0-seam)*(0.55+0.45*facet.w);
    glow=vec3(0.22,0.92,1.0)*seam*0.62;
    return mix(gem,vec3(0.05,0.26,0.34),seam*0.7);
  }
  if(chapter==12.0){
    // Ember Sea: a dark crust, molten rivers that branch across it, and slow
    // incandescent seas wherever the crust has failed.
    vec3 q=n*2.3+vec3(1.0,5.0,3.0);
    float drift=voyageFbm(q+vec3(0.0,time*0.004,0.0));
    float main=1.0-abs(voyageFbm(q*1.6+drift*1.2)*2.0-1.0);
    float branch=1.0-abs(voyageFbm(q*4.1-drift*0.9)*2.0-1.0);
    float river=pow(main,10.0)+pow(branch,13.0)*0.6*smoothstep(0.25,0.70,main);
    float basin=smoothstep(0.55,0.66,voyageFbm(n*1.5+vec3(6.0,2.0,9.0)));
    float skin=voyageFbm(n*7.5+vec3(drift*2.0,time*0.012,0.0));
    float heat=clamp(river+basin*smoothstep(0.36,0.66,skin),0.0,1.0);
    float spill=pow(main,3.0)*0.20+basin*0.10;
    vec3 crust=mix(vec3(0.050,0.034,0.040),vec3(0.23,0.14,0.12),voyageFbm2(n*9.0))*(0.65+0.7*drift);
    glow=mix(vec3(0.86,0.20,0.02),vec3(1.0,0.84,0.40),heat*heat)*heat*1.30+vec3(0.50,0.11,0.015)*spill;
    return crust*(1.0-heat*0.85);
  }
  // Earth and its ocean. The supplied map is the surface when it loaded.
  vec3 continent=n*3.15+vec3(2.8,0.7,4.9);
  float land=voyageFbm(continent)+0.075*voyageNoise(n*14.0);
  float coast=smoothstep(0.49,0.54,land);
  vec3 earth=mix(vec3(0.012,0.11,0.40),mix(vec3(0.11,0.32,0.13),vec3(0.56,0.46,0.27),
    smoothstep(0.55,0.76,land)),coast);
  earth=mix(earth,vec3(0.80,0.90,0.95),smoothstep(0.78,0.96,abs(n.y)));
  if(uVoyageEarthReady>0.5){
    // The unflipped upload keeps the image's north/top row at v=0. Longitude
    // wraps in the shader so the user's non-power-of-two map needs no repeat.
    vec2 mapUv=vec2(fract(atan(n.x,n.z)/6.28318530718+0.5),
      0.5-asin(clamp(n.y,-1.0,1.0))/3.14159265359);
    earth=texture2D(uVoyageEarth,mapUv).rgb;
    coast=1.0-smoothstep(0.02,0.12,earth.b-max(earth.r,earth.g)*0.94);
  }
  float weather=voyageFbm(n*4.2+vec3(0.0,0.0,time*0.004));
  float cloud=smoothstep(0.52,0.74,voyageFbm(n*7.0+vec3(weather*2.2,0.0,time*0.006)));
  gloss=(1.0-coast)*(1.0-cloud)*0.9;
  // Settlement light gathers on land and is hidden by weather.
  float towns=smoothstep(0.62,0.86,voyageNoise(n*46.0))*smoothstep(0.40,0.62,voyageNoise(n*9.0+3.0));
  glow=vec3(1.0,0.72,0.38)*towns*coast*(1.0-cloud)*0.85;
  return mix(earth,vec3(0.90,0.94,0.98),cloud*0.90);
}
// A small airless body. Mare is the share of dark lava plains.
vec4 voyageMoon(vec3 ro,vec3 rd,vec3 center,float radius,vec3 tint,vec3 sun,float nearest,vec3 color,float mare){
  float t=voyageSphere(ro,rd,center,radius);
  if(t<=0.0||(nearest>0.0&&t>nearest))return vec4(color,nearest);
  vec3 n=normalize(ro+rd*t-center);
  float rock=0.66+0.34*voyageFbm(n*9.0+center);
  rock*=mix(1.0,0.52,smoothstep(0.50,0.62,voyageFbm2(n*2.4+center*3.0))*mare);
  rock*=mix(1.0,voyageCraters(n,sun,7.5),0.7);
  float day=smoothstep(-0.06,0.16,dot(n,sun));
  float light=0.018+1.10*max(0.0,dot(n,sun))*day;
  return vec4(tint*rock*light,t);
}
// A stellar nursery seen from inside its cavity: a far wall of ionised gas,
// a young cluster lighting it, and cold dark pillars standing in front.
float voyagePillars(vec2 p){
  float erosion=(voyageFbm(vec3(p*5.5,3.0))-0.49)*0.070+(voyageNoise(vec3(p*24.0,1.0))-0.5)*0.016;
  float body=0.0;
  for(int i=0;i<3;i++){
    float id=float(i);
    float base=-0.140+id*0.135+0.02*sin(id*4.1);
    float top=mix(0.170,-0.020,fract(id*0.618+0.25));
    float drop=max(0.0,top-p.y);
    float lean=(p.y-top)*(0.10-0.09*id)+0.016*sin(p.y*11.0+id*2.0);
    // A rounded head that broadens into a trunk.
    float width=0.004+0.026*pow(clamp(drop/0.07,0.0,1.0),0.5)+drop*0.040;
    float inside=width-abs(p.x-base-lean)+erosion;
    body=max(body,smoothstep(0.0,0.012,inside)*smoothstep(0.0,0.02,top-p.y+erosion));
  }
  return body;
}
vec4 voyageNursery(vec2 uv,float progress,float time){
  vec2 vanish=vec2(0.02,0.17);
  // The far wall dilates slowly; the near pillars arrive faster. That ratio
  // is the only depth cue a cloud needs.
  vec2 far=(uv-vanish)/(1.0+progress*0.25)+vanish;
  vec2 near=(uv-vanish)/(1.0+progress*0.60)+vanish+vec2(0.0,0.05-progress*0.05);
  vec3 q=vec3(far*2.2+vec2(1.7,4.2),3.1+time*0.006);
  q.xy+=vec2(-uv.y,uv.x)*uVoyagePower.x*0.22*uVoyageCue.z;
  float fold=voyageFbm(q);
  float wisp=voyageFbm(vec3(far*4.3+fold*1.5,7.7-time*0.004));
  float fine=voyageFbm2(vec3(far*11.0+wisp*1.2,2.0));
  vec2 cluster=vanish+vec2(0.035,0.135);
  float reach=length(far-cluster);
  vec3 gas=mix(vec3(0.020,0.12,0.27),vec3(0.07,0.60,0.66),smoothstep(0.28,0.70,fold));
  gas=mix(gas,vec3(0.70,0.20,0.58),smoothstep(0.46,0.76,wisp)*0.78);
  float front=pow(max(0.0,fold*wisp*2.7-0.40),1.7);
  gas+=vec3(1.0,0.74,0.42)*front*1.0;
  // Filaments: the folded skin of the cavity catches the cluster's light.
  float filament=pow(1.0-abs(wisp*2.0-1.0),7.0)*smoothstep(0.30,0.62,fold);
  gas+=mix(vec3(0.30,0.92,0.90),vec3(1.0,0.84,0.62),exp(-reach*5.0))*filament*0.55;
  float density=smoothstep(0.30,0.74,fold*0.62+wisp*0.48);
  vec3 color=gas*density*(0.66+0.50*fine)*(0.80+0.45*exp(-reach*3.2));
  float cover=density*0.88;
  // The cluster: one soft cavity of blue-white light and its brightest members.
  float cavity=exp(-reach*7.0);
  color+=vec3(0.52,0.80,1.0)*cavity*0.32;
  cover=max(cover,cavity*0.6);
  for(int i=0;i<6;i++){
    float id=float(i);
    vec2 star=cluster+vec2(sin(id*2.4+0.6),cos(id*1.7+1.1))*(0.030+0.026*id);
    float light=voyageGlint(far-star,0.0100-id*0.0011);
    color+=mix(vec3(0.72,0.86,1.0),vec3(1.0,0.90,0.78),fract(id*0.37))*light*0.80;
    cover=max(cover,clamp(light,0.0,1.0)*0.9);
  }
  color+=voyageStars(far*0.9+3.0,96.0,0.55)*(1.0-density*0.8);
  // Pillars are silhouettes with a lit skin: the difference between the body
  // here and a step toward the cluster is the ionisation front.
  float body=voyagePillars(near);
  if(body>0.001){
    vec2 toward=normalize(cluster-near+vec2(0.0001));
    float lit=clamp(body-voyagePillars(near+toward*0.011),0.0,1.0);
    float dust=voyageFbm(vec3(near*9.0,5.0));
    vec3 pillar=mix(vec3(0.010,0.020,0.042),vec3(0.085,0.12,0.16),dust*dust*1.6);
    pillar+=mix(vec3(0.16,0.74,0.78),vec3(1.0,0.80,0.52),lit)*lit*1.7;
    pillar+=vec3(0.04,0.22,0.27)*(1.0-body)*2.0;
    color=mix(color,pillar,body);cover=max(cover,body*0.97);
  }
  return vec4(color,clamp(cover,0.0,0.97));
}
// The galactic centre: a black hole, its tilted disc, and the light of the
// disc's far side bent over and under the shadow.
vec4 voyageGalaxy(vec2 uv,float progress,float time){
  vec2 center=vec2(0.075-progress*0.15,0.245+progress*0.02);
  float shadow=0.050+0.050*sin(progress*3.14159);
  vec2 p=voyageTurn(0.21)*(uv-center);
  float s=length(p)/shadow;
  // The crowded inner galaxy: clouds of old gold starlight, young blue
  // associations further out, and dust lanes cutting across both. Starlight
  // near the hole is displaced outward, as its gravity would have it.
  vec2 sky=(uv-center)*(1.0+0.35/max(s*s,0.6))+center;
  float bulge=exp(-length(uv-center)*2.0);
  float lane=voyageFbm(vec3(sky*2.4+vec2(progress*0.4,0.0),4.0));
  float cloud=voyageFbm(vec3(sky*5.0+lane*1.6,9.0+time*0.004));
  float dust=smoothstep(0.44,0.68,voyageFbm(vec3(sky*vec2(1.5,4.0)+vec2(0.0,lane*1.2),1.0)));
  float starlight=smoothstep(0.34,0.76,lane*0.6+cloud*0.5)*(0.22+bulge*1.15);
  vec3 field=vec3(0.010,0.009,0.020);
  field+=mix(vec3(0.42,0.21,0.09),vec3(0.96,0.80,0.55),cloud)*starlight*0.80;
  field+=vec3(0.18,0.25,0.62)*smoothstep(0.58,0.86,cloud)*(1.0-bulge)*0.42;
  field*=1.0-dust*0.80;
  float crowd=(0.50+bulge*1.7)*(1.0-dust*0.65);
  field+=(voyageStars(sky+1.3,150.0,0.85)+voyageStars(sky*1.3+0.27,74.0,0.70)
    +voyageStars(sky*0.7+5.1,38.0,0.60)+voyageStars(sky*2.1+2.9,210.0,0.55))*crowd;
  // Disc coordinates: the plane is seen almost edge on.
  vec2 d=vec2(p.x,p.y/0.17);float rho=length(d)/shadow,phi=atan(d.y,d.x);
  float spin=phi+rho*1.35-time*0.07;
  float grain=voyageFbm(vec3(cos(spin)*rho*1.5,sin(spin)*rho*1.5,rho*2.6));
  float lanes=0.72+0.28*sin(rho*31.0+grain*7.0);
  float band=smoothstep(1.40,1.90,rho)*(1.0-smoothstep(3.4,6.4,rho));
  // The approaching side is brighter and bluer. That asymmetry is the motion.
  float beam=1.0-0.50*cos(phi);beam=beam*beam*0.60;
  float heat=exp(-(rho-1.6)*0.62);
  float disc=band*lanes*(0.55+0.7*grain)*beam;
  bool behind=d.y>0.0;
  if(behind)disc*=smoothstep(0.98,1.10,s);
  vec3 hot=mix(vec3(0.74,0.20,0.06),vec3(1.0,0.72,0.34),heat);
  hot=mix(hot,vec3(1.0,0.95,0.90),heat*heat*0.75);
  hot=mix(hot,vec3(0.78,0.88,1.0),clamp(-cos(phi),0.0,1.0)*heat*0.45);
  // Lensed images hug the shadow: a broad arc over the top, a finer one
  // beneath, and the photon ring exactly at the edge.
  float lift=p.y/max(length(p),0.0001);
  float side=1.0-0.55*p.x/max(length(p),0.0001);
  float arch=exp(-pow((s-1.40)/0.27,2.0))*(0.50+0.50*smoothstep(-0.35,0.55,lift));
  float under=exp(-pow((s-1.17)/0.085,2.0))*smoothstep(0.30,-0.60,lift)*0.75;
  float photon=exp(-pow((s-1.035)/0.030,2.0));
  float lens=(arch*(0.62+0.38*lanes)+under)*side*0.82+photon*0.70;
  float edge=smoothstep(0.97,1.03,s);
  vec3 color=field*edge*(1.0-clamp(arch+under,0.0,1.0)*0.6);
  color+=mix(vec3(1.0,0.66,0.30),vec3(1.0,0.93,0.82),clamp(lens,0.0,1.0))*lens*edge;
  if(!behind)color*=1.0-clamp(disc*1.4,0.0,1.0)*0.85;
  color+=hot*disc*1.90;
  // Faint polar jets leave along the spin axis.
  float jet=exp(-abs(p.x)/(0.006+abs(p.y)*0.085))*exp(-abs(p.y)*4.6)*smoothstep(shadow*1.2,shadow*2.4,abs(p.y));
  color+=vec3(0.42,0.56,1.0)*jet*0.22;
  return vec4(color,0.90);
}
vec4 paintVoyage(vec2 pixel,vec2 size,vec3 voyage){
  float progress=clamp(voyage.x,0.0,1.0),chapter=floor(voyage.y+0.5),time=voyage.z;
  vec2 uv=(pixel-vec2(size.x*0.5,size.y*0.52))/size.y;uv.y=-uv.y;
  if(chapter==1.0)return voyageNursery(uv,progress,time);
  if(chapter==4.0)return voyageGalaxy(uv,progress,time);
  float side=chapter==0.0?-1.65:(chapter==2.0?1.32:-1.46);
  // Most of the chapter belongs to the encounter. The later bend passes the
  // ring plane, then a closer moon takes over the departure rather than void.
  float route=pow(progress,1.18);
  float height=-2.35+1.51*smoothstep(0.0,0.60,progress);
  if(chapter==6.0){side=-1.30;height=-0.70;}
  if(chapter==7.0){side=1.42;height=-1.05;}
  if(chapter==8.0){side=0.30+progress*0.55;height=-1.42;}
  if(chapter==9.0){side=-1.88;height=-0.36-progress*0.46;}
  if(chapter==10.0){side=1.57;height=-0.48-progress*0.80;}
  vec3 ro=vec3(side+sin(progress*3.14159)*0.27,height,10.6-route*14.2);
  vec3 forward=normalize(vec3(-side*0.040,0.025,-1.0));
  vec3 right=normalize(cross(forward,vec3(0,1,0))),up=cross(right,forward);
  vec3 rd=normalize(forward+right*uv.x*1.38+up*uv.y*1.38);
  // Space between the bodies is transparent: the original living nebula,
  // orbit-earned palettes, musical movement and powers remain visible.
  vec3 color=vec3(0.0);float coverage=0.0;
  // The sun stands on the camera's side of each world, so the lit limb faces
  // the playfield. Its third component is the phase: positive is behind the
  // camera (a full disc), negative is beyond the planet (a crescent).
  float toward=sign(side);
  vec3 sun=vec3(toward*0.72,0.26,0.62);
  vec3 air=vec3(0.27,0.11,0.54);float haze=0.0,radius=1.23;
  if(chapter==6.0){sun=vec3(toward*0.42,0.24,0.90);air=vec3(0.50,0.42,0.34);haze=0.05;radius=1.20;}
  if(chapter==7.0){sun=vec3(toward*0.58,0.22,0.80);air=vec3(0.96,0.72,0.34);haze=1.25;radius=1.21;}
  if(chapter==2.0){sun=vec3(toward*0.74,0.26,0.58);air=vec3(0.22,0.52,1.0);haze=1.0;radius=1.22;}
  if(chapter==8.0){sun=vec3(0.80,0.30,0.46);air=vec3(0.86,0.52,0.30);haze=0.42;radius=1.10;}
  if(chapter==9.0){sun=vec3(toward*0.84,0.16,0.48);air=vec3(0.80,0.62,0.42);haze=0.55;radius=1.52;}
  if(chapter==0.0){sun=vec3(toward*0.72,0.50,0.48);air=vec3(0.86,0.74,0.50);haze=0.55;radius=1.31;}
  if(chapter==10.0){sun=vec3(toward*0.94,0.12,-0.12);air=vec3(0.42,0.90,0.92);haze=0.9;radius=1.26;}
  if(chapter==3.0){sun=vec3(toward*0.22,0.30,-0.86);air=vec3(0.20,0.46,1.0);haze=1.15;radius=1.28;}
  if(chapter==5.0){sun=vec3(toward*0.70,0.30,0.60);air=vec3(0.16,0.82,0.86);haze=1.0;}
  if(chapter==11.0){sun=vec3(toward*0.78,0.28,0.42);air=vec3(0.52,0.44,1.0);haze=0.6;radius=1.26;}
  if(chapter==12.0){sun=vec3(toward*0.80,0.20,0.10);air=vec3(1.0,0.50,0.16);haze=0.85;radius=1.26;}
  sun=normalize(sun);
  bool tilted=chapter>9.5;
  vec3 ringNormal=tilted?normalize(vec3(0.84,0.17,0.53)):normalize(vec3(0.20,0.72,0.66));
  float ringStyle=chapter==10.0?1.0:(chapter>10.5?-1.0:0.0);
  bool rings=chapter==0.0||chapter==5.0||tilted;
  float ringGain=chapter==0.0?1.0:(chapter==5.0?0.80:(chapter==10.0?0.70:0.62));
  float sphere=voyageSphere(ro,rd,vec3(0),radius);
  float ringDen=dot(rd,ringNormal);
  float ringT=abs(ringDen)>0.0001?-dot(ro,ringNormal)/ringDen:-1.0;
  vec3 ringPoint=ro+rd*ringT;float ringRadius=length(ringPoint);
  float ringAlpha=rings&&ringT>0.0?voyageRingDensity(ringRadius,ringStyle)*ringGain:0.0;
  if(sphere>0.0){
    vec3 p=ro+rd*sphere,n=normalize(p);
    float gloss;vec3 glow,tilt;
    vec3 albedo=voyageSurfaceResponse(voyageSurface(n,chapter,time,sun,gloss,glow,tilt),n);
    vec3 shade=normalize(n+tilt);
    float facing=dot(n,sun);
    float day=smoothstep(-0.10,0.20,facing);
    float diffuse=max(0.0,dot(shade,sun)*0.94+0.06)*day;
    if(rings){
      float shadowT=-dot(p,ringNormal)/dot(sun,ringNormal);
      float shadowR=length(p+sun*shadowT);
      if(shadowT>0.0)diffuse*=1.0-voyageRingDensity(shadowR,ringStyle)*ringGain*0.72;
    }
    float rim=1.0-max(0.0,dot(n,-rd));
    // Thick air softens the centre of the disc as well as its limb.
    color=albedo*(0.030+diffuse*1.12)*mix(1.0,1.0-rim*rim*0.42,min(1.0,haze));
    vec3 halfway=normalize(sun-rd);
    color+=vec3(1.0,0.96,0.88)*pow(max(0.0,dot(shade,halfway)),64.0)*gloss*day*1.35;
    color+=glow*(0.30+0.70*(1.0-day));
    // Scattering: brightest on the day limb, reaching a little past the
    // terminator, and warming to a sunset where the light is longest.
    // Seen against the light, the whole limb glows: air scatters forward.
    float against=pow(max(0.0,dot(rd,sun)),4.0);
    float scatter=pow(rim,3.0)*(0.10+1.05*smoothstep(-0.28,0.55,facing))+pow(rim,2.2)*against*1.25;
    float dusk=exp(-pow(facing*4.6,2.0));
    color+=mix(air,vec3(1.0,0.56,0.28),dusk*0.42)*scatter*haze*0.92;
    color+=air*0.016*haze;
    coverage=1.0;
  }else{
    vec3 closest=ro+rd*max(0.0,dot(-ro,rd));
    float altitude=(length(closest)-radius)/radius;
    if(dot(-ro,rd)>0.0&&haze>0.0){
      float lit=smoothstep(-0.40,0.50,dot(normalize(closest),sun));
      float against=pow(max(0.0,dot(rd,sun)),4.0);
      lit=min(1.0,lit+against*1.3);
      float shell=exp(-max(0.0,altitude)/0.030)*(0.30+0.70*lit)+exp(-max(0.0,altitude)/0.16)*0.16*lit;
      coverage=clamp(shell*haze*0.82,0.0,0.9);
      color=mix(air,vec3(1.0),0.22*lit)*1.25;
    }
  }
  float nearest=sphere;
  vec3 moonCenter=chapter==0.0?vec3(-1.20,-0.22,-6.25):vec3(1.60,-0.34,-6.40);
  vec3 moonTint=chapter==0.0?vec3(0.88,0.65,0.37):vec3(0.79,0.82,0.86);
  if(chapter==5.0)moonTint=vec3(0.62,0.86,0.84);
  if(chapter==11.0)moonTint=vec3(0.70,0.66,0.98);
  if(chapter==12.0)moonTint=vec3(0.62,0.36,0.26);
  // Resolve opaque surfaces with their actual hit distances. A ring's alpha
  // must never act as an opaque depth test against a moon seen through it.
  vec4 body=vec4(color,nearest);
  bool hasMoon=chapter==0.0||chapter==2.0||chapter==3.0||chapter==5.0||chapter>7.5;
  if(hasMoon){
    body=voyageMoon(ro,rd,moonCenter,chapter==0.0?0.38:0.33,moonTint,sun,nearest,color,chapter==2.0?1.0:0.35);
    color=body.rgb;nearest=body.a;
  }
  if(chapter==9.0){
    // Two of the Galilean moons keep station outside the giant.
    body=voyageMoon(ro,rd,vec3(-2.75,0.30,1.6),0.085,vec3(0.90,0.80,0.52),sun,nearest,color,0.2);
    color=body.rgb;nearest=body.a;
    body=voyageMoon(ro,rd,vec3(2.60,-0.42,-2.4),0.11,vec3(0.72,0.66,0.60),sun,nearest,color,0.5);
    color=body.rgb;nearest=body.a;
  }
  if(chapter==11.0){
    // The shattered moon: its fragments still share one slow orbit.
    for(int i=0;i<6;i++){
      float id=float(i),angle=id*1.047+0.4;
      vec3 shard=moonCenter+vec3(cos(angle)*(0.52+fract(id*0.618)*0.34),sin(angle*1.7)*0.30,
        sin(angle)*(0.50+fract(id*0.382)*0.30));
      body=voyageMoon(ro,rd,shard,0.055+fract(id*0.531)*0.085,vec3(0.58,0.72,0.98),sun,nearest,color,0.0);
      color=body.rgb;nearest=body.a;
    }
  }
  if(chapter==0.0){
    body=voyageMoon(ro,rd,vec3(3.75,-0.20,-1.4),0.16,vec3(0.57,0.63,0.66),sun,nearest,color,0.3);
    color=body.rgb;nearest=body.a;
    // A handful of real world-space ring fragments. Their small unlit slate
    // surfaces provide close parallax without resembling gold game pickups.
    for(int i=0;i<7;i++){
      float id=float(i),angle=id*0.897+0.48,r=2.10+fract(id*0.713)*0.80;
      vec3 rock=vec3(cos(angle)*r,0.0,sin(angle)*r);
      rock.y=-(rock.x*ringNormal.x+rock.z*ringNormal.z)/ringNormal.y;
      body=voyageMoon(ro,rd,rock,0.019+fract(id*0.381)*0.024,
        vec3(0.34,0.36,0.39),sun,nearest,color,0.0);
      color=body.rgb;nearest=body.a;
    }
  }
  if(nearest>0.0)coverage=1.0;
  if(ringAlpha>0.001&&(nearest<0.0||ringT<nearest)){
    // The planet's shadow falls across its rings with a soft edge.
    float along=dot(ringPoint,sun);
    float offAxis=sqrt(max(0.0,dot(ringPoint,ringPoint)-along*along));
    float shadow=along<0.0?mix(0.07,1.0,smoothstep(radius*0.95,radius*1.05,offAxis)):1.0;
    vec3 ringColor=mix(vec3(0.60,0.45,0.28),vec3(0.98,0.88,0.66),smoothstep(1.7,3.1,ringRadius));
    if(chapter==5.0)ringColor=mix(vec3(0.20,0.36,0.52),vec3(0.62,0.92,0.90),smoothstep(1.7,3.0,ringRadius));
    if(chapter==10.0)ringColor=vec3(0.34,0.46,0.50);
    if(chapter==11.0)ringColor=mix(vec3(0.46,0.40,0.92),vec3(0.50,0.92,0.98),0.5+0.5*sin(ringRadius*9.0));
    if(chapter==12.0)ringColor=mix(vec3(0.30,0.13,0.07),vec3(0.86,0.42,0.14),smoothstep(1.7,3.1,ringRadius));
    float sweep=voyageFront(ringRadius,uVoyagePower.z,1.60,1.65,0.26);
    float ripple=voyageFront(ringRadius,uVoyagePower.y,1.60,1.65,0.12);
    ringColor=mix(ringColor,vec3(0.32,0.82,0.94),ripple*0.37);
    ringColor=mix(ringColor,vec3(1.0,0.76,0.34),sweep*0.70);
    float grain=0.90+0.10*voyageNoise(ringPoint*90.0);
    // Seen from the unlit face, thin material glows and dense material is dark.
    float sunSide=dot(sun,ringNormal),viewSide=dot(-rd,ringNormal);
    float through=sunSide*viewSide<0.0?1.0:0.0;
    float density=clamp(ringAlpha,0.0,1.0);
    float lit=mix(0.60+0.52*abs(sunSide),(1.0-density)*1.5+0.10,through);
    lit+=pow(max(0.0,dot(rd,sun)),10.0)*0.9;
    float alpha=density*0.98;
    float composed=alpha+coverage*(1.0-alpha);
    color=(color*coverage*(1.0-alpha)+ringColor*shadow*grain*lit*alpha)/max(composed,0.0001);
    coverage=composed;
  }
  if(chapter==3.0||chapter==10.0){
    // Out here the Sun is the brightest star, and nothing more. It hides
    // behind any body or ring the ray has already met.
    vec3 local=vec3(dot(sun,right),dot(sun,up),dot(sun,forward));
    if(local.z>0.05){
      vec2 at=local.xy/(local.z*1.38);
      float light=voyageGlint(uv-at,chapter==3.0?0.011:0.014)*(1.0-coverage);
      color=mix(color,vec3(1.0,0.96,0.86),clamp(light,0.0,1.0));
      coverage=max(coverage,clamp(light,0.0,1.0)*0.95);
    }
  }
  return vec4(color,coverage);
}
`;
