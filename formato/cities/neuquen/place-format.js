// What a place written as data may say: one file of cities/neuquen/places for each building, read by
// written.js. A file only asks for parts of the closed list below; it never holds code. How to write
// one: docs/places.md. No page and no three.js here: the public repository of the contributors
// (tools/contributions.mjs) keeps an exact copy of this file, to check with the same rules.
import {cleanText} from '../../src/characters.js';
import {DARK,GLASS,SILVER,WHITE,disc,rect,shape,skin,slats,tower,type,wall} from './facade.js';

export const LIMITS={walls:8,parts:80,copies:60,boxes:900,text:24,metres:200,far:20000,drawings:4,shapes:60,canvas:1024};
const NAMED={white:WHITE,glass:GLASS,dark:DARK,silver:SILVER};

export class BadPlace extends Error{}
const wrong=where=>{throw new BadPlace('bad place: '+where);};
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const only=(v,keys,at)=>{
  if(!isObject(v))wrong(at);
  const extra=Object.keys(v).find(k=>!keys.includes(k));
  return extra===undefined?v:wrong(`${at}: "${extra}" is not known`);
};
const within=(v,least,most,at)=>Number.isFinite(v)&&v>=least&&v<=most?v:wrong(at);

/** A length: metres, or a sum of metres, `w` (the wall's width) and `h` (the building's
 * height), as "w-0.6" or "0.5h+2.1". Nothing is evaluated: it is read into three numbers. */
export function measure(v,at='measure'){
  const sum={m:0,w:0,h:0};
  if(typeof v==='number')sum.m=v;
  else{
    const text=typeof v==='string'&&v.length<=40?v.replace(/ /g,''):'';
    if(!/^[+-]?(\d+(\.\d+)?[wh]?|[wh])([+-](\d+(\.\d+)?[wh]?|[wh]))*$/.test(text))wrong(at);
    for(const [,sign,number,unit] of text.matchAll(/([+-]?)(\d+(?:\.\d+)?)?([wh])?/g)){
      if(number===undefined&&!unit)continue;
      sum[unit??'m']+=(sign==='-'?-1:1)*Number(number??1);
    }
  }
  within(sum.m,-LIMITS.metres,LIMITS.metres,at);within(sum.w,-2,2,at);within(sum.h,-2,2,at);
  return (w,h)=>sum.m+sum.w*w+sum.h*h;
}

/** One place along an axis, a list of them, or {from, to, count} evenly apart, ends included. */
function places(v,at){
  if(Array.isArray(v)){
    if(!v.length||v.length>LIMITS.copies)wrong(at);
    const all=v.map((one,i)=>measure(one,`${at}.${i}`));
    return (w,h)=>all.map(f=>f(w,h));
  }
  if(isObject(v)){
    only(v,['from','to','count'],at);
    const from=measure(v.from,at+'.from'),to=measure(v.to,at+'.to'),n=within(v.count,2,LIMITS.copies,at+'.count');
    if(!Number.isInteger(n))wrong(at+'.count');
    return (w,h)=>{const a=from(w,h),b=to(w,h);return Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));};
  }
  const one=measure(v,at);
  return (w,h)=>[one(w,h)];
}

// Every part: the keys it takes, and how it is read. Reading gives what draws it.
const PARTS={
  /** Paint on every wall of the building, with a coping on top. */
  paint:[['colour','coping'],(p,c)=>{
    const colour=c.colour('colour'),coping=c.colour('coping','colour');
    return ({b,frame})=>skin(b,frame,colour,coping);
  }],
  /** Floors of windows all around, with balconies on the walls named. */
  tower:[['colour','trim','from','floor','pane','rise','gap','balconies','blank'],(p,c)=>{
    const o={colour:c.colour('colour'),trim:p.trim===undefined?WHITE:c.colour('trim'),from:c.number('from',0,40,0),floor:c.number('floor',2.2,6,2.9),
      pane:c.number('pane',.4,5,1.5),rise:c.number('rise',.4,4,1.3),gap:c.number('gap',1,12,3.2)};
    const named=key=>{
      const ends=p[key]===undefined?[]:c.walls(key).map(name=>c.ends[name]);
      const same=([x,z],[u,v])=>Math.hypot(x-u,z-v)<.2;
      return (a,d)=>ends.some(([from,to])=>same(from,a)&&same(to,d));
    };
    const balcony=named('balconies'),blank=named('blank');
    return ({b,frame})=>tower(b,frame,{...o,balcony,blank});
  }],
  /** A box on a wall, or one at each place of `x` by `y` by `out`. */
  box:[['wall','x','y','out','size','colour'],(p,c)=>{
    const walls=c.walls('wall'),x=c.places('x',0),y=c.places('y'),out=c.places('out'),colour=c.colour('colour'),size=c.size(3);
    return ({faces,h})=>{for(const name of walls){
      const f=faces[name],s=size.map(v=>v(f.w,h));
      for(const px of x(f.w,h))for(const py of y(f.w,h))for(const o of out(f.w,h))f.box(px,py,o,...s,colour);
    }};
  }],
  /** A window: a frame with its panes of glass side by side. Some have somebody at home after dusk. */
  window:[['wall','x','y','out','size','panes','frame'],(p,c)=>{
    const walls=c.walls('wall'),x=c.places('x',0),y=c.places('y'),out=c.measure('out',.1),size=c.size(2),frame=c.colour('frame','','white');
    const panes=c.number('panes',1,12,1);
    if(!Number.isInteger(panes))wrong(c.at+'.panes');
    return ({faces,h})=>{for(const name of walls){
      const f=faces[name],[w,t]=size.map(v=>v(f.w,h)),o=out(f.w,h),step=(w-.08)/panes;
      for(const px of x(f.w,h))for(const py of y(f.w,h)){
        f.box(px,py,o,w,t,.06,frame);
        for(let i=0;i<panes;i++)f.pane(px+(i+.5-panes/2)*step,py,o+.04,step-.08,t-.16,.05);
      }
    }};
  }],
  /** A body of the building that is not the map's: an upper floor, one that overhangs, a porch. Its
   * front is `out` from the wall, and it goes `depth` back from there. */
  volume:[['wall','x','from','to','out','width','depth','colour'],(p,c)=>{
    const walls=c.walls('wall'),x=c.measure('x',0),from=c.measure('from'),to=c.measure('to'),out=c.measure('out',0);
    const width=c.measure('width','w'),depth=c.measure('depth'),colour=c.colour('colour');
    return ({faces,h})=>{for(const name of walls){
      const f=faces[name],[a,b,o,w,d]=[from,to,out,width,depth].map(v=>v(f.w,h));
      f.box(x(f.w,h),(a+b)/2,o-d/2,w,b-a,d,colour);
    }};
  }],
  /** A sign or a mural made of shapes, painted on a canvas of `canvas` points. */
  drawing:[['wall','x','y','out','size','canvas','background','lit','shapes'],(p,c)=>{
    const walls=c.walls('wall'),x=c.measure('x',0),y=c.measure('y'),out=c.measure('out'),size=c.size(2);
    const [w,h]=Array.isArray(p.canvas)&&p.canvas.length===2&&p.canvas.every(n=>Number.isInteger(n)&&n>=16&&n<=LIMITS.canvas)?p.canvas:wrong(c.at+'.canvas');
    if(![true,false,undefined].includes(p.lit))wrong(c.at+'.lit');
    if(!Array.isArray(p.shapes)||p.shapes.length>LIMITS.shapes)wrong(c.at+'.shapes');
    const css=v=>'#'+v.toString(16).padStart(6,'0'),ground=css(c.colour('background'));
    const strokes=p.shapes.map((s,i)=>stroke(s,`${c.at}.shapes.${i}`,v=>css(c.hue(v,`${c.at}.shapes.${i}.colour`))));
    const id=c.picture({w,h,lit:p.lit===true,paint(g){rect(g,0,0,w,h,ground);for(const draw of strokes)draw(g);}});
    return ({faces,h})=>{for(const name of walls){const f=faces[name];f.picture(id,x(f.w,h),y(f.w,h),out(f.w,h),...size.map(v=>v(f.w,h)));}};
  }],
  /** Level metal slats between two heights. */
  slats:[['wall','from','to','out','step','width','colour'],(p,c)=>{
    const walls=c.walls('wall'),from=c.measure('from'),to=c.measure('to'),out=c.measure('out'),width=c.measure('width','w');
    const step=c.number('step',.15,3),colour=c.colour('colour');
    return ({faces,h})=>{for(const name of walls){const f=faces[name];slats(f,from(f.w,h),to(f.w,h),out(f.w,h),step,colour,width(f.w,h));}};
  }],
  /** Lettering flat on a wall. */
  sign:[['wall','text','x','y','out','size','colour'],(p,c)=>lettered(p,c,'text')],
  /** A sign across the pavement, read from both ways. */
  blade:[['wall','text','x','y','out','size','colour'],(p,c)=>lettered(p,c,'blade')]
};
// The shapes of a drawing, in points of its canvas from the top left corner.
const SHAPES={
  rect:['at','size'],disc:['at','radius'],polygon:['points'],text:['text','at','height','width','align']
};
function stroke(s,at,css){
  if(!isObject(s)||!Object.hasOwn(SHAPES,s.shape))wrong(at+': no such shape');
  only(s,['shape','colour',...SHAPES[s.shape]],at);
  const point=(v,key)=>Array.isArray(v)&&v.length===2?v.map(n=>within(n,-LIMITS.canvas,2*LIMITS.canvas,`${at}.${key}`)):wrong(`${at}.${key}`);
  const colour=css(s.colour);
  if(s.shape==='polygon'){
    if(!Array.isArray(s.points)||s.points.length<3||s.points.length>40)wrong(at+'.points');
    const points=s.points.map(p=>point(p,'points'));
    return g=>shape(g,colour,points);
  }
  const [x,y]=point(s.at,'at');
  if(s.shape==='rect'){const [w,h]=point(s.size,'size');return g=>rect(g,x,y,w,h,colour);}
  if(s.shape==='disc'){const r=within(s.radius,1,LIMITS.canvas,at+'.radius');return g=>disc(g,x,y,r,colour);}
  const text=cleanText(s.text,LIMITS.text,at+'.text'),height=within(s.height,6,400,at+'.height'),width=within(s.width,6,LIMITS.canvas,at+'.width');
  const align=['left','center','right'].includes(s.align??'left')?s.align??'left':wrong(at+'.align');
  return g=>type(g,text,x,y,height,colour,width,align);
}

function lettered(p,c,how){
  const walls=c.walls('wall'),text=cleanText(p.text,LIMITS.text,c.at+'.text'),x=c.measure('x',0),y=c.measure('y'),out=c.measure('out'),size=c.size(2),colour='#'+c.colour('colour').toString(16).padStart(6,'0');
  return ({faces,h})=>{for(const name of walls){const f=faces[name];f[how](text,x(f.w,h),y(f.w,h),out(f.w,h),...size.map(v=>v(f.w,h)),colour);}};
}
export const PART_NAMES=Object.keys(PARTS);

/** A file as the game uses it, or a BadPlace that says what is wrong. */
export function cleanPlace(raw){
  only(raw,['id','name','author','walls','keepShops','colours','parts'],'keys');
  const id=/^[a-z][a-zA-Z0-9]{1,30}$/.test(raw.id)?raw.id:wrong('id'),name=cleanText(raw.name,60,'name');
  const author=raw.author===undefined?null:cleanText(raw.author,40,'author'),pictures={};
  const point=(p,at)=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=LIMITS.far)?[p[0],p[1]]:wrong(at);
  const given=Object.entries(isObject(raw.walls)?raw.walls:wrong('walls'));
  if(!given.length||given.length>LIMITS.walls)wrong('walls');
  const ends=Object.fromEntries(given.map(([key,v])=>{
    if(!/^[a-z][a-zA-Z]{0,20}$/.test(key)||!Array.isArray(v)||v.length!==2)wrong('walls.'+key);
    const [a,d]=v.map(p=>point(p,'walls.'+key));
    return Math.hypot(a[0]-d[0],a[1]-d[1])<.5?wrong(`walls.${key}: its two ends are the same`):[key,[a,d]];
  }));
  if(![true,false,undefined].includes(raw.keepShops))wrong('keepShops');
  const hex=(v,at)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?parseInt(v.slice(1),16):wrong(at);
  const colours={...NAMED};
  for(const [key,v] of Object.entries(raw.colours===undefined?{}:isObject(raw.colours)?raw.colours:wrong('colours'))){
    if(!/^[a-z][a-zA-Z]{0,20}$/.test(key)||Object.hasOwn(NAMED,key))wrong('colours.'+key);
    colours[key]=hex(v,'colours.'+key);
  }
  if(!Array.isArray(raw.parts)||!raw.parts.length||raw.parts.length>LIMITS.parts)wrong('parts');
  const draws=raw.parts.map((p,i)=>{
    const at='parts.'+i;
    if(!isObject(p)||!Object.hasOwn(PARTS,p.part))wrong(`${at}: no such part`);
    const [keys,read]=PARTS[p.part];
    only(p,['part',...keys],at);
    return read(p,{at,ends,
      hue:(v,where)=>Object.hasOwn(colours,v)?colours[v]:hex(v,where),
      colour(key,other,usual){return this.hue(p[key]??p[other]??usual,`${at}.${key}`);},
      size:n=>Array.isArray(p.size)&&p.size.length===n?p.size.map((v,k)=>measure(v,`${at}.size.${k}`)):wrong(at+'.size'),
      picture(one){const key=`${id}-${Object.keys(pictures).length+1}`;pictures[key]=one;return Object.keys(pictures).length>LIMITS.drawings?wrong(at+': too many drawings'):key;},
      number:(key,least,most,usual)=>within(p[key]??usual,least,most,`${at}.${key}`),
      measure:(key,usual)=>measure(p[key]??usual,`${at}.${key}`),
      places:(key,usual)=>places(p[key]??usual,`${at}.${key}`),
      walls:key=>{const list=[p[key]].flat();return list.length&&list.length<=LIMITS.walls&&list.every(n=>Object.hasOwn(ends,n))?list:wrong(`${at}.${key}`);}
    });
  });
  const draw=(faces,b,frame)=>{
    const on=Object.fromEntries(Object.keys(ends).map((key,i)=>[key,faces[i]]));
    for(const one of draws)one({faces:on,b,frame,h:b.height});
  };
  return {id,name,author,ends,pictures,keepShops:raw.keepShops===true,draw,
    /** How many boxes it takes on this building, or a BadPlace. Nothing is drawn, and it stops at the
     * first one too many: the parts multiply, so a short file can ask for hundreds of thousands. A size
     * can come out as nothing or less only here, where the wall and the height are known. */
    measure(b){
      let boxes=0;
      const sized=(...sizes)=>{if(!sizes.every(v=>v>0&&v<Infinity))wrong('a part with no size');};
      const take=(x,y,z,w,h,t)=>{if(++boxes>LIMITS.boxes)wrong(`more than ${LIMITS.boxes} boxes`);sized(w,h,t);};
      const flat={push:one=>sized(one.w,one.h)};
      const frame=ends=>wall(ends,0,{put:take,signs:flat,pictures:flat,lamps:{push:one=>take(...one)}});
      draw(Object.values(ends).map(frame),b,frame);
      return boxes;
    }};
}
