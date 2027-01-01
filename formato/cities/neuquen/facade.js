// What the photographed places are drawn with (centre.js, downtown.js): a wall
// as a frame of its own, the floors of a tower, slats and shutters, and the
// brushes of the painted signs.
import {hash01} from '../../src/rng.js';

export const WHITE=0xf1efe8,GLASS=0x2b3a46,DARK=0x23262b,SILVER=0xb9bdc0;

// A wall as a frame: s along it from the middle, y up, d out towards the street.
export function wall([[ax,az],[bx,bz]],base,{put,signs,pictures,lamps}){
  const w=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/w,uz=(bz-az)/w,yaw=Math.atan2(-uz,ux);
  const x=(s,d)=>(ax+bx)/2+ux*s-uz*d,z=(s,d)=>(az+bz)/2+uz*s+ux*d;
  return {w,
    box:(s,y,d,width,h,t,color,angle=0)=>put(x(s,d),base+y,z(s,d),width,h,t,color,angle,yaw),
    // A pane of glass; one in three has somebody at home after dusk.
    pane(s,y,d,width,h,t){
      const px=x(s,d),pz=z(s,d);
      if(hash01(Math.round(px*37+pz*911+y*7919))<.34)lamps.push([px,base+y,pz,width,h,t,yaw]);
      else put(px,base+y,pz,width,h,t,GLASS,0,yaw);
    },
    text:(text,s,y,d,width,h,color)=>signs.push({text,x:x(s,d),y:base+y,z:z(s,d),yaw,w:width,h,color,shop:true}),
    // A sign across the pavement, read from both ways.
    blade(text,s,y,d,width,h,color){
      put(x(s,d),base+y,z(s,d),.24,h+.12,width+.12,color,0,yaw);
      for(const side of [-1,1])signs.push({text,x:x(s+side*.14,d),y:base+y,z:z(s+side*.14,d),
        yaw:yaw+side*Math.PI/2,w:width,h,color,shop:true});
    },
    picture:(id,s,y,d,width,h)=>pictures.push({id,x:x(s,d),y:base+y,z:z(s,d),yaw,w:width,h})
  };
}

// A frame for every wall of a building.
export const walls=(b,frame)=>b.ring.map((p,i)=>frame([p,b.ring[(i+1)%b.ring.length]]));
// Paint on every wall, with a coping; it goes a little below the ground for slopes.
export function skin(b,frame,color,coping=color,h=b.height){
  for(const f of walls(b,frame)){
    f.box(0,h/2-.3,.03,f.w+.1,h+.6,.12,color);
    f.box(0,h+.08,.03,f.w+.24,.26,.32,coping);
  }
}
// Every outer wall of a tower: cladding, floors of windows and, where asked,
// balconies. `blank` and `balcony` take the left and right corners of a wall.
export function tower(b,frame,{colour,trim=WHITE,from=0,floor=2.9,pane=1.5,rise=1.3,gap=3.2,blank=()=>false,balcony=()=>false}){
  const n=b.ring.length,floors=Math.floor((b.height-from-1)/floor);
  for(let i=0;i<n;i++){
    const p=b.ring[i],q=b.ring[(i+1)%n],f=frame([p,q]);
    if(f.w<.8)continue;
    f.box(0,(b.height+from)/2,.03,f.w+.12,b.height-from,.14,colour);
    f.box(0,b.height+.25,.02,f.w+.3,.6,.34,trim);
    if(f.w<2.4||blank(p,q))continue;
    const bays=Math.max(1,Math.round(f.w/gap)),open=balcony(p,q);
    for(let j=0;j<floors;j++){
      const y=from+1.6+j*floor;
      for(let k=0;k<bays;k++)f.pane(((k+.5)/bays-.5)*f.w,y,.13,pane,rise,.08);
      if(!open)continue;
      f.box(0,y-1.25,.65,f.w*.86,.16,1.25,trim);
      for(const r of [-.25,-.72])f.box(0,y+r,1.24,f.w*.86,.06,.05,trim);
      for(const s of [-1,0,1])f.box(s*f.w*.425,y-.7,1.24,.06,.95,.05,trim);
    }
  }
}

// Horizontal metal slats in front of a dark wall.
export function slats(f,y0,y1,d,step,color,w=f.w){
  for(let y=y0+step/2;y<y1;y+=step)f.box(0,y,d,w,step*.68,.06,color);
}

export function shutters(f,s,w,h,color){
  f.box(s,h/2,.12,w,h,.1,color);
  for(let y=.2;y<h;y+=.24)f.box(s,y,.18,w,.03,.04,DARK);
}

// ---- Brushes for a canvas ----

export function type(c,text,x,y,size,color,max,align='left',family='Arial, sans-serif'){
  c.fillStyle=color;
  c.font='bold '+size+'px '+family;
  c.textAlign=align;
  c.fillText(text,x,y,max);
}
export const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
export const disc=(c,x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
export const shape=(c,color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(p=>c.lineTo(...p));c.fill();};
export function wave(c,x0,x1,y,swing,length,thick,color,phase=0){
  c.strokeStyle=color;c.lineWidth=thick;c.beginPath();
  for(let x=x0;x<=x1;x+=8)c.lineTo(x,y+Math.sin(x/length+phase)*swing);
  c.stroke();
}
