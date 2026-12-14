const KEY='chance_ia_colombia_v1';
const games=['Sinuano','Paisita','Chontico','Antioqueñita'];
let data=JSON.parse(localStorage.getItem(KEY)||'[]');
const $=id=>document.getElementById(id);
const today=new Date(); $('date').value=today.toISOString().slice(0,10);
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab,.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.tab).classList.add('active');render();});
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function valid(r){return /^\d{4}$/.test(String(r.numero))&&(!r.quinta||/^\d$/.test(String(r.quinta)))&&/^\d{4}-\d{2}-\d{2}$/.test(r.fecha)&&games.includes(r.juego)&&['Día','Noche','Mañana','Tarde'].includes(r.modalidad)}
$('add').onclick=()=>{
 let r={fecha:$('date').value,juego:$('game').value,modalidad:$('draw').value,numero:$('number').value.trim().padStart(4,'0'),fuente:$('source').value.trim(),quinta:$('quinta').value.trim()};
 if(!valid(r)){$('message').textContent='Verifica fecha y número: el ganador debe tener exactamente cuatro cifras y la quinta cifra, si se ingresa, debe ser un solo dígito.';return}
 if(data.some(x=>x.fecha===r.fecha&&x.juego===r.juego&&x.modalidad===r.modalidad)){$('message').textContent='Ya existe un registro de ese juego, modalidad y fecha. Revisa antes de duplicar.';return}
 data.push(r);data.sort((a,b)=>a.fecha.localeCompare(b.fecha));save();$('number').value='';$('quinta').value='';$('message').textContent='Resultado guardado en este dispositivo.';
};
function table(rows){
 if(!rows.length)return '<p class="muted">No hay registros para mostrar.</p>';
 return '<table><thead><tr><th>Fecha</th><th>Juego</th><th>Modalidad</th><th>Número</th><th>5.ª cifra</th></tr></thead><tbody>'+
 rows.map(r=>`<tr><td>${esc(r.fecha)}</td><td>${esc(r.juego)}</td><td>${esc(r.modalidad)}</td><td><b>${esc(r.numero)}</b></td><td>${r.quinta===''||r.quinta==null?'—':esc(r.quinta)}</td></tr>`).join('')+'</tbody></table>';
}
function render(){$('total').textContent=data.length;$('games').textContent=new Set(data.map(x=>x.juego)).size;$('last').textContent=data.length?data[data.length-1].fecha:'—';$('gameTiles').innerHTML=games.map(g=>`<div class="game">${g}<span>${data.filter(x=>x.juego===g).length} resultados guardados</span></div>`).join('');$('recent').innerHTML=table([...data].reverse().slice(0,8));$('allData').innerHTML=table([...data].reverse())}
$('import').onclick=()=>{
 const f=$('csv').files[0];if(!f){alert('Selecciona un archivo CSV.');return}
 const reader=new FileReader();reader.onload=()=>{
  let lines=reader.result.trim().split(/\r?\n/),added=0,skip=0;
  lines.slice(1).forEach(line=>{
   let p=line.split(',').map(x=>x.trim().replace(/^"|"$/g,''));
   let r={fecha:p[0],juego:p[1],modalidad:p[2],numero:String(p[3]??'').padStart(4,'0'),fuente:p[4]||'CSV',quinta:p[5]||''};
   if(valid(r)&&!data.some(x=>x.fecha===r.fecha&&x.juego===r.juego&&x.modalidad===r.modalidad)){data.push(r);added++}else skip++;
  });
  data.sort((a,b)=>a.fecha.localeCompare(b.fecha));save();alert(`Importados: ${added}. Omitidos o inválidos: ${skip}.`);
 };reader.readAsText(f,'UTF-8');
};
$('export').onclick=()=>{let csv='fecha,juego,modalidad,numero,fuente,quinta\n'+data.map(r=>[r.fecha,r.juego,r.modalidad,r.numero,r.fuente||'',r.quinta||''].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n');download(csv,'chance_ia_historicos.csv','text/csv')};
$('clear').onclick=()=>{if(confirm('¿Seguro que deseas borrar todos los resultados guardados? Esta acción no se puede deshacer.')){data=[];save()}};
function download(s,n,t){let a=document.createElement('a'),u=URL.createObjectURL(new Blob([s],{type:t}));a.href=u;a.download=n;a.click();URL.revokeObjectURL(u)}
$('run').onclick=analyze;
function analyze(){
 let g=$('filterGame').value,d=$('filterDraw').value,w=$('window').value,now=new Date();
 let rows=data.filter(r=>(g==='Todos'||r.juego===g)&&(d==='Todas'||r.modalidad===d)&&(w==='all'||(now-new Date(r.fecha+'T23:59:59'))/86400000<=Number(w)));
 rows.sort((a,b)=>a.fecha.localeCompare(b.fecha));
 if(!rows.length){$('results').innerHTML='<p class="notice">No hay datos que coincidan. Importa o registra resultados primero.</p>';return}
 let pos=[0,1,2,3].map(i=>{let c=Array(10).fill(0);rows.forEach(r=>c[Number(r.numero[i])]++);return c});
 let endings=Array(100).fill(0);rows.forEach(r=>endings[Number(r.numero.slice(-2))]++);
 let max=Math.max(...pos.flat());let bars=pos.map((c,i)=>`<h3>Posición ${i+1} (${['miles','centenas','decenas','unidades'][i]})</h3>`+c.map((v,n)=>`<div class="barrow"><span>${n}</span><div class="bar"><i style="width:${max?v/max*100:0}%"></i></div><span>${v}</span></div>`).join('')).join('');
 let top=[...endings].map((v,i)=>({n:String(i).padStart(2,'0'),v})).sort((a,b)=>b.v-a.v).slice(0,10);
 let parity=rows.filter(r=>Number(r.numero)%2===0).length;
 let dates=[...new Set(rows.map(r=>r.fecha))];
 let fifthRows=rows.filter(r=>/^\d$/.test(String(r.quinta??'')));
 let fifthCounts=Array(10).fill(0);fifthRows.forEach(r=>fifthCounts[Number(r.quinta)]++);
 let fifthHtml=fifthRows.length?`<h3>Frecuencia de quinta cifra adicional</h3><p class="muted">Calculada solo con ${fifthRows.length} registros que incluyen ese dato.</p><div class="table-wrap"><table><tr><th>Quinta cifra</th><th>Frecuencia</th></tr>${fifthCounts.map((v,i)=>`<tr><td>${i}</td><td>${v}</td></tr>`).join('')}</table></div>`:'';
 $('results').innerHTML=`<div class="metric-grid"><div class="metric"><small>Sorteos incluidos</small><b>${rows.length}</b></div><div class="metric"><small>Fechas cubiertas</small><b>${dates.length}</b></div><div class="metric"><small>Terminaciones distintas</small><b>${endings.filter(x=>x>0).length}</b></div><div class="metric"><small>Resultados pares</small><b>${parity} (${(parity/rows.length*100).toFixed(1)}%)</b></div></div><h3>Frecuencia por posición</h3>${bars}<h3>10 terminaciones más frecuentes</h3><div class="table-wrap"><table><tr><th>Terminación</th><th>Frecuencia histórica</th></tr>${top.map(x=>`<tr><td><b>${x.n}</b></td><td>${x.v}</td></tr>`).join('')}</table></div>${fifthHtml}<div class="notice"><b>Interpretación responsable:</b> estos conteos describen exclusivamente la muestra seleccionada. No implican que los dígitos o terminaciones más frecuentes tengan mayor probabilidad en el próximo sorteo. Para estimar rendimiento predictivo hace falta una prueba retrospectiva temporal y compararla con el azar.</div>`;
}
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
