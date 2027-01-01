// Revisa edificios y personajes con las mismas reglas que usa el juego.
//
//   node herramientas/validar.mjs                 todos
//   node herramientas/validar.mjs edificios/x.json
//     --sin-red          no busca los edificios en el mapa publicado
//     --raiz <carpeta>   revisa los archivos de otra carpeta (así lo usa GitHub)
//     --cambios <lista>  archivos que toca un PR, separados por un byte 0
//
// Termina con 0 si está todo bien y con 1 si hay algo para corregir.
import {appendFileSync,existsSync,lstatSync,readFileSync,readdirSync} from 'node:fs';
import {basename,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {cleanPlace,LIMITS} from '../formato/cities/neuquen/place-format.js';
import {wall} from '../formato/cities/neuquen/facade.js';
import {cleanCharacter} from '../formato/src/characters.js';
import {edificiosCerca,paredes} from './juego.mjs';

const AQUI=fileURLToPath(new URL('..',import.meta.url)),PESO=60_000;
const TIPOS={edificios:cleanPlace,personajes:cleanCharacter};
const ocupados=JSON.parse(readFileSync(join(AQUI,'formato/ocupados.json')));
const nombres=JSON.parse(readFileSync(join(AQUI,'formato/nombres.json')));
const mal=texto=>{throw Error(texto);};
const igual=([x,z],[u,v])=>Math.hypot(x-u,z-v)<.2;

/** Todo lo que se va a leer en el juego: lo mira una persona. */
export function textos(v,clave=''){
  if(typeof v==='string')return ['text','name','author','what','who','knows','again'].includes(clave)?[v]:[];
  if(Array.isArray(v))return v.flatMap(x=>textos(x,clave));
  return v&&typeof v==='object'?Object.entries(v).flatMap(([k,x])=>textos(x,k)):[];
}
const CONTACTO=[[/https?:|www\.|\.(com|net|org|ar)\b/i,'una dirección web'],[/@/,'un usuario o un email'],[/(\d[\s.-]?){7,}/,'un teléfono o un documento']];

export function revisarTexto(crudo){
  for(const t of textos(crudo))for(const [forma,que] of CONTACTO)if(forma.test(t))mal(`el texto "${t}" tiene ${que}, y eso no va en el juego`);
}

/** Lo que un edificio dibuja, contra el edificio real del mapa. */
export function revisarDibujo(lugar,edificio){
  const cajas=[],h={put:(...a)=>cajas.push(a),signs:[],pictures:[],lamps:[]},marco=p=>wall(p,0,h),b={height:edificio.alto,ring:edificio.anillo};
  lugar.draw(Object.values(lugar.ends).map(marco),b,marco);
  const total=cajas.length+h.lamps.length,[x0,z0,x1,z1]=edificio.caja;
  if(!total)mal('no dibuja nada');
  if(total>LIMITS.boxes)mal(`usa ${total} cajas y el máximo es ${LIMITS.boxes}: el juego se pondría lento`);
  for(const [x,y,z,w,alto,t] of [...cajas,...h.lamps]){
    if(!(w>0&&alto>0&&t>0))mal('hay una pieza con una medida de cero o negativa');
    if(x<x0-8||x>x1+8||z<z0-8||z>z1+8||Math.max(w,t)>Math.max(x1-x0,z1-z0)+16)mal('hay una pieza a más de 8 m del edificio');
    if(y+alto/2>Math.max(edificio.alto+16,12)||y-alto/2<-5)mal(`hay una pieza a ${Math.round(y)} m de altura y el edificio tiene ${edificio.alto} m`);
  }
  return total;
}

async function revisarLugar(lugar,otros){
  const puntas=Object.values(lugar.ends),[a,b]=puntas[0];
  const cerca=await edificiosCerca([(a[0]+b[0])/2,(a[1]+b[1])/2],120);
  const suyos=cerca.filter(e=>puntas.flat().every(p=>e.anillo.some(q=>igual(p,q))));
  if(suyos.length!==1)mal(suyos.length?'esas paredes son de más de un edificio: sumá otra pared en "walls"':'esas paredes no son de ningún edificio del mapa: copialas de herramientas/ubicar.mjs');
  const [e]=suyos;
  for(const [nombre,[p,q]] of Object.entries(lugar.ends)){
    if(paredes(e.anillo).some(w=>igual(w.puntas[0],q)&&igual(w.puntas[1],p)))mal(`la pared "${nombre}" está al revés: va de izquierda a derecha, vista desde la calle`);
  }
  if(ocupados.some(p=>Math.hypot(p[0]-e.centro[0],p[1]-e.centro[1])<.3))mal('ese edificio ya está hecho a mano en el juego: abrí un issue para mejorarlo');
  const repetido=otros.find(o=>o.id!==lugar.id&&Object.values(o.ends).flat().every(p=>e.anillo.some(q=>igual(p,q))));
  if(repetido)mal(`ese edificio ya lo hizo ${repetido.id}.json`);
  return revisarDibujo(lugar,e);
}

function leer(ruta){
  const s=lstatSync(ruta);
  if(!s.isFile())mal('no es un archivo común');
  if(s.size>PESO)mal(`pesa ${s.size} bytes y el máximo es ${PESO}`);
  try{return JSON.parse(readFileSync(ruta,'utf8'));}catch(e){mal('no es un JSON válido: '+e.message);}
}

async function principal(){
  const {values:v,positionals}=parseArgs({allowPositionals:true,options:{'sin-red':{type:'boolean'},raiz:{type:'string',default:AQUI},cambios:{type:'string'}}});
  const raiz=resolve(v.raiz),informe=[];let fallas=0;
  const decir=t=>{console.log(t);informe.push(t);};
  let pedidos=positionals;
  if(v.cambios){
    const todos=readFileSync(v.cambios,'utf8').split('\0').filter(Boolean),propios=todos.filter(f=>/^(edificios|personajes)\/[a-z][a-zA-Z0-9-]{1,30}\.json$/.test(f));
    const ajenos=todos.filter(f=>!propios.includes(f));
    if(ajenos.length){fallas++;decir(`✗ Este PR toca archivos que no son aportes y los decide quien mantiene el repo: ${ajenos.slice(0,10).map(f=>JSON.stringify(f)).join(', ')}`);}
    // Uno borrado no está para revisar, pero lo tiene que ver una persona.
    for(const f of propios.filter(f=>!existsSync(join(raiz,f))))decir(`! Borra ${f}`);
    pedidos=propios.filter(f=>existsSync(join(raiz,f)));
  }else if(!pedidos.length)pedidos=Object.keys(TIPOS).flatMap(t=>readdirSync(join(raiz,t)).filter(f=>!f.startsWith('.')).map(f=>`${t}/${f}`));
  const otros=readdirSync(join(raiz,'edificios')).filter(f=>f.endsWith('.json')).flatMap(f=>{try{return [cleanPlace(leer(join(raiz,'edificios',f)))];}catch{return [];}});
  for(const pedido of pedidos){
    const ruta=resolve(raiz,pedido),tipo=basename(resolve(ruta,'..'));
    try{
      if(!Object.hasOwn(TIPOS,tipo))mal('tiene que estar en edificios/ o en personajes/');
      const crudo=leer(ruta),limpio=TIPOS[tipo](crudo);
      if(basename(ruta)!==limpio.id+'.json')mal(`el archivo se tiene que llamar ${limpio.id}.json, como su "id"`);
      if(tipo==='edificios'&&nombres.includes(limpio.id))mal(`el juego ya tiene un lugar que se llama "${limpio.id}": elegí otro "id"`);
      revisarTexto(crudo);
      const cajas=tipo==='edificios'&&!v['sin-red']?await revisarLugar(limpio,otros):null;
      decir(`✓ ${tipo}/${limpio.id}.json${cajas?`, ${cajas} cajas`:''}`);
      decir(`    Textos para mirar: ${textos(crudo).map(t=>JSON.stringify(t)).join(' · ')}`);
    }catch(e){fallas++;decir(`✗ ${JSON.stringify(pedido)}: ${e.message.replace(/^bad (place|character): /,'hay que corregir ')}`);}
  }
  decir(fallas?`\n${fallas} para corregir.`:`\nTodo bien: ${pedidos.length} archivos.`);
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,'```text\n'+informe.join('\n').replaceAll('```',"'''")+'\n```\n');
  process.exitCode=fallas?1:0;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await principal();
