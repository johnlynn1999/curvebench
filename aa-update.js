// Manual Artificial Analysis updates. Input is always data, never executable code.
const AAUpdate=((Curves)=>{
  const clean=s=>String(s??'').trim().replace(/\s+/g,' ');
  const key=p=>clean(p.model).toLowerCase()+'|'+p.effort;
  const header=s=>clean(s).toLowerCase().replace(/[^a-z0-9$]+/g,'');
  const canonical=s=>Curves.efforts.find(e=>e.toLowerCase()===clean(s).toLowerCase());
  function split(line,delimiter){
    if(delimiter==='|')line=line.replace(/^\s*\||\|\s*$/g,'');
    const cells=[];
    let field='',quoted=false;
    for(let i=0;i<line.length;i++){
      const ch=line[i];
      if(ch==='"'){
        if(quoted && line[i+1]==='"'){field+='"';i++}
        else quoted=!quoted;
      }else if(ch===delimiter&&!quoted){cells.push(clean(field));field=''}
      else field+=ch;
    }
    if(quoted)throw Error('Unclosed quote in a table row.');
    cells.push(clean(field));
    return cells;
  }
  function value(raw,optional=false){
    const s=clean(raw);
    if(optional && /^(?:—|-|null|n\/a|not listed)?$/i.test(s))return null;
    const v=s.replace(/^\$\s*/,'').replace(/\s*(?:USD|minutes?|mins?)$/i,'');
    return /^(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)?Number(v.replaceAll(',','')):NaN;
  }
  function record(model,effort,index,cost,minutes) {
    model=clean(model).replace(/\s*\bChart$/i,'').trim();
    const suffix=model.match(/\s+\(([^(),]+)(?:,\s*Default Fallback)?\)$/i);
    if(suffix&&canonical(suffix[1])){
      if(effort && canonical(effort)!==canonical(suffix[1]))throw Error('Effort conflicts with the model suffix.');
      effort=suffix[1];
      model=model.slice(0,suffix.index);
    }
    const p={model,effort:canonical(effort||'Default'),index:value(index),cost:value(cost),minutes:value(minutes,true)};
    const error=Object.values(Curves.validate(p,'aa'))[0];
    if(error)throw Error(error);
    return p;
  }
  function table(text){
    const lines=text.split(/\r\n?|\n/).filter(s=>s.trim());
    const sep=['\t','|',';',','].find(d=>lines[0].includes(d));
    if(!sep)throw Error('Include a header and columns separated by tabs or commas.');
    const labels=split(lines.shift(),sep), fields=labels.map(header);
    const col=(...names)=>fields.findIndex(s=>names.includes(s));
    const model=col('model','modelname','family','modelrecord','modelandeffort');
    const effort=col('effort','reasoninglevel','effortlevel','reasoningeffort');
    const index=col('score','index','intelligenceindex','aaindex','aaintelligenceindex','intelligenceindexscore');
    const cost=col('cost','costpertask','costtask','costpertaskusd','costpertask$','costtaskusd','usdpertask','usdtask','$task','usd','usdaaindextask','costperindextask','costperintelligenceindextask');
    const minutes=col('time','minutes','min','mintask','estmintask','timetask','timepertask','minutespertask','timepertaskminutes','timeperintelligenceindextask');
    const version=col('indexversion','version');
    const date=col('date','observed','snapshotdate');
    const pairs=[];
    // Side-by-side tables can have a single effort column and a score/cost pair per family.
    if(model<0 && effort>=0){
      labels.forEach((s,i)=>{
        const m=s.match(/^(.+?)\s+(?:score|index)$/i);
        if(!m)return;
        const j=col(header(m[1])+'costpertask',header(m[1])+'cost');
        if(j>=0)pairs.push([/^(?:Sonnet|Opus|Fable|Haiku)\s/i.test(m[1])?'Claude '+m[1]:m[1],i,j]);
      });
    }
    if(!pairs.length && (model<0||index<0||cost<0))throw Error('Include Model, Effort, Index and Cost columns. Minutes are optional.');
    const points=[],versions=new Set(),dates=new Set();
    lines.forEach((s,n)=>{
      if(sep==='|'&&/^[|\s:-]+$/.test(s))return;
      try{
        const row=split(s,sep);
        if(row.length>labels.length || row.length<labels.length-(minutes===labels.length-1?1:0))
          throw Error('Column count differs from the header.');
        if(effort>=0 && !row[effort])throw Error('Choose an effort or use Default.');
        if(pairs.length){
          for(const [name,i,j] of pairs)points.push(record(name,row[effort],row[i],row[j]));
        }else points.push(record(row[model],row[effort],row[index],row[cost],row[minutes]));
        if(row[version])versions.add(row[version].replace(/^v/i,''));
        if(row[date]){
          const d=row[date];
          if(/^\d{4}-\d\d-\d\d$/.test(d))dates.add(d);
          else if(/^[A-Za-z]+ \d{1,2}, \d{4}$/.test(d)&&Number.isFinite(Date.parse(d+' UTC')))
            dates.add(new Date(d+' UTC').toISOString().slice(0,10));
          else throw Error('Use YYYY-MM-DD dates.');
        }
      }catch(err){throw Error('Row '+(n+2)+' — '+err.message)}
    });
    if(versions.size>1||dates.size>1)throw Error('Use a single index version and observation date.');
    return {points,version:[...versions][0],date:[...dates][0],noTimes:minutes<0||pairs.length>0};
  }
  function parse(raw){
    const text=raw.trim();
    if(!text)throw Error('Paste a table or select a file.');
    let parsed;
    if(/^[\[{]/.test(text)){
      const input=JSON.parse(text);
      if(!input?.benchmark && ['Built-in','Hugging Face'].includes(input?.source))
        throw Error('Use the Arena view for legacy Arena exports.');
      if(input?.benchmark && input.benchmark!=='aa')throw Error('Choose an Artificial Analysis file.');
      const points=Array.isArray(input)?input:input?.points;
      if(!Array.isArray(points))throw Error('Expected an array or a Curvebench export.');
      parsed={points,date:input.date,version:input.version};
    }else parsed=table(text);
    if(!parsed.points.length)throw Error('Add at least one data row.');
    const checked=Curves.normalize(parsed,'aa');
    if(checked.points.length!==parsed.points.length)throw Error('Repeated model and effort. Keep only one row for each pair.');
    return {...parsed,points:checked.points};
  }
  function plan(current,incoming,date,version,replace){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0,10)!==date)throw Error('Choose a valid snapshot date.');
    version=clean(version).replace(/^v/i,'');
    if(!/^\d+(?:\.\d+){0,2}$/.test(version))throw Error('Use a numeric index version, e.g. 5.1.');
    if(incoming.version && String(incoming.version).replace(/^v/i,'')!==version)throw Error('The index version differs from the file.');
    if(incoming.date && incoming.date!==date)throw Error('The date differs from the file.');
    if(!replace && current.points.length && current.version!==version)
      throw Error('To change index versions, select Entire dataset. Different versions cannot be combined.');
    const old=new Map(current.points.map(p=>[key(p),p]));
    const actions=[];
    const points=incoming.points.map(p=>{
      const before=old.get(key(p));
      old.delete(key(p));
      const after={...p,model:before?.model||p.model};
      if(!replace && before && date===current.date){
        if(incoming.noTimes && !before.mixed)after.minutes=before.minutes;
        if(incoming.fromEditor && before.index===after.index && before.cost===after.cost && before.minutes===after.minutes){
          after.mixed=before.mixed;
          if(before.approx)after.approx=true;
        }
      }
      const changed=!before || ['cost','index','minutes','mixed','approx'].some(k=>before[k]!==after[k]);
      if(changed)actions.push({before,after});
      return after;
    });
    for(const before of old.values()){
      if(replace)actions.push({before});
      else points.push({...before,mixed:before.mixed||current.date!==date});
    }
    const snapshot=Curves.normalize({benchmark:'aa',source:'Manual update',date,version,points});
    return {snapshot,actions,retained:replace?0:old.size};
  }
  // These two independent public mirrors publish the free AA API payload.
  // They disagree on field names, so decode them separately. Never combine days.
  const feeds=[
    {name:'Model Rankings',repo:'kylemathias/model-rankings',path:'rankings.json'},
    {name:'Best Value Model',repo:'terryds/bestvaluemodel',path:'data/models.json'}
  ];
  function fromFeed(body,feed){
    const rankings=feed===feeds[0];
    const timestamp=rankings?body.updated:body.fetched_at;
    const date=String(timestamp).slice(0,10);
    const version=String(rankings?body.metadata?.intelligence_index_version:body.intelligence_index_version);
    const endpoint=rankings?body.metadata?.endpoint:body.endpoint;
    if(!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(timestamp)) ||
       new Date(date).toISOString().slice(0,10)!==date || !/^\d+(?:\.\d+){0,2}$/.test(version) ||
       !String(endpoint).endsWith('/api/v2/language/models/free'))throw Error('Unrecognized snapshot metadata.');
    const rows=rankings?Object.values(body.fullData):body.models;
    if(!Array.isArray(rows) || rows.length>10000)throw Error('Unexpected feed size.');
    const points=[];
    for(const row of rows){
      const index=rankings?row.evaluations?.artificial_analysis_intelligence_index:row.index;
      const cost=rankings?row.artificial_analysis_intelligence_index_cost?.cost_per_task?.total_cost:row.task;
      if(!Number.isFinite(index)||index<0||!Number.isFinite(cost)||cost<=0||typeof row.name!=='string') continue;
      const name=clean(row.name);
      const suffix=name.match(/\s+\(([^(),]+)(?:,\s*Default Fallback)?\)$/i);
      const effort=suffix&&canonical(suffix[1]);
      const model=effort?name.slice(0,suffix.index):name;
      points.push({model,effort:effort||'Default',index,cost,minutes:null});
    }
    const result=Curves.normalize({source:feed.name,date,version,points},'aa');
    if(result.points.length!==points.length || points.length<10 || points.length<rows.length*.5 ||
       !points.some(p=>p.effort==='High') || !points.some(p=>p.effort==='Low'))
      throw Error('Incomplete or ambiguous effort data.');
    return result;
  }
  function compareVersions(a,b){
    const left=a.split('.').map(Number),right=b.split('.').map(Number);
    for(let i=0;i<3;i++){
      const diff=(left[i]||0)-(right[i]||0);
      if(diff)return diff;
    }
    return 0;
  }
  function reconcile(current,latest){
    const sameVersion=current.version===latest.version;
    const local=new Map(current.points.map(p=>[key(p),p]));
    let added=0,changed=0,kept=0;
    const points=latest.points.map(p=>{
      const previous=local.get(key(p));
      local.delete(key(p));
      if(!previous){added++;return p}
      // Today's public API rounds scores to integers. Keep greater precision
      // and the estimated time only when the measurement can be matched.
      if(sameVersion && current.date===latest.date && !previous.mixed && !previous.approx &&
         p.cost===previous.cost && (p.index===previous.index ||
          (Number.isInteger(p.index) && p.index===Math.round(previous.index)))){
        return previous;
      }
      if(p.index!==previous.index || p.cost!==previous.cost || previous.minutes!=null || previous.mixed || previous.approx)changed++;
      return p;
    });
    if(sameVersion){
      for(const p of local.values()){
        points.push({...p,mixed:true});
        if(!p.mixed)changed++;
        kept++;
      }
    }
    const snapshot={...latest,points,edited:sameVersion && current.edited && kept>0};
    return {snapshot,added,changed,kept,removed:local.size-kept,sameVersion};
  }
  async function fetchLatest(current){
    const results=await Promise.allSettled(feeds.map(async feed=>{
      const url='https://raw.githubusercontent.com/'+feed.repo+'/main/'+feed.path;
      const reply=await fetch(url,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
      if(!reply.ok)throw Error('HTTP '+reply.status);
      return fromFeed(await reply.json(),feed);
    }));
    const valid=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
    if(!valid.length)throw Error('Could not verify either public feed. Check your connection and try again later.');
    const [latest]=valid.sort((a,b)=>b.date.localeCompare(a.date)||compareVersions(b.version,a.version)||b.points.length-a.points.length);
    if((current.date&&latest.date<current.date) || (current.version&&compareVersions(latest.version,current.version)<0))
      throw Error('The latest available public data is older than your snapshot.');
    return {...reconcile(current,latest),count:latest.points.length,feedsChecked:valid.length};
  }
  return {parse,plan,fetchLatest,fromFeed,feeds,reconcile};
})(typeof module!=='undefined'?require('./data.js'):Curves);
if(typeof module!=='undefined')module.exports=AAUpdate;
