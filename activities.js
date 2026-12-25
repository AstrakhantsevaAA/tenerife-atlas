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
  const hikes=typeof module!=='undefined'&&module.exports?require('./hikes.js'):root.atlasHikes;
  const coast=[
    {city:'Алькала',sea:'Запад Тенерифе'}, {city:'Лос-Кристианос',sea:'Юг Тенерифе'},
    {city:'Коста-Адехе',sea:'Юг Тенерифе'}, {city:'Эль-Медано',sea:'Эль-Медано'},
    {city:'Пуэрто-де-ла-Крус',sea:'Север Тенерифе'}
  ];
  const waterNote='Модель открытого моря, не прибой. Проверьте флаги, течения, приливы и условия у спасателей; при красном флаге не входите в воду.';
  const profiles = [
    {id:'surf',title:'Серфинг',icon:'≋',length:2,water:true,locations:[coast[3]],wind:18,gust:27,temp:[18,32],wave:[0.6,1.4],period:[6,12],chop:0.45,swell:1.2,swellPeriod:13,note:waterNote+' Только при подходящем опыте.'},
    {id:'snorkel',title:'Снорклинг',icon:'◉',length:2,water:true,locations:coast.filter((_,i)=>i<3),wind:12,gust:20,temp:[19,31],wave:[0,0.5],period:[0,9],chop:0.2,swell:0.4,swellPeriod:10,note:waterNote+' Подводная видимость не измеряется.'},
    {id:'swim',title:'Купание',icon:'≈',length:1,water:true,locations:coast,wind:14,gust:22,temp:[18,32],wave:[0,0.5],period:[0,10],chop:0.25,swell:0.4,swellPeriod:10,note:waterNote},
    {id:'walk',title:'Прогулка на свежем воздухе',icon:'☀',length:2,locations:[{city:'Коста-Адехе',label:'Коста-Адехе · набережная'},{city:'Пуэрто-де-ла-Крус',label:'Пуэрто-де-ла-Крус · город'},{city:'Ла-Лагуна',label:'Ла-Лагуна · исторический центр'},{city:'Санта-Крус',label:'Санта-Крус · город'}],
      wind:25,gust:40,temp:[13,31],note:'Выбирайте открытые маршруты вдали от сильного прибоя. При предупреждениях отмените прогулку.'}
  ];
  const labels = {
    air:'повышенная пыль / PM', gust:'сильный ветер или порывы', rain:'осадки или вероятность дождя',
    storm:'гроза / снег / гололёд по модели', vis:'низкая видимость', temp:'неподходящая температура',
    waveHigh:'сильное волнение открытого моря',waveLow:'недостаточная волна для серфинга',
    period:'неподходящий период волн / зыбь',chop:'ветровая волна / рябь',swell:'высокая или длиннопериодная зыбь',seaRisk:'повышенный риск на море',snow:'снег по модели',night:'нет светлого окна',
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
  function seaValues(ctx,loc,t) {
    const m=rowFor(ctx,'marine',loc.sea),w=rowFor(ctx,'weather',loc.city);
    return {wave:get(m,'wave_height',t),period:get(m,'wave_period',t),waveDir:get(m,'wave_direction',t),
      chop:get(m,'wind_wave_height',t),chopPeriod:get(m,'wind_wave_period',t),chopDir:get(m,'wind_wave_direction',t),
      swell:get(m,'swell_wave_height',t),swellPeriod:get(m,'swell_wave_period',t),swellDir:get(m,'swell_wave_direction',t),
      wind:get(w,'wind_speed_10m',t),gust:get(w,'wind_gusts_10m',t),windDir:get(w,'wind_direction_10m',t),code:get(w,'weather_code',t)};
  }
  // Precautionary screening, not official beach safety criteria. Never assert that the sea is safe.
  function seaRisk(v) {
    const ge=(k,n)=>Number.isFinite(v[k])&&v[k]>=n;
    const high=[], elevated=[];
    if(ge('wave',1.2))high.push('высокие волны');
    if(ge('chop',0.6))high.push('сильная ветровая волна');
    if(ge('swell',0.9)||ge('swell',0.55)&&ge('swellPeriod',12))high.push('сильная / длиннопериодная зыбь');
    if(ge('wind',28)||ge('gust',40))high.push('сильный ветер / порывы');
    if(ge('code',95))high.push('гроза');
    if(high.length)return {level:'high',text:'Не купаться по модели',reason:high.join(' · ')};
    if(Object.values(v).some(x=>!Number.isFinite(x)))return {level:'unknown',text:'Риск неизвестен',reason:'Неполный или устаревший прогноз'};
    if(ge('wave',0.5))elevated.push('волнение');
    if(ge('chop',0.25))elevated.push('ветровая волна');
    if(ge('swell',0.4)||ge('swell',0.2)&&ge('swellPeriod',10))elevated.push('зыбь');
    if(ge('wind',14)||ge('gust',22))elevated.push('ветер / порывы');
    if(elevated.length)return {level:'elevated',text:'Лучше отложить купание',reason:elevated.join(' · ')};
    return {level:'calmer',text:'По модели спокойнее',reason:'Проверьте флаг и спасателей; течения и прибой не оценены'};
  }
  function samplePoint(ctx,profile,loc,t) {
    const w=rowFor(ctx,'weather',loc.city),a=rowFor(ctx,'air',loc.city),m=profile.water?rowFor(ctx,'marine',loc.sea):null;
    const v={day:get(w,'is_day',t),temp:get(w,'temperature_2m',t),feels:get(w,'apparent_temperature',t),
      wind:get(w,'wind_speed_10m',t),gust:get(w,'wind_gusts_10m',t),rain:get(w,'precipitation',t),
      rainProb:get(w,'precipitation_probability',t),code:get(w,'weather_code',t),visibility:get(w,'visibility',t),
      dust:get(a,'dust',t),pm10:get(a,'pm10',t),pm25:get(a,'pm2_5',t)};
    if(v.day===0)return {reason:'night'};
    if(profile.water)Object.assign(v,seaValues(ctx,loc,t));
    if(profile.high){v.snow=get(w,'snow_depth',t);}
    if(Object.values(v).some(x=>x===null)||v.day!==1)return {reason:'missing'};
    if(profile.alt&&(!Number.isFinite(w?.elevation)||w.elevation<profile.alt[0]||w.elevation>profile.alt[1]))return {reason:'missing'};
    if(v.code>=95||[56,57,66,67,71,73,75,77,85,86].includes(v.code))return {reason:'storm',observed:v};
    if(v.pm10>=50||v.pm25>=25||v.dust>=50)return {reason:'air',observed:v};
    if(v.wind>profile.wind||v.gust>profile.gust)return {reason:'gust',observed:v};
    if(v.rain>0.3||v.rainProb>=40)return {reason:'rain',observed:v};
    if(v.visibility<(profile.mountain?7000:4000)||([45,48].includes(v.code)&&(profile.mountain||profile.water)))return {reason:'vis',observed:v};
    if(v.temp<profile.temp[0]||v.temp>profile.temp[1]||v.feels<profile.temp[0]-2)return {reason:'temp',observed:v};
    if(profile.high&&v.snow>0)return {reason:'snow',observed:v};
    if(profile.water) {
      if(profile.id!=='surf'&&seaRisk(seaValues(ctx,loc,t)).level!=='calmer')return {reason:'seaRisk',observed:v};
      if(v.chop>profile.chop)return {reason:'chop',observed:v};
      if(v.swell>profile.swell||(v.swell>0.15&&v.swellPeriod>profile.swellPeriod))return {reason:'swell',observed:v};
      if(v.wave>profile.wave[1])return {reason:'waveHigh',observed:v};
      if(v.wave<profile.wave[0])return {reason:'waveLow',observed:v};
      if(v.period<profile.period[0]||v.period>profile.period[1])return {reason:'period',observed:v};
    }
    // Rank only already eligible hours; this score is never a probability or used as a safety label.
    const calm=1-(v.wind/profile.wind+v.gust/profile.gust)/2;
    const clean=1-Math.max(v.pm10/50,v.pm25/25,v.dust/50);
    const dry=1-v.rainProb/40;
    const comfort=1-Math.abs(v.temp-(profile.temp[0]+profile.temp[1])/2)/((profile.temp[1]-profile.temp[0])/2);
    const wave=profile.water?(profile.id==='surf'?1-Math.abs(v.wave-1)/0.5:1-(v.wave/0.6+v.chop/0.3+v.swell/0.5)/3):1;
    return {v,score:(calm+clean+dry+comfort+wave)/5};
  }
  function sample(ctx,profile,loc,t){
    const points=loc.points||[loc.city];
    const results=points.map(city=>samplePoint(ctx,profile,{...loc,city},t));
    const knownBlock=results.find(r=>r.reason&&r.reason!=='missing'&&r.reason!=='night');
    if(knownBlock)return knownBlock;
    if(results.some(r=>r.reason==='night'))return {reason:'night'};
    if(results.some(r=>!r.v))return {reason:'missing'};
    return {v:results[0].v,all:results,score:Math.min(...results.map(r=>r.score))};
  }
  function better(a,b) {return !b||a.score>b.score+0.001||Math.abs(a.score-b.score)<=0.001&&a.start<b.start;}
  function stats(list) {
    list=list.flatMap(x=>x.all||[x]);
    const vals=key=>list.map(x=>x.v[key]);
    const max=k=>Math.max(...vals(k)),min=k=>Math.min(...vals(k));
    const s={tempMin:min('temp'),tempMax:max('temp'),wind:max('wind'),gust:max('gust'),rain:max('rainProb'),pm10:max('pm10'),pm25:max('pm25'),dust:max('dust'),visibility:min('visibility')};
    if(Number.isFinite(list[0].v.wave)){s.waveMin=min('wave');s.waveMax=max('wave');s.period=max('period');s.chop=max('chop');s.swell=max('swell');s.swellPeriod=max('swellPeriod');}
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
      if(['chop','swell','seaRisk'].includes(k))evidence.push('Волна до '+fmt(max('wave'),2)+' м · ветровая до '+fmt(max('chop'),2)+' м · зыбь до '+fmt(max('swell'),2)+' м / '+fmt(max('swellPeriod'),1)+' с');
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
    const routeResults=hikes.routes.map(route=>{
      const profile={id:'hike',title:'Хайкинг',icon:'△',length:Math.ceil((route.minutes+30)/60),
        mountain:true,high:route.high,alt:route.alt,locations:[{city:route.points[0],points:route.points,label:route.name+' · '+route.region}],
        wind:22,gust:35,temp:[7,27],note:(route.note?route.note+' ':'')+'Прогноз района тропы, не всей трассы. Проверьте доступ и состояние тропы в Tenerife ON.'};
      return {...evaluate(ctx,profile,start,today),route};
    }).sort((a,b)=>(b.status==='match')-(a.status==='match')||(b.score??0)-(a.score??0)||(a.start??0)-(b.start??0));
    const selected=routeResults.find(r=>r.status==='match');
    const hike=selected||{id:'hike',title:'Хайкинг',icon:'△',status:routeResults.some(r=>r.status==='unknown')?'unknown':'closed',
      defaultLoc:'8 маршрутов по острову',reason:'Нет подходящего подтверждённого окна. Сравнение маршрутов ниже.',note:'Проверьте актуальные ограничения в Tenerife ON.'};
    const cards=[...profiles.map(x=>evaluate(ctx,x,start,today)),hike];
    const at=Math.floor(now/HOUR)*HOUR;
    const bathing=coast.map(loc=>{const values=seaValues(ctx,loc,at);return {loc,values,...seaRisk(values),at};});
    const matches=cards.filter(x=>x.status==='match').sort((a,b)=>b.score-a.score||a.start-b.start);
    const rest=cards.filter(x=>x.status!=='match');
    return {today,headingDate:dateFormat.format(new Date(ctx.now)),best:matches[0]||null,hikes:routeResults,bathing,cards:[...matches,...rest],loading:!!input.loading,partial:cards.some(x=>x.status==='unknown')};
  }
  function range(a,b,n=0){return a===b?fmt(a,n):fmt(a,n)+'–'+fmt(b,n);}
  function metricText(c) {
    const s=c.stats, base=[range(Math.round(s.tempMin),Math.round(s.tempMax))+'°C','ветер до '+fmt(s.wind)+' км/ч','PM10 до '+fmt(s.pm10)+' мкг/м³'];
    if(Number.isFinite(s.waveMax))base.splice(1,0,'волна '+range(s.waveMin,s.waveMax,1)+' м · период до '+fmt(s.period,1)+' с');
    if(Number.isFinite(s.chop))base.push('Ветровая волна до '+fmt(s.chop,2)+' м','Зыбь до '+fmt(s.swell,2)+' м / '+fmt(s.swellPeriod,1)+' с');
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
      top.append(el('span','activity-status '+(c.status==='match'?'match':c.status==='unknown'?'unknown':'closed'),c.status==='match'?(c.id==='swim'?'Спокойнее по модели':i===0?'Лучший вариант':'Подходит по модели'):c.status==='unknown'?(result.loading?'Загрузка':'Нет данных'):'Нет окна'));
      card.append(top,el('h3','',c.title),el('p','activity-place',c.status==='match'?(c.loc.label||c.loc.city):c.defaultLoc));
      if(c.status==='match'){
        card.append(el('strong','activity-time',hour(c.start)+'–'+hour(c.end)));
        const metrics=el('div','activity-metrics');metricText(c).forEach(s=>metrics.append(el('span','activity-metric',s)));card.append(metrics);
        card.append(el('p','activity-note',c.note));
        const btn=el('button','activity-details','Показать прогноз');btn.type='button';btn.addEventListener('click',()=>onSelect(c.loc.city,c.start));card.append(btn);
      }else{
        card.append(el('p','activity-reason',result.loading&&c.status==='unknown'?'Ожидаем свежие данные.':c.reason));
        if(c.evidence?.length)card.append(el('p','activity-evidence','В отклонённых часах: '+c.evidence.join(' · ')));
        if(c.id!=='walk')card.append(el('p','activity-note',c.note));
      }
      container.append(card);
    });
    const swim=document.getElementById('bathingRows'),trails=document.getElementById('hikingRows');
    const dir=v=>Number.isFinite(v)?['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][Math.round(v/45)%8]:'—';
    if(swim){
      swim.replaceChildren();
      for(const b of result.bathing){
        const v=b.values,row=el('div','outlook-row');
        const place=el('div','outlook-place');place.append(el('strong','',b.loc.city),el('small','',b.loc.sea+' · '+hour(b.at)));
        const risk=el('div','outlook-condition');risk.append(el('span','sea-risk '+b.level,b.text),el('small','',b.reason));
        const values=el('div','outlook-metrics');
        values.append(el('span','','Общая '+fmt(v.wave,2)+' м · '+fmt(v.period,1)+' с · '+dir(v.waveDir)),el('span','','Ветровая '+fmt(v.chop,2)+' м · '+fmt(v.chopPeriod,1)+' с · '+dir(v.chopDir)),el('span','','Зыбь '+fmt(v.swell,2)+' м · '+fmt(v.swellPeriod,1)+' с · '+dir(v.swellDir)),el('span','','Ветер '+fmt(v.wind)+' / '+fmt(v.gust)+' км/ч · '+dir(v.windDir)));
        row.append(place,risk,values);swim.append(row);
      }
    }
    if(trails){
      trails.replaceChildren();
      for(const h of result.hikes){
        const r=h.route,row=el('div','outlook-row hiking-row'),place=el('div','outlook-place'),status=el('div','outlook-condition'),info=el('div','outlook-metrics');
        place.append(el('strong','',r.name),el('small','',r.region));
        status.append(el('span','sea-risk '+(h.status==='match'?'calmer':h.status==='unknown'?'unknown':'elevated'),h.status==='match'?hour(h.start)+'–'+hour(h.end):h.status==='unknown'?'Нет данных':'Нет окна'));
        status.append(el('small','',h.status==='match'?'Окно с запасом на 30+ мин':h.reason));
        info.append(el('span','',fmt(r.km,2)+' км · ~'+Math.floor(r.minutes/60)+' ч '+(r.minutes%60?r.minutes%60+' мин':'')+' · '+r.difficulty),el('span','',r.type));
        if(h.status==='match')info.append(el('span','',metricText(h).join(' · ')));
        const link=el('a','trail-link','Описание маршрута');link.href=r.source;link.target='_blank';link.rel='noopener';info.append(link);
        if(h.status==='match'){const btn=el('button','activity-details','Прогноз');btn.type='button';btn.addEventListener('click',()=>onSelect(h.loc.city,h.start));info.append(btn);}
        if(r.note)info.append(el('span','',r.note));row.append(place,status,info);trails.append(row);
      }
    }
  }
  const api={plan,render,profiles,seaRisk,seaValues,MAX_AGE,hikes};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.atlasActivities=api;
})(typeof globalThis!=='undefined'?globalThis:this);
