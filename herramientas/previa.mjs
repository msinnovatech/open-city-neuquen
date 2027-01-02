// Las imágenes de un pull request. Lo usa GitHub (.github/workflows/previa.yml).
//
//   node herramientas/previa.mjs sacar 3      baja los aportes del PR 3 y saca sus capturas en salida/
//   node herramientas/previa.mjs mostrar 3    las guarda en la rama "previas" y las pone en el PR
//
// Para mostrar necesita GH_TOKEN. De un PR se leen solo los .json de los aportes, como datos.
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

const RAIZ=new URL('../',import.meta.url),REPO=process.env.GITHUB_REPOSITORY||'msinnovatech/open-city-neuquen',RAMA='previas',MARCA='<!-- vista-previa -->';
export const APORTE=/^(edificios|espacios|personajes)\/([a-z][a-zA-Z0-9-]{1,30})\.json$/,MAXIMO=4;
const CAPTURA=/^([a-z][a-zA-Z0-9-]{1,30})-(frente|izquierda|derecha|norte|este|sur|oeste|arriba)\.jpg$/;
const ORDEN=['arriba','frente','izquierda','derecha','norte','este','sur','oeste'];

/** El comentario del PR: cada lugar, con la primera imagen grande y las demás abajo. */
export function comentario(capturas,base){
  const por=new Map();
  for(const f of capturas){const m=f.match(CAPTURA);if(m)por.set(m[1],[...por.get(m[1])??[],m[2]]);}
  const partes=[...por].map(([id,vistas])=>{
    vistas.sort((a,b)=>ORDEN.indexOf(a)-ORDEN.indexOf(b));
    const foto=(v,ancho)=>`<img src="${base}/${id}-${v}.jpg" width="${ancho}" alt="${id}, ${v}">`;
    return `### ${id}\n\n${foto(vistas[0],820)}\n\n${vistas.slice(1).map(v=>foto(v,400)).join(' ')}`;
  });
  return `${MARCA}\n## Así queda en el juego\n\n${partes.join('\n\n')}\n`;
}

async function api(ruta,opciones={}){
  const r=await fetch(`https://api.github.com/repos/${REPO}/${ruta}`,{...opciones,headers:{...process.env.GH_TOKEN?{Authorization:`Bearer ${process.env.GH_TOKEN}`}:{},Accept:'application/vnd.github+json',...opciones.headers},signal:AbortSignal.timeout(60_000)});
  if(!r.ok)throw Object.assign(Error(`GitHub respondió ${r.status} para ${ruta}`),{status:r.status});
  return r.status===204?null:opciones.texto?r.text():r.json();
}
const correr=(...args)=>{if(spawnSync(process.execPath,args,{cwd:fileURLToPath(RAIZ),stdio:'inherit',env:{...process.env,GH_TOKEN:''}}).status)throw Error(`Falló ${args.slice(0,2).join(' ')}`);};

async function sacar(pr){
  const {head}=await api(`pulls/${pr}`),archivos=(await api(`pulls/${pr}/files?per_page=100`)).filter(f=>f.status!=='removed'&&APORTE.test(f.filename)).slice(0,MAXIMO);
  if(!archivos.length)return console.log('No trae aportes para mostrar.');
  rmSync(new URL('salida/',RAIZ),{recursive:true,force:true});
  for(const {filename} of archivos){
    const texto=await api(`contents/${filename}?ref=${head.sha}`,{texto:true,headers:{Accept:'application/vnd.github.raw+json'}});
    mkdirSync(new URL(filename.split('/')[0]+'/',RAIZ),{recursive:true});
    writeFileSync(new URL(filename,RAIZ),texto);
  }
  for(const {filename} of archivos){
    correr('herramientas/validar.mjs',filename);
    correr('herramientas/probar.mjs',filename.match(APORTE)[2],'--sacar');
  }
}

async function mostrar(pr){
  const carpeta=new URL('salida/',RAIZ),fotos=existsSync(carpeta)?readdirSync(carpeta).filter(f=>CAPTURA.test(f)).slice(0,MAXIMO*5):[];
  if(!fotos.length)return console.log('No hay capturas.');
  const arbol=[],lugar=`pr-${pr}/${Date.now()}`;
  for(const f of fotos){
    const bytes=readFileSync(new URL(f,carpeta));
    if(bytes.length>2e6||bytes[0]!==0xff||bytes[1]!==0xd8)throw Error(`${f} no es una captura`);
    const {sha}=await api('git/blobs',{method:'POST',body:JSON.stringify({content:bytes.toString('base64'),encoding:'base64'})});
    arbol.push({path:`${lugar}/${f}`,mode:'100644',type:'blob',sha});
  }
  // La rama guarda solo imágenes y nace sin historia: no suma peso a quien clona la principal.
  const punta=await api(`git/ref/heads/${RAMA}`).catch(e=>{if(e.status===404)return null;throw e;});
  const {sha:tree}=await api('git/trees',{method:'POST',body:JSON.stringify({tree:arbol,...punta?{base_tree:punta.object.sha}:{}})});
  const {sha}=await api('git/commits',{method:'POST',body:JSON.stringify({message:`Vista previa del PR ${pr}`,tree,parents:punta?[punta.object.sha]:[]})});
  await (punta?api(`git/refs/heads/${RAMA}`,{method:'PATCH',body:JSON.stringify({sha})}):api('git/refs',{method:'POST',body:JSON.stringify({ref:`refs/heads/${RAMA}`,sha})}));
  const body=JSON.stringify({body:comentario(fotos,`https://raw.githubusercontent.com/${REPO}/${sha}/${lugar}`)});
  const previo=(await api(`issues/${pr}/comments?per_page=100`)).find(c=>c.user.type==='Bot'&&c.body.startsWith(MARCA));
  await (previo?api(`issues/comments/${previo.id}`,{method:'PATCH',body}):api(`issues/${pr}/comments`,{method:'POST',body}));
  console.log(`${fotos.length} imágenes en el PR ${pr}.`);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [que,pr]=process.argv.slice(2);
  if(!['sacar','mostrar'].includes(que)||!/^\d{1,6}$/.test(pr??'')){console.error('Uso: node herramientas/previa.mjs sacar|mostrar <número de PR>');process.exit(2);}
  await (que==='sacar'?sacar:mostrar)(pr);
}
