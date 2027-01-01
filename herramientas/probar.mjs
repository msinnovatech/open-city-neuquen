// El juego publicado, con tus archivos puestos encima. Nada de lo tuyo sale de esta computadora.
//
//   node herramientas/probar.mjs miEdificio           lo abre parado frente al edificio
//   node herramientas/probar.mjs miEdificio --puerto 8160
//
// Saca tres capturas solas (de frente, desde la izquierda y desde la derecha) y las deja en
// salida/, para compararlas con las fotos. Ctrl+C para terminar.
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {cleanPlace} from '../formato/cities/neuquen/place-format.js';
import {cleanCharacter} from '../formato/src/characters.js';
import {CIUDAD,JUEGO} from './juego.mjs';

const RAIZ=new URL('../',import.meta.url),fin=t=>{console.log(t);process.exit(1);};
const {values:v,positionals:[id]}=parseArgs({allowPositionals:true,options:{puerto:{type:'string',default:'8150'}}});
const ids=carpeta=>readdirSync(new URL(carpeta+'/',RAIZ)).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5));
const edificios=ids('edificios'),personajes=ids('personajes'),puerto=Number(v.puerto);
if(!id||![...edificios,...personajes].includes(id))fin(`Decime cuál: node herramientas/probar.mjs <id>\n  ${[...edificios,...personajes].join(', ')}`);
if(!(puerto>1023&&puerto<65536))fin('--puerto va de 1024 a 65535');

const esLugar=edificios.includes(id),archivo=new URL(`${esLugar?'edificios':'personajes'}/${id}.json`,RAIZ);
const leer=()=>{const crudo=JSON.parse(readFileSync(archivo,'utf8'));return esLugar?cleanPlace(crudo):cleanCharacter(crudo);};
let limpio;
try{limpio=leer();}catch(e){fin(`${id}.json no está listo: ${e.message}\nProbá: node herramientas/validar.mjs`);}
if(esLugar){
  const r=await fetch(`${JUEGO}/${CIUDAD}place-format.js`).catch(e=>fin(`No pude abrir el juego (${JUEGO}): ${e.message}`));
  if(!r.ok)fin('El juego publicado todavía no lee edificios de este repo. La vista previa va a andar cuando se despliegue esa versión; mientras tanto, validar.mjs sí funciona.');
  if(await r.text()!==readFileSync(new URL('formato/cities/neuquen/place-format.js',RAIZ),'utf8'))console.log('Aviso: el juego publicado y este repo tienen versiones distintas de las reglas. Actualizá el repo con git pull.');
}

/** Tres miradas: de frente y a 40 grados de cada lado. */
function miradas(){
  limpio=leer();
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

const TIPO={'.json':'application/json; charset=utf-8'};
const propio=new Map([...edificios.map(e=>[`/${CIUDAD}places/${e}.json`,`edificios/${e}.json`]),...personajes.map(p=>[`/${CIUDAD}characters/${p}.json`,`personajes/${p}.json`])]);
const servidor=createServer(async(req,res)=>{
  const responder=(codigo,tipo,cuerpo)=>{res.writeHead(codigo,{'Content-Type':tipo,'Cache-Control':'no-store'});res.end(cuerpo);};
  try{
    // Solo para quien abrió esta dirección: otra página del navegador no puede usar este servidor.
    if(![`127.0.0.1:${puerto}`,`localhost:${puerto}`].includes(req.headers.host))return responder(403,'text/plain','no');
    const ruta=new URL(req.url,'http://x').pathname;
    if(req.method==='POST'&&/^\/_captura\/(frente|izquierda|derecha)$/.test(ruta)&&req.headers['x-open-city']==='captura'){
      const partes=[];let peso=0;
      for await(const p of req){peso+=p.length;if(peso>8e6)return responder(413,'text/plain','grande');partes.push(p);}
      const nombre=`${id}-${ruta.split('/').at(-1)}.jpg`;
      mkdirSync(new URL('salida/',RAIZ),{recursive:true});
      writeFileSync(new URL('salida/'+nombre,RAIZ),Buffer.concat(partes));
      console.log(`  captura: salida/${nombre}`);
      return responder(200,TIPO['.json'],'{}');
    }
    // Lo del servidor del juego (jugadores, tiempos, reportes) no se toca desde una prueba.
    if(!['GET','HEAD'].includes(req.method)||ruta.startsWith('/api/')||ruta.startsWith('/admin'))return responder(404,'text/plain','no');
    if(propio.has(ruta)&&existsSync(new URL(propio.get(ruta),RAIZ)))return responder(200,TIPO['.json'],readFileSync(new URL(propio.get(ruta),RAIZ)));
    const r=await fetch(JUEGO+ruta,{signal:AbortSignal.timeout(60_000)}),tipo=r.headers.get('content-type')??'application/octet-stream';
    if(!r.ok)return responder(r.status,'text/plain','');
    if(ruta===`/${CIUDAD}manifest.json`){
      const m=await r.json();
      m.facades=[...new Set([...m.facades??[],...edificios])];m.characters=[...new Set([...m.characters??[],...personajes])];
      return responder(200,tipo,JSON.stringify(m));
    }
    if(ruta==='/'||ruta==='/index.html')return responder(200,tipo,(await r.text()).replace('</body>',()=>agregado()+'</body>'));
    responder(200,tipo,Buffer.from(await r.arrayBuffer()));
  }catch(e){if(!res.headersSent)responder(502,'text/plain',String(e.message));}
});
servidor.on('error',e=>fin(e.code==='EADDRINUSE'?`El puerto ${puerto} está ocupado: probá con --puerto ${puerto+1}`:e.message));
servidor.listen(puerto,'127.0.0.1',()=>console.log(`Abrí  http://127.0.0.1:${puerto}/?menu=0&time=day\nLa primera vez tarda. Si cambiás el archivo, recargá la página.`));
