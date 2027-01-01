// Encuentra el edificio de una foto, aunque la foto no diga dónde se sacó.
//
//   node herramientas/ubicar.mjs "San Martín 450"           calle y altura
//   node herramientas/ubicar.mjs "Alberdi y Santa Fe"       esquina
//   node herramientas/ubicar.mjs --coordenadas -38.95,-68.06
//   node herramientas/ubicar.mjs --punto 17,232             metros del juego
//     --radio 60       mira más lejos (45 m si no se dice)
//     --elegir 3       da las paredes del número 3, listas para el archivo
//
// Dibuja el plano numerado en salida/ubicacion.svg: se abre con el navegador.
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {bajar,callesCerca,CIUDAD,desdeCoordenadas,direccion,edificiosCerca,paredes,pie} from './juego.mjs';

const RAIZ=new URL('../',import.meta.url);
const fin=(texto,codigo=1)=>{console.log(texto);process.exit(codigo);};
let pedido;
try{
  // Una latitud de Neuquén empieza con "-": se une a su opción para que no parezca otra.
  const args=process.argv.slice(2);
  for(let i=0;i<args.length-1;i++)if(['--coordenadas','--punto'].includes(args[i]))args.splice(i,2,`${args[i]}=${args[i+1]}`);
  pedido=parseArgs({args,allowPositionals:true,options:{coordenadas:{type:'string'},punto:{type:'string'},radio:{type:'string',default:'45'},elegir:{type:'string'}}});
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
    if(!hallados.length)fin(`No encontré "${texto}". Probá con otra altura, con una esquina ("Alberdi y Santa Fe") o con --coordenadas.`);
    if(hallados.length>1)fin(`Hay ${hallados.length} lugares posibles. Preguntá cuál es y seguí con --punto:\n`+hallados.map(h=>`  ${h.calle}  →  --punto ${h.punto.map(n1).join(',')}`).join('\n'),0);
    punto=hallados[0].punto;nombre=`${texto} (${hallados[0].calle})`;
  }else fin('Falta el lugar: una dirección, una esquina, --coordenadas o --punto.',2);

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
