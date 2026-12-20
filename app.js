'use strict';
const $=id=>document.getElementById(id);
const paths={
  layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  external:'M7 17 17 7M7 7h10v10',
  database:'M20 5c0 4-16 4-16 0s16-4 16 0v14c0 4-16 4-16 0V5m0 7c0 4 16 4 16 0',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',
  moon:'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  plus:'M12 4v16M4 12h16',down:'m6 9 6 6 6-6',swap:'M3 8h17l-4-4M21 16H4l4 4',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.4',
  alert:'M10.3 4a2 2 0 0 1 3.4 0L22 18a2 2 0 0 1-1.7 3H3.7A2 2 0 0 1 2 18ZM12 9v4m0 3v.3',
  close:'M6 6l12 12M6 18 18 6',
  upload:'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 16V3m-5 5 5-5 5 5',
  download:'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 3v13m-5-5 5 5 5-5',
  edit:'M15 5l4 4M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z',
  remove:'M3 6h18M9 6V3h6v3m4 0-1 14H6L5 6m5 4v6m4-6v6',
  refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7'
};
function icon(name){
  return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number=(n,d=1)=>n.toLocaleString('en-US',{maximumFractionDigits:d});
const score=n=>number(n)+(benchmark==='swe'?'%':'');
const money=n=>'$'+(n>0&&n<.0001?n.toExponential(2):n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:n<.1?4:2}));
const time=n=>n==null?'—':n.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:2});
const niceDate=d=>new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const form=$('form'),manager=$('manager');
const sources={
  aa50:{name:'AA v5.0 archive',url:'https://github.com/terryds/bestvaluemodel/blob/992d80d0a748e97b7145bad4fbb9f772fe964e61/data/models.json',meta:'Intelligence Index v5.0 · Archive',axis:'Intelligence Index v5.0',cost:'Weighted cost per task',hint:'This separate December 17 snapshot includes GPT-6.1 Sol at five effort levels. Switch to Artificial Analysis for current data.'},
  aa:{name:'Artificial Analysis',url:'https://artificialanalysis.ai/models',meta:'Intelligence Index',axis:'Intelligence Index',cost:'Weighted cost per task',hint:'Update data checks two public mirrors of the Artificial Analysis API. Use Bulk edit for pasted tables and files.'},
  arena:{name:'Agent Arena Index',url:'https://arena.ai/leaderboard/agent',meta:'60-day median cost',axis:'Agent Arena Index',cost:'Median cost per task',hint:'Refresh uses the <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset" target="_blank" rel="noopener">Arena dataset on Hugging Face</a>. It lists scores and costs, but no times.'},
  swe:{name:'SWE-bench Pro',url:'https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence#compare-models-on-cost-per-task',meta:'478-task subset',axis:'Tasks solved (%)',cost:'Cost per attempt',hint:'Anthropic’s 478-task subset. Enter percentages, e.g. 87.6. Use cost per attempted task. A dagger (†) marks derived estimates.'}
};
let benchmark='aa',mode='cost',key,data,selected=[],families=[],lines=[],others=[],reference=0;
const limit=5;
const cache={},selections={};
const sol='GPT-6.1 Sol';
function defaults(){
  selected=benchmark==='aa50'?[sol,'GPT-6.2 Sol']:['Claude Sonnet 5.5','Claude Opus 5.5'];
  reference=0;
}
let editing,toastTimer,previousAA,fetching=false;
function status(text){
  if(manager.open) { $('total').textContent=text; return }
  $('toast').textContent=text;
  $('toast').hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').hidden=true,2400);
}
function warn(){
  $('storageWarning').hidden=false;
  $('storageWarning').textContent='Local storage is unavailable or invalid. Export your data before closing this page.';
}
function switchBenchmark(id,chosen) {
  if(data){
    cache[benchmark]=data;
    selections[benchmark]={names:selected.slice(),reference};
  }
  benchmark=id;
  $('benchmark').value=id;
  key=id==='arena'?'curvebench.v1':'curvebench.v1.'+id;
  data=cache[id] || Curves.normalize(Curves.datasets[id],id);
  if(!cache[id])try{
    const saved=localStorage.getItem(key);
    if(saved)data=Curves.normalize(JSON.parse(saved),id);
  }catch{warn()}
  defaults();
  if(selections[id]){selected=selections[id].names.slice();reference=selections[id].reference}
  if(chosen){selected=chosen;reference=0}
  const config=sources[id];
  $('source').href=config.url;
  $('sourceName').textContent=config.meta;
  $('scoreLabel').textContent=id==='swe'?'Solved (%)':'Index';
  form.elements.index.placeholder=id==='arena'?'e.g. 1280':id==='swe'?'e.g. 87.6':'e.g. 45';
  $('dataHint').innerHTML=config.hint;
  $('managerTitle').textContent='Manage data · '+config.name;
  $('refresh').hidden=id!=='arena';
  document.querySelectorAll('[data-update],[data-fetch]').forEach(button=>button.hidden=id!=='aa');
  $('feedStatus').hidden=id!=='aa'||!$('feedResult').textContent;
  $('loadError').textContent='';
  $('search').value='';
  render();
}
$('benchmark').onchange=e=>switchBenchmark(e.target.value);
function theme(){
  const resolved=preference==='system'?(systemTheme.matches?'dark':'light'):preference;
  document.documentElement.dataset.theme=resolved;
  for(const b of $('theme').children)b.setAttribute('aria-pressed',String(b.dataset.choice===preference));
  if(data){frontier.render();redraw()}
}
theme();
systemTheme.addEventListener('change',()=>{if(preference==='system')theme()});
for(const b of $('theme').children)b.onclick=()=>{
  preference=b.dataset.choice;
  try{localStorage.setItem('curvebench.theme',preference)}catch{warn()}
  theme();
};
function commit(snapshot,text){
  if(benchmark==='aa'){
    previousAA=null;
    $('feedResult').textContent='';
    $('feedStatus').hidden=true;
    $('undoFetch').hidden=true;
  }
  data=Curves.normalize(snapshot,benchmark);
  try{localStorage.setItem(key,JSON.stringify(data));$('storageWarning').hidden=true}catch{warn()}
  render();
  if(text)status(text);
}
function message(title,details,label,action){
  $('messageTitle').textContent=title;
  $('details').textContent=details;
  $('cancel').hidden=!action;
  $('confirm').textContent=label;
  $('confirm').onclick=()=>{$('message').close();action?.()};
  $('message').showModal();
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
const help={
  cost:'At each listed cost, estimate the other model’s score on the line between adjacent points in log-cost space. The difference is the listed score minus the estimate. Positive favors the listed model. At identical costs we use the highest score.',
  score:'At each observed score, find the cheapest point where the other line reaches that score. We interpolate log cost and convert it back to USD. Savings are measured against the other model’s estimated cost. A negative value means the listed model costs more.',
  returns:'Move up one available effort setting at a time. Divide the change in score by the additional dollars per task. If cost stays flat or falls, the table says so instead of calculating a rate. A negative score change means performance fell.'
};
$('explain').onclick=()=>message('How to read the comparison',
  (selected.length>2 && mode!=='returns'?'The reference model supplies the effort levels and observed values for each row. The other columns show estimates and the reference model’s advantage over each alternative. Change the reference to reverse the comparison.\n\n':'')+
  help[mode]+'\n\nComparisons stay within each benchmark. Interpolated values are estimates between settings. They do not represent selectable efforts.','Got it');
function swatch(p){
  return '<span class="effort">'+plot.symbol(p.effort)+p.effort+(p.mixed?'<span class="flag" title="Different snapshot">*</span>':'')+(p.approx?'<span class="flag" title="Derived estimate">†</span>':'')+'</span>';
}
function table(headers,body){
  return '<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function badge(value,suffix='',digits=1){
  if(value==null)return '—';
  const rounded=Number(value.toFixed(digits));
  return '<span class="delta '+(rounded>0?'pos':rounded<0?'neg':'')+'">'+(rounded>0?'+':'')+rounded.toFixed(digits)+suffix+'</span>';
}
function comparison(line,i){
  const c=plot.slot(i),other=lines[1-i],sameScore=mode==='score';
  const title='<article class="inner '+c+'"><h3>'+plot.sample(i)+escapeHTML(line[0].model)+'</h3><div class="scroll">';
  const end='</div></article>';
  if(mode==='returns'){
    const rows=Curves.returnsByEffort(line).map(({prev,p,gain,cost,rate})=>{
      const step=prev.effort+' → '+p.effort+((prev.approx||p.approx)?'†':'');
      const change=(cost>0?'+':cost<0?'−':'')+money(Math.abs(cost));
      const rateText=rate===null?(cost<0?'Cheaper':'Same cost'):number(rate,2);
      return '<tr><td>'+step+'</td><td>'+change+'</td><td>'+badge(gain)+'</td><td>'+rateText+'</td></tr>';
    }).join('');
    return title+(rows?table(['Effort change','Δ cost','Δ points','Points / $'],rows):'<p class="empty">Two effort levels are needed for a return.</p>')+end;
  }
  const metric=benchmark==='swe'?'Solved':'Index';
  const rows=line.map(p=>{
    const v=sameScore?Curves.costAt(other,p.index):Curves.estimate(other,p.cost);
    const diff=v===null?null:sameScore?(1-p.cost/v)*100:p.index-v;
    const values=sameScore?[score(p.index),money(p.cost)]:[money(p.cost),score(p.index)];
    const estimate=v===null?'<span class="muted">Out of range</span>':sameScore?money(v):score(v);
    return '<tr><td>'+swatch(p)+'</td><td>'+values.join('</td><td>')+'</td><td>'+estimate+'</td><td>'+badge(diff,sameScore?'%':'')+'</td></tr>';
  }).join('');
  const label='<span title="'+escapeHTML(other[0].model)+' estimate">Other '+(sameScore?'$/task':'score')+'</span>';
  return title+table(['Effort',...(sameScore?[metric,'$/task']:['$/task',metric]),label,sameScore?'Savings':'Δ points'],rows)+end;
}
function multiTable(){
  const byScore=mode==='score';
  const peers=lines.map((_,i)=>i).filter(i=>i!==reference);
  const metric=benchmark==='swe'?'Solved':'Index';
  const heading=i=>'<span class="column-model '+plot.slot(i)+'">'+plot.slot(i).toUpperCase()+' · '+escapeHTML(selected[i])+'</span>';
  const headers=['Effort',byScore?metric:'$/task',heading(reference),...peers.map(heading)];
  const rows=lines[reference].map(p=>{
    const cells=peers.map(i=>{
      const estimate=byScore?Curves.costAt(lines[i],p.index):Curves.estimate(lines[i],p.cost);
      if(estimate==null)return '<td><span class="muted">Out of range</span></td>';
      const diff=byScore?(1-p.cost/estimate)*100:p.index-estimate;
      return '<td><span class="pair-value">'+(byScore?money(estimate):score(estimate))+badge(diff,byScore?'%':'')+'</span></td>';
    }).join('');
    return '<tr class="'+plot.slot(reference)+'"><td>'+swatch(p)+'</td><td>'+(byScore?score(p.index):money(p.cost))+'</td><td><strong>'+(byScore?money(p.cost):score(p.index))+'</strong></td>'+cells+'</tr>';
  }).join('');
  return '<div class="inner scroll matrix" tabindex="0" role="region" aria-label="All model estimates">'+table(headers,rows)+'</div>';
}
function targetSummary(){
  const value=+$('slider').value;
  $('targetValue').textContent=score(value);
  const costs=lines.map(line=>Curves.costAt(line,value));
  const valid=costs.filter(n=>n!=null);
  const least=Math.min(...valid),most=Math.max(...valid);
  const winner=escapeHTML(selected[costs.indexOf(least)]);
  const costLabel=n=>valid.some(x=>x!==n&&money(x)===money(n))?
    '$'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:6}):money(n);
  const saving=Math.round((1-least/most)*1000)/10;
  const summary=costs.length===2?(saving?winner+' costs '+saving+'% less':'Same estimated cost'):
    valid.length<2?'Only one model reaches this score':costs.filter(n=>n===least).length>1?'Tie for lowest cost':winner+' has the lowest cost at this score';
  $('targetResult').innerHTML=costs.map((n,i)=>'<span class="'+plot.slot(i)+'">'+plot.sample(i)+escapeHTML(selected[i])+' <b>'+(n==null?'Out of range':costLabel(n))+'</b></span>').join('')+'<strong>'+summary+'</strong>';
}
$('slider').oninput=targetSummary;
function analysis(){
  const multi=lines.length>2 && mode!=='returns';
  $('referenceRow').hidden=!multi;
  $('reference').replaceChildren(...selected.map((name,i)=>new Option(plot.slot(i).toUpperCase()+' · '+name,i)));
  $('reference').value=reference;
  $('target').hidden=true;
  $('method').textContent={cost:'Positive differences favor the listed model at the same cost.',score:'Savings compare the listed cost with the other model’s estimated cost at the same score.',returns:'Each row shows the change from the previous available effort level.'}[mode];
  if(multi)$('method').textContent=mode==='cost'?
    'At each reference cost, compare estimated scores. Positive differences favor '+selected[reference]+'.':
    'At each reference score, compare estimated costs. Positive savings mean '+selected[reference]+' costs less.';
  if(mode==='score' && lines.length>=2){
    const bounds=lines.map(line=>line.map(p=>p.index));
    let min=Math.max(...bounds.map(xs=>Math.min(...xs))),max=Math.min(...bounds.map(xs=>Math.max(...xs)));
    if(multi&&max<min){
      min=Math.min(...bounds[reference]);max=Math.max(...bounds[reference]);
      $('method').textContent+=' No shared range across all models. The slider follows the reference model.';
    }
    if(max>=min){
      const slider=$('slider');
      slider.min=min;slider.max=max;slider.step='any';slider.disabled=min===max;
      slider.value=Math.max(min,Math.min(max,Math.round((min+max)*5)/10));
      $('target').hidden=false;
      targetSummary();
    }else $('method').textContent='The score ranges do not overlap. No equal-score costs can be estimated.';
  }
  const showResults=lines.length>=2 || (mode==='returns'&&lines.length);
  $('comparison').innerHTML=multi?multiTable():showResults?lines.map(comparison).join(''):'<p class="hint">Add a second model to compare scores.</p>';
}
$('reference').onchange=e=>{reference=Number(e.target.value);analysis()};
document.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>{
  mode=button.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  analysis();
});
function pointTable(list,all=false) {
  if(!list.length) return '<div class="empty">'+(all?'No matching points.':'No points yet.')+'</div>';
  return table(['Model','Effort',benchmark==='swe'?'Solved':'Index','$/task',benchmark==='aa'?'Est. min/task':'Min/task','Actions'],list.map(p=>{
    const c=plot.slot(selected.indexOf(p.model))||'';
    const name=escapeHTML(p.model),id=data.points.indexOf(p);
    const action=(act,label)=>'<button data-'+act+'="'+id+'" class="icon '+act+'" title="'+label+'" aria-label="'+label+' '+name+' '+p.effort+'">'+icon(act)+'</button>';
    return '<tr class="'+c+'"><td><span class="'+(c?'family':'')+'">'+name+'</span></td><td>'+swatch(p)+'</td><td>'+score(p.index)+'</td><td>'+money(p.cost)+'</td><td>'+time(p.minutes)+'</td><td><div class="actions">'+action('edit','Edit')+action('remove','Remove')+'</div></td></tr>';
  }).join(''));
}
function showAll(){
  const q=$('search').value.toLowerCase().trim();
  const list=data.points.filter(p=>(p.model+' '+p.effort).toLowerCase().includes(q))
    .sort((a,b)=>a.model.localeCompare(b.model)||a.cost-b.cost);
  $('all').innerHTML=pointTable(list,true);
  $('total').textContent=list.length+' of '+data.points.length+' points';
}
function redraw(){
  plot.draw($('chart'),lines,others,sources[benchmark]);
  $('modelLegend').innerHTML=selected.map((name,i)=>'<span class="'+plot.slot(i)+'">'+plot.sample(i)+escapeHTML(name)+'</span>').join('');
  const active=new Set(lines.flat().map(p=>p.effort));
  $('legend').innerHTML=Curves.efforts.filter(e=>active.has(e)).map(e=>'<span>'+plot.symbol(e)+e+'</span>').join('');
}
function renderPickers(){
  const active=selected.length;
  $('selectionCount').textContent=active+' / '+limit;
  const multi=active>2;
  const canAdd=active<Math.min(limit,families.length);
  const container=$('pickers');
  container.classList.toggle('many',multi);
  container.innerHTML=Array.from({length:Math.max(active,2)},(_,i)=>{
    const id=plot.slot(i),title='Model '+id.toUpperCase();
    const remove=multi?'<button type="button" class="icon remove" data-remove-slot="'+i+'" title="Remove from comparison" aria-label="Remove '+title+' from comparison">'+icon('close')+'</button>':'';
    const swap=i===1&&!multi?'<button id="swap" class="icon" title="Swap models" aria-label="Swap models">'+icon('swap')+'</button>':'';
    return swap+'<div class="picker '+id+'"><span><label for="'+id+'">'+plot.sample(i)+title+'</label>'+remove+'</span><select id="'+id+'" aria-label="'+title+'"></select><i>'+icon('down')+'</i></div>';
  }).join('')+(canAdd?'<button id="addModel" aria-label="Add model" title="Compare up to five models">'+icon('plus')+'Add model</button>':'');
  for(let i=0;i<Math.max(active,2);i++){
    const id=plot.slot(i),value=selected[i];
    const select=$(id);
    const showArchive=benchmark==='aa'&&!families.includes(sol)&&families.length>0;
    const options=showArchive?[...families,sol].sort((a,b)=>a.localeCompare(b)):families;
    select.replaceChildren(...options.map(f=>new Option(showArchive&&f===sol?f+' (v5.0 archive)':f,f)));
    if(!value)select.add(new Option('Add a model',''));
    select.disabled=!value;
    select.value=value || '';
    select.title=value||'';
    select.onchange=e=>{pickModel(id,e.target.value);$(id)?.focus({preventScroll:true})};
  }
  if($('swap')){
    $('swap').disabled=active<2;
    $('swap').onclick=()=>pickModel('a',selected[1]);
  }
  if(canAdd)$('addModel').onclick=()=>{
    const remaining=families.filter(name=>!selected.includes(name));
    // Prefer families that can be compared at the reference model's actual settings.
    const rank=new Map(remaining.map(name=>{
      const line=data.points.filter(p=>p.model===name).sort((a,b)=>a.cost-b.cost);
      const ref=lines[reference];
      const byCost=ref.filter(p=>Curves.estimate(line,p.cost)!=null).length;
      const byScore=ref.filter(p=>Curves.costAt(line,p.index)!=null).length;
      const overlap=mode==='score'?byScore*10+byCost:byCost*10+byScore;
      return [name,(mode==='returns'?line.length*100+overlap:overlap*10+line.length)];
    }));
    const next=remaining.sort((a,b)=>rank.get(b)-rank.get(a))[0];
    pickModel(plot.slot(active),next);
    $(plot.slot(active)).focus({preventScroll:true});
  };
  for(const button of container.querySelectorAll('[data-remove-slot]'))button.onclick=()=>{
    const i=+button.dataset.removeSlot;
    const ref=selected[reference];
    selected.splice(i,1);
    reference=Math.max(0,selected.indexOf(ref));
    render();
    $(plot.slot(Math.min(i,selected.length-1))).focus({preventScroll:true});
  };
}
function render(){
  const points=data.points;
  families=[...new Set(points.map(p=>p.model))].sort((a,b)=>a.localeCompare(b));
  const ref=selected[reference];
  selected=[...new Set(selected.filter(name=>families.includes(name)))].slice(0,limit);
  while(selected.length<Math.min(families.length,2))selected.push(families.find(name=>!selected.includes(name)));
  reference=Math.max(0,selected.indexOf(ref));
  renderPickers();
  $('date').textContent=(data.date?niceDate(data.date)+' snapshot':data.source==='Built-in'?'Anthropic · 2026':'Imported data')+(data.edited?' · Edited':'');
  if(benchmark==='aa')$('sourceName').textContent='Intelligence Index'+(data.version?' v'+data.version:'');
  $('models').replaceChildren(...families.map(f=>new Option(f,f)));
  lines=selected.map(name=>points.filter(p=>p.model===name).sort((a,b)=>a.cost-b.cost||a.index-b.index));
  others=$('context').checked?points.filter(p=>!selected.includes(p.model)):[];
  frontier.render();
  redraw();
  const mixed=[...lines.flat(),...others].filter(p=>p.mixed);
  const approximate=[...lines.flat(),...others].some(p=>p.approx);
  $('note').hidden=!mixed.length&&!approximate;
  $('note').innerHTML=icon('alert')+'<span>'+mixed.map(p=>escapeHTML(p.model)+' '+p.effort).join(', ')+(mixed.length===1?' is':' are')+' from a different snapshot.</span>';
  if(!mixed.length)$('note').innerHTML='';
  if(mixed.length>2)$('note').innerHTML=icon('alert')+'<span>'+mixed.length+' points come from other snapshots. Selected efforts are marked with an asterisk.</span>';
  if(approximate)$('note').innerHTML+='<span>† '+(benchmark==='swe'?'Estimated costs use published cost per solve and pass rate. Sonnet Medium also uses approximate score and cost changes.':'Includes estimated values.')+'</span>';
  analysis();
  $('raw').innerHTML=pointTable(lines.flat());
  $('count').textContent=families.length+' models · '+points.length+' points';
  const source=sources[benchmark];
  $('attribution').innerHTML=benchmark==='arena'&&data.source==='Hugging Face'?'Adapted from <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset">Arena on Hugging Face</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>':'<a href="'+source.url+'">'+source.name+'</a> · '+(data.source==='Manual update'?'Manually updated':data.source+' data');
  const mirror=AAUpdate.feeds.find(f=>f.name===data.source);
  if(benchmark==='aa'&&mirror)$('attribution').innerHTML='<a href="https://artificialanalysis.ai/">Artificial Analysis</a> via <a href="https://github.com/'+mirror.repo+'">'+mirror.name+'</a>';
  if(benchmark==='aa50')$('attribution').innerHTML='<a href="https://artificialanalysis.ai/">Artificial Analysis</a> · <a href="'+source.url+'">Best Value Model archive</a>';
  if(manager.open) showAll();
}
function pickModel(id,value){
  const i='abcde'.indexOf(id);
  if(i<0||i>selected.length||!value)return;
  if(benchmark==='aa'&&value===sol&&!families.includes(sol)){
    if(fetching){render();status('Finish the update before switching snapshots.');return}
    const next=selected.slice();
    next[i]=sol;
    switchBenchmark('aa50',next);
    if(!families.includes(sol))status('GPT-6.1 Sol was removed locally. Reset the archive to restore it.');
    else if(next.some(n=>!families.includes(n)))status('Switched to v5.0. Only models available in that archive can be compared.');
    else status('All selected models now use the December 17 v5.0 archive.');
    return;
  }
  if(!families.includes(value))return;
  const from=selected.indexOf(value);
  if(from!==-1){
    if(i===selected.length)return;
    selected[from]=selected[i];
  }
  selected[i]=value;
  render();
}
$('context').onchange=render;
$('manage').onclick=()=>{
  $('search').value='';
  $('loadError').textContent='';
  showAll();
  manager.showModal();
  $('search').focus();
};
$('search').oninput=showAll;
form.elements.effort.replaceChildren(...Curves.efforts.map(e=>new Option(e,e)));
function showErrors(errors){
  for(const name of ['model','effort','index','cost','minutes']){
    const el=form.elements[name];
    el.setAttribute('aria-invalid',String(!!errors[name]));
    el.nextElementSibling.textContent=errors[name]||'';
  }
}
function edit(id){
  editing=id;
  form.reset();
  showErrors({});
  const p=data.points[id];
  $('editorTitle').textContent=p?'Edit point':'Add point';
  form.elements.effort.value='Default';
  if(p){
    for(const k of ['model','effort','index','cost','minutes'])form.elements[k].value=p[k]??'';
    form.elements.mixed.checked=p.mixed;
    form.elements.approx.checked=!!p.approx;
  }
  form.oninput();
  $('editor').showModal();
  form.elements.model.focus();
}
form.oninput=()=>{
  const f=form.elements;
  const existing=data.points.findIndex(p=>p.model.toLowerCase()===f.model.value.trim().replace(/\s+/g,' ').toLowerCase()&&p.effort===f.effort.value);
  const replace=existing!==-1&&existing!==editing;
  $('replace').textContent=replace?'This will replace the existing '+data.points[existing].effort+' point for '+data.points[existing].model+'.':'Saving an existing model and effort replaces that point.';
  $('save').textContent=replace?'Replace point':'Save point';
};
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>edit());
form.onsubmit=e=>{
  e.preventDefault();
  const f=form.elements;
  const p={model:f.model.value.trim(),effort:f.effort.value,index:f.index.valueAsNumber,cost:f.cost.valueAsNumber,
    minutes:f.minutes.value||f.minutes.validity.badInput?f.minutes.valueAsNumber:null,mixed:f.mixed.checked,approx:f.approx.checked};
  const errors=Curves.validate(p,benchmark);
  showErrors(errors);
  if(Object.keys(errors).length){f[Object.keys(errors)[0]].focus();return}
  const points=data.points.filter((_,i)=>i!==editing);
  points.push(p);
  const snapshot=Curves.normalize({...data,edited:true,points});
  const name=snapshot.points.find(r=>r.model.toLowerCase()===p.model.replace(/\s+/g,' ').toLowerCase()).model;
  if(!manager.open && !selected.includes(name)){
    const old=editing!=null?selected.indexOf(data.points[editing].model):-1;
    if(old>=0)selected[old]=name;
    else if(selected.length<2)selected.push(name);
    else if(selected.length===2)selected[1]=name;
    else if(selected.length<limit)selected.push(name);
  }
  $('editor').close();
  commit(snapshot,editing==null?'Point saved':'Point updated');
};
for(const el of [$('raw'),$('all')])el.onclick=e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-edit'))return edit(+b.dataset.edit);
  const p=data.points[+b.dataset.remove];
  message('Remove point?',p.model+' · '+p.effort+' at '+money(p.cost)+' per task will be removed.','Remove',()=>{
    commit({...data,edited:true,points:data.points.filter(x=>x!==p)},'Point removed');
  });
};
$('reset').onclick=()=>message('Reset to built-in data?','Restore the '+Curves.datasets[benchmark].points.length+' original '+sources[benchmark].name+' points? Only this benchmark’s edits will be replaced.','Reset data',()=>{
  defaults();$('search').value='';
  commit(Curves.datasets[benchmark],'Built-in data restored');
});
$('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');
  a.download='curvebench-'+benchmark+'-'+(data.date||'points')+'.json';
  a.href=url;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
function preview(snapshot,live=false){
  const count=snapshot.points.length;
  const date=snapshot.date?' from '+niceDate(snapshot.date):'';
  const times=snapshot.points.filter(p=>p.minutes!=null).length;
  message(live?'Refresh data?':'Import JSON?',count+' points'+date+' will replace all '+data.points.length+' '+sources[benchmark].name+' points and any local edits. '+times+' of the new points include time per task.\n\nExport first if you need a backup.',live?'Use new data':'Import',()=>{
    $('search').value='';
    commit(snapshot,count+' points loaded');
  });
}
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  $('loadError').textContent='';
  try{
    const input=JSON.parse(await file.text());
    // Older Curvebench exports predate the selector and contain Arena data.
    const legacy=!input?.benchmark && ['Built-in','Hugging Face'].includes(input?.source);
    if(legacy && benchmark!=='arena')throw Error('Switch to Agent Arena Index to import a legacy Arena backup.');
    const snapshot=Curves.normalize(input,benchmark);
    preview(snapshot);
  }catch(err){$('loadError').textContent='Import failed. '+err.message}
  e.target.value='';
};
$('refresh').onclick=async()=>{
  const button=$('refresh'),label=button.innerHTML;
  button.disabled=true;button.textContent='Checking…';$('loadError').textContent='';
  try{
    const snapshot=await Curves.refresh();
    if(manager.open&&benchmark==='arena')preview(snapshot,true);
  }catch(err){
    $('loadError').textContent='Refresh failed. '+err.message+' Your data is unchanged. You can also run node refresh.js and import the JSON.';
  }finally{button.disabled=false;button.innerHTML=label}
};
function reportFetch(text){
  $('feedResult').textContent=text;
  $('feedStatus').hidden=benchmark!=='aa';
  $('undoFetch').hidden=!previousAA;
}
$('undoFetch').onclick=()=>{
  if(benchmark!=='aa'||!previousAA)return;
  selected=previousAA.models.slice();reference=previousAA.reference;
  commit(previousAA.data,'Previous Artificial Analysis data restored');
};
$('dismissFetch').onclick=()=>{
  $('feedStatus').hidden=true;
  $('feedResult').textContent='';
};
async function updateAA(){
  if(benchmark!=='aa'||fetching)return;
  if(manager.open)manager.close();
  const original=data;
  fetching=true;
  const controls=document.querySelectorAll('[data-fetch]');
  controls.forEach(b=>{b.disabled=true;b.innerHTML=icon('refresh')+'Checking…'});
  $('benchmark').disabled=true;
  reportFetch('Checking the latest Artificial Analysis scores and costs…');
  try{
    const result=await AAUpdate.fetchLatest(original);
    if(data!==original||document.querySelector('dialog[open]')){
      reportFetch('Update paused because you started another action. Finish it and click Update data again.');
      return;
    }
    const {snapshot,added,changed,kept,removed,sameVersion,count,feedsChecked}=result;
    const summary=niceDate(snapshot.date)+' · v'+snapshot.version+' · '+count+' points via '+snapshot.source+'.';
    const fallback=feedsChecked<2?' One feed was unavailable.':'';
    if(!added&&!changed&&!removed&&sameVersion&&snapshot.date===data.date){
      reportFetch('Already up to date. '+summary+fallback);
      return;
    }
    const apply=()=>{
      const backup={data:original,models:selected.slice(),reference};
      commit(snapshot);
      previousAA=backup;
      const times=snapshot.points.filter(p=>p.minutes!=null&&!p.mixed).length;
      const missing=kept?' '+kept+' unmatched points retained and flagged.':'';
      reportFetch('Updated '+summary+' '+added+' new, '+changed+' changed.'+missing+
        ' The feeds omit task times.'+(times?' Kept '+times+' same-day estimates.':'')+fallback);
    };
    if(!sameVersion || original.edited || ['Manual update','Imported'].includes(original.source)){
      reportFetch('Latest snapshot found. '+summary+' Saved data stays unchanged until you confirm.');
      const scope=sameVersion?'Matching saved rows will be updated. Other points will stay flagged as separate.':
        'The index version has changed. This replaces the whole Artificial Analysis dataset, including '+removed+' unmatched points.';
      message('Apply latest snapshot?',summary+' '+scope+' The feeds do not include task times.','Apply update',apply);
    }else apply();
  }catch(error){
    reportFetch(error.message+' Your data is unchanged.');
  }finally{
    fetching=false;
    $('benchmark').disabled=false;
    controls.forEach(b=>{b.disabled=false;b.innerHTML=icon('refresh')+'Update data'});
  }
}
document.querySelectorAll('[data-fetch]').forEach(button=>button.onclick=updateAA);
const updater=$('updater');
let pending,loadToken=0,fromEditor=false;
const updateText=$('pasteRows');
function changePreview(auto=false){
  pending=null;
  $('applyUpdate').disabled=true;
  $('changeList').hidden=true;
  $('changes').textContent='';
  $('updateError').textContent='';
  const replace=$('strategy').value==='replace';
  $('updateHint').textContent=replace?'Replaces all Artificial Analysis points. Rows missing from this update will be removed.':'Adds new points and updates matching efforts. Set the date to match your source. Without a Minutes column, only times from the same snapshot are kept.';
  if(!updateText.value.trim())return;
  try{
    const incoming=AAUpdate.parse(updateText.value);
    incoming.fromEditor=fromEditor;
    if(auto && incoming.date)$('asOf').value=incoming.date;
    if(auto && incoming.version)$('aaVersion').value=String(incoming.version);
    const result=AAUpdate.plan(data,incoming,$('asOf').value,$('aaVersion').value,replace);
    const {snapshot,actions,retained}=result;
    const added=actions.filter(a=>!a.before).length;
    const removed=actions.filter(a=>!a.after).length;
    const updated=actions.length-added-removed;
    const counts=[added+' new',updated+' changed',removed+' removed'];
    const relabel=snapshot.date!==data.date || snapshot.version!==data.version;
    if(!actions.length&&!relabel){
      $('changes').textContent='Already up to date';
      return;
    }
    if(retained && snapshot.date!==data.date)$('updateHint').textContent+=' '+retained+' retained rows will be flagged as older or different snapshots.';
    $('changes').textContent=counts.join(' · ');
    const cell=(p,k)=>p?.[k]==null?'—':k==='cost'?money(p.cost):k==='minutes'?time(p.minutes):score(p.index);
    const rows=actions.map(({before,after})=>{
      const p=after||before;
      const metric=k=>{
        const left=cell(before,k),right=cell(after,k);
        return '<td>'+(left===right?right:left+' → '+right)+'</td>';
      };
      return '<tr><td>'+escapeHTML(p.model)+' · '+p.effort+'</td>'+metric('index')+metric('cost')+metric('minutes')+'</tr>';
    }).join('');
    $('changeList').innerHTML=rows?table(['Model · effort','Index','$/task','Minutes'],rows):'<p class="hint">Only the snapshot information will change.</p>';
    $('changeList').hidden=false;
    pending=result;
    $('applyUpdate').disabled=false;
  }catch(error){$('updateError').textContent=error.message}
}
document.querySelectorAll('[data-update]').forEach(button=>button.onclick=()=>{
  $('strategy').value='merge';
  $('asOf').value=data.date||new Date().toISOString().slice(0,10);
  $('aaVersion').value=data.version||'';
  $('urlGroup').hidden=true;
  $('fromURL').setAttribute('aria-expanded','false');
  $('template').disabled=!selected.length;
  fromEditor=false;
  updateText.value='';
  changePreview();
  updater.showModal();
  updateText.focus();
});
updater.onclose=()=>{pending=null;loadToken++;$('getURL').disabled=false;$('getURL').textContent='Load'};
updateText.oninput=()=>{loadToken++;changePreview(true)};
for(const id of ['strategy','asOf','aaVersion'])$(id).oninput=()=>changePreview();
$('template').onclick=()=>{
  fromEditor=true;
  const rows=lines.flat().map(p=>['"'+p.model.replaceAll('"','""')+'"',p.effort,p.index,p.cost,p.minutes??''].join(','));
  updateText.value=['Model,Effort,Index,Cost,Minutes',...rows].join('\n');
  updateText.oninput();
  updateText.focus();
};
$('applyUpdate').onclick=()=>{
  if(!pending || benchmark!=='aa')return;
  const {snapshot,actions}=pending;
  const apply=()=>{
    updater.close();
    $('search').value='';
    commit(snapshot,'Artificial Analysis updated · '+snapshot.points.length+' points');
  };
  if($('strategy').value==='replace'){
    const removed=actions.filter(a=>!a.after).length;
    message('Replace Artificial Analysis data?',snapshot.points.length+' points will be saved. '+removed+' existing points will be removed. Other benchmarks are unchanged.','Replace data',apply);
  }else apply();
};
$('readFile').onclick=()=>$('localData').click();
$('localData').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  e.target.value='';
  const token=++loadToken;
  fromEditor=false;
  updateText.value='';changePreview();
  try{
    const content=await file.text();
    if(token===loadToken){updateText.value=content;changePreview(true)}
  }catch{if(token===loadToken)$('updateError').textContent='Unable to read this file.'}
};
$('fromURL').onclick=()=>{
  $('urlGroup').hidden=!$('urlGroup').hidden;
  $('fromURL').setAttribute('aria-expanded',String(!$('urlGroup').hidden));
  if(!$('urlGroup').hidden)$('dataURL').focus();
};
$('getURL').onclick=async()=>{
  const token=++loadToken;
  fromEditor=false;
  const button=$('getURL');
  updateText.value='';changePreview();
  button.disabled=true;button.textContent='Loading…';
  try{
    const url=new URL($('dataURL').value);
    if(url.protocol!=='https:'||url.username||url.password||/(^|\.)artificialanalysis\.ai$/i.test(url.hostname))
      throw Error('Use a public HTTPS file URL, not a leaderboard link.');
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),cache:'no-store'});
    if(!response.ok)throw Error('The data host returned HTTP '+response.status+'.');
    const content=await response.text();
    if(/^\s*</.test(content))throw Error('This link returned a web page. Choose a raw data file.');
    if(token===loadToken){updateText.value=content;changePreview(true)}
  }catch(error){
    if(token===loadToken)$('updateError').textContent=error instanceof TypeError?'Could not load a public file here. Check the URL and browser access, or use Load file.':error.message;
  }finally{button.disabled=false;button.textContent='Load'}
};
frontier.init();
switchBenchmark(new URLSearchParams(location.search).get('snapshot')==='aa50'?'aa50':'aa');
new ResizeObserver(redraw).observe($('chart'));
