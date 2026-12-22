import { count, makeField, matchCurrents, scenes, type Shape } from './imagery';

const {sin, cos, PI, min, max} = Math;
const clamp=(t:number)=>max(0,min(1,t));
const smooth=(t:number)=>clamp(t)**2*(3-2*clamp(t));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const journey=2850;
const chapter=17;
const hold=.25;
const seaPeak=3.8;
const windPeak=2.45;
const dwell=(scene:Shape)=>scene==='sea' ? .46 : hold;

// Sample a different stretch of smooth noise on each visit. Neighbouring
// grains share these slowly changing values, never per-frame random jitter.
function makeBreeze(){
  const seed=Math.random()*100000;
  function sample(i:number){
    const n=sin((seed+i)*12.9898)*43758.5453;
    return 2*(n-Math.floor(n))-1;
  }
  return (t:number,channel:number)=>{
    const step=Math.floor(t);
    const i=step*8+channel;
    return mix(sample(i),sample(i+8),smooth(t-step));
  };
}

// The light comes from the grains themselves. Each pose changes where the
// passing swell catches them, without drawing a separate outline or beam.
const reflections={
  peng:[427,187,153,114],
  wind:[377,211,157,114],
  sea:[396,195,176,96],
  kun:[402,212,209,98]
};

function makeBloom() {
  const image=document.createElement('canvas');
  const cell=5;
  const w=image.width=700/cell, h=image.height=465/cell;
  const ctx=image.getContext('2d')!;
  const pixels=ctx.createImageData(w,h);
  const density=new Float32Array(w*h);
  const scratch=new Float32Array(w*h);
  const halo=new Float32Array(w*h);
  const fade=new Float32Array(w*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    fade[y*w+x]=smooth(min(x,w-1-x)/18)*smooth(min(y,h-1-y)/14);
  }

  // Share a grain across cells so the glow slides continuously at low speeds.
  function add(x:number,y:number,amount:number){
    const gx=x/cell-.5, gy=y/cell-.5;
    if(gx<0||gx>=w-1||gy<0||gy>=h-1) return;
    const col=Math.floor(gx), row=Math.floor(gy), i=row*w+col;
    const u=gx-col, v=gy-row;
    density[i]+=amount*(1-u)*(1-v);
    density[i+1]+=amount*u*(1-v);
    density[i+w]+=amount*(1-u)*v;
    density[i+w+1]+=amount*u*v;
  }

  // Two separable box blurs approximate soft scattering on a 1:5 grid.
  function blur(field:Float32Array,r:number){
    const divisor=1/(2*r+1);
    for(let row=0;row<w*h;row+=w){
      let sum=0;
      for(let x=-r;x<w;x++){
        if(x+r<w) sum+=field[row+x+r];
        if(x>r) sum-=field[row+x-r-1];
        if(x>=0) scratch[row+x]=sum*divisor;
      }
    }
    for(let x=0;x<w;x++){
      let sum=0;
      for(let y=-r;y<h;y++){
        if(y+r<h) sum+=scratch[(y+r)*w+x];
        if(y>r) sum-=scratch[(y-r-1)*w+x];
        if(y>=0) field[y*w+x]=sum*divisor;
      }
    }
  }

  function render(light:boolean){
    blur(density,3);
    blur(density,3);
    halo.set(density);
    blur(halo,9);
    blur(halo,9);
    const data=pixels.data;
    for(let i=0;i<density.length;i++){
      const core=density[i]/(.85+density[i]);
      const air=halo[i]/(.34+halo[i]);
      const warmth=core/(core+air*.24+.001);
      const k=i*4;
      data[k]=mix(light?146:104,255,warmth);
      data[k+1]=mix(light?181:174,light?198:222,warmth);
      data[k+2]=mix(light?190:205,light?89:161,warmth);
      data[k+3]=fade[i]*(core*90+air*49);
    }
    ctx.putImageData(pixels,0,0);
    return image;
  }
  return {clear:()=>density.fill(0),add,render};
}

type Box={x:number;y:number;w:number};
export function startFlight(canvas:HTMLCanvasElement) {
  const context=canvas.getContext('2d',{alpha:true});
  if(!context) return;
  const ctx=context;
  const {poses,phase,scatter,size,tones,visibility,updraft,tide,orbit,traces}=makeField();
  // Pair at mid-passage, where a straight interpolation would otherwise
  // crowd the centre. Only the indices are cached, the water and air stay live.
  const routes=scenes.map((scene,index)=>{
    const next=scenes[(index+1)%scenes.length];
    const mid=chapter*(1+dwell(scene))/2;
    if(scene==='wind'||next==='wind') updraft(mid-(next==='wind'?chapter:0)-windPeak);
    if(scene==='sea'||next==='sea') tide(mid-(next==='sea'?chapter:0)-seaPeak,0);
    return matchCurrents(poses[scene],poses[next]);
  });
  const positions=Uint16Array.from({length:count},(_,i)=>i);
  let completed=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const current=new Float32Array(count*4);
  const source=new Float32Array(current.length);
  let visitors=0;
  const arrivals=new Float64Array(512).fill(-Infinity);
  const groups=Array.from({length:5},()=>[] as number[]);
  tones.forEach((tone,i)=>groups[tone].push(i));
  let anchor:HTMLElement;
  let box:Box, from:Box, fieldBox:Box;
  const bloom=makeBloom();
  const breeze=makeBreeze();
  let focus={x:0,y:0,rx:1,ry:1,power:0}, previousFocus=focus;
  let shape:Shape='peng', theme='', palette:string[];
  let start=-Infinity, last=0, clock=0, cycle=0, frame=0;
  let mx=0,my=0,px=0,py=0;
  let width=0,height=0, inView=true;
  const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;wake()});

  function measure(){
    const stage=canvas.getBoundingClientRect(), rect=anchor.getBoundingClientRect();
    width=stage.width; height=stage.height;
    const ratio=min(2,window.devicePixelRatio||1);
    const w=Math.round(width*ratio), h=Math.round(height*ratio);
    if(canvas.width!==w||canvas.height!==h) {
      canvas.width=w;canvas.height=h;
      ctx.setTransform(ratio,0,0,ratio,0,0);
    }
    box={x:rect.left-stage.left,y:rect.top-stage.top,w:rect.width};
  }
  const resize=new ResizeObserver(()=>{measure();wake()});
  function retarget() {
    const next=document.querySelector<HTMLElement>('.flight');
    if(!next || next===anchor) return;
    const previous=anchor;
    if(previous) {
      // Capture the actual rendered frame, including an interrupted journey.
      source.set(current);
      from={...fieldBox};
      previousFocus=focus;
      start=performance.now();
      resize.unobserve(previous);
    }
    anchor=next;
    shape=next.dataset.shape==='home'?'peng':next.dataset.shape as Shape;
    mx=my=px=py=0;
    resize.observe(anchor);
    measure();
    paint(performance.now());
  }
  function wake(){
    cancelAnimationFrame(frame);
    last=0;
    if(inView&&!document.hidden) frame=requestAnimationFrame(paint);
  }
  function paint(now:number){
    cancelAnimationFrame(frame);
    const still=reduced.matches;
    const dt=last?min(.1,max(0,(now-last)/1000)):0;
    last=now;
    if(!still) clock+=dt;
    if(still) start=-Infinity;
    const progress=clamp((now-start)/journey);
    const moving=progress<1;
    const home=shape==='peng';
    if(home&&!still) cycle+=dt;
    const segment=still?0:cycle/chapter;
    const step=Math.floor(segment);
    const index=step%scenes.length;
    const varying=home&&!still;
    // Carry the same grain across chapter boundaries, including Kun → Peng.
    while(completed<step){
      const path=routes[completed%scenes.length];
      completed++;
      for(let i=0;i<count;i++) positions[i]=path[positions[i]];
    }
    const route=routes[index];
    const pause=dwell(scenes[index])+(varying ? .05*breeze(step,0) : 0);
    const blend=smooth((segment%1-pause)/(1-pause));
    // A loose eddy changes its centre, direction and reach over several
    // seconds. Its strength falls away before the edges of the field.
    const cx=350+(varying ? 164*breeze(cycle/10,1) : 0);
    const cy=226+(varying ? 88*breeze(cycle/8,2) : 0);
    const curl=varying ? .38*breeze(cycle/6,3) : 0;
    const swellPhase=varying ? 1.15*breeze(cycle/7,4) : 0;
    const gust=varying ? breeze(cycle/5,5) : 0;
    const a=poses[home?scenes[index]:shape], b=poses[scenes[(index+1)%scenes.length]];
    const hasSea=home&&(a===poses.sea||b===poses.sea);
    const turning=home?4*blend*(1-blend):0;
    const ease=1-Math.exp(-dt*3.2);
    px=still?0:mix(px,mx,ease);py=still?0:mix(py,my,ease);
    const light=document.documentElement.dataset.theme==='light';
    if(theme!==(document.documentElement.dataset.theme||'dark')) {
      theme=document.documentElement.dataset.theme||'dark';
      palette=light?['#486281','#247270','#276d75','#485778','#243747']:
        ['#94b7de','#86c7c5','#96d1cf','#d3e1ed','#fff0d7'];
    }
    const travel=smooth(progress);
    fieldBox=moving?{x:mix(from.x,box.x,travel),y:mix(from.y,box.y,travel),w:mix(from.w,box.w,travel)}:box;
    ctx.clearRect(0,0,width,height);
    const here=reflections[scenes[index]], next=reflections[scenes[(index+1)%scenes.length]];
    const time=still?0:clock;
    let target;
    if(shape==='research'){
      orbit(time,px,py);
      const angle=time*.39-.72;
      target={x:350+184*cos(angle),y:232+108*sin(angle)-48*cos(angle),rx:138,ry:102,power:.83};
    }else if(shape==='notes'){
      target={...traces(time,px,py),rx:145,ry:98,power:.76};
    }else{
      // Compute both live light sources before blending. The wind hands
      // its glow directly to the water, without a third stationary focus.
      const lx=54*sin(time*.32)+(varying ? 47*breeze(cycle/6,6) : 0);
      const ly=28*cos(time*.39)+(varying ? 23*breeze(cycle/9,7) : 0);
      const lightAt=(scene:typeof scenes[number],seconds:number)=>{
        if(scene==='wind') return updraft(seconds-windPeak,gust);
        if(scene==='sea') return tide(seconds-seaPeak,gust);
        const [x,y]=reflections[scene];
        return {x:x+lx,y:y+ly};
      };
      const elapsed=(segment-step)*chapter;
      const first=lightAt(scenes[index],elapsed);
      const second=blend>0 ? lightAt(scenes[(index+1)%scenes.length],elapsed-chapter) : first;
      target={
        x:mix(first.x,second.x,blend),y:mix(first.y,second.y,blend),
        rx:mix(here[2],next[2],blend),ry:mix(here[3],next[3],blend),
        power:smooth((box.w-110)/255)*(varying ? .95+.05*gust : 1)
      };
    }
    target.x+=px;target.y+=py;
    focus=moving?{
      x:mix(previousFocus.x,target.x,travel),y:mix(previousFocus.y,target.y,travel),
      rx:mix(previousFocus.rx,target.rx,travel),ry:mix(previousFocus.ry,target.ry,travel),
      power:mix(previousFocus.power,target.power,travel)
    }:target;
    const {x:focusX,y:focusY,rx:spreadX,ry:spreadY,power:intensity}=focus;
    const worldScale=700/max(1,fieldBox.w);
    bloom.clear();

    const scale=box.w/700;
    const shift=home ? 1 : .38;
    const flex=home ? 1 : .36;
    const energy=home ? .86 : .66;
    const markSize=max(.38,min(.58,scale*1.78));
    const bend=min(1, (fieldBox.w+box.w)/690);
    const direction=moving&&from.w>box.w?1:-1;
    for(let group=0;group<groups.length;group++){
      ctx.fillStyle=palette[group];
      const opacity=[.5,.56,.58,.62,.73][group]*energy;
      for(const i of groups[group]){
        const j=i*2,k=i*4;
        const p=phase[j],f=phase[j+1];
        const startId=varying ? positions[i] : i;
        const endId=varying ? route[startId] : i;
        const startX=a[startId*2],startY=a[startId*2+1];
        let x=startX,y=startY;
        let t=0;
        if(varying){
          // A travelling front lets nearby grains peel away together.
          const across=(startX-350)*.006+(startY-232)*.004;
          const lead=.12*sin(across+index*1.6)+.09*(f-.5);
          t=blend+lead*turning;
          const dx=b[endId*2]-startX, dy=b[endId*2+1]-startY;
          const arc=t*(1-t)*(.66+.28*cos(across));
          x+=dx*t-dy*arc;
          y+=dy*t+dx*arc;
          const u=x-cx,v=y-cy;
          const spin=curl/(1+(u*u+v*v)/18225);
          x-=v*spin;
          y+=u*spin;
        }
        const ripple=time*(.26+f*.19)+p;
        const swell=time*.33+x*.014+y*.009+swellPhase;
        const drift=flex*(2+f*7+turning*3)*(i%10===0 ? .38 : 1);
        const dx=drift*sin(ripple)+flex*(6+3*gust)*cos(swell)+turning*scatter[j]*.075;
        const dy=drift*cos(ripple*.76)+flex*(8+5*gust)*sin(swell)+turning*scatter[j+1]*.07;
        const depth=shift*(f*1.7-.54);
        let tx=box.x+(x+dx)*scale+px*depth;
        let ty=box.y+(y+dy)*scale+py*depth;
        const edge=smooth(x/125)*smooth((700-x)/118)*smooth(y/80)*smooth((465-y)/98);
        let alpha=opacity*edge*(.72+.23*sin(ripple*.63)+.05*cos(swell));
        if(!home) alpha*=visibility[i];
        else if(hasSea) alpha*=a===poses.sea
          ? mix(visibility[startId],1,t) : mix(1,visibility[endId],t);
        let diameter=size[i]*(home?max(.69,scale):markSize);
        if(moving){
          // A staggered eddy opens first, then the whole stream bends into
          // its destination. Both displacement and velocity vanish at the ends.
          const u=clamp((progress-f*.13)/.87);
          const v=smooth((u-.09)/.82);
          const arc=sin(PI*u)**2;
          const swirl=(u-.5)*2.65*direction;
          const reach=arc*bend;
          const sx=scatter[j], sy=scatter[j+1];
          const curlX=sx*cos(swirl)-sy*sin(swirl);
          const curlY=sx*sin(swirl)+sy*cos(swirl);
          // Neighbouring grains follow shared currents even at maximum spread.
          const stream=source[k]*.012+source[k+1]*.016-4*u;
          tx=mix(source[k],tx,v)+reach*(curlX*.82+42+38*sin(stream));
          ty=mix(source[k+1],ty,v)+reach*(curlY*.56-40+32*cos(stream));
          diameter=mix(source[k+2],diameter,v);
          alpha=mix(source[k+3],alpha,v)*(1-.58*arc);
        }
        current[k]=tx;current[k+1]=ty;current[k+2]=diameter;current[k+3]=alpha;
        if(alpha<.016) continue;
        // Use the actual positions, so light disperses with a departing page.
        const lx=(tx-fieldBox.x)*worldScale, ly=(ty-fieldBox.y)*worldScale;
        const distance=((lx-focusX)/spreadX)**2+((ly-focusY)/spreadY)**2;
        const wave=.58+.31*cos(time*.55-lx*.024+ly*.013)+.11*sin(time*.36+ly*.048);
        const lit=intensity*wave/(1+distance*distance);
        const shine=lit*(.55+.45*cos(ripple));
        bloom.add(lx,ly,alpha*shine);
        ctx.globalAlpha=min(1,alpha*(1+shine*(light?-.24:.84)));
        const d=diameter*(1+shine*(light ? .08 : .4));
        ctx.fillRect(tx-d*.5,ty-d*.5,d,d);
      }
    }
    // Each visitor follows one of the existing currents. The newest three
    // grains drift in together, then pick up the light of their host grain.
    const scaleNow=fieldBox.w/700;
    ctx.fillStyle=light?'#875b2e':'#ffe3ae';
    for(let n=0;n<min(arrivals.length,visitors);n++){
      const id=visitors-n-1;
      const host=(17+(id%count)*6097)%count;
      const k=host*4;
      const fade=smooth((arrivals.length-n)/96);
      const age=still?10:clock-arrivals[id%arrivals.length];
      const p=phase[host*2]+time*.23;
      for(let g=0;g<3;g++){
        const u=smooth((age-.24*g)/4.8);
        const pulse=4*u*(1-u);
        const angle=p+g*2.4+1.6*(1-u);
        const reach=(9+g*6+37*(1-u))*scaleNow;
        const x=mix(fieldBox.x+focusX*scaleNow,current[k],u)+reach*cos(angle);
        const y=mix(fieldBox.y+focusY*scaleNow,current[k+1],u)+reach*sin(angle)*.72-38*scaleNow*pulse;
        const d=max(.65,current[k+2])*(.85+.14*g)+pulse*2*scaleNow;
        ctx.globalAlpha=fade*min(1,current[k+3]*(.76+.2*cos(angle))+.78*pulse)*smooth(u*6);
        ctx.fillRect(x-d/2,y-d/2,d,d);
        if(pulse>0) bloom.add((x-fieldBox.x)*worldScale,(y-fieldBox.y)*worldScale,9*pulse*ctx.globalAlpha);
      }
    }
    if(intensity>0){
      // On paper the reflection washes over the ink. At night it sits behind the stars.
      ctx.globalCompositeOperation=light?'source-over':'destination-over';
      ctx.globalAlpha=intensity;
      ctx.drawImage(bloom.render(light),fieldBox.x,fieldBox.y,fieldBox.w,fieldBox.w*465/700);
      ctx.globalCompositeOperation='source-over';
    }
    if(!still&&inView&&!document.hidden) frame=requestAnimationFrame(paint);
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches) return;
    const rect=anchor.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
    if(Math.abs(x)>.5||Math.abs(y)>.5) mx=my=0;
    else {mx=x*14;my=y*10}
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{mx=my=0});
  document.addEventListener('astro:after-swap',retarget);
  document.addEventListener('visibilitychange',wake);
  reduced.addEventListener('change',wake);
  new MutationObserver(wake).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','lang']});
  resize.observe(canvas);
  observer.observe(canvas);
  retarget();
  return (total:number,previous:number)=>{
    // Older arrivals after a long absence have already settled into the flow.
    // Only the latest few travel from the light, with separate start times.
    for(let id=max(previous,total-arrivals.length);id<total;id++){
      arrivals[id%arrivals.length]=reduced.matches||total-id>5?-Infinity:clock;
    }
    visitors=total;
    wake();
  };
}
