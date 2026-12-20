// The overview has its own axes and data. It never uses the two selected
// families to decide which points are on the frontier.
const frontier=(()=>{
  let chart,metric='cost',scale='log',state;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const short=n=>n!==0&&(n<.001||n>=1e6)?n.toExponential(1):String(+n.toPrecision(5));
  const flagged=p=>(p.mixed?'*':'')+(p.approx?'†':'');
  function label(p){
    return p.model+(p.effort==='Default'?'':' ('+p.effort+')')+flagged(p);
  }
  function choices(p){
    const buttons=selected.map((_,i)=>{
      const slot=plot.slot(i),letter=slot.toUpperCase();
      return '<button class="'+slot+'" data-pick="'+slot+'" title="Set as '+letter+'" aria-label="Set as '+letter+'">'+(selected.length<=2?'Set as ':'')+letter+'</button>';
    });
    if(selected.length<limit&&!selected.includes(p.model))
      buttons.push('<button data-pick="'+plot.slot(selected.length)+'" title="Add to comparison" aria-label="Add to comparison">+ '+plot.slot(selected.length).toUpperCase()+'</button>');
    return buttons.join('');
  }
  function choose(id,p){
    pickModel(id,p.model);
    $('comparePanel').scrollIntoView({block:'start'});
    $(id)?.focus({preventScroll:true});
  }
  function init(){
    $('frontHelp').onclick=()=>message('How the Pareto frontier works',
      'Every point is a model at one effort level. Blue points have the best score available at their cost or time. A cheaper or faster setting wins a score tie. Exact ties share a position.\n\nThe segments connect measured settings. They do not predict scores between them. Click a point to compare its model below. Use the arrow keys to explore nearby points.','Got it');
    $('listFront').onclick=()=>{
      const rows=$('frontRows');
      rows.hidden=!rows.hidden;
      $('listFront').setAttribute('aria-expanded',String(!rows.hidden));
    };
    $('frontRows').onclick=e=>{
      const button=e.target.closest('[data-pick]');
      if(button)choose(button.dataset.pick,state.best[+button.closest('tr').dataset.row]);
    };
    document.querySelectorAll('[data-metric]').forEach(b=>b.onclick=()=>{
      metric=b.dataset.metric;
      render();
    });
    document.querySelectorAll('[data-scale]').forEach(b=>b.onclick=()=>{
      scale=b.dataset.scale;
      render();
    });
    new ResizeObserver(draw).observe($('frontier'));
  }
  function render(){
    const available=data.points.some(p=>p.minutes!=null);
    if(!available)metric='cost';
    const timed=metric==='minutes';
    state=Curves.pareto(data.points,metric);
    const {best,other,omitted}=state;
    const zero=timed && best.some(p=>p.minutes===0);
    if(zero)scale='linear';
    document.querySelectorAll('[data-metric]').forEach(b=>{
      b.disabled=b.dataset.metric==='minutes'&&!available;
      b.title=b.disabled?'No task times in this dataset':'';
      b.setAttribute('aria-pressed',String(metric===b.dataset.metric));
    });
    document.querySelectorAll('[data-scale]').forEach(b=>{
      b.disabled=b.dataset.scale==='log'&&zero;
      b.title=b.disabled?'Zero minutes requires a linear axis':'';
      b.setAttribute('aria-pressed',String(scale===b.dataset.scale));
    });
    $('bestLabel').textContent=timed?'Best score for time':'Best score for cost';
    $('frontCount').textContent=best.length+' of '+(best.length+other.length)+' settings on the frontier';
    $('listFront').disabled=!best.length;
    const notes=[];
    if(!available && data.points.length)notes.push('Time view unavailable because this dataset has no task times.');
    if(omitted)notes.push(omitted+' settings without task times are excluded.');
    if(zero)notes.push('Linear scale includes zero-minute settings.');
    if(data.points.some(p=>p.mixed))notes.push('* Different snapshot.');
    if(data.points.some(p=>p.approx))notes.push('† Includes estimates.');
    $('coverage').textContent=notes.join(' ');
    $('coverage').hidden=!notes.length;
    $('frontRows').innerHTML=best.length?table(['Model','Effort',benchmark==='swe'?'Solved':'Index','$/task','Min/task','Compare'],
      best.map((p,i)=>'<tr data-row="'+i+'"><td>'+escapeHTML(p.model)+'</td><td>'+swatch(p)+'</td><td>'+score(p.index)+'</td><td>'+money(p.cost)+'</td><td>'+time(p.minutes)+'</td><td><div class="front-actions">'+choices(p)+'</div></td></tr>').join('')):'';
    draw();
  }
  function draw(){
    const root=$('frontier'),w=root.clientWidth,h=root.clientHeight;
    if(chart){chart.destroy();chart=null}
    if(!state || !state.best.length || w<110){
      chartView.clear(root);
      root.innerHTML='<p class="empty">Add points to see the Pareto frontier.</p>';
      return;
    }
    const {best,other}=state;
    const points=other.concat(best);
    const timed=metric==='minutes',log=scale==='log';
    const styles=getComputedStyle(root);
    const token=k=>styles.getPropertyValue('--'+k).trim();
    const font={size:12,family:styles.fontFamily};
    const xs=points.map(p=>p[metric]),ys=points.map(p=>p.index);
    const lo=Math.min(...xs),hi=Math.max(...xs);
    const bottom=Math.min(...ys),top=Math.max(...ys);
    const margin=Math.max(benchmark==='arena'?8:1,(top-bottom)*.12);
    const axis=(type,text)=>({
      type,grid:{color:token('grid'),lineWidth:1,tickLength:0},
      border:{color:token('border')},
      title:{text,display:true,color:token('secondary'),font,padding:5},
      ticks:{font,color:token('secondary'),padding:8,maxRotation:0,minRotation:0}
    });
    const source=sources[benchmark];
    const x=axis(log?'logarithmic':'linear',timed?(benchmark==='aa'?'Estimated time':'Time')+' per task (minutes)':source.cost+' (USD)');
    if(log){
      const span=Math.log10(hi)-Math.log10(lo);
      const pad=Math.max(span*.045,(.7-span)/2);
      x.min=Math.max(Number.MIN_VALUE,10**(Math.log10(lo)-pad));
      x.max=Math.min(Number.MAX_VALUE,10**(Math.log10(hi)+pad));
      x.bounds='data';
      x.afterBuildTicks=s=>{s.ticks=plot.logTicks(s.min,s.max,w-85)};
      x.ticks.autoSkip=false;
    }else{
      x.min=0;x.suggestedMax=hi?hi*1.05:1;
      x.ticks.maxTicksLimit=Math.max(3,Math.min(11,Math.floor(w/70)));
    }
    x.ticks.callback=v=>(timed?'':'$')+short(v);
    const y=axis('linear',source.axis);
    y.suggestedMin=Math.max(0,bottom-margin);
    y.suggestedMax=top+margin;
    y.ticks.maxTicksLimit=w<500?7:9;
    y.ticks.callback=function(v){return chartView.scoreTick(v,this)};
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;canvas.setAttribute('aria-hidden','true');
    root.replaceChildren(canvas);
    const blue=token('a');
    chart=new Chart(canvas,{type:'line',data:{datasets:[{
      data:best.map(p=>({x:p[metric],y:p.index})),borderColor:blue,borderWidth:2,
      pointRadius:0,borderCapStyle:'round',borderJoinStyle:'round',tension:0,fill:false
    }]},options:{
      responsive:false,maintainAspectRatio:false,animation:false,events:[],
      layout:{padding:{top:10,right:14}},plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x,y}
    }});
    chartView.attach(root,chart,[benchmark,metric,scale],drawPoints);
    function drawPoints(){
      const all=points.map((p,i)=>({p,best:i>=other.length,x:chart.scales.x.getPixelForValue(p[metric]),y:chart.scales.y.getPixelForValue(p.index)}));
      const area=chart.chartArea;
      const marks=all.filter(a=>chartView.visible(a,area)).map((a,i)=>({...a,i}));
      const leaders=marks.filter(a=>a.best);
      const parts=['<svg role="group" aria-label="All settings by '+(timed?'time':'cost')+' and score">'];
      const last=all.at(-1);
      if(last.y>=area.top&&last.y<=area.bottom&&last.x<area.right)
        parts.push('<path d="M'+Math.max(last.x,area.left)+' '+last.y+'H'+area.right+'" stroke="var(--a)" stroke-width="2"/>');
      for(const a of marks){
        const shape=a.best?'<rect x="-8" y="-8" width="16" height="16" rx="4" fill="var(--a)" stroke="var(--paper)" stroke-width="1.5"/>'+plot.marker(a.p.effort,true):
          '<rect x="-3.5" y="-3.5" width="7" height="7" rx="1.5" fill="var(--tertiary)" opacity=".55"/>';
        parts.push('<g transform="translate('+a.x+' '+a.y+')" class="front-mark" role="button" aria-label="'+
          escapeHTML(label(a.p)+', '+score(a.p.index)+', '+(timed?time(a.p.minutes)+' minutes':money(a.p.cost))+(a.best?', on frontier':''))+
          '" tabindex="'+(a===(leaders[0]||marks[0])?0:-1)+'" data-idx="'+a.i+'" color="white">'+shape+'<circle r="'+(a.best?9:5)+'" fill="transparent"/></g>');
      }
      parts.push(placeLabels(leaders,marks,chart.chartArea,chart.ctx,font.family),'</svg><div class="tooltip" hidden></div>');
      root.insertAdjacentHTML('beforeend',parts.join(''));
      interact(root,marks,w,h);
    }
  }
  // Favor the ends and the largest jumps. Hide labels that cannot fit cleanly.
  // Every exact setting is still available through the tooltips and list.
  function placeLabels(line,marks,area,ctx,family){
    const small=area.width<520,used=[],output=[];
    ctx.save();ctx.font='600 11px '+family;
    const ranked=line.map((a,i)=>({a,priority:i===0||i===line.length-1?Infinity:
      Math.hypot(line[i+1].x-line[i-1].x,line[i+1].y-line[i-1].y)})).sort((a,b)=>b.priority-a.priority);
    for(const {a} of ranked){
      const text=label(a.p),width=Math.ceil(ctx.measureText(text).width)+10;
      if(width>area.width || used.length>=Math.max(4,Math.floor(area.width/39)))continue;
      let pick=null,lowest=Infinity;
      const half=width/2;
      for(const dy of [-22,22,0,-43,43,-65,65,-87,87]){
        if(small&&Math.abs(dy)>65)continue;
        for(const shift of [0,-.52,.52,-1,1,-1.23,1.23,-1.65,1.65,-2.1,2.1]){
          if(!dy && Math.abs(shift)<1.2)continue;
          const cx=clamp(a.x+shift*half,area.left+half,area.right-half),cy=a.y+dy;
          const left=cx-half,right=cx+half;
          if(cy<area.top+8||cy>area.bottom-10)continue;
          if(used.some(b=>Math.abs(b.cy-cy)<21&&b.right>left-4&&b.left<right+4))continue;
          const overlaps=m=>m.x>left-9 && m.x<right+9 && Math.abs(m.y-cy)<19;
          if(line.some(overlaps))continue;
          const endX=clamp(a.x,left,right),endY=clamp(a.y,cy-9,cy+9);
          const length=Math.hypot(a.x-endX,a.y-endY);
          let penalty=length+Math.abs(cx-a.x)*.18+(dy>0?3:0);
          if(penalty>=lowest)continue;
          for(let j=1;j<line.length;j++){
            const start=line[j-1],end=line[j];
            if(right<start.x||left>end.x)continue;
            const yAt=x=>start.y+(end.y-start.y)*clamp((x-start.x)/(end.x-start.x||1),0,1);
            if(yAt(left)>cy-11&&yAt(right)<cy+11)penalty+=140;
          }
          if(penalty>=lowest)continue;
          for(const m of marks)if(!m.best&&Math.abs(m.x-cx)<half+3&&Math.abs(m.y-cy)<12)penalty+=54;
          for(const box of used){
            for(let f=.15;f<1;f+=.15){
              const sx=a.x+(endX-a.x)*f,sy=a.y+(endY-a.y)*f;
              if(sx>box.left-2&&sx<box.right+2&&Math.abs(sy-box.cy)<11){penalty+=120;break}
            }
          }
          if(penalty<lowest){lowest=penalty;pick={cx,cy,left,right,endX,endY,length}}
        }
      }
      if(!pick||lowest>115)continue;
      used.push(pick);
      const {cx,cy,left,endX,endY,length}=pick;
      if(length>17)output.push('<path d="M'+(a.x+(endX-a.x)*9/length)+' '+(a.y+(endY-a.y)*9/length)+'L'+endX+' '+endY+'" stroke="var(--tertiary)" stroke-width="1" opacity=".8"/>');
      output.push('<g class="front-tag" data-idx="'+a.i+'"><rect x="'+left+'" y="'+(cy-9)+'" width="'+width+'" height="18" rx="4" fill="var(--paper)" stroke="var(--border)"/><text x="'+cx+'" y="'+(cy+3.6)+'" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="600">'+escapeHTML(text)+'</text></g>');
    }
    ctx.restore();
    return output.join('');
  }
  function interact(root,marks,w,h){
    const tip=root.querySelector('.tooltip');
    const nodes=[...root.querySelectorAll('.front-mark')];
    const order=[...marks].sort((a,b)=>a.p[metric]-b.p[metric]||b.p.index-a.p.index);
    let pinned=false,active,nearby=[];
    function hide(){pinned=false;tip.hidden=true;nodes[active?.i]?.classList.remove('hot')}
    function show(a,lock=false,cycle=false){
      if(pinned&&!lock)return;
      hide();
      pinned=lock;active=a;
      nodes[a.i].classList.add('hot');
      const p=a.p;
      if(lock&&!cycle)nearby=order.filter(b=>Math.hypot(a.x-b.x,a.y-b.y)<19);
      const pager=lock&&nearby.length>1?'<div class="nearby"><span>Nearby '+(nearby.indexOf(a)+1)+' / '+nearby.length+'</span><button data-next>Next point →</button></div>':'';
      const details=[[benchmark==='swe'?'Solved':'Index',score(p.index)],['Cost / task',money(p.cost)],[benchmark==='aa'?'Est. time / task':'Time / task',p.minutes==null?'Not listed':time(p.minutes)+' min']];
      tip.innerHTML='<strong>'+escapeHTML(label(p))+'</strong>'+details.map(d=>'<div>'+d[0]+'<strong>'+d[1]+'</strong></div>').join('')+
        (a.best?'<small class="best-text">On the frontier</small>':'')+(p.mixed?'<small>* From a different snapshot</small>':'')+(p.approx?'<small>† Includes an estimated value</small>':'')+
        pager+(lock?'<div class="front-actions">'+choices(p)+'<button aria-label="Close details" class="icon">'+icon('close')+'</button></div>':'<small class="tip-hint">Click to compare</small>');
      tip.classList.toggle('pinned',lock);tip.hidden=false;
      const tw=tip.offsetWidth,th=tip.offsetHeight;
      const stack=w<tw*2+30;
      tip.style.left=clamp(stack?a.x-tw/2:a.x+tw+16>w?a.x-tw-14:a.x+14,0,w-tw)+'px';
      tip.style.top=clamp(stack?(a.y>h/2?a.y-th-14:a.y+14):a.y-th/2,0,h-th)+'px';
    }
    tip.onclick=e=>{
      // Replacing the details detaches the clicked button. Keep this click
      // from reaching the chart's background dismissal handler.
      e.stopPropagation();
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-next')){
        show(nearby[(nearby.indexOf(active)+1)%nearby.length],true,true);
        tip.querySelector('[data-next]').focus({preventScroll:true});
      }else if(b.dataset.pick)choose(b.dataset.pick,active.p);
      else{nodes[active.i].focus({preventScroll:true});hide()}
    };
    root.querySelectorAll('[data-idx]').forEach(el=>{
      const a=marks[+el.dataset.idx];
      el.onpointerenter=el.onfocus=()=>show(a);
      el.onpointerleave=el.onblur=()=>{if(!pinned)hide()};
      el.onclick=()=>pinned&&a===active?hide():show(a,true);
      el.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();show(a,true);tip.querySelector('button').focus({preventScroll:true})}
        if(e.key.startsWith('Arrow')){
          e.preventDefault();hide();
          const dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
          const next=order[(order.indexOf(a)+dir+order.length)%order.length];
          el.tabIndex=-1;nodes[next.i].tabIndex=0;nodes[next.i].focus();
        }
      };
    });
    root.onclick=e=>{if(!e.target.closest('[data-idx],.tooltip'))hide()};
    root.onkeydown=e=>{if(e.key==='Escape'){nodes[active?.i]?.focus();hide()}};
    root.onfocusout=e=>{if(!root.contains(e.relatedTarget)&&e.relatedTarget)hide()};
  }
  return {init,render};
})();
