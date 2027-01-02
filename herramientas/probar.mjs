// El juego publicado, con tus archivos puestos encima. Nada de lo tuyo sale de esta computadora.
//
//   node herramientas/probar.mjs miEdificio           lo abre parado frente al edificio
//   node herramientas/probar.mjs miEdificio --sacar     saca las capturas solo, sin abrir nada, y termina
//   node herramientas/probar.mjs miEdificio --puerto 8160
//   node herramientas/probar.mjs miPlaza --desde "-8,-17,148" --desde "26,-10,246"
//
// En una plaza, --desde dice dónde se paró quien sacó cada foto: x, z (metros desde "at") y rumbo al que
// miraba (0 norte, 90 este). Sin eso, la mira desde los cuatro lados. Siempre saca una desde arriba.
//
// Saca solo las capturas (de un edificio: de frente, desde la izquierda y desde la derecha) y las deja en
// salida/, para compararlas con las fotos. Ctrl+C para terminar.
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {cleanPlace} from '../formato/cities/neuquen/place-format.js';
import {cleanSpace} from '../formato/cities/neuquen/space-format.js';
import {cleanCharacter} from '../formato/src/characters.js';
import {CIUDAD,JUEGO} from './juego.mjs';

const RAIZ=new URL('../',import.meta.url),fin=t=>{console.log(t);process.exit(1);};
// Un --desde puede empezar con "-": se une a su opción para que no parezca otra.
const args=process.argv.slice(2);
for(let i=0;i<args.length-1;i++)if(args[i]==='--desde')args.splice(i,2,`--desde=${args[i+1]}`);
const {values:v,positionals:[id]}=parseArgs({args,allowPositionals:true,options:{puerto:{type:'string',default:'8150'},desde:{type:'string',multiple:true},sacar:{type:'boolean'}}});
const ids=carpeta=>!existsSync(new URL(carpeta+'/',RAIZ))?[]:readdirSync(new URL(carpeta+'/',RAIZ)).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5));
const edificios=ids('edificios'),personajes=ids('personajes'),espacios=ids('espacios'),puerto=Number(v.puerto);
const todos=[...edificios,...espacios,...personajes];
if(!id||!todos.includes(id))fin(`Decime cuál: node herramientas/probar.mjs <id>\n  ${todos.join(', ')}`);
if(!(puerto>1023&&puerto<65536))fin('--puerto va de 1024 a 65535');

const esLugar=edificios.includes(id),esEspacio=espacios.includes(id),archivo=new URL(`${esLugar?'edificios':esEspacio?'espacios':'personajes'}/${id}.json`,RAIZ);
const leer=()=>(esLugar?cleanPlace:esEspacio?cleanSpace:cleanCharacter)(JSON.parse(readFileSync(archivo,'utf8')));
const desde=(v.desde??[]).slice(0,8).map(t=>{const n=t.split(',').map(Number);return n.length===3&&n.every(Number.isFinite)?n:fin('--desde son tres números: x,z,rumbo');});
if(desde.length&&!esEspacio)fin('--desde es para plazas y otros espacios');
let limpio;
try{limpio=leer();}catch(e){fin(`${id}.json no está listo: ${e.message}\nProbá: node herramientas/validar.mjs`);}
if(esLugar||esEspacio){
  const reglas=esLugar?'place-format.js':'space-format.js',r=await fetch(`${JUEGO}/${CIUDAD}${reglas}`).catch(e=>fin(`No pude abrir el juego (${JUEGO}): ${e.message}`));
  if(!r.ok)fin('El juego publicado todavía no lee este tipo de archivo. La vista previa va a andar cuando se despliegue esa versión; mientras tanto, validar.mjs sí funciona.');
  if(await r.text()!==readFileSync(new URL('formato/cities/neuquen/'+reglas,RAIZ),'utf8'))console.log('Aviso: el juego publicado y este repo tienen versiones distintas de las reglas. Actualizá el repo con git pull.');
}

/** Desde donde se sacaron las fotos, o desde los cuatro lados y desde arriba. */
function miradasDeEspacio(){
  const [x0,z0]=limpio.at,rad=Math.PI/180,vista=(nombre,x,z,rumbo,height,pitch)=>({nombre,vista:{camera:{x,z,height,yaw:rumbo,pitch},look:{x:x+20*Math.sin(rumbo*rad),z:z-20*Math.cos(rumbo*rad)}}});
  // Lo dibujado, y no el área: una plaza grande puede tener los juegos en una punta.
  const xs=[],zs=[],ver=([x,z])=>{xs.push(x);zs.push(z);};
  limpio.draw({ground(){},plate(q){q.forEach(([x,,z])=>ver([x,z]));},tube(q){q.forEach(([x,,z])=>ver([x,z]));},box(f,[x,,z]){ver([x,z]);},text(t,[x,,z]){ver([x,z]);},solid(){}});
  if(!xs.length)for(const p of limpio.area)ver(p);
  const medio=a=>(Math.min(...a)+Math.max(...a))/2,mx=medio(xs),mz=medio(zs),r=Math.max(8,Math.min(60,Math.hypot(Math.max(...xs)-mx,Math.max(...zs)-mz)+6));
  const arriba=vista('arriba',mx-Math.sin(.6)*r,mz+Math.cos(.6)*r,.6/rad,r*.85,38);
  if(desde.length)return [...desde.map(([x,z,rumbo],i)=>vista(`foto${i+1}`,x0+x,z0+z,rumbo,1.7,0)),arriba];
  return [['norte',180],['este',270],['sur',0],['oeste',90]].map(([n,g])=>vista(n,mx-Math.sin(g*rad)*r,mz+Math.cos(g*rad)*r,g,2.2,4)).concat(arriba);
}
/** Tres miradas: de frente y a 40 grados de cada lado. */
function miradas(){
  limpio=leer();
  if(esEspacio)return miradasDeEspacio();
  let medio,afuera,ancho;
  if(esLugar){
    const [[a,b]]=Object.values(limpio.ends).sort(([p,q],[r,s])=>Math.hypot(r[0]-s[0],r[1]-s[1])-Math.hypot(p[0]-q[0],p[1]-q[1]));
    ancho=Math.hypot(b[0]-a[0],b[1]-a[1]);medio=[(a[0]+b[0])/2,(a[1]+b[1])/2];afuera=Math.atan2((b[0]-a[0])/ancho,-(b[1]-a[1])/ancho);
  }else{medio=Object.values(limpio.places)[0];afuera=0;ancho=4;}
  const lejos=Math.min(24,Math.max(esLugar?13:5,ancho*1.1));
  return [['frente',0],['izquierda',-.7],['derecha',.7]].map(([nombre,giro])=>{
    // afuera: ángulo de la normal, medido desde +x hacia +z. La izquierda es la de quien mira el frente.
    const g=afuera-giro,x=medio[0]+Math.cos(g)*lejos,z=medio[1]+Math.sin(g)*lejos;
    return {nombre,vista:{camera:{x,z,height:esLugar?2.2:1.8,yaw:Math.atan2(medio[0]-x,z-medio[1])*180/Math.PI,pitch:esLugar?8:-4},look:{x:medio[0],z:medio[1]}}};
  });
}
const agregado=()=>`<script type="module">
const miradas=${JSON.stringify(miradas())},espera=ms=>new Promise(r=>setTimeout(r,ms));
while(!window.City?.ready)await espera(200);
await City.ready;
for(const {nombre,vista} of [...miradas.slice(1),miradas[0]]){
  City.goToView(vista);
  for(let quieto=0,i=0;quieto<8&&i<600;i++){quieto=City.debug.tilesLeft()===0?quieto+1:0;await espera(250);}
  const foto=await City.capture(1280);
  await fetch('/_captura/'+nombre,{method:'POST',headers:{'X-Open-City':'captura'},body:foto});
}
</script>`;

const faltan=new Set(miradas().map(m=>m.nombre));
let alTerminar=()=>{};

const TIPO={'.json':'application/json; charset=utf-8'};
const propio=new Map([...edificios.map(e=>[`/${CIUDAD}places/${e}.json`,`edificios/${e}.json`]),...espacios.map(e=>[`/${CIUDAD}spaces/${e}.json`,`espacios/${e}.json`]),...personajes.map(p=>[`/${CIUDAD}characters/${p}.json`,`personajes/${p}.json`])]);
const servidor=createServer(async(req,res)=>{
  const responder=(codigo,tipo,cuerpo)=>{res.writeHead(codigo,{'Content-Type':tipo,'Cache-Control':'no-store'});res.end(cuerpo);};
  try{
    // Solo para quien abrió esta dirección: otra página del navegador no puede usar este servidor.
    if(![`127.0.0.1:${puerto}`,`localhost:${puerto}`].includes(req.headers.host))return responder(403,'text/plain','no');
    const ruta=new URL(req.url,'http://x').pathname;
    if(req.method==='POST'&&/^\/_captura\/(frente|izquierda|derecha|norte|este|sur|oeste|arriba|foto[1-8])$/.test(ruta)&&req.headers['x-open-city']==='captura'){
      const partes=[];let peso=0;
      for await(const p of req){peso+=p.length;if(peso>8e6)return responder(413,'text/plain','grande');partes.push(p);}
      const nombre=`${id}-${ruta.split('/').at(-1)}.jpg`;
      mkdirSync(new URL('salida/',RAIZ),{recursive:true});
      writeFileSync(new URL('salida/'+nombre,RAIZ),Buffer.concat(partes));
      console.log(`  captura: salida/${nombre}`);
      responder(200,TIPO['.json'],'{}');
      faltan.delete(ruta.split('/').at(-1));
      if(!faltan.size)alTerminar();
      return;
    }
    // Lo del servidor del juego (jugadores, tiempos, reportes) no se toca desde una prueba.
    if(!['GET','HEAD'].includes(req.method)||ruta.startsWith('/api/')||ruta.startsWith('/admin'))return responder(404,'text/plain','no');
    if(propio.has(ruta)&&existsSync(new URL(propio.get(ruta),RAIZ)))return responder(200,TIPO['.json'],readFileSync(new URL(propio.get(ruta),RAIZ)));
    const r=await fetch(JUEGO+ruta,{signal:AbortSignal.timeout(60_000)}),tipo=r.headers.get('content-type')??'application/octet-stream';
    if(!r.ok)return responder(r.status,'text/plain','');
    if(ruta===`/${CIUDAD}manifest.json`){
      const m=await r.json();
      m.facades=[...new Set([...m.facades??[],...edificios])];m.spaces=[...new Set([...m.spaces??[],...espacios])];m.characters=[...new Set([...m.characters??[],...personajes])];
      return responder(200,tipo,JSON.stringify(m));
    }
    if(ruta==='/'||ruta==='/index.html')return responder(200,tipo,(await r.text()).replace('</body>',()=>agregado()+'</body>'));
    responder(200,tipo,Buffer.from(await r.arrayBuffer()));
  }catch(e){if(!res.headersSent)responder(502,'text/plain',String(e.message));}
});
servidor.on('error',e=>fin(e.code==='EADDRINUSE'?`El puerto ${puerto} está ocupado: probá con --puerto ${puerto+1}`:e.message));
/** El Chrome, Chromium o Edge que ya está instalado. CHROME=<ruta> usa otro. */
function navegador(){
  const {CHROME,PROGRAMFILES='C:\\Program Files',LOCALAPPDATA=''}=process.env,x86=process.env['PROGRAMFILES(X86)']??'C:\\Program Files (x86)';
  const rutas=[CHROME,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ...[PROGRAMFILES,x86,LOCALAPPDATA].flatMap(d=>[join(d,'Google/Chrome/Application/chrome.exe'),join(d,'Microsoft/Edge/Application/msedge.exe')])].filter(r=>r&&existsSync(r));
  return rutas[0]??['google-chrome','google-chrome-stable','chromium','chromium-browser','microsoft-edge'].find(n=>spawnSync(n,['--version']).status===0);
}
function sacar(direccion){
  const chrome=navegador();
  if(!chrome)fin(`No encontré Chrome ni Edge. Corré sin --sacar y abrí ${direccion} en tu navegador.`);
  const perfil=mkdtempSync(join(tmpdir(),'probar-'));
  const p=spawn(chrome,['--headless=new','--enable-unsafe-swiftshader','--mute-audio','--no-first-run',...process.env.CI?['--no-sandbox']:[],`--user-data-dir=${perfil}`,'--window-size=960,620',direccion],{stdio:'ignore'});
  const cerrar=codigo=>{
    p.off('exit',murio);
    p.once('exit',()=>{try{rmSync(perfil,{recursive:true,force:true,maxRetries:5,retryDelay:200});}catch{}process.exit(codigo);});
    p.kill();
  };
  // Si el navegador se cierra solo, no hay nada que esperar.
  const murio=()=>fin('El navegador se cerró antes de terminar. Corré sin --sacar y abrí la dirección en tu navegador.');
  p.on('exit',murio);
  p.on('error',e=>fin(`No pude abrir el navegador: ${e.message}`));
  alTerminar=()=>cerrar(0);
  setTimeout(()=>{console.log(`No llegaron todas las capturas en 15 minutos. Faltan: ${[...faltan].join(', ')}`);cerrar(1);},15*60_000).unref();
}
servidor.listen(puerto,'127.0.0.1',()=>{
  const direccion=`http://127.0.0.1:${puerto}/?menu=0&time=day`;
  if(v.sacar){console.log('Sacando las capturas. Puede tardar unos minutos.');sacar(direccion);}
  else console.log(`Abrí  ${direccion}\nLa primera vez tarda. Si cambiás el archivo, recargá la página.`);
});
