'use strict';
// Deterministic, conservative forecast screening, not an assessment of on-site safety.
(function (root) {
  const HOUR = 3600, MAX_AGE = 90 * 60 * 1000;
  const dayFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Atlantic/Canary', day: '2-digit', month: '2-digit', year: 'numeric' });
  const hourFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Atlantic/Canary', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const dateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Atlantic/Canary', weekday: 'long', month: 'long', day: 'numeric' });
  const day = t => dayFormat.format(new Date(t * 1000));
  const hour = t => hourFormat.format(new Date(t * 1000));
  const fmt = (v, n = 0) => Number.isFinite(v) ? v.toLocaleString('ru-RU', {maximumFractionDigits:n}) : '—';
  const profiles = [
    {id:'surf', title:'Серфинг', icon:'≋', length:2, water:true, locations:[{city:'Эль-Медано',sea:'Эль-Медано'}],
      wind:18,gust:27,temp:[18,32],wave:[0.6,1.4],period:[6,12],note:'Волна в открытом море. Реальный прибой, течения, прилив и флаги нужно проверить на пляже; только при подходящих навыках.'},
    {id:'snorkel',title:'Снорклинг',icon:'◉',length:2,water:true,locations:[{city:'Алькала',sea:'Запад Тенерифе'},{city:'Лос-Кристианос',sea:'Юг Тенерифе'}],
      wind:14,gust:22,temp:[19,31],wave:[0,0.6],period:[0,9],note:'Не оценка подводной видимости или безопасности. Только в разрешённой зоне с наблюдением, после проверки флагов и течений на месте.'},
    {id:'hike',title:'Хайк в нацпарке Тейде',icon:'△',length:3,mountain:true,locations:[{city:'Лас-Каньядас',label:'Лас-Каньядас · плато, не вершина'}],
      wind:22,gust:35,temp:[7,24],note:'Прогноз плато около 2 150 м, не вершины. Проверьте открытие дорог и маршрутов, снег и фактическую видимость в Tenerife ON.'},
    {id:'walk',title:'Прогулка на свежем воздухе',icon:'☀',length:2,locations:[{city:'Коста-Адехе',label:'Коста-Адехе · набережная'},{city:'Пуэрто-де-ла-Крус',label:'Пуэрто-де-ла-Крус · город'},{city:'Ла-Лагуна',label:'Ла-Лагуна · исторический центр'},{city:'Санта-Крус',label:'Санта-Крус · город'}],
      wind:25,gust:40,temp:[13,31],note:'Выбирайте открытые маршруты вдали от сильного прибоя. При предупреждениях отмените прогулку.'}
  ];
  const labels = {
    air:'повышенная пыль / PM', gust:'сильный ветер или порывы', rain:'осадки или вероятность дождя',
    storm:'гроза / снег / гололёд по модели', vis:'низкая видимость', temp:'неподходящая температура',
    waveHigh:'сильное волнение открытого моря',waveLow:'недостаточная волна для серфинга',
    period:'неподходящий период волн / зыбь',snow:'снег по модели',night:'нет светлого окна',
    missing:'нет свежих полных данных'
  };
  function get(row,key,t) {
    const ts=row?.hourly?.time;
    if(!Array.isArray(ts)||!ts.length)return null;
    const i=Math.round((t-ts[0])/HOUR);
    const v=ts[i]===t?row.hourly[key]?.[i]:null;
    return Number.isFinite(v)?v:null;
  }
  function fresh(ctx,kind) {
    const time=ctx.loaded?.[kind];
    return Number.isFinite(time)&&ctx.now-time>=0&&ctx.now-time<=MAX_AGE;
  }
  function rowFor(ctx,kind,name) {
    if(!fresh(ctx,kind))return null;
    const points=kind==='marine'?ctx.seas:ctx.cities;
    const i=points.findIndex(p=>p.name===name);
    return i>=0?ctx.data?.[kind]?.[i]||null:null;
  }
  function sample(ctx,profile,loc,t) {
    const w=rowFor(ctx,'weather',loc.city),a=rowFor(ctx,'air',loc.city),m=profile.water?rowFor(ctx,'marine',loc.sea):null;
    const v={day:get(w,'is_day',t),temp:get(w,'temperature_2m',t),feels:get(w,'apparent_temperature',t),
      wind:get(w,'wind_speed_10m',t),gust:get(w,'wind_gusts_10m',t),rain:get(w,'precipitation',t),
      rainProb:get(w,'precipitation_probability',t),code:get(w,'weather_code',t),visibility:get(w,'visibility',t),
      dust:get(a,'dust',t),pm10:get(a,'pm10',t),pm25:get(a,'pm2_5',t)};
    if(v.day===0)return {reason:'night'};
    if(profile.water){v.wave=get(m,'wave_height',t);v.period=get(m,'wave_period',t);}
    if(profile.mountain){v.snow=get(w,'snow_depth',t);}
    if(Object.values(v).some(x=>x===null)||v.day!==1)return {reason:'missing'};
    if(profile.mountain&&(!Number.isFinite(w?.elevation)||w.elevation<1800||w.elevation>2800))return {reason:'missing'};
    if(v.code>=95||[56,57,66,67,71,73,75,77,85,86].includes(v.code))return {reason:'storm',observed:v};
    if(v.pm10>=50||v.pm25>=25||v.dust>=50)return {reason:'air',observed:v};
    if(v.wind>profile.wind||v.gust>profile.gust)return {reason:'gust',observed:v};
    if(v.rain>0.3||v.rainProb>=40)return {reason:'rain',observed:v};
    if(v.visibility<(profile.mountain?7000:4000)||([45,48].includes(v.code)&&(profile.mountain||profile.water)))return {reason:'vis',observed:v};
    if(v.temp<profile.temp[0]||v.temp>profile.temp[1]||v.feels<profile.temp[0]-2)return {reason:'temp',observed:v};
    if(profile.mountain&&v.snow>0)return {reason:'snow',observed:v};
    if(profile.water) {
      if(v.wave>profile.wave[1])return {reason:'waveHigh',observed:v};
      if(v.wave<profile.wave[0])return {reason:'waveLow',observed:v};
      if(v.period<profile.period[0]||v.period>profile.period[1])return {reason:'period',observed:v};
    }
    // Rank only already eligible hours; this score is never a probability or used as a safety label.
    const calm=1-(v.wind/profile.wind+v.gust/profile.gust)/2;
    const clean=1-Math.max(v.pm10/50,v.pm25/25,v.dust/50);
    const dry=1-v.rainProb/40;
    const comfort=1-Math.abs(v.temp-(profile.temp[0]+profile.temp[1])/2)/((profile.temp[1]-profile.temp[0])/2);
    const wave=profile.water?(profile.id==='surf'?1-Math.abs(v.wave-1)/0.5:1-v.wave/0.6):1;
    return {v,score:(calm+clean+dry+comfort+wave)/5};
  }
  function better(a,b) {return !b||a.score>b.score+0.001||Math.abs(a.score-b.score)<=0.001&&a.start<b.start;}
  function stats(list) {
    const vals=key=>list.map(x=>x.v[key]);
    const max=k=>Math.max(...vals(k)),min=k=>Math.min(...vals(k));
    const s={tempMin:min('temp'),tempMax:max('temp'),wind:max('wind'),gust:max('gust'),rain:max('rainProb'),pm10:max('pm10'),pm25:max('pm25'),dust:max('dust'),visibility:min('visibility')};
    if(Number.isFinite(list[0].v.wave)){s.waveMin=min('wave');s.waveMax=max('wave');s.period=max('period');}
    return s;
  }
  function evaluate(ctx,profile,start,today) {
    let best=null,knownDaylight=0,eligibleHours=0,unknown=0,night=0;const counts={},observed={};
    for(const loc of profile.locations){
      const samples=new Map();
      for(let t=start;day(t)===today;t+=HOUR){
        const x=sample(ctx,profile,loc,t);samples.set(t,x);
        if(x.reason==='night'){night++;continue;}
        if(x.reason==='missing'){unknown++;continue;}
        knownDaylight++;
        if(x.v)eligibleHours++;
        else {counts[x.reason]=(counts[x.reason]||0)+1;if(x.observed)(observed[x.reason]??=[]).push(x.observed);}
      }
      for(const [t,x] of samples) {
        if(!x.v)continue;
        const window=[];
        // Include both endpoints to ensure daylight and suitable conditions for the full interval.
        for(let i=0;i<=profile.length;i++)window.push(samples.get(t+i*HOUR));
        if(!window.every(x=>x?.v))continue;
        const score=window.reduce((n,x)=>n+x.score,0)/window.length;
        const candidate={loc,start:t,end:t+profile.length*HOUR,score,stats:stats(window)};
        if(better(candidate,best))best=candidate;
      }
    }
    if(best)return {id:profile.id,title:profile.title,icon:profile.icon,note:profile.note,status:'match',...best};
    const topReasons=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k])=>k);
    const reasons=topReasons.map(k=>labels[k]);
    const evidence=[];
    for(const k of topReasons){
      const samples=observed[k]||[];
      if(!samples.length)continue;
      const max=key=>Math.max(...samples.map(v=>v[key])),min=key=>Math.min(...samples.map(v=>v[key]));
      if(k==='air')evidence.push('PM10 до '+fmt(max('pm10'))+' · PM2.5 до '+fmt(max('pm25'))+' мкг/м³');
      if(k==='gust')evidence.push('Порывы до '+fmt(max('gust'))+' км/ч');
      if(k==='rain')evidence.push('Вероятность дождя до '+fmt(max('rainProb'))+'%');
      if(k==='waveHigh'||k==='waveLow')evidence.push('Волна '+range(min('wave'),max('wave'),1)+' м');
      if(k==='period')evidence.push('Период '+range(min('period'),max('period'),1)+' с');
      if(k==='temp')evidence.push('Температура '+range(min('temp'),max('temp'),1)+'°C');
      if(k==='vis')evidence.push('Видимость от '+fmt(min('visibility')/1000,1)+' км');
      if(k==='snow')evidence.push('Снег до '+fmt(max('snow')*100,1)+' см');
    }
    let reason,status;
    if(!knownDaylight&&unknown){status='unknown';reason=labels.missing;}
    else if(!knownDaylight&&!unknown){status='closed';reason='На сегодня не осталось светлого окна.';}
    else if(unknown){status='unknown';reason='Нет достаточного непрерывного прогноза'+(reasons.length?' · '+reasons.join(', '):'.');}
    else{status='closed';reason=reasons.length?reasons.join(' · '):eligibleHours?'Нет непрерывного окна нужной длины.':'Подходящего окна нет.';}
    return {id:profile.id,title:profile.title,icon:profile.icon,note:profile.note,status,reason,evidence,defaultLoc:profile.locations[0].label||profile.locations[0].city};
  }
  function plan(input) {
    const ctx={...input,now:input.now??Date.now()},now=ctx.now/1000,start=Math.ceil(now/HOUR)*HOUR,today=day(now);
    const cards=profiles.map(x=>evaluate(ctx,x,start,today));
    const matches=cards.filter(x=>x.status==='match').sort((a,b)=>b.score-a.score||a.start-b.start);
    const rest=cards.filter(x=>x.status!=='match');
    return {today,headingDate:dateFormat.format(new Date(ctx.now)),best:matches[0]||null,cards:[...matches,...rest],loading:!!input.loading,partial:cards.some(x=>x.status==='unknown')};
  }
  function range(a,b,n=0){return a===b?fmt(a,n):fmt(a,n)+'–'+fmt(b,n);}
  function metricText(c) {
    const s=c.stats, base=[range(Math.round(s.tempMin),Math.round(s.tempMax))+'°C','ветер до '+fmt(s.wind)+' км/ч','PM10 до '+fmt(s.pm10)+' мкг/м³'];
    if(Number.isFinite(s.waveMax))base.splice(1,0,'волна '+range(s.waveMin,s.waveMax,1)+' м · период до '+fmt(s.period,1)+' с');
    if(c.id==='hike')base.push('видимость ≥ '+fmt(s.visibility/1000,1)+' км','порывы до '+fmt(s.gust)+' км/ч');
    return base;
  }
  let last='';
  function render(input,onSelect){
    const container=document.getElementById('activitiesGrid');
    if(!container)return;
    const result=plan(input);
    const headline=result.best?'Лучший вариант по модели — '+result.best.title.toLowerCase()+' · '+(result.best.loc.label||result.best.loc.city):
      result.loading?'Сравниваем прогнозы по острову…':result.partial?'Недостаточно данных для надёжного выбора.':'Сегодня лучше выбрать занятие в помещении.';
    const sub=result.best?hour(result.best.start)+'–'+hour(result.best.end)+' · '+'условия могут измениться.':
      result.loading?'Подбор появится после загрузки погоды и качества воздуха.':'Альтернатива: музей в Санта-Крусе или кафе в Ла-Лагуне. Проверьте часы работы и местные условия.';
    const sig=JSON.stringify({result,headline,sub});
    if(sig===last)return;last=sig;
    document.getElementById('activitiesDate').textContent=result.headingDate;
    document.getElementById('activitiesHighlight').classList.toggle('activity-highlight-muted',!result.best&&!result.loading);
    document.getElementById('activitiesHeadline').textContent=headline;
    document.getElementById('activitiesSubtitle').textContent=sub;
    container.replaceChildren();
    function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
    result.cards.forEach((c,i)=>{
      const card=el('article','activity-card '+(c.status==='match'?'activity-match':'activity-muted'));
      const top=el('div','activity-top');const symbol=el('span','activity-icon',c.icon);symbol.setAttribute('aria-hidden','true');top.append(symbol);
      top.append(el('span','activity-status '+(c.status==='match'?'match':c.status==='unknown'?'unknown':'closed'),c.status==='match'?(i===0?'Лучший вариант':'Подходит по модели'):c.status==='unknown'?(result.loading?'Загрузка':'Нет данных'):'Нет окна'));
      card.append(top,el('h3','',c.title),el('p','activity-place',c.status==='match'?(c.loc.label||c.loc.city):c.defaultLoc));
      if(c.status==='match'){
        card.append(el('strong','activity-time',hour(c.start)+'–'+hour(c.end)));
        const metrics=el('div','activity-metrics');metricText(c).forEach(s=>metrics.append(el('span','activity-metric',s)));card.append(metrics);
        card.append(el('p','activity-note',c.note));
        const btn=el('button','activity-details','Показать прогноз');btn.type='button';btn.addEventListener('click',()=>onSelect(c.loc.city,c.start));card.append(btn);
      }else{
        card.append(el('p','activity-reason',result.loading&&c.status==='unknown'?'Ожидаем свежие данные.':c.reason));
        if(c.evidence?.length)card.append(el('p','activity-evidence','В отклонённых часах: '+c.evidence.join(' · ')));
        if(c.id==='hike'||c.id==='snorkel'||c.id==='surf')card.append(el('p','activity-note',c.note));
      }
      container.append(card);
    });
  }
  const api={plan,render,profiles,MAX_AGE};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.atlasActivities=api;
})(typeof globalThis!=='undefined'?globalThis:this);
