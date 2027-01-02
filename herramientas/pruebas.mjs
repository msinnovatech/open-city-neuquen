// node --test herramientas/pruebas.mjs   (sin red)
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cpSync,mkdtempSync,readFileSync,readdirSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {cleanPlace} from '../formato/cities/neuquen/place-format.js';
import {cleanSpace} from '../formato/cities/neuquen/space-format.js';
import {anchoDeCalle,distancia,paredes,simple} from './juego.mjs';
import {APORTE,comentario} from './previa.mjs';
import {revisarDibujo,revisarSolidos,revisarTexto,textos} from './validar.mjs';

const RAIZ=fileURLToPath(new URL('..',import.meta.url)),leer=f=>JSON.parse(readFileSync(join(RAIZ,f)));
const correr=(raiz,...mas)=>spawnSync(process.execPath,[join(RAIZ,'herramientas/validar.mjs'),'--sin-red','--raiz',raiz,...mas],{encoding:'utf8',env:{...process.env,GITHUB_STEP_SUMMARY:''}});
const copia=()=>{const d=mkdtempSync(join(tmpdir(),'aporte-'));for(const c of ['edificios','espacios','personajes'])cpSync(join(RAIZ,c),join(d,c),{recursive:true});return d;};

test('todo lo que está en el repo pasa la revisión',()=>{const r=correr(RAIZ);assert.equal(r.status,0,r.stdout);});

test('las paredes salen de izquierda a derecha vistas desde afuera, venga como venga el mapa',()=>{
  const cuadrado=[[0,0],[10,0],[10,10],[0,10]];
  for(const anillo of [cuadrado,[...cuadrado].reverse()]){
    const sur=paredes(anillo).find(p=>p.centro[1]===10);
    assert.deepEqual(sur.puntas,[[0,10],[10,10]]);// mirando al norte, el oeste queda a la izquierda
    assert.deepEqual(sur.afuera.map(v=>v+0),[0,1]);
  }
});

test('los nombres de calles se comparan sin acentos ni abreviaturas',()=>{
  assert.equal(simple('Av. Gral. San Martín'),'avenida general san martin');
  assert.equal(distancia([0,5],[-10,0],[10,0]),5);
});

test('un texto con contacto no entra, y todos los textos se muestran',()=>{
  const c=leer('edificios/columbia.json');
  assert(textos(c).includes('BANCO COLUMBIA'));
  for(const t of ['WWW.X.COM','llamá 299 555 1234','@usuario','http://a'])assert.throws(()=>revisarTexto({parts:[{text:t}]}),/no va en el juego/,t);
  revisarTexto(c);
});

test('un dibujo lejos, muy alto o muy pesado no entra',()=>{
  const e={alto:6,anillo:[[0,0],[0,10],[10,10],[10,0]],caja:[0,0,10,10]};
  const lugar=parte=>cleanPlace({id:'prueba',name:'Prueba',walls:{frente:[[0,10],[10,10]]},parts:[].concat(parte)});
  const caja={part:'box',wall:'frente',y:2,out:.1,size:[1,1,.1],colour:'white'};
  assert.equal(revisarDibujo(lugar(caja),e),1);
  for(const [cambio,aviso] of [[{out:30},/8 m/],[{y:60},/altura/],[{size:[90,1,.1]},/8 m/],[{size:['w-20',1,.1]},/negativa/]])assert.throws(()=>revisarDibujo(lugar({...caja,...cambio}),e),aviso);
  const muchas={from:-4,to:4,count:60};
  assert.throws(()=>revisarDibujo(lugar(Array(3).fill({...caja,x:muchas,y:{from:1,to:5,count:20}})),e),/cajas/);
});

test('un PR solo puede tocar edificios, espacios y personajes',()=>{
  const d=copia(),lista=join(d,'lista');
  const pr=(...archivos)=>{writeFileSync(lista,archivos.join('\0')+'\0');return correr(d,'--cambios',lista);};
  assert.equal(pr('edificios/columbia.json','espacios/plazaDelPerro.json').status,0);
  for(const f of ['herramientas/validar.mjs','.github/workflows/validar.yml','CLAUDE.md','edificios/../CLAUDE.md','edificios/x/y.json','edificios/foto.jpg','espacios/plano.svg','.claude/settings.json'])assert.equal(pr(f).status,1,f);
  const r=pr('edificios/yaNoEsta.json');
  assert.equal(r.status,0);assert.match(r.stdout,/Borra/);
});

test('un archivo que no es un archivo, o que tiene otra cosa adentro, no entra',()=>{
  const d=copia();
  symlinkSync('/etc/hostname',join(d,'edificios/enlace.json'));
  writeFileSync(join(d,'edificios/otro.json'),readFileSync(join(d,'edificios/columbia.json')));
  writeFileSync(join(d,'personajes/roto.json'),'{');
  const r=correr(d);
  assert.equal(r.status,1);
  assert.match(r.stdout,/no es un archivo común/);assert.match(r.stdout,/se tiene que llamar columbia/);assert.match(r.stdout,/no es un JSON/);
  assert.match(r.stdout,/3 para corregir/);
  assert(readdirSync(join(RAIZ,'edificios')).every(f=>f.endsWith('.json')));
});

test('Claude Code y Codex leen las mismas skills',()=>{
  const de=carpeta=>Object.fromEntries(readdirSync(join(RAIZ,carpeta)).map(n=>[n,readFileSync(join(RAIZ,carpeta,n,'SKILL.md'),'utf8')]));
  assert.deepEqual(de('.agents/skills'),de('.claude/skills'),'copiá la que cambiaste: cp -R .claude/skills/. .agents/skills/');
});

test('un edificio no puede usar el nombre de un lugar que ya está en el código',()=>{
  const nombres=leer('formato/nombres.json');
  assert(nombres.includes('bricks')&&!readdirSync(join(RAIZ,'edificios')).some(f=>nombres.includes(f.slice(0,-5))));
  const d=copia(),otro={...leer('edificios/columbia.json'),id:'bricks'};
  writeFileSync(join(d,'edificios/bricks.json'),JSON.stringify(otro));
  const r=correr(d,'edificios/bricks.json');// sin red
  assert.equal(r.status,1);assert.match(r.stdout,/ya tiene un lugar que se llama "bricks"/);
});

test('el ejemplo de la guía de espacios es un espacio',()=>{
  const [,json]=readFileSync(join(RAIZ,'docs/guia-espacios.md'),'utf8').match(/```json\n([\s\S]*?)```/);
  assert.deepEqual(cleanSpace(JSON.parse(json)).measure(),{boxes:2,plates:0,tubes:1,grounds:1,texts:0,solids:2});
});

test('lo sólido de una plaza no va en la calle ni adentro de un edificio',()=>{
  const plaza=(x,z,largo=1)=>cleanSpace({id:'plaza',name:'Plaza',at:[100,100],area:[[-20,-20],[20,-20],[20,20],[-20,20]],pieces:[{piece:'solid',at:[x,0,z],size:[1,1,largo]}]});
  const calle={autos:true,ancho:6.7,camino:[[80,110],[120,110]]},sendero={autos:false,camino:[[80,100],[120,100]]},casa={anillo:[[85,85],[95,85],[95,95],[85,95]]};
  revisarSolidos(plaza(0,0),[calle,sendero],[casa]);
  assert.throws(()=>revisarSolidos(plaza(0,10),[calle],[]),/en medio de una calle, en /);
  // Uno largo la cruza sin tener una punta ni el centro en ella.
  assert.throws(()=>revisarSolidos(plaza(0,0,36),[calle],[]),/en medio de una calle/);
  // Una avenida es más ancha.
  revisarSolidos(plaza(0,4),[calle],[]);
  assert.throws(()=>revisarSolidos(plaza(0,4),[{...calle,ancho:anchoDeCalle('primary',4)}],[]),/en medio de una calle/);
  assert.deepEqual([anchoDeCalle('footway',0),anchoDeCalle('residential',0),anchoDeCalle('primary',4)],[null,7,13.4]);
  assert.throws(()=>revisarSolidos(plaza(-10,-10),[],[casa]),/adentro de un edificio/);
});

test('la vista previa lee solo aportes y muestra solo capturas',()=>{
  assert(APORTE.test('espacios/plazaDelPerro.json'));
  for(const f of ['herramientas/x.json','espacios/../x.json','espacios/a/b.json','espacios/x.mjs','package.json'])assert(!APORTE.test(f),f);
  const t=comentario(['plaza-sur.jpg','plaza-arriba.jpg','"><script>-sur.jpg','x.svg'],'https://x/y');
  assert(t.indexOf('plaza-arriba.jpg')<t.indexOf('plaza-sur.jpg'));
  assert(!t.includes('script')&&!t.includes('svg'));
});
