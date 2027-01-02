// What an open space written as data may say: a square, a playground or a monument, one file of
// cities/neuquen/spaces for each, drawn by spaces.js. As with a building (place-format.js), a file only
// asks for pieces of the closed list below and never holds code. How to write one: docs/places.md.
// No page and no three.js here: the public repository of the contributors keeps an exact copy.
import {cleanText} from '../../src/characters.js';
import {pointInRing,distanceToPolyline} from '../../src/geom2d.js';

export const SPACE={pieces:300,copies:60,depth:3,boxes:900,plates:4000,tubes:12,grounds:60,texts:4,solids:80,trees:60,radius:150,high:40,text:24,far:20000,spill:1.5};
const NAMED={white:0xf2f2ee,dark:0x2b2d30,metal:0xb4b9bd,concrete:0xbdb9b0,wood:0x8a6a4c,grass:0x6c9a48};

export class BadSpace extends Error{}
const wrong=where=>{throw new BadSpace('bad space: '+where);};
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const only=(v,keys,at)=>{
  if(!isObject(v))wrong(at);
  const extra=Object.keys(v).find(k=>!keys.includes(k));
  return extra===undefined?v:wrong(`${at}: "${extra}" is not known`);
};
const within=(v,least,most,at)=>Number.isFinite(v)&&v>=least&&v<=most?v:wrong(at);
const list=(v,least,most,at)=>Array.isArray(v)&&v.length>=least&&v.length<=most?v:wrong(at);
const vector=(v,n,at,most=SPACE.radius)=>list(v,n,n,at).map(p=>within(p,-most,most,at));
const ring=(v,at)=>list(v,3,60,at).map((p,i)=>vector(p,2,`${at}.${i}`));
const rad=Math.PI/180;
// A turn is clockwise seen from above, as on a compass: with none, x goes east and z goes south.
const turned=([x,y,z],[a,b,c,turn])=>{
  const s=Math.sin(turn*rad),k=Math.cos(turn*rad);
  return [a+x*k-z*s,b+y,c+x*s+z*k];
};
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);

// Every piece: the keys it takes, and how it is read. Reading gives what draws it, with `o`: what it is
// drawn on, and the places of the groups that hold it.
const PIECES={
  /** Flat ground of one colour. `layer` says which one is over which. */
  ground:[['points','at','size','layer','colour'],(p,c)=>{
    const colour=c.colour('colour'),layer=c.number('layer',1,9,1);
    let points;
    if(p.points!==undefined){if(p.at!==undefined||p.size!==undefined)wrong(c.at+': points, or at and size');points=ring(p.points,c.at+'.points');}
    else{
      // Without points, an oval.
      const [x,z,turn]=[...vector(list(p.at,2,3,c.at+'.at').slice(0,2),2,c.at+'.at'),within(p.at[2]??0,-360,360,c.at+'.at')];
      const [w,d]=list(p.size,2,2,c.at+'.size').map(v=>within(v,.2,120,c.at+'.size'));
      points=Array.from({length:20},(_,i)=>{const t=i*Math.PI/10,[a,,b]=turned([Math.cos(t)*w/2,0,Math.sin(t)*d/2],[x,0,z,turn]);return [a,b];});
    }
    return o=>o.ground(points.map(([x,z])=>[x,0,z]),layer,colour);
  }],
  /** A box, a cylinder, a cone of four sides or a ball, by its centre. */
  box:[['form','at','size','tilt','lean','colour'],(p,c)=>{
    const form=['box','cylinder','cone','ball'].includes(p.form??'box')?p.form??'box':wrong(c.at+'.form');
    const spots=c.spots(),size=list(p.size,3,3,c.at+'.size').map(v=>within(v,.01,60,c.at+'.size'));
    const tilt=c.number('tilt',-180,180,0),lean=c.number('lean',-180,180,0),colour=c.colour('colour');
    return o=>{for(const s of spots)o.box(form,s,size,tilt,lean,colour);};
  }],
  /** A flat side made of `count` boards, by its corners: lower left, lower right, upper right and upper
   * left. They take the colours in turn. `mirror` makes the same one on the other side of z. */
  boards:[['corners','count','colours','mirror'],(p,c)=>{
    const corners=list(p.corners,4,4,c.at+'.corners').map((q,i)=>vector(q,3,`${c.at}.corners.${i}`)),n=c.whole('count',1,60,1);
    const paints=list(p.colours,1,8,c.at+'.colours').map((v,i)=>c.hue(v,`${c.at}.colours.${i}`));
    if(![true,false,undefined].includes(p.mirror))wrong(c.at+'.mirror');
    const sides=p.mirror?[corners,corners.map(([x,y,z])=>[x,y,-z])]:[corners];
    return o=>{for(const [a,b,d,e] of sides)for(let i=0;i<n;i++){
      const s=i/n,t=(i+1)/n,l=mix(a,b,s),r=mix(a,b,t),u=mix(e,d,t),v=mix(e,d,s);
      // Close to one after another, but not so even that it looks like a flag.
      const paint=paints[(i*7+(i>>2))%paints.length];
      o.plate(paint,l,r,u);o.plate(paint,l,u,v);
    }};
  }],
  /** A tube that goes smoothly by its points: a slide, a rail, a wheel when it is `closed`. */
  tube:[['points','radius','colour','closed'],(p,c)=>{
    const points=list(p.points,2,24,c.at+'.points').map((q,i)=>vector(q,3,`${c.at}.points.${i}`));
    if(points.some((q,i)=>i&&Math.hypot(...q.map((v,k)=>v-points[i-1][k]))<.01))wrong(c.at+'.points: two that are the same');
    if(![true,false,undefined].includes(p.closed)||p.closed&&points.length<3)wrong(c.at+'.closed');
    const radius=c.number('radius',.01,3,.5),colour=c.colour('colour');
    return o=>o.tube(points,radius,colour,p.closed===true);
  }],
  /** Lettering that stands by itself, read from the south with no turn. */
  text:[['text','at','size','colour'],(p,c)=>{
    const text=cleanText(p.text,SPACE.text,c.at+'.text'),spots=c.spots(),size=list(p.size,2,2,c.at+'.size').map(v=>within(v,.1,30,c.at+'.size')),colour=c.colour('colour');
    return o=>{for(const s of spots)o.text(text,s,size,colour);};
  }],
  /** What nobody goes through, which is not drawn: width, height and depth, standing on the ground. */
  solid:[['at','size'],(p,c)=>{
    const spots=c.spots(),[w,h,d]=list(p.size,3,3,c.at+'.size').map(v=>within(v,.1,60,c.at+'.size'));
    return o=>{for(const s of spots)o.solid([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([x,z])=>turned([x,0,z],s)),h);};
  }],
  /** Pieces that go together, at one place or at many. */
  group:[['at','pieces'],(p,c)=>{
    const spots=c.spots(),inside=c.pieces(p.pieces,c.at+'.pieces',c.depth+1);
    return o=>{for(const s of spots){const on=o.at(s);for(const draw of inside)draw(on);}};
  }]
};
export const PIECE_NAMES=Object.keys(PIECES);

/** A file as the game uses it, or a BadSpace that says what is wrong. Everything in the file is in metres
 * from `at`, x to the east and z to the south; what comes out is in the metres of the city. */
export function cleanSpace(raw){
  only(raw,['id','name','author','at','area','clear','trees','colours','pieces'],'keys');
  const id=/^[a-z][a-zA-Z0-9]{1,30}$/.test(raw.id)?raw.id:wrong('id'),name=cleanText(raw.name,60,'name');
  const author=raw.author===undefined?null:cleanText(raw.author,40,'author');
  const [ox,oz]=vector(raw.at,2,'at',SPACE.far),far=([x,z])=>[ox+x,oz+z];
  const area=ring(raw.area,'area').map(far);
  const clear=(raw.clear===undefined?[]:list(raw.clear,0,8,'clear')).map((r,i)=>ring(r,'clear.'+i).map(far));
  const inside=(x,z)=>pointInRing(x,z,area)||distanceToPolyline(x,z,[...area,area[0]],null)<=SPACE.spill;
  for(const p of clear.flat())if(!inside(...p))wrong('clear: it goes out of the area');
  const trees=(raw.trees===undefined?[]:list(raw.trees,0,SPACE.trees,'trees')).map((t,i)=>{
    const at='trees.'+i,[x,z,h,w]=list(t,4,4,at),p=far(vector([x,z],2,at));
    return inside(...p)?[...p,within(h,1,35,at),within(w,.5,25,at)]:wrong(at+': it is out of the area');
  });
  const hex=(v,at)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?parseInt(v.slice(1),16):wrong(at),colours={...NAMED};
  for(const [key,v] of Object.entries(raw.colours===undefined?{}:isObject(raw.colours)?raw.colours:wrong('colours'))){
    if(!/^[a-z][a-zA-Z]{0,20}$/.test(key)||Object.hasOwn(NAMED,key))wrong('colours.'+key);
    colours[key]=hex(v,'colours.'+key);
  }
  const hue=(v,at)=>Object.hasOwn(colours,v)?colours[v]:hex(v,at);
  let count=0;
  const pieces=(v,where,depth)=>{
    if(depth>SPACE.depth)wrong(where+': too many groups, one inside another');
    return list(v,1,SPACE.pieces,where).map((p,i)=>{
      const at=`${where}.${i}`;
      if(++count>SPACE.pieces)wrong(`more than ${SPACE.pieces} pieces`);
      if(!isObject(p)||!Object.hasOwn(PIECES,p.piece))wrong(at+': no such piece');
      const [keys,read]=PIECES[p.piece];
      only(p,['piece',...keys],at);
      const number=(key,least,most,usual)=>within(p[key]??usual,least,most,`${at}.${key}`);
      const spot=(s,k)=>[...vector(list(s,3,4,k).slice(0,3),3,k),within(s[3]??0,-360,360,k)];
      return read(p,{at,depth,hue,number,pieces,
        colour:key=>hue(p[key],`${at}.${key}`),
        whole:(key,...rest)=>{const n=number(key,...rest);return Number.isInteger(n)?n:wrong(`${at}.${key}`);},
        /** [x, y, z] or [x, y, z, turn], or a list of them. */
        spots:()=>Array.isArray(p.at?.[0])?list(p.at,1,SPACE.copies,at+'.at').map((s,k)=>spot(s,`${at}.at.${k}`)):[spot(p.at,at+'.at')]
      });
    });
  };
  const all=pieces(raw.pieces,'pieces',1);

  /** Draws it on `out`, in the metres of the city. `base` is the point whose ground each height is measured
   * from: its own, or that of the group it is in, so a group stays whole on a slope. */
  function draw(out){
    const on=(frames)=>{
      const place=p=>{for(let i=frames.length-1;i>=0;i--)p=turned(p,frames[i]);return [ox+p[0],p[1],oz+p[2]];};
      const turn=frames.reduce((s,f)=>s+f[3],0),base=p=>frames.length?[ox+frames[0][0],oz+frames[0][2]]:[p[0],p[2]];
      return {
        at:spot=>on([...frames,spot]),
        ground:(points,layer,colour)=>out.ground(points.map(p=>{const [x,,z]=place(p);return [x,z];}),layer,colour),
        box(form,s,size,tilt,lean,colour){const p=place(s);out.box(form,p,size,[turn+s[3],tilt,lean],colour,base(p));},
        plate(colour,...points){const q=points.map(place);out.plate(q,colour,base(q[0]));},
        tube(points,radius,colour,closed){const q=points.map(place);out.tube(q,radius,colour,closed,base(q[0]));},
        text(text,s,size,colour){const p=place(s);out.text(text,p,size,turn+s[3],colour,base(p));},
        solid(ring,h){const q=ring.map(place);out.solid(q.map(([x,,z])=>[x,z]),q[0][1]+h,base(q[0]));}
      };
    };
    const top=on([]);
    for(const one of all)one(top);
  }
  /** How much it takes, or a BadSpace. It stops at the first one too many: groups multiply. */
  function measure(){
    const n={boxes:0,plates:0,tubes:0,grounds:0,texts:0,solids:0};
    const take=(what,points,more=0)=>{
      if(++n[what]>SPACE[what])wrong(`more than ${SPACE[what]} ${what}`);
      for(const [x,y,z] of points){
        if(!inside(x,z))wrong(`${what}: one goes out of the area, at ${(x-ox).toFixed(1)}, ${(z-oz).toFixed(1)}`);
        if(y-more<-5||y+more>SPACE.high)wrong(`${what}: one is too high or too low`);
      }
    };
    draw({
      ground:points=>take('grounds',points.map(([x,z])=>[x,0,z])),
      box(form,[x,y,z],[w,h,d],[turn,tilt,lean]){
        // Its real corners: a leaf that leans is long, and takes little ground.
        const r=Math.sin(tilt*rad),c=Math.cos(tilt*rad),s=Math.sin(lean*rad),k=Math.cos(lean*rad);
        take('boxes',[-1,1].flatMap(a=>[-1,1].flatMap(b=>[-1,1].map(e=>{
          const u=a*w/2,v=b*h/2,t=e*d/2,px=u*c-v*r,py=u*r+v*c;
          return turned([px,py*k-t*s,py*s+t*k],[x,y,z,turn]);
        }))));
      },
      plate:points=>take('plates',points),
      tube:(points,radius)=>take('tubes',points,radius),
      text:(text,[x,y,z],[w,h],turn)=>take('texts',[-1,1].flatMap(a=>[-1,1].map(b=>turned([a*w/2,b*h/2,0],[x,y,z,turn])))),
      solid:(points,y)=>take('solids',points.map(([x,z])=>[x,y,z]))
    });
    return n;
  }
  measure();
  return {id,name,author,at:[ox,oz],area,clear,trees,draw,measure,
    /** Whether the map's own trees and games are taken away here. */
    clears:(x,z)=>clear.some(r=>pointInRing(x,z,r))};
}
