// Chart.js supplies scales, axes, grid and paths. The aligned SVG layer keeps
// each custom marker focusable and uses the same geometry as the effort legend.
const plot = (() => {
  let chart;
  const dashes=[[],[6,4],[1,4],[9,4,1,4],[13,5]];
  const slot=i=>'abcde'[i];
  const sample=i=>'<svg width="32" height="12" class="line-key" aria-hidden="true"><path d="M1 6H31" stroke="var(--line)" stroke-width="2" stroke-linecap="round" stroke-dasharray="'+(dashes[i].join(' ')||'none')+'"/><circle cx="16" cy="6" r="3.3" fill="var(--line)"/></svg>';
  function polygon(n,rotation,star=false){
    return Array.from({length:n},(_,i)=>{
      const angle=rotation+i*2*Math.PI/n;
      const r=star&&i%2?2.65:5.5;
      return (i?'L':'M')+(r*Math.cos(angle)).toFixed(3)+' '+(r*Math.sin(angle)).toFixed(3);
    }).join('')+'Z';
  }
  const up=-Math.PI/2;
  const shape={
    Default:'M5.5 0A5.5 5.5 0 1 1 -5.5 0A5.5 5.5 0 1 1 5.5 0',
    Minimal:polygon(3,-up), Low:polygon(3,up), Medium:'M-4.5 -4.5H4.5V4.5H-4.5Z',
    High:polygon(4,up), xHigh:polygon(6,0), Max:polygon(10,up,true),
    'Non-reasoning':'M-1.6 -5.5H1.6V-1.6H5.5V1.6H1.6V5.5H-1.6V1.6H-5.5V-1.6H-1.6Z',
    Persistent:polygon(5,up)
  };
  function marker(e,legend=false) {
    // Paint the stroke first so the outer 2px ring leaves the filled shape intact.
    return '<path class="marker" d="'+shape[e]+'" fill="currentColor" paint-order="stroke" stroke="'+
      (legend?'none':'var(--paper)')+'" stroke-width="4" stroke-linejoin="round"/>';
  }
  function symbol(e){
    return '<svg aria-hidden="true" width="15" height="15" viewBox="-7.5 -7.5 15 15">'+marker(e,true)+'</svg>';
  }
  function logTicks(min,max,width){
    const lower=Math.floor(Math.log10(min)),span=Math.log10(max)-Math.log10(min);
    if(span<.54){
      // Deep zoom can fit entirely between two ordinary log ticks.
      const count=Math.max(2,Math.min(9,Math.floor(width/85)));
      const rough=(max-min)/count,unit=10**Math.floor(Math.log10(rough));
      const step=unit*([1,2,2.5,5,10].find(n=>n*unit>=rough)||10);
      const out=[];
      for(let i=0;i<30;i++){
        const n=(Math.ceil(min/step)+i)*step;
        if(n>max)break;
        if(n>0)out.push({value:+n.toPrecision(10)});
      }
      return out;
    }
    const factors=span<2?[1,2,3,5,7]:[1,2,5];
    const ticks=[];
    for(let i=lower;i<=Math.ceil(Math.log10(max));i++){
      for(const value of factors){
        const x=Number((value*10**i).toPrecision(12));
        if(x>=min&&x<=max)ticks.push({value:x,major:value===1});
      }
    }
    // Reserve room for dollar signs and decimals at phone widths.
    const spacing=width/Math.max(.001,span);
    const selected=[];
    for(const tick of ticks.slice().sort((a,b)=>Number(b.major)-Number(a.major))){
      const gap=tick.value<.1?48:32;
      if(selected.every(other=>Math.abs(Math.log10(tick.value/other.value))*spacing>=gap))selected.push(tick);
    }
    return selected.sort((a,b)=>a.value-b.value);
  }
  function draw(container,lines,others,source){
    if(chart){chart.destroy();chart=null}
    const width=container.clientWidth,height=container.clientHeight;
    const pts=[...lines.flat(),...others];
    const colors=new Map(lines.flatMap((line,i)=>line.map(p=>[p,slot(i)])));
    if(!pts.length || width<110){
      chartView.clear(container);
      container.innerHTML='<div class="empty">Add a point or import a dataset to start comparing.</div>';
      return;
    }
    const logs=pts.map(p=>Math.log10(p.cost)),scores=pts.map(p=>p.index);
    const lo=Math.min(...logs),hi=Math.max(...logs);
    const pad=Math.max((hi-lo)*.085,(.66-(hi-lo))/2);
    const xmin=Math.max(Number.MIN_VALUE,10**(lo-pad)),xmax=Math.min(Number.MAX_VALUE,10**(hi+pad));
    const min=Math.min(...scores),max=Math.max(...scores);
    const margin=Math.max(benchmark==='arena'?5:1,(max-min)*.115);
    const styles=getComputedStyle(container);
    const token=name=>styles.getPropertyValue('--'+name).trim();
    const font={family:styles.fontFamily,size:12,weight:400};
    const axis=(type,title)=>({
      type,
      border:{color:token('border'),width:1},
      grid:{color:token('grid'),lineWidth:1,tickLength:0},
      title:{text:title,display:true,color:token('secondary'),font,padding:5},
      ticks:{color:token('secondary'),font,padding:8,maxRotation:0,minRotation:0}
    });
    const xAxis=axis('logarithmic',source.cost+' (USD) · Log scale');
    Object.assign(xAxis,{min:xmin,max:xmax,bounds:'data',afterBuildTicks(scale){
      scale.ticks=logTicks(scale.min,scale.max,width-85);
    }});
    Object.assign(xAxis.ticks,{autoSkip:false,callback:n=>'$'+(n<.001||n>=1e6?n.toExponential(1):+n.toPrecision(6))});
    const yAxis=axis('linear',source.axis);
    yAxis.suggestedMin=Math.max(0,min-margin);
    yAxis.suggestedMax=max+margin;
    Object.assign(yAxis.ticks,{maxTicksLimit:height<400?7:9,callback:function(n){return chartView.scoreTick(n,this)}});
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    canvas.setAttribute('aria-hidden','true');
    container.replaceChildren(canvas);
    chart=new Chart(canvas,{
      type:'line',
      data:{datasets:lines.map((line,i)=>({
        data:line.map(p=>({x:p.cost,y:p.index})),
        borderColor:token(slot(i)),borderWidth:2,borderDash:dashes[i],
        borderCapStyle:'round',borderJoinStyle:'round',tension:0,fill:false,pointRadius:0
      }))},
      options:{
        responsive:false,maintainAspectRatio:false,animation:false,events:[],
        layout:{padding:{top:10,right:12}},plugins:{legend:{display:false},tooltip:{enabled:false}},
        scales:{x:xAxis,y:yAxis}
      }
    });
    chartView.attach(container,chart,[benchmark,lines.map(line=>line[0]?.model),others.length],drawPoints);
    function drawPoints(){
      const {left:L,top:T,bottom:B}=chart.chartArea;
      const X=x=>chart.scales.x.getPixelForValue(x),Y=y=>chart.scales.y.getPixelForValue(y);
      const positions=pts.map(p=>({p,x:X(p.cost),y:Y(p.index)})).filter(a=>chartView.visible(a,chart.chartArea));
      const selected=positions.filter(a=>colors.has(a.p));
      const parts=['<svg xmlns="http://www.w3.org/2000/svg" aria-label="Effort levels" role="group">'];
      positions.slice(selected.length).forEach(({x,y},i)=>{
        parts.push('<g class="point" data-i="'+(selected.length+i)+'" transform="translate('+x+' '+y+')"><circle r="4" fill="var(--context)" stroke="var(--paper)" stroke-width="1"/><circle r="7" fill="transparent"/></g>');
      });
      // Prefer open space above each marker, then try alternatives before stacking labels.
      const used=[];
      const points=[];
      selected.forEach(({p,x,y},i)=>{
        const c=colors.get(p),size=11;
        const label=(p.effort==='Non-reasoning'?'No reasoning':p.effort)+(p.mixed?'*':'')+(p.approx?'†':'');
        const half=label.length*size*.31+4;
        const candidates=[[0,-18],[0,19],[half+11,0],[-half-11,0],[half,-22],[-half,23],[-half,-22],[half,23],[0,-39],[0,40],[-half*2,-18],[half*2,18],[half*2,-18],[-half*2,18]];
        let best=Infinity,tx,ty;
        candidates.forEach(([dx,dy],order)=>{
          const cx=Math.max(L+half-2,Math.min(width-half-2,x+dx)),cy=y+dy;
          let penalty=order+(c==='a' && dy<0 && selected.length>5?1.5:0);
          if(cy<T+2 || cy>B-5) penalty+=500;
          for(const a of used) if(Math.abs(cx-a.x)<half+a.half && Math.abs(cy-a.y)<19) penalty+=200;
          for(const a of selected) if(Math.abs(cx-a.x)<half+8 && Math.abs(cy-a.y)<15) penalty+=100;
          for(const line of lines) for(let j=1;j<line.length;j++){
            const x1=X(line[j-1].cost),x2=X(line[j].cost);
            const y1=Y(line[j-1].index),y2=Y(line[j].index);
            if(cx+half<x1 || cx-half>x2) continue;
            const yy=v=>y1+(y2-y1)*Math.max(0,Math.min(1,(v-x1)/(x2-x1||1)));
            const a=yy(cx-half),b=yy(cx+half);
            if(cy>=Math.min(a,b)-10 && cy<=Math.max(a,b)+10) penalty+=15;
          }
          if(penalty<best){best=penalty;tx=cx;ty=cy}
        });
        if(lines.length>2 && Math.hypot(tx-x,ty-y)>34){
          parts.push('<path d="M'+x+' '+y+' L'+tx+' '+ty+'" stroke="var(--'+c+')" opacity=".55" pointer-events="none"/>');
        }
        used.push({x:tx,y:ty,half});
        parts.push('<text x="'+tx+'" y="'+(ty+4)+'" fill="var(--secondary)" text-anchor="middle" font-size="'+size+'" font-weight="600" stroke="var(--paper)" stroke-width="3" paint-order="stroke" pointer-events="none">'+label+'</text>');
        const distance=Math.min(...selected.filter(a=>a.p!==p).map(a=>Math.hypot(a.x-x,a.y-y)));
        const hit=Math.max(6,Math.min(13,distance/2));
        points.push('<g tabindex="0" role="img" class="point selected '+c+'" data-i="'+i+'" transform="translate('+x+' '+y+')" color="var(--line)">'+marker(p.effort)+'<circle r="'+hit+'" fill="transparent"/></g>');
      });
      container.insertAdjacentHTML('beforeend',parts.join('')+points.join('')+'</svg><div class="tooltip" hidden></div>');
      const tip=container.querySelector('.tooltip');
      container.querySelectorAll('.point').forEach(el=>{
        const {x,y,p}=positions[el.dataset.i];
        const details=[[benchmark==='swe'?'Solved':'Index',score(p.index)],['Cost / task',money(p.cost)],[benchmark==='aa'?'Est. time / task':'Time / task',p.minutes==null?'Not listed':time(p.minutes)+' min']];
        el.setAttribute('aria-label',p.model+' '+p.effort+', '+details.map(d=>d.join(' ')).join(', ')+(p.mixed?', different snapshot':''));
        function show(){
          tip.innerHTML='<strong>'+escapeHTML(p.model)+' · '+p.effort+'</strong>'+details.map(d=>'<div>'+d[0]+'<strong>'+d[1]+'</strong></div>').join('')+(p.mixed?'<small>* From a different snapshot</small>':'');
          if(p.approx)tip.innerHTML+='<small>† Includes an estimated value</small>';
          tip.hidden=false;
          const stacked=x<tip.offsetWidth+18 && x+tip.offsetWidth+18>width;
          const left=stacked?x-tip.offsetWidth/2:x+tip.offsetWidth+18>width?x-tip.offsetWidth-18:x+18;
          const top=stacked?(y>height/2?y-tip.offsetHeight-16:y+16):y-tip.offsetHeight/2;
          tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,left))+'px';
          tip.style.top=Math.max(0,Math.min(height-tip.offsetHeight,top))+'px';
        }
        el.onpointerenter=el.onfocus=el.onclick=show;
        el.onpointerleave=el.onblur=()=>tip.hidden=true;
        el.onkeydown=e=>{if(e.key==='Escape')tip.hidden=true};
      });
    }
  }
  return {draw,symbol,logTicks,marker,sample,slot};
})();
