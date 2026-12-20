// Viewports are fractions of the original plot. On log axes the fraction
// refers to distance in log space, so the value under the pointer stays put.
const chartView=(()=>{
  const views=new WeakMap(),limit=32;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function controls(root){
    const bar=document.querySelector('[data-zoom-for="'+root.id+'"]');
    const name=root.id==='frontier'?'frontier':'effort curves';
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','Zoom '+name);
    bar.innerHTML='<button data-action="out" aria-label="Zoom out '+name+'" title="Zoom out">−</button>'+
      '<output aria-label="Zoom level">1×</output>'+
      '<button data-action="in" aria-label="Zoom in '+name+'" title="Zoom in">+</button>'+
      '<button data-action="reset" title="Reset zoom and pan">Reset view</button>';
    root.tabIndex=0;
    root.setAttribute('aria-description','Click to enable wheel zoom and dragging. Press Escape to return to page scrolling. Keyboard controls are plus, minus, arrow keys and Home to reset.');
    const hint=root.closest('section').querySelector('.zoom-tip');
    const v={bar,z:1,x:0,y:0,active:false};
    views.set(root,v);
    function activate(active){
      v.active=active;
      root.classList.toggle('plot-active',active);
      hint.textContent=active?'Scroll to zoom · Drag to pan · Esc to exit':'Click chart to enable zoom and pan';
      if(!active){
        if(v.start&&root.hasPointerCapture(v.start.id))root.releasePointerCapture(v.start.id);
        v.start=null;v.dragging=false;
        root.classList.remove('panning');
      }
    }
    v.deactivate=()=>activate(false);
    const leave=e=>{if(v.active&&!root.contains(e.target))activate(false)};
    document.addEventListener('pointerdown',leave,true);
    document.addEventListener('focusin',leave,true);
    document.addEventListener('keydown',e=>{if(v.active&&e.key==='Escape')activate(false)},true);
    window.addEventListener('blur',v.deactivate);
    function schedule(){
      if(v.frame)return;
      v.frame=requestAnimationFrame(()=>{v.frame=0;paint(root,v)});
    }
    function position(x,y){
      v.x=clamp(x,0,1-1/v.z);
      v.y=clamp(y,0,1-1/v.z);
      schedule();
    }
    function zoom(factor,u=.5,t=.5){
      const old=v.z;
      v.z=clamp(old*factor,1,limit);
      if(v.z<1.001)v.z=1;
      if(v.z===old)return;
      const d=1/old-1/v.z;
      position(v.x+d*u,v.y+d*t);
    }
    bar.onclick=e=>{
      const action=e.target.dataset.action;
      if(action)zoom(action==='in'?1.5:action==='out'?1/1.5:0);
    };
    function location(e){
      if(!v.chart)return null;
      const rect=root.getBoundingClientRect(),a=v.chart.chartArea;
      const u=(e.clientX-rect.left-a.left)/a.width,t=(e.clientY-rect.top-a.top)/a.height;
      return u>=0&&u<=1&&t>=0&&t<=1?{u,t}:null;
    }
    root.addEventListener('wheel',e=>{
      if(!v.active||e.ctrlKey||e.metaKey||!e.deltaY||e.target.closest('.tooltip')||v.start)return;
      const at=location(e);
      if(!at)return;
      // Scrolling down at the full view carries on to the comparison panel.
      if(v.z===1&&e.deltaY>0){activate(false);return}
      e.preventDefault();
      const delta=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?250:1);
      zoom(Math.exp(-clamp(delta,-200,200)*.0027),at.u,at.t);
    },{passive:false});
    root.addEventListener('pointerdown',e=>{
      v.blockClick=false;
      v.pending=null;
      if(!v.active){
        if(e.isPrimary&&e.button===0&&!e.target.closest('.tooltip'))
          v.pending={x:e.clientX,y:e.clientY};
        return;
      }
      if(!e.isPrimary||e.button!==0||v.z===1||!location(e)||e.target.closest('.tooltip'))return;
      v.start={id:e.pointerId,px:e.clientX,py:e.clientY,x:v.x,y:v.y,
        width:v.chart.chartArea.width,height:v.chart.chartArea.height};
    });
    root.addEventListener('pointermove',e=>{
      const p=v.start;
      if(!p||p.id!==e.pointerId)return;
      if(!e.buttons){finish(e);return}
      const dx=e.clientX-p.px,dy=e.clientY-p.py;
      if(!v.dragging&&Math.hypot(dx,dy)<4)return;
      if(!v.dragging){
        v.dragging=true;
        root.setPointerCapture(e.pointerId);
        root.classList.add('panning');
      }
      e.preventDefault();
      position(p.x-dx/p.width/v.z,p.y-dy/p.height/v.z);
    });
    function finish(e){
      if(!v.start||e.pointerId!==v.start.id)return;
      v.blockClick=!!v.dragging;
      v.start=null;v.dragging=false;
      root.classList.remove('panning');
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,finish);
    root.addEventListener('pointerleave',e=>{if(!v.dragging)finish(e)});
    root.addEventListener('click',e=>{
      if(v.blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();v.blockClick=false}
      // Only a completed click arms the plot. A first drag must not pan
      // or leave wheel capture enabled on a previously inactive chart.
      if(v.pending&&v.chart&&!e.target.closest('.tooltip')&&
        Math.hypot(e.clientX-v.pending.x,e.clientY-v.pending.y)<5)activate(true);
      v.pending=null;
    },true);
    root.addEventListener('keydown',e=>{
      if(e.target!==root||!v.chart||e.ctrlKey||e.metaKey)return;
      const key=e.key;
      if(key==='+'||key==='=')zoom(1.5);
      else if(key==='-')zoom(1/1.5);
      else if(key==='Home'||key==='0')zoom(0);
      else if(v.z>1&&key.startsWith('Arrow')){
        const step=.12/v.z;
        position(v.x+step*((key==='ArrowRight')-(key==='ArrowLeft')),
          v.y+step*((key==='ArrowDown')-(key==='ArrowUp')));
      }else return;
      e.preventDefault();
    });
    return v;
  }
  function paint(root,v){
    const chart=v.chart;
    if(!chart)return;
    const {x,y}=chart.options.scales;
    // Hide arbitrary fractional end ticks so panning doesn't make the
    // vertical axis wider and shift the point underneath the cursor.
    y.ticks.includeBounds=v.z===1;
    if(!v.log)x.ticks.includeBounds=v.z===1;
    if(v.z===1){
      for(const [axis,original] of [[x,v.origX],[y,v.origY]]){
        for(const k of ['min','max']){
          if(original[k]==null)delete axis[k];else axis[k]=original[k];
        }
      }
    }else{
      const {x0,x1,y0,y1,log}=v;
      const value=f=>log?10**(x0+(x1-x0)*f):x0+(x1-x0)*f;
      x.min=value(v.x);x.max=value(v.x+1/v.z);
      y.max=y1-(y1-y0)*v.y;y.min=y1-(y1-y0)*(v.y+1/v.z);
    }
    chart.update('none');
    overlay(root,v);
  }
  function overlay(root,v){
    root.classList.toggle('zoomed',v.z>1);
    v.bar.querySelector('output').textContent=Number(v.z.toFixed(2))+'×';
    v.bar.querySelector('[data-action=in]').disabled=v.z===limit;
    for(const el of v.bar.querySelectorAll('[data-action=out],[data-action=reset]'))el.disabled=v.z===1;
    for(const el of root.querySelectorAll(':scope > svg,:scope > .tooltip'))el.remove();
    v.render();
  }
  function attach(root,chart,key,render){
    const v=views.get(root)||controls(root);
    const {x,y}=chart.scales,log=x.type==='logarithmic';
    const identity=JSON.stringify([key,x.min,x.max,y.min,y.max,log]);
    if(v.identity!==identity){v.deactivate();v.z=1;v.x=v.y=0}
    const original=axis=>({min:axis.options.min,max:axis.options.max});
    Object.assign(v,{chart,render,identity,log,origX:original(x),origY:original(y),
      x0:log?Math.log10(x.min):x.min,x1:log?Math.log10(x.max):x.max,y0:y.min,y1:y.max});
    v.bar.hidden=false;
    if(v.z>1)paint(root,v);else overlay(root,v);
  }
  function clear(root){
    const v=views.get(root)||controls(root);
    v.deactivate();
    v.bar.hidden=true;v.chart=null;v.identity=null;
    root.classList.remove('zoomed','panning');
  }
  const visible=(p,a)=>p.x>=a.left-.01&&p.x<=a.right+.01&&p.y>=a.top-.01&&p.y<=a.bottom+.01;
  const scoreTick=(n,axis)=>n.toLocaleString('en-US',{maximumFractionDigits:axis.max-axis.min<2?4:2})+(benchmark==='swe'?'%':'');
  return {attach,clear,visible,scoreTick};
})();
