// Encuentra el edificio de una foto, aunque la foto no diga dónde se sacó.
//
//   node herramientas/ubicar.mjs "San Martín 450"           calle y altura
//   node herramientas/ubicar.mjs "Alberdi y Santa Fe"       esquina
//   node herramientas/ubicar.mjs --coordenadas -38.95,-68.06
//   node herramientas/ubicar.mjs --punto 17,232             metros del juego
//     --espacio        busca una plaza, un parque o unos juegos, y no un edificio
//     --radio 60       mira más lejos (45 m si no se dice)
//     --elegir 3       da las paredes del número 3, listas para el archivo
//
// Dibuja el plano numerado en salida/ubicacion.svg: se abre con el navegador.
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {bajar,caminosCerca,callesCerca,cruces,CIUDAD,desdeCoordenadas,direccion,edificiosCerca,espaciosCerca,paredes,pie} from './juego.mjs';

const RAIZ=new URL('../',import.meta.url);
const fin=(texto,codigo=1)=>{console.log(texto);process.exit(codigo);};
let pedido;
try{
  // Una latitud de Neuquén empieza con "-": se une a su opción para que no parezca otra.
  const args=process.argv.slice(2);
  for(let i=0;i<args.length-1;i++)if(['--coordenadas','--punto'].includes(args[i]))args.splice(i,2,`${args[i]}=${args[i+1]}`);
  pedido=parseArgs({args,allowPositionals:true,options:{coordenadas:{type:'string'},punto:{type:'string'},radio:{type:'string',default:'45'},elegir:{type:'string'},espacio:{type:'boolean'}}});
}catch(e){fin(e.message,2);}
const {values:v,positionals}=pedido,texto=positionals.join(' ').trim();
const par=(t,que)=>{const p=String(t).split(',').map(Number);return p.length===2&&p.every(Number.isFinite)?p:fin(`${que}: dos números separados por una coma`,2);};
const rumbo=([x,z])=>['norte','noreste','este','sureste','sur','suroeste','oeste','noroeste'][Math.round(Math.atan2(x,-z)/(Math.PI/4)+8)%8];
const n1=n=>Math.round(n*10)/10;

async function principal(){
  const radio=Number(v.radio);
  if(!(radio>=10&&radio<=150))fin('--radio va de 10 a 150 metros',2);
  let punto,nombre=texto;
  if(v.punto)punto=par(v.punto,'--punto');
  else if(v.coordenadas)punto=await desdeCoordenadas(...par(v.coordenadas,'--coordenadas'));
  else if(texto){
    const hallados=await direccion(texto);
    const otras=hallados.length?[]:(await cruces(texto)).filter(([,c])=>c.length);
    if(otras.length)fin(`En el mapa no hay una esquina "${texto}". Preguntá cuál de estas es:\n`+otras.map(([c,con])=>`  ${c} se cruza con ${con.slice(0,25).join(', ')}`).join('\n'));
    if(!hallados.length)fin(`No encontré "${texto}". Probá con otra altura, con una esquina ("Alberdi y Santa Fe") o con --coordenadas.`);
    if(hallados.length>1)fin(`Hay ${hallados.length} lugares posibles. Preguntá cuál es y seguí con --punto:\n`+hallados.map(h=>`  ${h.calle}  →  --punto ${h.punto.map(n1).join(',')}`).join('\n'),0);
    punto=hallados[0].punto;nombre=`${texto} (${hallados[0].calle})`;
  }else fin('Falta el lugar: una dirección, una esquina, --coordenadas o --punto.',2);

  if(v.espacio)return espacio(punto,radio,nombre);
  const lista=(await edificiosCerca(punto,radio)).slice(0,40);
  if(!lista.length)fin('El mapa no tiene edificios ahí. Si en la realidad hay uno, contalo en un issue: primero hay que sumarlo al mapa.');
  const calles=await callesCerca(punto,radio+50),ocupados=JSON.parse(readFileSync(new URL('formato/ocupados.json',RAIZ)));
  const hechos=readdirSync(new URL('edificios/',RAIZ)).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(readFileSync(new URL('edificios/'+f,RAIZ))));
  for(const e of lista){
    e.archivo=hechos.find(h=>Object.values(h.walls).flat().every(p=>e.anillo.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<.2)))?.id;
    e.ocupado=ocupados.some(([x,z])=>Math.hypot(x-e.centro[0],z-e.centro[1])<.3);
    e.paredes=paredes(e.anillo).filter(p=>p.ancho>=1.5).map(p=>{
      // La calle a la que mira: la más cercana de las que tiene delante, no de costado.
      const [cerca]=calles.map(([c,a,b])=>{
        const q=pie(p.centro,a,b),d=[q[0]-p.centro[0],q[1]-p.centro[1]],m=Math.hypot(...d)||1;
        return [m,(d[0]*p.afuera[0]+d[1]*p.afuera[1])/m,c];
      }).filter(([m,frente])=>m<25&&frente>.8).sort((a,b)=>a[0]-b[0]);
      return {...p,mira:rumbo(p.afuera),calle:cerca?.[2]??null};
    });
  }
  plano(punto,radio,lista,calles);
  if(v.elegir!==undefined){
    const e=lista[Number(v.elegir)-1];
    if(!e)fin(`No hay un número ${v.elegir}: van de 1 a ${lista.length}.`);
    if(e.ocupado)fin('Ese edificio ya está hecho a mano en el juego. Para mejorarlo, abrí un issue.');
    console.log(`Edificio ${v.elegir}: ${n1(e.alto)} m de alto en el mapa. Sus paredes, de izquierda a derecha vistas desde afuera:\n`);
    for(const p of e.paredes)console.log(`  ${JSON.stringify(p.puntas)}   ${n1(p.ancho)} m, mira al ${p.mira}${p.calle?`, hacia ${p.calle}`:''}`);
    console.log('\nEn "walls" van solo las que dan a la calle, con el nombre que quieras. Ver docs/guia-edificios.md.');
    return;
  }
  console.log(`Edificios cerca de ${nombre||punto.map(n1).join(', ')}\n`);
  lista.forEach((e,i)=>{
    const frentes=e.paredes.filter(p=>p.calle).sort((a,b)=>b.ancho-a.ancho).slice(0,2).map(p=>`${n1(p.ancho)} m hacia ${p.calle}`).join(' y ');
    console.log(`  ${String(i+1).padStart(2)}. a ${Math.round(e.lejos)} m, ${n1(e.alto)} m de alto${frentes?`, frente de ${frentes}`:', sin frente a una calle'}${e.ocupado?'  [ya hecho, en el código del juego]':e.archivo?`  [ya hecho: edificios/${e.archivo}.json]`:''}`);
  });
  console.log(`\nPlano numerado: salida/ubicacion.svg\nConfirmá el número con la persona y repetí con --punto ${punto.map(n1).join(',')}${radio===45?'':` --radio ${radio}`} --elegir <número>`);
}

/** Una plaza: su contorno, y un plano cuadriculado en metros desde su centro, para ubicar cada cosa. */
async function espacio(punto,radio,nombre){
  const lista=(await espaciosCerca(punto,radio)).slice(0,12);
  const e=v.elegir===undefined?null:lista[Number(v.elegir)-1]??fin(`No hay un número ${v.elegir}: van de 1 a ${lista.length}.`);
  const caja=a=>{const xs=a.map(p=>p[0]),zs=a.map(p=>p[1]);return [Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];};
  // Elegida una, los números salen desde el punto que se buscó si está adentro; si no, desde su medio.
  let at=punto.map(Math.round),r=radio+15;
  if(e&&e.lejos>0){const [a,b,c,d]=caja(e.anillo);at=[Math.round((a+c)/2),Math.round((b+d)/2)];}
  const calles=await callesCerca(at,r+40),caminos=await caminosCerca(at,r),casas=await edificiosCerca(at,r);
  cuadricula(at,r,e?[e]:lista,calles,caminos,casas,!e);
  if(e){
    const corto=e.anillo.map(([x,z])=>[n1(x-at[0]),n1(z-at[1])]);
    console.log(`Número ${v.elegir}, ${e.tipo}. Para el archivo:\n\n  "at": ${JSON.stringify(at)},\n  "area": ${JSON.stringify(corto)}\n`);
    if(corto.length>60||corto.flat().some(n=>Math.abs(n)>150))console.log('Es muy grande o tiene demasiadas puntas (hasta 60, a menos de 150 m): dibujá solo la parte que vas a hacer.\n');
    console.log('El plano cuadriculado, en metros desde "at", está en salida/ubicacion.svg: x crece al este y z al sur.');
    return;
  }
  console.log(`Plazas, parques y juegos cerca de ${nombre||punto.map(n1).join(', ')}\n`);
  lista.forEach((q,i)=>{const [a,b,c,d]=caja(q.anillo);console.log(`  ${String(i+1).padStart(2)}. ${q.tipo}, ${q.lejos?'a '+Math.round(q.lejos)+' m':'el punto está adentro'}, ${Math.round(c-a)} × ${Math.round(d-b)} m`);});
  if(!lista.length)console.log('  El mapa no tiene ninguna. Se puede hacer igual: el "area" se dibuja sobre el plano.');
  console.log(`\nPlano: salida/ubicacion.svg\nConfirmá el número con la persona y repetí con --espacio --punto ${punto.map(n1).join(',')}${radio===45?'':` --radio ${radio}`} --elegir <número>`);
}
function cuadricula([x,z],r,lista,calles,caminos,casas,numeros){
  const k=1000/(2*r),X=a=>((a-x+r)*k).toFixed(1),Z=b=>((b-z+r)*k).toFixed(1),anillo=a=>a.map(p=>X(p[0])+','+Z(p[1])).join(' ');
  const seguro=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),paso=r>60?20:10,hasta=Math.floor(r/paso)*paso,lineas=[],vistos=new Set();
  const color={'parque o plaza':'#cfe3bd','plaza con piso':'#e2dac9',juegos:'#e8b27a',pasto:'#bfdba5'};
  for(let n=-hasta;n<=hasta;n+=paso)lineas.push(`<path d="M${X(x+n)} 0V1000M0 ${Z(z+n)}H1000" stroke="#2b2d30" stroke-opacity="${n?'.16':'.5'}"/><text x="${X(x+n)}" y="14" text-anchor="middle" font-size="13">${n}</text><text x="4" y="${Z(z+n)}" dy="4" font-size="13">${n}</text>`);
  const nombres=calles.map(([c,a,b])=>{
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(vistos.has(c)||Math.max(Math.abs(m[0]-x),Math.abs(m[1]-z))>r*.85)return '';
    vistos.add(c);
    return `<text x="${X(m[0])}" y="${Z(m[1])}" text-anchor="middle" font-size="15" fill="#333">${seguro(c)}</text>`;
  }).join('');
  mkdirSync(new URL('salida/',RAIZ),{recursive:true});
  writeFileSync(new URL('salida/ubicacion.svg',RAIZ),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" font-family="sans-serif"><rect width="1000" height="1000" fill="#eceff1"/>${[...lista].reverse().map(e=>`<polygon points="${anillo(e.anillo)}" fill="${color[e.tipo]}" stroke="#55713f" stroke-width="2"/>`).join('')}${caminos.map(c=>`<polyline points="${anillo(c.camino)}" fill="none" stroke="${c.autos?'#fff':'#b39a78'}" stroke-width="${((c.autos?7:1.5)*k).toFixed(1)}"/>`).join('')}${casas.map(e=>`<polygon points="${anillo(e.anillo)}" fill="#b9bec4" stroke="#777"/>`).join('')}${lineas.join('')}${nombres}${numeros?lista.map((e,i)=>{const n=e.anillo.length,a=e.anillo.reduce((s,p)=>s+p[0],0)/n,b=e.anillo.reduce((s,p)=>s+p[1],0)/n;return `<text x="${X(a)}" y="${Z(b)}" text-anchor="middle" font-size="26" font-weight="700">${i+1}</text>`;}).join(''):''}<circle cx="500" cy="500" r="6" fill="#d6322b" stroke="#fff" stroke-width="2"/><text x="980" y="36" text-anchor="middle" font-size="18" font-weight="700">N ↑</text></svg>\n`);
}

function plano([x,z],radio,lista,calles){
  const r=radio+15,k=800/(2*r),X=a=>((a-x+r)*k).toFixed(1),Z=b=>((b-z+r)*k).toFixed(1);
  const seguro=t=>String(t).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`),vistos=new Set();
  const lineas=calles.map(([,a,b])=>`<path d="M${X(a[0])} ${Z(a[1])}L${X(b[0])} ${Z(b[1])}" stroke="#fff" stroke-width="${(8*k).toFixed(1)}" stroke-linecap="round"/>`).join('');
  const nombres=calles.map(([c,a,b])=>{
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(vistos.has(c)||Math.max(Math.abs(m[0]-x),Math.abs(m[1]-z))>r*.85)return '';
    vistos.add(c);
    let g=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;if(g>90)g-=180;if(g<=-90)g+=180;
    return `<text transform="translate(${X(m[0])} ${Z(m[1])}) rotate(${g.toFixed(1)})" text-anchor="middle" dy="5" font-size="15" fill="#555">${seguro(c)}</text>`;
  }).join('');
  const casas=lista.map((e,i)=>`<polygon points="${e.anillo.map(p=>X(p[0])+','+Z(p[1])).join(' ')}" fill="${e.ocupado||e.archivo?'#b9bec4':'#f2bf24'}" stroke="#2b2d30" stroke-width="1.5"/><text x="${X(e.centro[0])}" y="${Z(e.centro[1])}" text-anchor="middle" dy="7" font-size="20" font-weight="700">${i+1}</text>`).join('');
  mkdirSync(new URL('salida/',RAIZ),{recursive:true});
  writeFileSync(new URL('salida/ubicacion.svg',RAIZ),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" font-family="sans-serif"><rect width="800" height="800" fill="#dfe3e6"/>${lineas}${casas}${nombres}<circle cx="400" cy="400" r="7" fill="#d6322b" stroke="#fff" stroke-width="2"/><path d="M760 70V30M750 42l10-14 10 14" fill="none" stroke="#2b2d30" stroke-width="3"/><text x="760" y="90" text-anchor="middle" font-size="16">N</text></svg>\n`);
}
await principal().catch(e=>fin(e.message));
