'use strict';
(() => {
  const section = document.getElementById('satellite-live');
  if (!section) return;
  const $ = id => document.getElementById(id);
  const WMS = 'https://view.eumetsat.int/geoserver/wms';
  const CAP = 'https://view.eumetsat.int/geoserver/mtg_fd/wms?service=WMS&request=GetCapabilities&version=1.3.0';
  const modes = {
    colour:{layer:'mtg_fd:rgb_geocolour',title:'GeoColour RGB',description:'Дневные цвета близки к естественным. Ночью комбинируются инфракрасные данные и статический фон NASA (не текущие городские огни).',creditNASA:true},
    dust:{layer:'mtg_fd:rgb_dust',title:'Dust RGB',description:'Специальное сочетание инфракрасных каналов для отслеживания пылевых облаков днём и ночью. Оттенки не являются концентрацией PM10.'},
    infrared:{layer:'mtg_fd:ir105_hrfi',title:'FCI IR 10,5 мкм',description:'Инфракрасный канал высокого разрешения. Полезен для наблюдения за облачностью и циклонами даже после заката.'}
  };
  // Longitude/latitude geographic bounds. The default regional view keeps Tenerife central
  // and shows the Saharan coastline, rather than overzooming a meteorological satellite.
  const regions={
    island:{west:-17.3,south:27.78,east:-15.75,north:28.82},
    canaries:{west:-23.0,south:24.55,east:-10.04,north:32.05},
    atlantic:{west:-43.0,south:19,east:1.0,north:48.2}
  };
  const timeFormatter=new Intl.DateTimeFormat('ru-RU',{timeZone:'Atlantic/Canary',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const shortTime=new Intl.DateTimeFormat('ru-RU',{timeZone:'Atlantic/Canary',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  let mode='colour',region='canaries',windowHours=3,frames=[],selected=0,run=0,playing=null,active=false,busy=false,metadata=null,metadataAt=0,metadataPending=null,autoUpdate;
  const modeButtons=[...section.querySelectorAll('[data-sat-mode]')],regionButtons=[...section.querySelectorAll('[data-sat-region]')];
  const viewport=$('satViewport'),slider=$('satSlider');
  const timestr=t=>Number.isFinite(t)?timeFormatter.format(new Date(t)):'Не указано';
  const clock=t=>Number.isFinite(t)?shortTime.format(new Date(t)):'—';
  function dimensions(r){
    const aspect=(r.east-r.west)*Math.cos((r.south+r.north)/2*Math.PI/180)/(r.north-r.south);
    const width=1000,height=Math.max(360,Math.min(900,Math.round(width/aspect)));
    return{width,height};
  }
  function mapUrl(layer,t,area=regions[region],outline=false){
    const {width,height}=dimensions(area);
    const query=new URLSearchParams({service:'WMS',version:'1.3.0',request:'GetMap',layers:layer,styles:'',crs:'EPSG:4326',bbox:[area.south,area.west,area.north,area.east].join(','),width:String(width),height:String(height),format:outline?'image/png':'image/jpeg',transparent:outline?'true':'false',exceptions:'XML'});
    if(Number.isFinite(t))query.set('time',new Date(t).toISOString());
    else if(!outline)query.set('_',String(Math.floor(Date.now()/600000)));
    return WMS+'?'+query.toString();
  }
  function periodMs(s){
    const a=String(s).match(/^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i);
    if(!a)return 0;
    return ((+a[1]||0)*86400+(+a[2]||0)*3600+(+a[3]||0)*60+(+a[4]||0))*1000;
  }
  function parseDimension(value,defaultValue){
    const out=new Set();
    for(const token of String(value||'').split(',')){
      const parts=token.trim().split('/');
      if(parts.length===3){
        const start=Date.parse(parts[0]),end=Date.parse(parts[1]),step=periodMs(parts[2]);
        if(Number.isFinite(start)&&Number.isFinite(end)&&step>0){
          // Expand only the latest 7 hours of a potentially multi-year time interval.
          const first=Math.max(0,Math.floor((end-start-7*3600000)/step)),last=Math.floor((end-start)/step);
          for(let i=first;i<=last&&i-first<1000;i++)out.add(start+i*step);
        }
      }else if(parts.length===1){const t=Date.parse(parts[0]);if(Number.isFinite(t))out.add(t);}
    }
    const def=Date.parse(defaultValue||'');if(Number.isFinite(def))out.add(def);
    return [...out].filter(t=>t<=Date.now()+600000).sort((a,b)=>a-b);
  }
  function parseCapabilities(xml){
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    const data={};
    for(const layer of doc.getElementsByTagNameNS('*','Layer')){
      const name=[...layer.children].find(n=>n.localName==='Name')?.textContent?.trim();
      const entry=Object.values(modes).find(m=>m.layer===name||m.layer.split(':')[1]===name);
      if(!entry)continue;
      const d=[...layer.children].find(n=>(n.localName==='Dimension'||n.localName==='Extent')&&n.getAttribute('name')?.toLowerCase()==='time');
      if(d)data[entry.layer]=parseDimension(d.textContent,d.getAttribute('default'));
    }
    return data;
  }
  async function getMetadata(force){
    if(metadataPending)return metadataPending;
    if(!force&&metadata&&Date.now()-metadataAt<10*60000)return metadata;
    metadataPending=(async()=>{
      const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
      try{
        const res=await fetch(CAP,{signal:controller.signal,cache:'no-store'});
        if(!res.ok)throw Error('WMS metadata unavailable');
        const parsed=parseCapabilities(await res.text());
        if(!Object.values(parsed).some(a=>a.length))throw Error('No time dimension');
        metadata=parsed;metadataAt=Date.now();return metadata;
      }catch(err){console.warn('Satellite time metadata:',err.message);return null;}
      finally{clearTimeout(timeout);metadataPending=null;}
    })();
    return metadataPending;
  }
  function chooseTimes(times,hours){
    if(!times?.length)return [];
    const latest=times[times.length-1],all=times.filter(t=>t>=latest-hours*3600000);
    const limit=13;if(all.length<=limit)return all;
    return Array.from({length:limit},(_,i)=>all[Math.round(i*(all.length-1)/(limit-1))]);
  }
  function approximateTimes(hours){
    // If metadata cannot be read cross-origin, use recent requested 10-minute slots.
    // These are explicitly labeled requested times, not verified acquisition timestamps.
    const end=Math.floor((Date.now()-40*60000)/600000)*600000;
    const steps=Math.max(1,Math.ceil(hours*6/12));
    const a=[];for(let t=end-hours*3600000;t<=end;t+=steps*600000)a.push(t);
    if(a[a.length-1]!==end)a.push(end);return a;
  }
  const imageCache=new Map();
  function loadImage(url){
    if(imageCache.has(url))return imageCache.get(url);
    const result=new Promise(resolve=>{
      const img=new Image(),timer=setTimeout(()=>{img.onload=null;img.onerror=null;resolve(null)},18000);
      img.alt='Спутниковый снимок Meteosat';
      img.referrerPolicy='strict-origin-when-cross-origin';
      img.onload=()=>{clearTimeout(timer);resolve(img)};
      img.onerror=()=>{clearTimeout(timer);resolve(null)};
      img.src=url;
    });
    imageCache.set(url,result);result.then(img=>{if(!img)imageCache.delete(url)});
    while(imageCache.size>64)imageCache.delete(imageCache.keys().next().value);
    return result;
  }
  function updateHeader(){
    const m=modes[mode],r=regions[region],d=dimensions(r);
    modeButtons.forEach(b=>{const on=b.dataset.satMode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
    regionButtons.forEach(b=>{const on=b.dataset.satRegion===region;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});
    $('satModeTitle').textContent=m.title;$('satModeDescription').textContent=m.description;
    $('satNasaCredit').hidden=!m.creditNASA;
    $('satOfficial').href='https://view.eumetsat.int/productviewer/productDetails/'+encodeURIComponent(m.layer)+'?v=default';
    viewport.style.aspectRatio=d.width+'/'+d.height;
    const marker=$('satTenerife');
    marker.style.left=(((-16.52-r.west)/(r.east-r.west))*100)+'%';
    marker.style.top=(((r.north-28.30)/(r.north-r.south))*100)+'%';
    marker.hidden=true;
    const border=$('satBoundary');border.hidden=true;
    const src=mapUrl('overlay:vector-overlay',null,r,true);
    border.onload=()=>{if(border.getAttribute('src')===src&&frames.length)border.hidden=false};
    border.onerror=()=>border.hidden=true;
    border.src=src;
  }
  function stop(){
    if(playing)clearInterval(playing);playing=null;
    $('satPlay').textContent='▶';$('satPlay').setAttribute('aria-label','Воспроизвести спутниковую ленту');
  }
  function renderFrame(index){
    if(!frames.length)return;
    selected=Math.max(0,Math.min(frames.length-1,index));
    const frame=frames[selected],img=frame.image;
    if(img.parentNode!==$('satImageHost'))$('satImageHost').replaceChildren(img);
    $('satPlaceholder').hidden=true;$('satTenerife').hidden=false;
    const border=$('satBoundary');if(border.complete&&border.naturalWidth)border.hidden=false;
    slider.value=String(selected);
    $('satTime').textContent=frame.time===null?'Последний доступный кадр':timestr(frame.time);
    $('satTimeHint').textContent=frame.time===null?'Время снимка не получено':frame.verified?'Местное время Канарских островов':'Запрошенное время · не подтверждено метаданными';
    $('satFrameLabel').textContent=modes[mode].title+(Number.isFinite(frame.time)?' · '+clock(frame.time):' · последний доступный');
  }
  function syncTimeline(last=false){
    if(!frames.length){slider.disabled=true;$('satPlay').disabled=true;$('satFrameCount').textContent='—';return;}
    slider.max=String(frames.length-1);slider.disabled=frames.length<2;$('satPlay').disabled=frames.length<2;
    $('satFrameCount').textContent=String(frames.length);
    $('satLastTime').textContent=frames[frames.length-1].time===null?'Не указано':timestr(frames[frames.length-1].time);
    $('satStart').textContent=frames[0].time===null?'Последний кадр':clock(frames[0].time);
    $('satEnd').textContent=frames[frames.length-1].time===null?'Последний кадр':clock(frames[frames.length-1].time);
    renderFrame(last?frames.length-1:selected);
  }
  function begin(){
    if(frames.length<2)return;
    if(playing){stop();return;}
    if(selected>=frames.length-1)renderFrame(0);
    $('satPlay').textContent='Ⅱ';$('satPlay').setAttribute('aria-label','Приостановить спутниковую ленту');
    playing=setInterval(()=>renderFrame((selected+1)%frames.length),520);
  }
  async function update(force=false){
    const id=++run,localMode=mode,localRegion=region,area=regions[localRegion],m=modes[localMode],hours=windowHours;
    stop();busy=true;frames=[];selected=0;updateHeader();
    $('satImageHost').replaceChildren();$('satPlaceholder').hidden=false;
    $('satPlaceholder').textContent='Загружаем снимки EUMETSAT…';
    $('satStatus').textContent='Получаем спутниковые данные';$('satLastTime').textContent='—';
    $('satStart').textContent='Ранее';$('satEnd').textContent='Последний кадр';$('satTime').textContent='Последний доступный кадр';
    syncTimeline();
    // Latest image is useful even if the metadata endpoint is unavailable.
    const latestPromise=loadImage(mapUrl(m.layer,null,area));
    latestPromise.then(image=>{if(id===run&&image&&!frames.length){frames=[{image,time:null,verified:false}];syncTimeline(true);$('satStatus').textContent='Последний снимок · получаем историю…';}});
    const data=await getMetadata(force);
    if(id!==run)return;
    const times=chooseTimes(data?.[m.layer],hours),verified=times.length>0;
    const requested=verified?times:approximateTimes(hours);
    const lastTime=requested[requested.length-1];
    let lastImage=await loadImage(mapUrl(m.layer,lastTime,area));
    if(id!==run)return;
    if(lastImage){frames=[{image:lastImage,time:lastTime,verified}];syncTimeline(true);}
    else{const latest=await latestPromise;if(id!==run)return;if(latest){frames=[{image:latest,time:null,verified:false}];syncTimeline(true)}}
    $('satStatus').textContent='Загрузили текущий кадр; получаем историю…';
    const remaining=requested.filter(t=>t!==lastTime||!lastImage).reverse();
    let loaded=0;const actual=lastImage?[{image:lastImage,time:lastTime,verified}]:[];
    // Keep requests bounded and do not request new images for each animation frame.
    for(let i=0;i<remaining.length;i+=3){
      const batch=remaining.slice(i,i+3);
      const results=await Promise.all(batch.map(t=>loadImage(mapUrl(m.layer,t,area)).then(image=>({time:t,image,verified}))));
      if(id!==run)return;
      actual.push(...results.filter(f=>f.image));loaded+=batch.length;
      $('satStatus').textContent='Загрузка истории · '+Math.min(requested.length,loaded+(lastImage?1:0))+'/'+requested.length;
    }
    if(id!==run)return;
    actual.sort((a,b)=>a.time-b.time);
    if(actual.length){
      frames=actual;
      if(!verified){const latest=await latestPromise;if(id!==run)return;if(latest)frames.push({image:latest,time:null,verified:false})}
      syncTimeline(true);
      const lag=(Date.now()-actual[actual.length-1].time)/60000;
      $('satStatus').textContent=verified?(lag>90?'Последние доступные снимки · возможна задержка':'Последний кадр · '+timestr(actual[actual.length-1].time)):'Снимки по запрошенному времени · последний доступный кадр';
    }else if(frames.length){$('satStatus').textContent='Последний снимок · история недоступна';syncTimeline(true);}
    else{const latest=await latestPromise;if(id!==run)return;if(latest){frames=[{image:latest,time:null,verified:false}];syncTimeline(true);$('satStatus').textContent='Последний снимок · история недоступна';}else{$('satPlaceholder').textContent='Не удалось получить изображения. Нажмите «Обновить» или откройте EUMETView.';$('satStatus').textContent='Сервис временно недоступен';}}
    busy=false;
  }
  function start(){if(active)return;active=true;update();autoUpdate=setInterval(()=>{if(!document.hidden&&!busy)update(true)},10*60000);}
  modeButtons.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.satMode;if(!active)start();else update()}));
  regionButtons.forEach(b=>b.addEventListener('click',()=>{region=b.dataset.satRegion;if(!active)start();else update()}));
  $('satWindow').onchange=e=>{windowHours=Number(e.target.value);if(!active)start();else update()};
  $('satPlay').onclick=begin;$('satLatest').onclick=()=>{stop();if(frames.length)renderFrame(frames.length-1);else if(!active)start()};
  $('satRefresh').onclick=()=>{if(!active)start();else update(true)};
  slider.oninput=e=>{stop();renderFrame(Number(e.target.value))};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  if('IntersectionObserver' in window){const obs=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){obs.disconnect();start()}},{rootMargin:'500px'});obs.observe(section)}
  else start();
})();
