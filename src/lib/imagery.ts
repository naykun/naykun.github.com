// Coordinates in a 700 × 465 field. Related gestures share the same t so
// that a crest can lift into a wing without dissolving into random noise.
export const count = 15840;
export const scenes = ['peng','wind','sea','kun'] as const;
export type Shape = typeof scenes[number] | 'research' | 'notes';
type XY = [number, number];
type Curve = [XY,XY,XY,XY];
const {sin,cos,PI} = Math;

function bezier([a,b,c,d]: Curve,t:number):XY {
  const u=1-t;
  const coord=(k:number)=>u*u*u*a[k]+3*t*u*u*b[k]+3*t*t*u*c[k]+t*t*t*d[k];
  return [coord(0),coord(1)];
}

// Match along the diagonal shared by all four gestures, then across it
// within short strips. Keep the fine thread, mist and body separate.
export function matchCurrents(from:Float32Array,to:Float32Array){
  function order(points:Float32Array){
    const ids=new Uint16Array(count);
    const along=new Float32Array(count), across=new Float32Array(count);
    for(let i=0;i<count;i++){
      ids[i]=i;
      const x=points[2*i], y=points[2*i+1];
      const layer=i%10===0 ? 0 : i%10<5 ? 1 : 2;
      along[i]=x-.44*y+layer*2000;
      across[i]=y+.44*x;
    }
    ids.sort((a,b)=>along[a]-along[b]);
    // Split the three layers separately to keep their edge grains apart.
    for(const [start,end] of [[0,count/10],[count/10,count/2],[count/2,count]]){
      for(let i=start;i<end;i+=256){
        ids.subarray(i,Math.min(i+256,end)).sort((a,b)=>across[a]-across[b]);
      }
    }
    return ids;
  }
  const a=order(from), b=order(to);
  const path=new Uint16Array(count);
  for(let i=0;i<count;i++) path[a[i]]=b[i];
  return path;
}

export function makeField() {
  let seed=7391;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const noise=()=>rand()+rand()+rand()-1.5;
  const field=()=>new Float32Array(count*2);
  const poses: Record<Shape,Float32Array>={
    peng:field(),wind:field(),sea:field(),kun:field(),research:field(),notes:field()
  };
  const phase=field(), scatter=field(), size=new Float32Array(count);
  const coords=field(), dust=field(), visibility=new Float32Array(count);
  const tones=new Uint8Array(count);
  for(let i=0;i<count;i++){
    const j=i*2;
    const t=rand(), l=rand(), v=l-.5;
    const veil=i%10<5;
    const cloud=rand()<.19;
    const spread=cloud?48:11;
    const nx=noise()*spread, ny=noise()*spread;
    const drift=noise()*22;
    const place=(key:Shape,[x,y]:XY,scale=1)=>{
      poses[key][j]=x+nx*scale;
      poses[key][j+1]=y+ny*scale;
    };
    const angle=rand()*2*PI, radius=12+rand()**1.7*105;
    scatter[j]=cos(angle)*radius;
    scatter[j+1]=sin(angle)*radius;
    phase[j]=rand()*PI*2;
    phase[j+1]=rand();
    size[i]=(.76+rand()*1.47)*(veil ? .83 : 1);
    tones[i]=veil?(rand()<.53?0:1):rand()<.26?2:rand()<.46?3:4;

    // A shared tide holds the composition together under every apparition.
    if(i%10===0){
      // One narrow slipstream survives every change of form.
      const x=58+590*t, y=361-225*t+v*15;
      place('peng',[x,y+63*sin(PI*t*1.6)-14],.46);
      place('kun',[x,285-39*t+31*sin(PI*t*2.6+.2)+v*14],.5);
      tones[i]=2;
    } else if(veil){
      const x=30+640*t;
      const wave=i%2 ? 59*cos(t*6.8+l*1.7) : 55*sin(6*t+l*1.3);
      const y=332-71*t+wave+57*v+drift;
      place('peng',[x,y]);
      place('wind',[x,y-50*sin(PI*t)+24*cos(t*8)]);
      place('kun',[x,y+22*sin(PI*t)]);
    } else {
      const left=i%10<7;
      const feather=Math.floor(l*8)/8;
      const edge=feather+.07*rand();
      // A lifted fan breaks gradually into the upper air.
      const wing: Curve=left
        ? [[366+drift,250+v*44],[295,203+v*95],[212,196+v*54],[101+135*edge,100+118*edge]]
        : [[359+v*39,253+drift],[385+v*96,188],[459-100*edge,100+edge*70],[572-188*edge,38+edge*edge*112]];
      // Let the wake pass through the shoulders. More of the trailing
      // wing dissolves into the tide, leaving only a hint of the ascent.
      if(i%31<(left ? 18 : 12)){
        const x=46+603*t;
        const y=335-178*t+62*sin(5.6*t+v*1.7)+v*64+drift;
        place('peng',[x,y],1.46);
      }else{
        const [x,y]=bezier(wing,t);
        place('peng',[x+drift*(1-t),y+v*49+drift*.62],1.58);
      }

      // 鲲影 — broken reflections and an open arc beneath the surface.
      // The wake runs past both ends instead of closing around the body.
      if(i%19<7){
        const back: Curve=[[125,274+drift],[323,295+v*74],[393,48+v*74],[618,165+v*112]];
        const [x,y]=bezier(back,t);
        place('kun',[x+drift,y+v*25],1.38);
      }else{
        const x=45+602*t;
        const depth=left ? -31 : 38;
        const y=277-43*t+depth+36*sin(t*6.9+v*.92)+v*46+drift*.55;
        place('kun',[x,y],1.4);
      }
    }

    // Reuse the same path coordinate and dust across all three pages.
    coords[j]=t; coords[j+1]=v;
    const spreadMark=veil ? 1.22 : .36;
    dust[j]=nx*spreadMark; dust[j+1]=ny*spreadMark;
  }

  // 扶摇 — grains climb an open spiral. Ease the travel to zero at
  // both ends so that the same grains can lift out of the wing and fall
  // into the sea without wrapping around the curve.
  function updraft(seconds:number,gust=0){
    const out=poses.wind;
    const advance=.14*Math.tanh(seconds*.16);
    const lean=sin(seconds*.31);
    const crest=.54+.32*Math.tanh(seconds*.19);
    let lightX=0, lightY=0, mass=0;
    for(let i=0;i<count;i++){
      const lane=i%10;
      if(lane>0&&lane<5) continue;
      const j=i*2, t=coords[j], v=coords[j+1], fine=lane===0;
      const u=t+advance*4*t*(1-t);
      const spread=fine ? .12 : 1;
      const turn=PI*(.12+2.72*u)+.12*lean+spread*v*.32;
      const r=178-38*u+18*gust+spread*(77*v+12*lean);
      const x=235+233*u-r*cos(turn);
      const y=395-318*u-3*sin(turn)-.14*(x-350)+spread*v*(46+16*cos(turn));
      const width=fine ? .4 : 1.9;
      out[j]=x+dust[j]*width;
      out[j+1]=y+dust[j+1]*width;
      // Follow the narrow current as it rises through the broader haze.
      if(fine){
        const weight=1/(1+((u-crest)/.087)**2);
        lightX+=x*weight; lightY+=y*weight; mass+=weight;
      }
    }
    return {x:lightX/mass,y:lightY/mass};
  }

  // 北冥 — overlapping currents reveal the swell through their density.
  // Keep both ends open. No single strand traces the whole surface.
  function tide(seconds:number,gust:number){
    const out=poses.sea;
    const passage=Math.tanh(.21*seconds);
    const centre=.53+.21*passage+.035*gust;
    const rise=86+49*(1-passage*passage)+12*gust;
    let lightX=0, lightY=0, mass=0;
    for(let i=0;i<count;i++){
      const j=i*2, lane=i%10, t=coords[j], v=coords[j+1];
      const thread=lane===0, mist=lane>0&&lane<5;
      const depth=thread ? .48+.05*v : mist ? .9+.58*v : (lane-5+.61*v)*.17;
      const u=t+.18*passage*t*(1-t);
      const offset=(u-centre+.19*(depth-.3))/.245;
      const pulse=Math.exp(-offset*offset);
      const swell=7.9*u-.45*seconds+depth*5.6;
      const ripple=14*u-.74*seconds-depth*4.6;
      const spread=thread ? .37 : mist ? 1.53 : 2.15;
      const x=26+648*u-26*sin(swell)+pulse*(34-84*depth);
      const y=thread
        ? 334-126*u-63*pulse+36*sin(8*u-.34*seconds)+v*10
        : 288-85*u+86*depth-rise*pulse*(1-.81*depth)-37*cos(swell)+21*sin(ripple)+v*32;
      out[j]=x+spread*dust[j];
      out[j+1]=y+spread*dust[j+1];
      const glint=.5+.5*cos(17*u-.85*seconds+5*depth);
      visibility[i]=thread ? .52+1.12*glint : mist ? .48+.32*glint : .6+.52*glint+.13*pulse;
      if(!mist){
        const weight=pulse*glint*(1-depth);
        lightX+=weight*x; lightY+=weight*y; mass+=weight;
      }
    }
    return {x:lightX/mass,y:lightY/mass};
  }

  // Each orbit precesses slowly. The front arc is clearer than the far
  // side, with a fine thread of grains at the centre of each broad band.
  function orbit(time:number,px:number,py:number){
    const tilt=-.24+.14*sin(.24*time)+px*.013;
    const ct=cos(tilt), st=sin(tilt);
    const incline=95+14*sin(.28*time)+py*2;
    const out=poses.research;
    for(let i=0;i<count;i++){
      const j=i*2, lane=i%3;
      const angle=coords[j]*2*PI+time*(.23+lane*.045);
      const thread=coords[j+1];
      const turn=time*.27+lane*2*PI/3+thread*.36;
      const ca=cos(angle), sa=sin(angle), ctPlane=cos(turn), stPlane=sin(turn);
      const u=(216+28*stPlane)*ca+36*ctPlane*sa;
      const v=(incline+57*stPlane)*sa+78*ctPlane*ca+14*sin(2*angle+turn);
      const tight=i%5===0;
      const width=tight ? .22 : 1;
      out[j]=350+ct*u-st*v+dust[j]*width;
      out[j+1]=232+st*u+ct*v+dust[j+1]*width;
      visibility[i]=(.76+.26*sa+.13*cos(angle*2-time*.56))*(tight ? 1.4 : .88);
    }
  }

  // A trace in the same current as the home scenes. The narrow thread
  // slips through the wider drift, losing definition as it goes.
  function traces(time:number,px:number,py:number){
    const out=poses.notes;
    const rise=sin(.23*time), sway=cos(.17*time);
    const glint=.56+.19*sin(.31*time);
    let mass=0, lightX=0, lightY=0;
    for(let i=0;i<count;i++){
      const j=i*2, v=coords[j+1], lane=i%10;
      const thread=lane===0, mist=lane>0&&lane<5;
      const t=(coords[j]+time*(.012+.006*v+(thread ? .009 : 0)))%1;
      const fade=sin(PI*t);
      const wave=6.3*t-.42+.65*rise;
      const swell=sin(wave+v*.72);
      const eddy=sin(9*t-.36*time+v);
      // Stagger the ends of the filaments so they dissolve into open space.
      const tail=(1-fade)*(1-fade);
      let x=26+648*t+32*fade*cos(wave+.24*time)+tail*(126*v+33*sin(phase[j]));
      let y=322-184*t+51*swell+16*eddy;
      if(thread){
        y=344-236*t+49*sin(7.7*t+.6*sway)+v*13;
      }else if(mist){
        y=312-94*t+65*cos(5.6*t+v*2.1+.5*sway)+92*v+20*eddy;
      }else{
        // Let a diffuse undertow run below the crest without closing the loop.
        const undertow=lane<7 ? fade*(.74+.21*sway+.34*v) : 0;
        x+=undertow*28*sin(wave);
        y+=undertow*(54+58*sin(wave-2.9))+v*(56+36*eddy);
      }
      const width=(thread ? .48 : mist ? 1.85 : 1.25)+.78*tail;
      x+=dust[j]*width+px*fade*v;
      y+=dust[j+1]*width+py*fade*(swell+v);
      out[j]=x; out[j+1]=y;
      const density=fade*(thread ? 1.19 : mist ? .58 : .94+.22*eddy);
      visibility[i]=density;
      // Follow a travelling patch of grains, even as the current bends.
      if(!mist){
        const weight=density/(1+((t-glint)/.13)**2);
        lightX+=x*weight; lightY+=y*weight; mass+=weight;
      }
    }
    return {x:lightX/mass,y:lightY/mass};
  }
  return {poses,phase,scatter,size,tones,visibility,updraft,tide,orbit,traces};
}
