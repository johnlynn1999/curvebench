// Shared by the static app and the optional Node refresh command.
const Curves = (() => {
  const efforts = ['Non-reasoning','Minimal','Low','Medium','High','xHigh','Max','Persistent','Default'];
  const seed = {source:'Built-in', date:'2026-12-06', points:[
    ['Claude Fable 5.2','Max',1432,11.81,23.6],
    ['Claude Fable 5.1','Max',1273,10.20,14.5],
    ['Claude Opus 5.5','Max',1359,8.11,20.8],
    ['Claude Opus 5.5','High',1280,2.43,5.0],
    ['Claude Sonnet 5.5','Max',1289,5.03,22.0],
    ['Claude Sonnet 5.5','High',1202,0.76,2.3,true],
    ['Gemini 4 Neon','xHigh',1315,2.85,10.6],
    ['Gemini 4 Carbon','High',1307,2.26,12.2],
    ['Gemini 4 Hydrogen','xHigh',1264,1.64,7.2],
    ['Gemini 4 Argon','High',1231,1.23,8.7],
    ['GPT-6 Astra','Max',1277,7.04,13.9],
    ['GPT-6.2 Astra','Max',1228,4.00,13.3],
    ['GPT-6.1 Sol','Max',1238,1.09,11.8],
    ['GPT-6.1 Sol','Medium',1203,0.47,null],
    ['GPT-6.2 Sol','Max',1209,1.17,9.0],
    ['GPT-6.1 Terra','Max',1231,1.03,11.1],
    ['GPT-6.1 Terra','Medium',1151,0.20,null],
    ['GPT-6 Luna','Low',1014,0.01,null],
    ['MiniMax-M4','Default',1227,0.73,10.9],
    ['Muse Ember 1.1','Max',1125,0.04,null],
    ['Muse Ember 1.0','Max',1098,0.03,null]
  ].map(([model,effort,index,cost,minutes,mixed=false])=>({model,effort,index,cost,minutes,mixed}))};

  // Artificial Analysis Intelligence Index 5.1. See README for the publication
  // and precision of each group. Rows are score, weighted USD, estimated minutes.
  const aa = {source:'Built-in', date:'2026-12-19',version:'5.1',points:[]};
  function family(model,values,start='Low') {
    values.forEach(([index,cost,minutes],i)=>aa.points.push({
      model, effort:efforts[efforts.indexOf(start)+i],index,cost,minutes
    }));
  }
  family('Claude Sonnet 5.5',[[23.1,.63,3.4],[27.9,.94,4.7],[37.7,1.98,8.5],[46.4,4.96,18.1],[52,12.25,39]]);
  family('Claude Opus 5.5',[[31.8,1.16,3.6],[44.7,2.91,8.2],[47.6,4.17,11.2],[53.6,7.40,18.8],[55.1,12.22,28.9]]);
  family('Claude Fable 5.2',[[51,3.74,7],[54,4.61,8.4],[58,11,18.6],[59,18.26,30.3],[62,32.63,51.3]]);
  family('Claude Haiku 5.5',[[17,.18,2.9],[22,.46,5.1],[26,.84,7.9],[31,1.33,11.4],[34,2.28,18.2]]);
  family('GPT-6.3 Astra',[[39,.41,1.3],[54,1.2,3],[58,2.39,5.1],[59,3.37,7.3],[61,8.06,16.2]]);
  family('GPT-6.2 Sol',[[35.9,.22,2.3],[47.9,.47,4.5],[51.1,.65,6.2],[51.8,.73,7.3],[53.8,1.14,11.7]]);
  family('GPT-6.1 Terra',[[25,.0783,1.8],[34,.2,4.5],[38,.31,6.4],[41,.46,9.8],[47,1.08,21.1]]);
  family('GPT-6 Luna',[[9,.0048,.5],[16,.0524,3.3],[19,.11,5.4],[21,.16,7.1],[24,.27,10.7]]);
  aa.points.push({model:'GPT-6.1 Terra',effort:'Non-reasoning',index:28,cost:.27,minutes:3.7},
    {model:'GPT-6 Luna',effort:'Non-reasoning',index:9,cost:.16,minutes:2.3});
  family('Gemini Helium',[[20.9,.15,.8],[25.1,.21,1.1],[39.9,.91,3],[49.8,2.28,6.6],[54.8,3.8,11.2]],'Minimal');
  family('Gemini 4 Hydrogen',[[22,.41,1.5],[36,.90,4.1],[46.8,2.17,9],[49.9,3.61,14.2]]);
  family('Gemini 4 Neon',[[39,1.02,3.5],[51,2.18,7.8],[57,4.39,14.1],[59,7.52,20.9]]);
  family('Gemini 4 Carbon',[[50,8.01,20.5],[53,7.53,22.1],[55,8.8,25.7]]);
  aa.points.push({model:'Grok 4.7',effort:'Low',index:28,cost:4.28,minutes:9.2},
    {model:'Grok 4.7',effort:'High',index:33.3,cost:11.31,minutes:18.6},
    {model:'Grok 4.7',effort:'xHigh',index:34,cost:14.89,minutes:21.4});
  // Anthropic's 478-task subset. Derived per-attempt figures are marked in the UI.
  const swe={source:'Built-in',date:null,points:[
    ['Claude Opus 5.5','Low',87.4,.11],['Claude Opus 5.5','Medium',92.8,.21],
    ['Claude Opus 5.5','High',95.3,.29],['Claude Opus 5.5','xHigh',96.7,.74],
    ['Claude Sonnet 5.5','High',87.6,.11*.876,true],
    ['Claude Sonnet 5.5','Medium',80.6,.11*.876*.59,true],
    ['Claude Fable 5.1','High',92.3,1.19*.923,true]
  ].map(([model,effort,index,cost,approx])=>({model,effort,index,cost,approx,minutes:null}))};
  // Artificial Analysis, Dec 17. Keep older scores separate from the current index.
  // Source: terryds/bestvaluemodel, revision 992d80d0a748e97b7145bad4fbb9f772fe964e61.
  const aa50={source:'Best Value Model',date:'2026-12-17',version:'5.0',points:[
    ["Amazon Ergo",[["Default",38,1.67]]],
    ["Beam 1.0",[["Default",18,0.28]]],
    ["Claude Fable 5.1",[["Low",39,4.47],["Medium",43,5.56],["High",47,7.54],["xHigh",50,10.85],["Max",49,12.99]]],
    ["Claude Fable 5.2",[["Low",54,3.1],["Medium",56,3.8],["High",62,9.08],["xHigh",62,14.83],["Max",65,26.54]]],
    ["Claude Haiku 5.5",[["Low",19,0.12],["Medium",25,0.34],["High",30,0.66],["xHigh",35,1.09],["Max",37,1.87]]],
    ["Claude Opus 5.5",[["Low",35,0.98],["Medium",48,2.45],["High",52,3.46],["xHigh",58,6.05],["Max",59,10.04]]],
    ["Claude Sonnet 5.5",[["Low",26,0.51],["Medium",31,0.78],["High",41,1.64],["xHigh",50,4.09],["Max",55,10.02]]],
    ["DeepSeek V4.1 Flash 1017",[["Non-reasoning",19,0.43],["High",29,0.46],["Max",32,0.6]]],
    ["DeepSeek V4.1 Flash 1214",[["Max",41,0.86]]],
    ["ERNIE 5.5 Flash Preview",[["Default",31,1.14]]],
    ["Gemini 4 Argon",[["High",51,7.06],["Medium",48,8.63]]],
    ["Gemini 4 Carbon",[["Medium",58,6.59],["Low",54,7.19],["High",60,7.76]]],
    ["Gemini 4 Hydrogen",[["Low",27,0.37],["Medium",41,0.8],["High",51,1.87],["xHigh",54,3.16]]],
    ["Gemini 4 Neon",[["Low",44,0.88],["Medium",55,1.9],["High",60,3.74],["xHigh",62,6.44]]],
    ["GLM-5.3-Flash",[["Max",28,0.58]]],
    ["GLM-5.4",[["Low",31,2.71],["High",36,3.3],["Max",42,5.08]]],
    ["GPT-6 Astra",[["Low",43,1.54],["Medium",52,3],["High",55,3.45],["xHigh",55,3.91],["Max",57,7.09]]],
    ["GPT-6 Luna",[["Low",10,0.0056],["Medium",18,0.0459],["High",21,0.0845],["Non-reasoning",9,0.0985],["xHigh",23,0.14],["Max",28,0.2]]],
    ["GPT-6 Sol",[["Max",44,3.28]]],
    ["GPT-6.1 Sol",[["Low",35,0.17],["Medium",46,0.38],["High",50,0.64],["xHigh",52,0.85],["Max",55,1.46]]],
    ["GPT-6.1 Terra",[["Low",29,0.0713],["Medium",38,0.17],["Non-reasoning",30,0.23],["High",43,0.26],["xHigh",45,0.4],["Max",51,0.96]]],
    ["GPT-6.2 Astra",[["Low",46,0.66],["Medium",57,1.62],["High",60,2.07],["xHigh",62,2.52],["Max",62,4]]],
    ["GPT-6.2 Sol",[["Low",41,0.18],["Medium",52,0.41],["High",55,0.56],["xHigh",56,0.65],["Max",57,1.01]]],
    ["GPT-6.3 Astra",[["Low",43,0.39],["Medium",57,1.01],["High",61,1.95],["xHigh",62,2.74],["Max",64,6.13],["Persistent",63,18.53]]],
    ["Grok 4.7",[["Low",31,3.72],["High",35,9.39],["xHigh",35,12.43]]],
    ["Inkling 2 Mini",[["Default",20,0.59]]],
    ["Inkling 2 Small",[["Default",31,1.18]]],
    ["Kimi K3.1 Pro",[["Default",47,3.68]]],
    ["Ling 3.2 Flash",[["Default",33,0.76]]],
    ["MiMo-V2.6-Pro",[["Default",30,0.26]]],
    ["MiniMax-M4",[["Low",40,1.32],["Medium",41,1.43],["High",40,1.57],["Max",47,1.74],["xHigh",42,1.81]]],
    ["Mistral 5 Flash",[["Max",40,0.83]]],
    ["Mistral 5 Nano",[["Max",36,0.48]]],
    ["Mistral Large 4",[["Medium",23,1.41],["High",26,2.06]]],
    ["Muse Ember 1.1",[["Max",41,0.0773]]],
    ["Muse Glimmer",[["High",6,0.15]]],
    ["Muse Wonder",[["High",41,4.56],["Max",44,6.95]]],
    ["Nemotron 3.5 Super VL",[["Default",14,0.51]]],
    ["Qwen4 35B A3B",[["Low",23,0.39],["High",23,0.41],["xHigh",25,0.55],["Non-reasoning",14,0.65]]],
    ["Qwen4 Max",[["Default",43,3.27]]],
    ["Solar Mini 4.5",[["Default",24,1.02]]],
    ["Step 5",[["Default",40,1.48]]],
    ["Tencent Hy4",[["Default",35,1.03]]],
    ["Tencent Hy4 Flash",[["Default",24,0.0562]]],
  ].flatMap(([model,rows])=>rows.map(([effort,index,cost])=>({model,effort,index,cost,minutes:null})))};
  const datasets={aa,arena:seed,swe,aa50};
  function validate(p,benchmark) {
    const errors = {};
    if (typeof p.model !== 'string' || !p.model.trim() || p.model.length>100)
      errors.model = 'Enter a model name of up to 100 characters.';
    if (!efforts.includes(p.effort)) errors.effort = 'Choose an effort level.';
    if (!Number.isFinite(p.index) || p.index<0 || p.index>1e9) errors.index = 'Enter a score from 0 to 1 billion.';
    if (benchmark==='swe' && (errors.index || p.index>100)) errors.index='Enter the percentage solved, from 0 to 100.';
    if (!Number.isFinite(p.cost) || p.cost<=0) errors.cost = 'Enter a cost greater than zero.';
    if (p.minutes!=null && (!Number.isFinite(p.minutes) || p.minutes<0))
      errors.minutes = 'Enter zero or more minutes, or leave blank.';
    return errors;
  }
  function normalize(input,benchmark=input?.benchmark || 'arena') {
    if (!Object.hasOwn(datasets,benchmark)) throw Error('Unknown benchmark.');
    if (input?.benchmark && input.benchmark!==benchmark) throw Error('Select the matching benchmark before importing this file.');
    const rows = Array.isArray(input) ? input : input?.points;
    if (!Array.isArray(rows)) throw Error('Expected a JSON array or a file containing a points array.');
    const names = new Map(), points = new Map();
    rows.forEach((p,i)=>{
      const error = Object.values(validate(p || {},benchmark))[0];
      if (error) throw Error('Point '+(i+1)+' — '+error);
      const name = p.model.trim().replace(/\s+/g,' '), key = name.toLowerCase();
      if (!names.has(key)) names.set(key,name);
      points.set(key+'|'+p.effort, {model:names.get(key),effort:p.effort,index:p.index,cost:p.cost,
        minutes:p.minutes ?? null,mixed:p.mixed===true,...(p.approx===true?{approx:true}:{})});
    });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date) && Number.isFinite(Date.parse(input.date)) ? input.date : null;
    const source = ['Built-in','Hugging Face','Manual update','Model Rankings','Best Value Model'].includes(input.source) ? input.source : 'Imported';
    const result={benchmark,source,date,edited:input.edited===true,points:[...points.values()]};
    if(benchmark==='aa')result.version=/^\d+(?:\.\d+){0,2}$/.test(input.version)?String(input.version):source==='Built-in'?'5.1':'';
    if(benchmark==='aa50'){
      if(input.version!=null && Number(input.version)!==5)throw Error('Use only version 5.0 data in this archive.');
      result.version='5.0';
    }
    return result;
  }
  // The curve is ordered by cost. At a vertical segment, use its highest score.
  function estimate(line,cost) {
    const unique = new Map();
    for (const p of line) unique.set(p.cost,Math.max(unique.get(p.cost) ?? -Infinity,p.index));
    if (unique.has(cost)) return unique.get(cost);
    let prev;
    for (const [x,y] of unique) {
      if (x>cost) {
        if (!prev) return null;
        const ratio=(Math.log(cost)-Math.log(prev.x))/(Math.log(x)-Math.log(prev.x));
        return prev.y + ratio*(y-prev.y);
      }
      prev={x,y};
    }
    return null;
  }
  // Scan in cost order so that the first intersection is always the cheapest.
  function costAt(line,target) {
    for(let i=0;i<line.length;i++){
      const p=line[i],q=line[i+1];
      if(p.index===target) return p.cost;
      if(!q || target<=Math.min(p.index,q.index) || target>=Math.max(p.index,q.index)) continue;
      const t=(target-p.index)/(q.index-p.index);
      return p.cost===q.cost?p.cost:Math.exp(Math.log(p.cost)*(1-t)+Math.log(q.cost)*t);
    }
    return null;
  }
  // Lower cost (or time) and higher score are better. Sort the best score
  // first within each x value. Distinct models tied on BOTH axes share a spot.
  function pareto(points,metric='cost'){
    const valid=points.filter(p=>Number.isFinite(p[metric])&&p[metric]>=0&&Number.isFinite(p.index));
    valid.sort((a,b)=>a[metric]-b[metric] || b.index-a.index);
    const best=[],other=[];
    let last;
    for(const p of valid){
      if(!last || p.index>last.index || (p.index===last.index && p[metric]===last[metric])){
        best.push(p);
        last=p;
      }else other.push(p);
    }
    return {best,other,omitted:points.length-valid.length};
  }
  function returnsByEffort(line) {
    const ordered=[...line].sort((a,b)=>efforts.indexOf(a.effort)-efforts.indexOf(b.effort));
    return ordered.slice(1).map((p,i)=>{
      const prev=ordered[i],cost=p.cost-prev.cost,gain=p.index-prev.index;
      return {prev,p,cost,gain,rate:cost>0?gain/cost:null};
    });
  }
  function joinTables(costs,scores) {
    const overall = rows=>rows.filter(r=>r.category==='overall');
    const prices = new Map(overall(costs).map(r=>[r.model_name,r]));
    const points = [];
    let date;
    for(const row of overall(scores)) {
      const c = prices.get(row.model_name);
      if (!c) continue;
      date ??= row.leaderboard_publish_date;
      if (!date || date!==row.leaderboard_publish_date || date!==c.leaderboard_publish_date)
        throw Error('Publication dates differ. Try again after the next dataset update.');
      if (!(c.cost_per_task_p50>0) || !Number.isFinite(row.index_score)) continue;
      const name = row.model_name.trim();
      const effort = efforts.find(e=>name.toLowerCase().endsWith(' ('+e.toLowerCase()+')'));
      const model = effort ? name.slice(0,-effort.length-3) : name;
      points.push({model,effort:effort || 'Default',index:row.index_score,cost:c.cost_per_task_p50,
        minutes:c.minutes_per_task_p50 ?? (c.time_per_task_seconds_p50!=null ? c.time_per_task_seconds_p50/60 : null)});
    }
    if (!points.length) throw Error('No matching index and cost rows found.');
    return normalize({source:'Hugging Face',date,points});
  }
  async function refresh() {
    async function read(config) {
      const rows = [];
      for (let offset=0;offset<1000;offset+=100) {
        const url='https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config='+config+'&split=latest&offset='+offset+'&length=100';
        const response=await fetch(url,{signal:AbortSignal.timeout(20000),credentials:'omit'});
        if (!response.ok) throw Error('Hugging Face returned HTTP '+response.status+'.');
        const page=await response.json();
        rows.push(...page.rows.map(entry=>entry.row));
        if (rows.length>=page.num_rows_total) return rows;
        if (page.rows.length!==100) break;
      }
      throw Error('Incomplete response from Hugging Face.');
    }
    return joinTables(await read('agent'),await read('agent_capability'));
  }
  return {seed,datasets,efforts,validate,normalize,estimate,costAt,returnsByEffort,pareto,joinTables,refresh};
})();
if (typeof module !== 'undefined') module.exports = Curves;
