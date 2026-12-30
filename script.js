const $=s=>document.querySelector(s), id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let db, estado={config:null,paginas:[]}, atual=0, inicio=0, timer, desenhando=false, chave='', criando=false;

const abrirBanco=()=>new Promise((ok,erro)=>{const r=indexedDB.open('diario-paranormal',1);r.onupgradeneeded=()=>r.result.createObjectStore('dados');r.onsuccess=()=>ok(r.result);r.onerror=()=>erro(r.error)});
function gravar(){clearTimeout(timer);timer=null;return new Promise(ok=>{
 const falha=()=>{$('#status').textContent='Erro ao salvar. Exporte um backup agora.';ok()};
 try{const t=db.transaction('dados','readwrite');t.objectStore('dados').put(estado,chave);t.oncomplete=()=>{$('#status').textContent='Salvo';ok()};t.onabort=falha}catch{falha()}})}
function salvar(){$('#status').textContent='Salvando…';clearTimeout(timer);timer=setTimeout(gravar,400)}
document.addEventListener('visibilitychange',()=>{if(timer)gravar()});

// remove scripts de conteúdo colado ou importado
function limpar(html){const d=new DOMParser().parseFromString(html,'text/html');d.querySelectorAll('script,iframe,object,embed,style,link,meta').forEach(e=>e.remove());
 d.body.querySelectorAll('*').forEach(e=>[...e.attributes].forEach(a=>{if(a.name.startsWith('on')||/^\s*javascript:/i.test(a.value))e.removeAttribute(a.name)}));return d.body.innerHTML}
const lerArquivo=f=>new Promise((ok,erro)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=erro;r.readAsDataURL(f)});
function escolher(accept,fn){const i=$('#arquivo');i.accept=accept;i.value='';i.onchange=()=>i.files[0]&&fn(i.files[0]);i.click()}
const porVista=()=>matchMedia('(max-width:750px),(max-aspect-ratio:1/1)').matches?1:2;

function perguntar(msg,soAviso){return new Promise(ok=>{const d=$('#dAviso');d.querySelector('p').textContent=msg;$('#nao').hidden=!!soAviso;$('#sim').textContent=soAviso?'Entendi':'Confirmar';
 $('#sim').onclick=()=>{d.close();ok(true)};$('#nao').onclick=()=>{d.close();ok(false)};d.oncancel=()=>ok(false);d.showModal()})}
const avisar=m=>perguntar(m,true);
let downloads=null;window.claude?.use?.('downloads').then(d=>downloads=d);
async function baixar(filename,data){if(!window.claude){const l=document.createElement('a');l.href=URL.createObjectURL(data);l.download=filename;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),1000);return}
 if(!downloads)return avisar('Não é possível baixar arquivos nesta visualização.');
 try{await downloads.save({filename,data})}catch{avisar('O arquivo não foi salvo.')}}
const paraBlob=u=>{const [c,b]=u.split(',');return new Blob([Uint8Array.from(atob(b),x=>x.charCodeAt(0))],{type:c.slice(5).split(';')[0]})};
function mostrarCapa(){const c=estado.config,b=$('#capa');$('#biblioteca').hidden=true;$('#livro').hidden=$('#ferramentas').hidden=$('#desenho').hidden=true;desenhando=false;b.hidden=false;b.className='';
 $('#nomeDiario').textContent=c.nome;b.setAttribute('aria-label','Abrir '+(c.titulo||c.nome));desenharCapa(b,c)}
const dataBR=d=>String(d).split('-').reverse().join('/');
function desenharCapa(b,c){const t=c.titulo||c.nome;b.innerHTML='<img src="assets/images/capa.jpg" alt=""><span class="etiqueta"></span><span class="dados"></span>';
 const e=b.children[1];e.textContent=t;e.style.fontSize=Math.max(6,Math.min(11,220/Math.max(t.length,1)))+'cqw';
 for(const x of [c.sub,c.investigador,c.num&&'Nº '+c.num,dataBR(c.data)])if(x){const s=document.createElement('span');s.textContent=x;b.lastChild.append(s)}}

const pedir=r=>new Promise((ok,erro)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>erro(r.error)});
const loja=m=>db.transaction('dados',m).objectStore('dados');
async function todos(){const s=loja('readonly'),[k,v]=await Promise.all([pedir(s.getAllKeys()),pedir(s.getAll())]);return k.map((x,i)=>[x,v[i]]).filter(x=>x[1]?.config)}
function abrir(k,d){chave=k;estado=d;atual=0;desenhando=false;selecao=null;$('#topo').hidden=false;mostrarCapa()}
async function biblioteca(){if(timer)await gravar();const lista=await todos(),area=$('#estante');area.textContent='';desenhando=false;
 for(const id of ['topo','capa','livro','ferramentas','desenho'])$('#'+id).hidden=true;$('#biblioteca').hidden=false;
 $('#vazio').hidden=!!lista.length;
 const PRATELEIRAS=[172,347,523,699],POR=10;let estante;
 for(let i=0;i<Math.max(lista.length,1);i++){
  if(i%(POR*4)==0){estante=document.createElement('div');estante.className='estante';area.append(estante)}
  if(!lista.length)break;
  const [k,d]=lista[i],t=d.config.titulo||d.config.nome,h=[...k+t].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7),b=document.createElement('button');
  b.className='lombada';b.setAttribute('aria-label','Abrir '+d.config.nome);b.title=d.config.nome;const nome=document.createElement('span');nome.textContent=t;b.append(nome);
  Object.assign(b.style,{left:5+(i%POR)*9.1+'%',bottom:(960-PRATELEIRAS[Math.floor(i/POR)%4])/9.6+'%',width:6.6+h%5*.45+'%',height:(112+h%7*4)/9.6+'%',rotate:(h%5-2)*.6+'deg'});
  b.onclick=()=>{b.classList.add('sai');setTimeout(()=>{b.classList.remove('sai');destacar(k,d)},380)};
  estante.append(b)}}
function destacar(k,d){const dlg=$('#dLivro'),capa=$('#destaque');desenharCapa(capa,d.config);capa.setAttribute('aria-label','Abrir o diário '+d.config.nome);
 capa.onclick=()=>{dlg.close();abrir(k,d);ir(0)};
 $('#renomear').onclick=()=>{$('#novoNome').value=d.config.nome;$('#okNome').onclick=async()=>{const n=$('#novoNome').value.trim();if(!n)return;d.config.nome=n;d.config.titulo='';await pedir(loja('readwrite').put(d,k));$('#dNome').close();dlg.close();biblioteca()};$('#dNome').showModal()};
 $('#apagar').onclick=async()=>{if(!await perguntar('Excluir o diário “'+d.config.nome+'” e tudo o que há nele? Isso não pode ser desfeito.'))return;try{await pedir(loja('readwrite').delete(k))}catch{avisar('Não foi possível excluir.')}dlg.close();biblioteca()};
 dlg.showModal()}
function ajustar(){const a=$('#paginas');if(a.clientWidth)a.style.setProperty('--k',Math.max(.45,Math.min(a.clientWidth/(520*porVista()),a.clientHeight/720)))}
addEventListener('resize',ajustar);

$('#capa').onclick=()=>{$('#capa').classList.add('abrindo');setTimeout(()=>ir(atual),650)};

function ir(n,animar){atual=Math.max(0,Math.min(n,estado.paginas.length-1));inicio=atual-atual%porVista();
 $('#biblioteca').hidden=$('#capa').hidden=true;$('#livro').hidden=false;$('#ferramentas').hidden=true;$('#desenho').hidden=!desenhando;$('#nomeDiario').textContent=estado.config.nome;const area=$('#paginas');area.textContent='';
 estado.paginas.slice(inicio,inicio+porVista()).forEach((p,i)=>area.append(criarPagina(p,inicio+i)));
 ajustar();if(animar)area.lastChild?.classList.add('virar')}

function criarPagina(p,n){const el=document.createElement('article');el.className='pagina'+(desenhando?' desenhando':'');
 el.innerHTML='<input class="titulo" aria-label="Título"><div class="texto" contenteditable="true"></div><canvas width="520" height="720"></canvas><span class="numero"></span>';
 const [tit,txt,cv]=el.children;tit.value=p.titulo;txt.innerHTML=p.html;el.querySelector('.numero').textContent=n+1;
 el.insertAdjacentHTML('beforeend','<details class="menu pag"><summary aria-label="Opções da página">⋯</summary><div>'+Object.entries(MODELOS).map(([k,m])=>'<button data-a="nova" data-m="'+k+'">+ '+m.nome+'</button>').join('')+'<hr>'+[['imagem','Inserir foto'],['documento','Anexar documento'],['desenhar','Desenhar'],['duplicar','Duplicar página'],['antes','Mover para trás'],['depois','Mover para frente'],['excluir','Excluir página']].map(([a,n])=>'<button data-a="'+a+'">'+n+'</button>').join('')+'</div></details>');
 el.addEventListener('pointerdown',()=>atual=n);el.addEventListener('focusin',()=>atual=n);
 tit.oninput=()=>{p.titulo=tit.value;salvar()};txt.oninput=()=>{p.html=txt.innerHTML;salvar()};
 txt.onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
 (p.fotos||=[]).forEach(f=>el.insertBefore(criarFoto(p,f),cv));
 const g=cv.getContext('2d');if(p.desenho){const im=new Image();im.onload=()=>g.drawImage(im,0,0);im.src=p.desenho}
 let traco=false;const ponto=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*520/r.width,(e.clientY-r.top)*720/r.height]};
 cv.onpointerdown=e=>{traco=true;cv.setPointerCapture(e.pointerId);g.strokeStyle=$('#corDesenho').value;g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(...ponto(e))};
 cv.onpointermove=e=>{if(traco){g.lineTo(...ponto(e));g.stroke()}};
 cv.onpointerup=cv.onpointercancel=()=>{if(traco){traco=false;p.desenho=cv.toDataURL();salvar()}};
 return el}

function criarFoto(p,f){const el=document.createElement('figure');el.className='foto';el.tabIndex=0;Object.assign(el.style,{left:f.x+'%',top:f.y+'px',width:f.w+'px'});
 el.innerHTML='<img alt="Fotografia"><button aria-label="Excluir foto">×</button>';el.firstChild.src=f.src;
 el.lastChild.onclick=async()=>{if(await perguntar('Excluir esta foto?')){p.fotos.splice(p.fotos.indexOf(f),1);el.remove();salvar()}};
 el.onpointerdown=e=>{if(e.target!==el||e.offsetX>el.clientWidth-20&&e.offsetY>el.clientHeight-20)return;el.setPointerCapture(e.pointerId);
  const pai=el.parentElement,s=pai.getBoundingClientRect().width/pai.offsetWidth,x=e.clientX/s-el.offsetLeft,y=e.clientY/s-el.offsetTop;
  el.onpointermove=m=>{f.x=Math.max(0,Math.min(m.clientX/s-x,pai.clientWidth-60))/pai.clientWidth*100;f.y=Math.max(0,Math.min(m.clientY/s-y,660));el.style.left=f.x+'%';el.style.top=f.y+'px'}};
 el.onpointerup=el.onpointercancel=()=>{el.onpointermove=null;f.w=el.offsetWidth;salvar()};
 return el}

const nova=m=>({id:id(),titulo:MODELOS[m].nome,html:MODELOS[m].html,fotos:[]});
function mover(d){const a=estado.paginas,j=atual+d;if(j<0||j>=a.length)return;[a[atual],a[j]]=[a[j],a[atual]];salvar();ir(j)}
function editarConfig(novoDiario){criando=novoDiario===true;const f=$('#dConfig form'),c=(!criando&&estado.config)||{data:new Date().toLocaleDateString('sv')};
 for(const k of ['nome','investigador','titulo','num','sub','data'])f[k].value=c[k]||'';$('#dConfig').showModal()}
$('#salvarConfig').onclick=async()=>{const f=$('#dConfig form');if(!f.reportValidity())return;const c=criando?{}:{...estado.config};for(const k of ['nome','investigador','titulo','num','sub','data'])c[k]=f[k].value; delete c.img;if(criando){if(timer)await gravar();chave=id();estado={config:c,paginas:[]};atual=0;$('#topo').hidden=false}else estado.config=c;if(!estado.paginas.length)estado.paginas.push(nova('diario'));$('#topo').hidden=false;$('#dConfig').close();salvar();mostrarCapa()};

const acoes={
 capa:mostrarCapa, config:()=>editarConfig(), biblioteca, criar:()=>editarConfig(true),
 exportarTodos:async()=>{if(timer)await gravar();baixar('diarios-backup.json',new Blob([JSON.stringify({diarios:(await todos()).map(x=>x[1])})],{type:'application/json'}))},
 voltar:()=>inicio>0?ir(inicio-porVista(),true):mostrarCapa(),
 avancar:()=>{if(inicio+porVista()<estado.paginas.length)ir(inicio+porVista(),true)},
 nova:b=>{estado.paginas.splice(atual+1,0,nova(b.dataset.m));salvar();ir(atual+1,true)},
 duplicar:()=>{estado.paginas.splice(atual+1,0,{...structuredClone(estado.paginas[atual]),id:id()});salvar();ir(atual+1,true)},
 excluir:async()=>{if(!await perguntar(`Apagar a página ${atual+1}? Isso não pode ser desfeito.`))return;estado.paginas.splice(atual,1);if(!estado.paginas.length)estado.paginas.push(nova('branco'));salvar();ir(atual)},
 antes:()=>mover(-1), depois:()=>mover(1),
 indice:()=>{const ol=$('#dIndice ol');ol.textContent='';estado.paginas.forEach((p,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=p.titulo||'Sem título';b.onclick=()=>{$('#dIndice').close();ir(i,true)};li.append(b);ol.append(li)});$('#dIndice').showModal()},
 imagem:()=>escolher('image/*',async f=>{const p=estado.paginas[atual];p.fotos.push({src:await lerArquivo(f),x:30,y:200,w:180});salvar();ir(atual)}),
 documento:()=>escolher('',async f=>{const p=estado.paginas[atual],a=document.createElement('a');a.href=await lerArquivo(f);a.download=f.name;a.textContent='📎 '+f.name;a.contentEditable='false';
  const d=document.createElement('p');d.append(a);p.html+=d.outerHTML+'<p><br></p>';salvar();ir(atual)}),
 desenhar:()=>{desenhando=!desenhando;ir(atual)},
 limpar:async()=>{if(await perguntar('Apagar o desenho desta página?')){delete estado.paginas[atual].desenho;salvar();ir(atual)}},
 exportar:()=>baixar('diario-paranormal-backup.json',new Blob([JSON.stringify(estado)],{type:'application/json'})),
 importar:()=>escolher('.json',async f=>{try{const j=JSON.parse(await f.text()),lista=j.diarios||[j];
  if(!lista.length||!lista.every(d=>typeof d.config?.data=='string'&&d.config.nome&&d.paginas?.length))throw 0;
  const t=db.transaction('dados','readwrite');for(const d of lista){d.paginas.forEach(p=>p.html=limpar(p.html));t.objectStore('dados').put(d,id())}
  await new Promise((ok,erro)=>{t.oncomplete=ok;t.onabort=erro});biblioteca()}catch{avisar('Não foi possível importar este backup.')}})
};
document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b)return;
 if(b.matches('.texto a[download]')){e.preventDefault();if(b.href.startsWith('data:'))baixar(b.download,paraBlob(b.href));return}
 if(b.dataset.a){const m=b.closest('details');if(m)m.open=false;acoes[b.dataset.a](b)}if(b.dataset.c)document.execCommand(b.dataset.c,false,b.dataset.v)});
$('#ferramentas').onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
let selecao;document.addEventListener('selectionchange',()=>{const s=getSelection();if(s.anchorNode?.parentElement?.closest('.texto'))selecao=s.getRangeAt(0).cloneRange()});
function formatar(c,v){if(!selecao)return;getSelection().removeAllRanges();getSelection().addRange(selecao);document.execCommand(c,false,v)}
$('#tamanho').onchange=e=>formatar('fontSize',e.target.value);$('#cor').onchange=e=>formatar('foreColor',e.target.value);
document.addEventListener('keydown',e=>{if($('#livro').hidden||document.querySelector('dialog[open]')||e.target.closest('input,select,[contenteditable]'))return;
 if(e.key=='ArrowRight')acoes.avancar();if(e.key=='ArrowLeft')acoes.voltar();if(e.key=='Escape')mostrarCapa()});
matchMedia('(max-width:750px),(max-aspect-ratio:1/1)').onchange=()=>{if(!$('#livro').hidden)ir(atual)};

$('#menuNova div').innerHTML=Object.entries(MODELOS).map(([k,m])=>'<button data-a="nova" data-m="'+k+'">'+m.nome+'</button>').join('');
const contexto=e=>{$('#ferramentas').hidden=desenhando||!e.target.closest('.texto,#ferramentas');document.querySelectorAll('details.menu[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})};
document.addEventListener('focusin',contexto);document.addEventListener('pointerdown',contexto);
abrirBanco().then(b=>{db=b;return biblioteca()})
.catch(()=>avisar('O navegador bloqueou o armazenamento. Saia do modo privado e recarregue.'));
if('serviceWorker' in navigator&&!window.claude&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
