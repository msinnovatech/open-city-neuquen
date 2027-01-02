// El mapa del juego publicado: edificios, calles y nombres. Solo lee datos (JSON), nunca código.
// JUEGO=http://127.0.0.1:8140 usa otra copia del juego.
import {readFileSync} from 'node:fs';
export const JUEGO=(process.env.JUEGO||'https://opencity.msinnovatech.com.ar').replace(/\/$/,'');
export const CIUDAD='cities/neuquen/';
const TESELA=400,guardado=new Map();

export function bajar(ruta){
  if(!guardado.has(ruta))guardado.set(ruta,(async()=>{
    const r=await fetch(`${JUEGO}/${ruta}`,{signal:AbortSignal.timeout(60_000)}).catch(e=>{throw Error(`No pude leer el mapa del juego (${JUEGO}): ${e.cause?.code??e.message}`);});
    if(!r.ok)throw Error(`El juego respondió ${r.status} para ${ruta}`);
    return r.json();
  })());
  return guardado.get(ruta);
}

const largo=([x,z],[u,v])=>Math.hypot(u-x,v-z);
/** Las paredes de un edificio, cada una de izquierda a derecha vista desde afuera. */
export function paredes(anillo){
  let area=0;
  anillo.forEach(([x,z],i)=>{const [u,v]=anillo[(i+1)%anillo.length];area+=x*v-u*z;});
  return anillo.map((a,i)=>{
    let b=anillo[(i+1)%anillo.length];
    if(area>0)[a,b]=[b,a];
    const w=largo(a,b)||1;
    return {puntas:[a,b],ancho:w,centro:[(a[0]+b[0])/2,(a[1]+b[1])/2],afuera:[-(b[1]-a[1])/w,(b[0]-a[0])/w]};
  });
}

/** Los edificios con el centro a menos de `radio` metros de un punto del juego, del más cercano al más lejano. */
export async function edificiosCerca([x,z],radio=45){
  const hay=new Set((await bajar(CIUDAD+'world/tiles.json')).map(t=>t.join('_'))),claves=[];
  for(let i=Math.floor((x-radio-60)/TESELA);i<=Math.floor((x+radio+60)/TESELA);i++)
    for(let j=Math.floor((z-radio-60)/TESELA);j<=Math.floor((z+radio+60)/TESELA);j++)if(hay.has(`${i}_${j}`))claves.push(`${i}_${j}`);
  const filas=(await Promise.all(claves.map(c=>bajar(`${CIUDAD}world/tiles/${c}.json`)))).flat();
  return filas.map(([,alto,anillo])=>{
    const puntos=anillo.slice(0,largo(anillo[0],anillo.at(-1))<.01?-1:undefined);
    const xs=puntos.map(p=>p[0]),zs=puntos.map(p=>p[1]),n=puntos.length;
    // Centro de la superficie, como lo calcula el juego.
    let a=0,cx=0,cz=0;
    puntos.forEach(([x0,z0],i)=>{const [x1,z1]=puntos[(i+1)%n],k=x0*z1-x1*z0;a+=k;cx+=(x0+x1)*k;cz+=(z0+z1)*k;});
    const centro=Math.abs(a)>1e-6?[cx/(3*a),cz/(3*a)]:[xs.reduce((s,v)=>s+v)/n,zs.reduce((s,v)=>s+v)/n];
    return {alto,anillo:puntos,centro,lejos:largo(centro,[x,z]),caja:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
  }).filter(e=>e.lejos<=radio).sort((a,b)=>a.lejos-b.lejos);
}

const ABREVIADAS={av:'avenida',avda:'avenida',bv:'bulevar',bvar:'bulevar',boulevard:'bulevar',gral:'general',dr:'doctor',pte:'presidente',tte:'teniente',ing:'ingeniero'};
export const simple=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\b[a-z]+\b/g,p=>ABREVIADAS[p]||p);

/** Puntos posibles de "calle y altura" o "calle y calle", con el nombre oficial de la calle. */
export async function direccion(texto){
  const filas=await bajar(CIUDAD+'world/georef.json'),q=simple(texto).replace(/\b(?:nro|numero|n) (?=\d+$)/,'');
  const altura=q.match(/^(.+) (\d{1,5})$/),esquina=q.split(/ y | esquina /);
  if(!altura&&esquina.length!==2)return [];
  const calles=pedido=>{
    const palabras=pedido.split(' ').filter(p=>!['calle','de','del','la'].includes(p));
    return filas.filter(([nombre])=>{const n=simple(nombre).split(' ');return palabras.length&&palabras.every(p=>n.includes(p));});
  };
  const hallados=[];
  if(altura){
    const n=Number(altura[2]);
    for(const [calle,a,b,c,d,camino] of calles(altura[1])){
      if(!a&&!b&&!c&&!d)continue;
      const desde=(n%2?a:b)||a||b,hasta=(n%2?c:d)||c||d;
      const bajo=desde||Math.floor(hasta/100)*100-(n%100===0?100:0),arriba=hasta||Math.floor(desde/100)*100+99;
      if(n<Math.min(bajo,arriba)||n>Math.max(bajo,arriba))continue;
      const t=!desde&&hasta?n/hasta:bajo===arriba?.5:(n-bajo)/(arriba-bajo);
      hallados.push({calle,punto:sobre(camino,t),puntos:(desde&&hasta?2:0)+Number(n%2?!!(a||c):!!(b||d))});
    }
    hallados.sort((p,q2)=>q2.puntos-p.puntos);
  }else{
    const otras=new Map(calles(esquina[1]).flatMap(f=>f[5].map(p=>[p.join(),f[0]])));
    for(const f of calles(esquina[0]))for(const p of f[5])if(otras.has(p.join())&&otras.get(p.join())!==f[0])hallados.push({calle:`${f[0]} y ${otras.get(p.join())}`,punto:p});
  }
  const unicos=[];
  for(const h of hallados)if(!unicos.some(u=>largo(u.punto,h.punto)<25))unicos.push({calle:h.calle,punto:h.punto});
  return unicos.slice(0,6);
}
function sobre(camino,t){
  const tramos=camino.slice(1).map((p,i)=>largo(camino[i],p));
  let d=t*tramos.reduce((a,b)=>a+b,0);
  for(let i=0;i<tramos.length;i++){
    if(d<=tramos[i]){const f=d/(tramos[i]||1),[x,z]=camino[i],[u,v]=camino[i+1];return [x+f*(u-x),z+f*(v-z)];}
    d-=tramos[i];
  }
  return camino.at(-1);
}

/** Las calles que cruzan a las de una esquina que no existe, para ofrecerlas: [calle, con cuáles se cruza]. */
export async function cruces(texto){
  const filas=await bajar(CIUDAD+'world/georef.json');
  return simple(texto).split(/ y | esquina /).slice(0,2).flatMap(q=>{
    const suyas=filas.filter(([n])=>q&&` ${simple(n)} `.includes(` ${q} `));
    return [...new Set(suyas.map(f=>f[0]))].slice(0,3).map(nombre=>{
      const puntos=new Set(suyas.filter(f=>f[0]===nombre).flatMap(f=>f[5].map(p=>p.join())));
      return [nombre,[...new Set(filas.filter(f=>f[0]!==nombre&&f[5].some(p=>puntos.has(p.join()))).map(f=>f[0]))]];
    });
  });
}

/** Calles con nombre a menos de `radio` metros: [nombre, desde, hasta]. */
export async function callesCerca([x,z],radio=90){
  return (await bajar(CIUDAD+'world/georef.json')).flatMap(([nombre,,,,,camino])=>camino.slice(1).map((p,i)=>[nombre,camino[i],p]))
    .filter(([,a,b])=>distancia([x,z],a,b)<radio);
}
/** El punto de un tramo de calle más cercano a otro. */
export function pie([x,z],[a,b],[c,d]){
  const l=(c-a)**2+(d-b)**2||1,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));
  return [a+t*(c-a),b+t*(d-b)];
}
export const distancia=(p,a,b)=>largo(p,pie(p,a,b));

const ESPACIOS={'':'parque o plaza',plaza:'plaza con piso',playground:'juegos',lawn:'pasto'};
const adentro=([x,z],anillo)=>{let si=false;for(let i=0,j=anillo.length-1;i<anillo.length;j=i++){const [a,b]=anillo[i],[c,d]=anillo[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)si=!si;}return si;};
export const dentroDe=adentro;
/** Plazas, parques y juegos del mapa que tocan un círculo, del más cercano al más lejano. */
export async function espaciosCerca(p,radio=60){
  const [{parks},{areas}]=await Promise.all([bajar(CIUDAD+'world/metro.json'),bajar(CIUDAD+'world/grounds.json')]);
  return [...parks.map(([t,anillo])=>[t,anillo]),...areas.map(([t,,anillo])=>[t,anillo])].filter(([t,a])=>Object.hasOwn(ESPACIOS,t)&&a.length>2).map(([t,anillo])=>({
    tipo:ESPACIOS[t],anillo,lejos:adentro(p,anillo)?0:Math.min(...anillo.map((a,i)=>distancia(p,a,anillo[(i+1)%anillo.length])))
  })).filter(e=>e.lejos<=radio).sort((a,b)=>a.lejos-b.lejos);
}
const CALLES=JSON.parse(readFileSync(new URL('../formato/calles.json',import.meta.url)));
/** El ancho con que el juego dibuja una calle; null si no pasan autos. */
export const anchoDeCalle=(tipo,carriles)=>CALLES.sinAutos.includes(tipo)?null:carriles?Math.max(CALLES.minimo,CALLES.porCarril*carriles):CALLES.anchos[tipo]??CALLES.otra;
/** Senderos y calles del mapa: {autos, ancho, camino}. */
export async function caminosCerca(p,radio){
  return (await bajar(CIUDAD+'world/metro.json')).roads.map(r=>{const ancho=anchoDeCalle(r[1],r[3]);return {autos:ancho!==null,ancho,camino:r[4]};})
    .filter(({camino})=>camino.slice(1).some((q,i)=>distancia(p,camino[i],q)<radio));
}

/** De latitud y longitud a metros del juego: x crece al este, z al sur. */
export async function desdeCoordenadas(lat,lon){
  const {origin:[lon0,lat0],projection:{radius}}=await bajar(CIUDAD+'manifest.json'),k=radius*Math.PI/180;
  return [(lon-lon0)*k*Math.cos(lat0*Math.PI/180),(lat0-lat)*k];
}
