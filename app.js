'use strict';
const $=id=>document.getElementById(id);
const cities=[
 {name:'Алькала',lat:28.20,lon:-16.82,sub:'Юго-западное побережье'},
 {name:'Лос-Гигантес',lat:28.245,lon:-16.841,sub:'Западное побережье'},
 {name:'Коста-Адехе',lat:28.094,lon:-16.738,sub:'Южное побережье'},
 {name:'Лос-Кристианос',lat:28.051,lon:-16.716,sub:'Южное побережье'},
 {name:'Эль-Медано',lat:28.046,lon:-16.536,sub:'Юго-восточное побережье'},
 {name:'Гуимар',lat:28.311,lon:-16.412,sub:'Восточная часть острова'},
 {name:'Санта-Крус',lat:28.463,lon:-16.251,sub:'Северо-восточное побережье'},
 {name:'Ла-Лагуна',lat:28.489,lon:-16.316,sub:'Северо-восток'},
 {name:'Пуэрто-де-ла-Крус',lat:28.413,lon:-16.548,sub:'Северное побережье'},
 {name:'Гарачико',lat:28.374,lon:-16.764,sub:'Северо-западное побережье'},
 {name:'Тейде',lat:28.272,lon:-16.642,sub:'Высокогорье · вулкан',elevation:3555},
 {name:'Ла-Оротава',lat:28.39,lon:-16.524,sub:'Северный склон'},
 {name:'Ла-Гомера',lat:28.093,lon:-17.112,sub:'Сан-Себастьян · Ла-Гомера',other:true},
 {name:'Ла-Пальма',lat:28.683,lon:-17.765,sub:'Санта-Крус · Ла-Пальма',other:true},
 {name:'Гран-Канария',lat:28.12,lon:-15.43,sub:'Лас-Пальмас · Гран-Канария',other:true},
 {name:'Фуэртевентура',lat:28.50,lon:-13.86,sub:'Пуэрто-дель-Росарио',other:true},
 {name:'Лансароте',lat:28.96,lon:-13.55,sub:'Арресифе · Лансароте',other:true},
 {name:'Эль-Йерро',lat:27.81,lon:-17.92,sub:'Вальверде · Эль-Йерро',other:true},
 {name:'Лас-Каньядас',lat:28.224,lon:-16.627,sub:'Нацпарк Тейде · плато около 2 150 м',elevation:2152}
];
cities.push(...window.atlasHikes.points);
const seas=[
 {name:'Запад Тенерифе',lat:28.22,lon:-16.92},{name:'Юг Тенерифе',lat:27.96,lon:-16.73},{name:'Эль-Медано',lat:27.99,lon:-16.46},{name:'Восток Тенерифе',lat:28.32,lon:-16.3},{name:'Север Тенерифе',lat:28.51,lon:-16.58},{name:'Северо-восток Тенерифе',lat:28.62,lon:-16.15},
 {name:'Ла-Гомера',lat:28.06,lon:-17.06},{name:'Ла-Пальма',lat:28.68,lon:-17.68},{name:'Гран-Канария',lat:28.18,lon:-15.36},{name:'Фуэртевентура',lat:28.51,lon:-13.78},{name:'Лансароте',lat:28.92,lon:-13.48},{name:'Эль-Йерро',lat:27.84,lon:-17.85}
];
const airPoints=cities;
const L=[
 {id:'dust',label:'Калима',symbol:'≋',title:'Калима · минеральная пыль',source:'CAMS Global · модель ~45 км',key:'dust',unit:'мкг/м³',scale:[0,20,50,100,200,400],colors:['#183f57','#66896f','#e3b151','#ec7e38','#c64538','#82274e'],air:true},
 {id:'pm10',label:'PM10',symbol:'◉',title:'Качество воздуха · PM10',source:'CAMS Global · модель ~45 км',key:'pm10',unit:'мкг/м³',scale:[0,20,50,100,200,400],colors:['#226b79','#54b1a3','#d7b751','#e98742','#c04f52','#782e77'],air:true},
 {id:'wind',label:'Ветер',symbol:'≀',title:'Ветер · скорость на 10 м',source:'Open-Meteo · прогноз в точках',key:'wind_speed_10m',unit:'км/ч',scale:[0,15,30,50,70,100],colors:['#376581','#62b9ce','#60c8a9','#d9be4e','#d7743f','#b73e62']},
 {id:'storm',label:'Штормы',symbol:'ϟ',title:'Штормовые условия · порывы',source:'Open-Meteo · порывы ветра и прогноз гроз',key:'wind_gusts_10m',unit:'км/ч',scale:[0,25,50,70,90,120],colors:['#33627c','#5aafbb','#d6bd55','#db863f','#dd503e','#a43965']},
 {id:'rain',label:'Осадки',symbol:'☂',title:'Осадки · за предыдущий час',source:'Open-Meteo · прогноз в точках',key:'precipitation',unit:'мм/ч',scale:[0,.5,2,5,10,20],colors:['#243f56','#5397cf','#35c3dd','#52d0af','#ecbf54','#ff8357']},
 {id:'temp',label:'Температура',symbol:'◒',title:'Температура воздуха · 2 м',source:'Open-Meteo · прогноз в точках',key:'temperature_2m',unit:'°C',scale:[-5,0,10,20,30,40],colors:['#7369b4','#5b9ddc','#50bdc1','#e9c868','#e48e47','#d44845']},
 {id:'wave',label:'Волны',symbol:'≈',title:'Море · значительная высота волн',source:'Open-Meteo Marine · точки открытого моря',key:'wave_height',unit:'м',scale:[0,1,2,3,5,8],colors:['#2c5d83','#4396c3','#59c5ca','#769cde','#a87cda','#cf5d97'],marine:true}
];
const chartModes=[
 {id:'dust',label:'Калима',key:'dust',kind:'air',color:'#f4b770',unit:'мкг/м³'},
 {id:'pm10',label:'PM10',key:'pm10',kind:'air',color:'#f1a37c',unit:'мкг/м³'},
 {id:'wind',label:'Ветер',key:'wind_speed_10m',kind:'weather',color:'#71d1cf',unit:'км/ч',extra:'wind_gusts_10m'},
 {id:'temp',label:'Температура',key:'temperature_2m',kind:'weather',color:'#f3ce7e',unit:'°C'},
 {id:'rain',label:'Дождь',key:'precipitation',kind:'weather',color:'#79b6ee',unit:'мм/ч'},
 {id:'wave',label:'Волны',key:'wave_height',kind:'marine',color:'#91bdf0',unit:'м'},
 {id:'chop',label:'Ветровая волна',key:'wind_wave_height',kind:'marine',color:'#74d7ba',unit:'м'},
 {id:'swell',label:'Зыбь',key:'swell_wave_height',kind:'marine',color:'#b8a5ee',unit:'м'}
];
const state={layer:'dust',chart:'dust',city:cities.findIndex(p=>p.name==='Санта-Крус'),hour:0,base:Math.floor(Date.now()/3600000)*3600,data:{},loaded:{},region:'island',center:{lat:28.30,lon:-16.52},zoom:9,fit:true,play:null,loading:false,updated:0};
const format=(v,places=0)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{maximumFractionDigits:places,minimumFractionDigits:0}):'—';
const date=new Intl.DateTimeFormat('ru-RU',{timeZone:'Atlantic/Canary',weekday:'short',day:'numeric',month:'short'});
const time=new Intl.DateTimeFormat('ru-RU',{timeZone:'Atlantic/Canary',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const local=(t)=>new Date(t*1000),target=()=>state.base+state.hour*3600;
const clock=()=>{$('clock').textContent='Канары · '+time.format(new Date());};clock();setInterval(clock,30000);
function nearIndex(points,p){let k=0,b=Infinity;points.forEach((v,i)=>{const d=(v.lat-p.lat)**2+((v.lon-p.lon)*.88)**2;if(d<b){b=d;k=i;}});return k}
function val(row,key,t=target()){if(!row?.hourly?.time?.length)return null;const arr=row.hourly.time;const i=Math.round((t-arr[0])/3600);const v=row.hourly[key]?.[i];return Number.isFinite(v)?v:null}
function weatherCode(v){if(v===null)return ['·','Нет данных'];if(v===0)return ['☀','Ясно'];if(v<=2)return ['⛅','Переменная облачность'];if(v===3)return ['☁','Облачно'];if(v<=48)return ['≋','Туман'];if(v>=95)return ['ϟ','Гроза'];if(v>=71&&v<=77||v>=85&&v<=86)return ['❄','Снег'];if(v>=80)return ['☂','Ливни'];return ['☂',v<60?'Морось':'Дождь']}
function direction(v){return Number.isFinite(v)?['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][Math.round(v/45)%8]:'—'}
function pointLayer(layer,i){const t=target();if(layer.air)return val(state.data.air?.[i],layer.key,t);if(layer.marine)return val(state.data.marine?.[i],layer.key,t);return val(state.data.weather?.[i],layer.key,t)}
function rgba(hex){return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]}
function color(layer,v){if(!Number.isFinite(v))return '#708c9d';const a=layer.scale,c=layer.colors;let k=0;while(k<a.length-2&&v>a[k+1])k++;const f=Math.max(0,Math.min(1,(v-a[k])/(a[k+1]-a[k]))),lo=rgba(c[k]),hi=rgba(c[k+1]);return 'rgb('+lo.map((x,j)=>Math.round(x+f*(hi[j]-x))).join(',')+')'}
function project(lat,lon,z=state.zoom){const size=256*2**z;const s=Math.sin(Math.max(-85,Math.min(85,lat))*Math.PI/180);return{x:(lon+180)/360*size,y:(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*size}}
function unproject(x,y,z=state.zoom){const size=256*2**z;return{lon:x/size*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*y/size)))*180/Math.PI}}
let tileCache=new Map(),W=0,H=0,origin={x:0,y:0};
let cartoKey='';
try{cartoKey=localStorage.getItem('tenerife-atlas-carto-key')||''}catch{}
function applyBasemapSettings(){
 $('cartoKey').value=cartoKey;
 $('basemapProvider').textContent=cartoKey?'CARTO Dark Matter':'OpenStreetMap · без ключа';
 $('cartoAttribution').hidden=!cartoKey;
 $('tiles').classList.toggle('osm-tiles',!cartoKey);
}
function changeCartoKey(value){
 cartoKey=value.trim();
 let saved=true;try{if(cartoKey)localStorage.setItem('tenerife-atlas-carto-key',cartoKey);else localStorage.removeItem('tenerife-atlas-carto-key')}catch{saved=false}
 for(const im of tileCache.values())im.remove();tileCache.clear();
 applyBasemapSettings();queueMap();
 $('cartoMessage').textContent=cartoKey?(saved?'Ключ сохранён в этом браузере.':'Ключ используется до закрытия страницы.'):'Используется OpenStreetMap без ключа.';
}
$('cartoSave').onclick=()=>changeCartoKey($('cartoKey').value);
$('cartoClear').onclick=()=>changeCartoKey('');
$('cartoKey').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();changeCartoKey(e.target.value)}});
applyBasemapSettings();

function xy(lat,lon){const p=project(lat,lon);return{x:p.x-origin.x,y:p.y-origin.y}}
function setupCanvas(canvas,w,h){const d=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);const ctx=canvas.getContext('2d');ctx.scale(d,d);return ctx}
const outlines=[
 [[28.59,-16.14],[28.57,-16.21],[28.54,-16.29],[28.55,-16.39],[28.48,-16.43],[28.41,-16.51],[28.40,-16.66],[28.39,-16.79],[28.36,-16.91],[28.31,-16.91],[28.23,-16.85],[28.15,-16.80],[28.07,-16.75],[28.01,-16.66],[28.00,-16.55],[28.06,-16.48],[28.13,-16.43],[28.23,-16.38],[28.32,-16.32],[28.4,-16.29],[28.46,-16.22],[28.52,-16.17]],
 [[28.23,-17.30],[28.19,-17.20],[28.13,-17.10],[28.06,-17.10],[28.01,-17.18],[28.02,-17.29],[28.10,-17.35],[28.18,-17.32]],
 [[28.83,-17.88],[28.76,-17.74],[28.63,-17.75],[28.53,-17.83],[28.46,-17.90],[28.57,-17.97],[28.74,-18.0]],
 [[28.19,-15.52],[28.16,-15.40],[28.07,-15.37],[27.87,-15.39],[27.74,-15.59],[27.77,-15.75],[27.88,-15.83],[28.04,-15.80],[28.15,-15.69]],
 [[28.75,-13.87],[28.64,-13.79],[28.37,-13.89],[28.17,-14.09],[28.05,-14.28],[28.06,-14.49],[28.12,-14.34],[28.25,-14.11],[28.60,-14.0]],
 [[29.22,-13.47],[29.10,-13.43],[28.96,-13.52],[28.86,-13.74],[28.85,-13.87],[28.98,-13.83],[29.12,-13.66]],
 [[27.86,-17.9],[27.81,-17.86],[27.64,-18.0],[27.72,-18.15],[27.81,-18.04]]
];
function drawFallback(){const c=setupCanvas($('fallbackMap'),W,H);c.fillStyle='#15364a';c.fillRect(0,0,W,H);c.strokeStyle='#234659';c.lineWidth=.6;const step=state.zoom<8?1:.25;for(let lo=-20;lo<-12;lo+=step){const p=xy(28,lo);c.beginPath();c.moveTo(p.x,0);c.lineTo(p.x,H);c.stroke()}for(let la=26;la<31;la+=step){const p=xy(la,-16);c.beginPath();c.moveTo(0,p.y);c.lineTo(W,p.y);c.stroke()}outlines.forEach(poly=>{c.beginPath();poly.forEach(([la,lo],i)=>{const p=xy(la,lo);if(i)c.lineTo(p.x,p.y);else c.moveTo(p.x,p.y)});c.closePath();c.fillStyle='#39514d';c.fill();c.strokeStyle='#72988c';c.lineWidth=1.2;c.stroke()});c.fillStyle='#9cb6bd';c.font='11px system-ui';c.fillText('Схематичное побережье',10,20)}
function drawTiles(){const z=Math.ceil(state.zoom),tileSize=256*2**(state.zoom-z),limit=2**z,x0=Math.floor(origin.x/tileSize),y0=Math.floor(origin.y/tileSize),x1=Math.floor((origin.x+W)/tileSize),y1=Math.floor((origin.y+H)/tileSize);let visible=new Set();for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){if(y<0||y>=limit)continue;const key=z+'/'+x+'/'+y;visible.add(key);let im=tileCache.get(key);if(!im){im=document.createElement('img');im.alt='';im.draggable=false;im.referrerPolicy='strict-origin-when-cross-origin';const path=z+'/'+((x%limit+limit)%limit)+'/'+y+'.png';im.src=cartoKey?'https://basemaps.cartocdn.com/rastertiles/dark_all/'+path+'?key='+encodeURIComponent(cartoKey):'https://tile.openstreetmap.org/'+path;im.onerror=()=>{im.style.display='none'};tileCache.set(key,im);$('tiles').append(im)}im.style.left=(x*tileSize-origin.x)+'px';im.style.top=(y*tileSize-origin.y)+'px';im.style.width=tileSize+'px';im.style.height=tileSize+'px'}for(const [k,im] of tileCache){if(!visible.has(k)){im.remove();tileCache.delete(k)}}}
// Air-quality fields are requested for the visible geographic extent, not a fixed island rectangle.
// Every fetched point contains the whole forecast timeline; pan/zoom and hour changes reuse it.
const airGrid=window.AtlasAirGrid,fieldCache=new Map();
let activeAirPlan=null, previousAirPlans=[], airTimer=null, airInFlight=false, airPending=false, airError='', airRetryAfter=0, airRaster=null;
const fieldTTL=30*60*1000;
const fieldFresh=p=>{const e=fieldCache.get(p.key);return !!e&&Date.now()-e.time<fieldTTL&&Number.isFinite(val(e.row,'dust',state.base))&&Number.isFinite(val(e.row,'dust',state.base+72*3600));};
function planVisibleAir(){
 const tl=unproject(origin.x,origin.y),br=unproject(origin.x+W,origin.y+H);
 const next=airGrid.plan({south:br.lat,north:tl.lat,west:tl.lon,east:br.lon},144);
 if(!next)return;
 if(activeAirPlan?.signature===next.signature)return;
 if(activeAirPlan)previousAirPlans=[activeAirPlan,...previousAirPlans.filter(p=>p.signature!==activeAirPlan.signature&&p.signature!==next.signature)].slice(0,3);
 activeAirPlan=next;if(Date.now()>=airRetryAfter)airError='';
 // Debounce drag and repeated zoom: request just the final visible region.
 scheduleAirField();
}
function scheduleAirField(delay=500){
 clearTimeout(airTimer);airTimer=setTimeout(loadAirField,delay);
}
async function loadAirField(){
 if(!activeAirPlan||!L.find(l=>l.id===state.layer)?.air)return;
 if(airInFlight){airPending=true;return}
 if(Date.now()<airRetryAfter){scheduleAirField(airRetryAfter-Date.now()+100);return;}
 const snapshot=activeAirPlan;
 const missing=[...new Map(snapshot.points.filter(p=>!fieldFresh(p)).map(p=>[p.key,p])).values()];
 if(!missing.length){airError='';queueMap();return}
 airInFlight=true;airPending=false;airError='';queueMap();
 try{
   // Bounded multi-location requests; the cached five-day forecast also drives the animation.
   for(let i=0;i<missing.length;i+=48){
     if(activeAirPlan?.signature!==snapshot.signature){airPending=true;break}if(!L.find(l=>l.id===state.layer)?.air)break;
     const points=missing.slice(i,i+48), params=new URLSearchParams({latitude:points.map(p=>p.lat).join(','),longitude:points.map(p=>p.lon).join(','),hourly:'dust,pm10',domains:'cams_global',forecast_days:'5',timezone:'Atlantic/Canary',timeformat:'unixtime'});
     const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000);
     try{
       const res=await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?'+params,{signal:controller.signal});
       if(!res.ok){const err=Error('HTTP '+res.status);err.status=res.status;throw err;}
       const result=await res.json(),rows=Array.isArray(result)?result:[result];
       if(rows.length!==points.length)throw Error('Incomplete grid');
       for(let j=0;j<points.length;j++){
         const row=rows[j];if(!row?.hourly?.time?.length)continue;
         fieldCache.delete(points[j].key);
         fieldCache.set(points[j].key,{row,time:Date.now()});
       }
       while(fieldCache.size>1400)fieldCache.delete(fieldCache.keys().next().value);
       queueMap();
     }finally{clearTimeout(timeout)}
   }
   if(activeAirPlan?.signature===snapshot.signature&&L.find(l=>l.id===state.layer)?.air&&snapshot.points.some(p=>!fieldFresh(p))){airError='Область загружена не полностью';airRetryAfter=Date.now()+30000;}
 }catch(err){
   console.warn('CAMS visible field:',err.message);airError='Область загружена не полностью';airRetryAfter=Date.now()+(err.status===429?60000:30000);
 }finally{
   airInFlight=false;queueMap();
   if(airPending||activeAirPlan?.signature!==snapshot.signature){airPending=false;scheduleAirField(Math.max(500,airRetryAfter-Date.now()+100))}
 }
}
function refreshAirField(){
 for(const e of fieldCache.values())e.time=0;
 airRetryAfter=0;airError='';
 if(L.find(l=>l.id===state.layer)?.air)scheduleAirField(0);
}
function rgbFor(layer,v,palette){
 const a=layer.scale;let k=0;while(k<a.length-2&&v>a[k+1])k++;
 const f=Math.max(0,Math.min(1,(v-a[k])/(a[k+1]-a[k]))),lo=palette[k],hi=palette[k+1];
 return [Math.round(lo[0]+f*(hi[0]-lo[0])),Math.round(lo[1]+f*(hi[1]-lo[1])),Math.round(lo[2]+f*(hi[2]-lo[2]))];
}
function drawHeat(layer){
 const c=setupCanvas($('heat'),W,H);if(!layer.air)return;
 planVisibleAir();
 if(!activeAirPlan){$('mapLoading').hidden=false;$('mapLoading').textContent='Нет данных видимой области';return}
 const read=key=>val(fieldCache.get(key)?.row,layer.key);
 const current=airGrid.values(activeAirPlan,read),older=previousAirPlans.map(p=>airGrid.values(p,read));
 const ready=current.vals.reduce((n,v)=>n+(Number.isFinite(v)?1:0),0),total=current.vals.length;
 // Render an interpolated raster, not overlapping opaque rectangles or hard-coded bounds.
 const w=Math.max(1,Math.ceil(W/4)),h=Math.max(1,Math.ceil(H/4));
 if(!airRaster)airRaster=document.createElement('canvas');
 airRaster.width=w;airRaster.height=h;const rc=airRaster.getContext('2d'),img=rc.createImageData(w,h);
 const lons=Array.from({length:w},(_,x)=>unproject(origin.x+(x+.5)*W/w,origin.y).lon);
 const lats=Array.from({length:h},(_,y)=>unproject(origin.x,origin.y+(y+.5)*H/h).lat);
 const palette=layer.colors.map(rgba);
 let filled=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let v=airGrid.sample(current,lats[y],lons[x]);
   if(!Number.isFinite(v))for(const old of older){v=airGrid.sample(old,lats[y],lons[x]);if(Number.isFinite(v))break}
   if(!Number.isFinite(v))continue;
   const [r,g,b]=rgbFor(layer,v,palette),i=(y*w+x)*4;
   img.data[i]=r;img.data[i+1]=g;img.data[i+2]=b;img.data[i+3]=185;filled++;
 }
 if(filled){rc.putImageData(img,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(airRaster,0,0,W,H)}
 $('mapLoading').hidden=filled>0;
 $('mapLoading').textContent=airError?'Данные области недоступны · обновите':'Получаем данные видимой области…';
 const step=activeAirPlan.step.toLocaleString('ru-RU',{maximumFractionDigits:2});
 const loading=airInFlight||(!airError&&ready<total);
 $('layerMeta').textContent='CAMS Global · выборка '+step+'°'+(airError?' · частично':loading?' · загрузка…':'');
}
function renderMarkers(layer){const box=$('markers');box.replaceChildren();let items=layer.marine?seas:cities;const positions=[];const ordered=items.map((p,i)=>({p,i})).sort((a,b)=>(b.i===state.city&&!layer.marine?3:b.p.other?2:0)-(a.i===state.city&&!layer.marine?3:a.p.other?2:0));ordered.forEach(({p,i})=>{const pt=xy(p.lat,p.lon);if(pt.x<20||pt.x>W-20||pt.y<32||pt.y>H-25)return;if(!layer.marine&&p.trailPoint&&i!==state.city)return;if(!layer.marine&&state.zoom<=8.3&&!p.other&&i!==state.city)return;
 // At an island-wide view, avoid crowded neighboring coastal labels.
 if(!layer.marine&&state.zoom<=9&&[3,7,11].includes(i)&&i!==state.city)return;
 if(layer.marine&&state.zoom<=7.8&&i>0&&i<6)return;const half=layer.marine?28:Math.max(30,p.name.length*3.4+9);const rect={left:pt.x-half,right:pt.x+half,top:pt.y-21,bottom:pt.y+21};if(positions.some(r=>rect.left<r.right+4&&rect.right>r.left-4&&rect.top<r.bottom+4&&rect.bottom>r.top-4))return;positions.push(rect);const v=pointLayer(layer,i),marker=document.createElement('button');marker.className='marker'+(layer.marine?' sea':'')+(!layer.marine&&i===state.city?' selected':'');marker.style.left=pt.x+'px';marker.style.top=pt.y+'px';marker.style.borderColor=(!layer.marine&&i===state.city)?'#8deadd':color(layer,v);marker.title=p.name+' · '+format(v,layer.id==='rain'||layer.id==='wave'?1:0)+' '+layer.unit;
 let display=format(v,layer.id==='rain'||layer.id==='wave'?1:0);if(layer.id==='temp'&&Number.isFinite(v))display+='°';if(layer.id==='wind'&&Number.isFinite(v)){const dir=val(state.data.weather?.[i],'wind_direction_10m');display+=' '+direction(dir)}if(layer.id==='storm'&&val(state.data.weather?.[i],'weather_code')>=95)display+=' ϟ';
 const b=document.createElement('strong');b.textContent=display;marker.append(b);const s=document.createElement('small');s.textContent=layer.marine?'м':p.name;marker.append(s);marker.addEventListener('pointerdown',e=>e.stopPropagation());marker.onclick=e=>{e.stopPropagation();if(layer.marine){state.city=nearIndex(cities,p);}else state.city=i;renderAll();};box.append(marker)})}
// Fit the island and its nearby marine forecast points to the actual viewport.
function fitRegion(){
 const b=state.region==='island'?{north:28.64,south:27.96,west:-16.93,east:-16.10}:{north:29.34,south:27.53,west:-18.20,east:-13.36};
 const nw=project(b.north,b.west,0),se=project(b.south,b.east,0);
 const scale=Math.min(W*.88/(se.x-nw.x),H*.88/(se.y-nw.y));
 state.zoom=Math.max(6,Math.min(13,Math.log2(scale)));
 state.center=unproject((nw.x+se.x)/2,(nw.y+se.y)/2,0);
}
function drawMap(){const rect=$('map').getBoundingClientRect();W=rect.width;H=rect.height;if(W<1||H<1)return;if(state.fit)fitRegion();const center=project(state.center.lat,state.center.lon);origin={x:center.x-W/2,y:center.y-H/2};const layer=L.find(l=>l.id===state.layer);drawFallback();drawTiles();drawHeat(layer);renderMarkers(layer)}
let raf=0;function queueMap(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;drawMap()})}
const map=$('map');let drag=null;
map.addEventListener('pointerdown',e=>{if(e.target.closest('button,a'))return;drag={x:e.clientX,y:e.clientY,center:project(state.center.lat,state.center.lon)};map.setPointerCapture(e.pointerId);map.classList.add('dragging')});
map.addEventListener('pointermove',e=>{if(!drag)return;state.fit=false;state.center=unproject(drag.center.x-e.clientX+drag.x,drag.center.y-e.clientY+drag.y);state.center.lat=Math.max(-80,Math.min(80,state.center.lat));state.center.lon=airGrid.normLon(state.center.lon);queueMap()});
function finishDrag(){drag=null;map.classList.remove('dragging')}map.addEventListener('pointerup',finishDrag);map.addEventListener('pointercancel',finishDrag);
function zoom(delta){state.fit=false;state.zoom=Math.min(13,Math.max(6,state.zoom+delta));queueMap()}
$('zoomIn').onclick=()=>zoom(1);$('zoomOut').onclick=()=>zoom(-1);map.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1:-1)},{passive:false});
function setRegion(region){state.region=region;state.fit=true;$('island').classList.toggle('selected',region==='island');$('canaries').classList.toggle('selected',region==='canaries');queueMap()}
$('island').onclick=()=>setRegion('island');$('canaries').onclick=()=>setRegion('canaries');$('homeMap').onclick=()=>setRegion(state.region);
function switchLayer(id){state.layer=id;const l=L.find(x=>x.id===id);$('mapTitle').textContent=l.title;$('layerMeta').textContent=l.source;$('legendTitle').textContent=(l.air?'Концентрация':l.id==='storm'?'Порывы':l.id==='wind'?'Скорость':l.id==='rain'?'Осадки':l.id==='wave'?'Высота волн':'Температура')+', '+l.unit;$('gradient').style.background='linear-gradient(90deg,'+l.colors.join(',')+')';$('legendTicks').innerHTML=l.scale.map(n=>'<span>'+n+'</span>').join('');document.querySelectorAll('#layerBar .layer').forEach(x=>{x.classList.toggle('active',x.dataset.layer===id);x.setAttribute('aria-pressed',String(x.dataset.layer===id))});const matching=chartModes.find(x=>x.id===id);if(matching)state.chart=id;else if(id==='storm')state.chart='wind';if(l.air)scheduleAirField();renderAll()}
L.forEach(l=>{const b=document.createElement('button');b.className='layer';b.dataset.layer=l.id;b.innerHTML='<span class="symbol">'+l.symbol+'</span>'+l.label;b.onclick=()=>switchLayer(l.id);$('layerBar').append(b)});
const trailOptions=document.createElement('optgroup');trailOptions.label='Районы пеших маршрутов';cities.forEach((p,i)=>{const option=new Option(p.name,i);if(p.trailPoint)trailOptions.append(option);else $('citySelect').add(option)});$('citySelect').append(trailOptions);$('citySelect').onchange=e=>{state.city=+e.target.value;const p=cities[state.city];if(p.other){setRegion('canaries')}else if(state.region!=='island'){setRegion('island')}else{const pt=xy(p.lat,p.lon);if(pt.x<40||pt.x>W-40||pt.y<40||pt.y>H-40){state.fit=false;state.center={lat:p.lat,lon:p.lon}}}renderAll()};
chartModes.forEach(m=>{const b=document.createElement('button');b.dataset.chart=m.id;b.textContent=m.label;b.onclick=()=>{state.chart=m.id;drawChart()};$('chartTabs').append(b)});
function setHour(n){state.hour=Math.min(72,Math.max(0,+n));$('timeSlider').value=state.hour;renderAll()}
$('timeSlider').oninput=e=>setHour(e.target.value);$('now').onclick=()=>setHour(0);$('jump').onchange=e=>setHour(e.target.value);
$('play').onclick=()=>{if(state.play){clearInterval(state.play);state.play=null;$('play').textContent='▶';$('play').setAttribute('aria-label','Запустить анимацию')}else{state.play=setInterval(()=>setHour(state.hour>=72?0:state.hour+3),450);$('play').textContent='Ⅱ';$('play').setAttribute('aria-label','Приостановить анимацию')}};
function selectedRows(){const p=cities[state.city],si=nearIndex(seas,p);return{p,weather:state.data.weather?.[state.city],air:state.data.air?.[state.city],marine:state.data.marine?.[si],si}}
function set(id,txt){$(id).textContent=txt}
function renderPanel(){const r=selectedRows(),t=target(),get=k=>val(r.weather,k,t),a=k=>val(r.air,k,t),m=k=>val(r.marine,k,t);
 $('citySelect').value=state.city;set('citySub',r.p.sub);const [icon,condition]=weatherCode(get('weather_code'));set('weatherIcon',icon);set('weatherDescription',condition);$('temp').innerHTML=format(get('temperature_2m'))+'<span>°C</span>';set('feels','Ощущается '+format(get('apparent_temperature'))+'°');
 const metrics=[['Ветер',format(get('wind_speed_10m'))+' км/ч',direction(get('wind_direction_10m'))],['Порывы',format(get('wind_gusts_10m'))+' км/ч',''],['Дождь',format(get('precipitation_probability'))+'%','Вероятность'],['Влажность',format(get('relative_humidity_2m'))+'%',''],['Облачность',format(get('cloud_cover'))+'%',''],['Давление',format(get('pressure_msl'))+' гПа','']];
 $('metrics').innerHTML=metrics.map(([k,v,s])=>'<div class="metric"><span>'+k+'</span><strong>'+v+'</strong>'+ (s?'<small>'+s+'</small>':'')+'</div>').join('');
 const pm=a('pm10'),dust=a('dust'),pm25=a('pm2_5');set('pm10',format(pm,1));set('dust',format(dust,1)+' мкг/м³');set('pm25',format(pm25,1)+' мкг/м³');set('airLabel',pm===null?'Нет данных':pm>=100?'Высокая концентрация':pm>=50?'Повышенная концентрация':'Ниже 50 мкг/м³');$('airPointer').style.display=pm===null?'none':'block';$('airPointer').style.left=Math.min(98,Math.max(0,pm/200*100))+'%';set('airNote','Почасовой прогноз CAMS; 50 мкг/м³ здесь — ориентир шкалы, не суточный замер.');
 set('wave',format(m('wave_height'),1)+' м');set('period',format(m('wave_period'),1)+' с');set('waveDir',direction(m('wave_direction')));set('seaPoint',seas[r.si].name+' · открытое море, не прибой');set('windWave',format(m('wind_wave_height'),2)+' м · '+format(m('wind_wave_period'),1)+' с');set('swellWave',format(m('swell_wave_height'),2)+' м · '+format(m('swell_wave_period'),1)+' с');
 set('dailyLocation',r.p.name);const d=r.weather?.daily;$('daily').innerHTML=d?.time?.map((t,i)=>{const w=weatherCode(d.weather_code?.[i]??null);return '<div class="daily-day"><b>'+date.format(local(t))+'</b><div class="dayicon" title="'+w[1]+'">'+w[0]+'</div><strong>'+format(d.temperature_2m_max?.[i])+'°</strong> <em>'+format(d.temperature_2m_min?.[i])+'°</em><small>☂ '+format(d.precipitation_probability_max?.[i])+'%</small><small>Порывы '+format(d.wind_gusts_10m_max?.[i])+' км/ч</small></div>'}).join('')||'<span>Нет данных недельного прогноза</span>';
 set('forecastTime',state.hour===0?'Сейчас · '+time.format(local(t)):'+'+state.hour+' ч · '+time.format(local(t)));set('forecastDate',date.format(local(t))+' · Канарское время');
 const layer=L.find(l=>l.id===state.layer);if(!layer.air){const kind=layer.marine?'marine':'weather';$('mapLoading').hidden=!!state.data[kind];$('mapLoading').textContent=state.loading?'Получаем данные карты…':'Данные слоя недоступны · обновите';}}
function drawChart(){const mode=chartModes.find(m=>m.id===state.chart);document.querySelectorAll('#chartTabs button').forEach(b=>b.classList.toggle('selected',b.dataset.chart===mode.id));const row=selectedRows()[mode.kind];const points=Array.from({length:73},(_,i)=>val(row,mode.key,state.base+i*3600));const extra=mode.extra?Array.from({length:73},(_,i)=>val(row,mode.extra,state.base+i*3600)):[];const vs=[...points,...extra].filter(Number.isFinite);const canvas=$('chart'),rect=canvas.getBoundingClientRect(),ctx=setupCanvas(canvas,rect.width,rect.height);const w=rect.width,h=rect.height,margin={l:50,r:18,t:12,b:26},cw=w-margin.l-margin.r,ch=h-margin.t-margin.b;
 $('chartEmpty').hidden=vs.length>0;if(!vs.length){$('chartSummary').textContent='Нет данных';return}const min=Math.min(0,...vs),max=Math.max(...vs,1),step=10**Math.floor(Math.log10(Math.max(1,(max-min)/4))),top=Math.ceil(max/step)*step,bot=Math.floor(min/step)*step;const y=v=>margin.t+(top-v)/(top-bot)*ch,x=i=>margin.l+i/72*cw;
 ctx.font='11px system-ui';ctx.textAlign='right';ctx.textBaseline='middle';for(let j=0;j<=4;j++){const v=bot+(top-bot)*j/4;ctx.strokeStyle='#2a3d4d';ctx.beginPath();ctx.moveTo(margin.l,y(v));ctx.lineTo(w-margin.r,y(v));ctx.stroke();ctx.fillStyle='#9bb1c0';ctx.fillText(format(v,1),margin.l-7,y(v))}
 ctx.textAlign='center';ctx.textBaseline='top';[0,12,24,36,48,60,72].forEach(i=>{if(w<500&&i%24)return;ctx.fillStyle='#91a9bb';ctx.fillText(i===0?'Сейчас':'+'+i+' ч',x(i),h-18)});
 const line=(arr,stroke,dash=[])=>{ctx.beginPath();let started=false;arr.forEach((v,i)=>{if(!Number.isFinite(v)){started=false;return}if(!started){ctx.moveTo(x(i),y(v));started=true}else ctx.lineTo(x(i),y(v))});ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])};
 const g=ctx.createLinearGradient(0,margin.t,0,h-margin.b);g.addColorStop(0,mode.color+'32');g.addColorStop(1,mode.color+'02');if(points.every(Number.isFinite)){ctx.beginPath();ctx.moveTo(x(0),y(bot));points.forEach((v,i)=>ctx.lineTo(x(i),y(v)));ctx.lineTo(x(72),y(bot));ctx.closePath();ctx.fillStyle=g;ctx.fill()}
 if(extra.length)line(extra,'#d7c68c',[4,4]);line(points,mode.color);ctx.strokeStyle='#c1e3df9e';ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(x(state.hour),margin.t);ctx.lineTo(x(state.hour),h-margin.b);ctx.stroke();ctx.setLineDash([]);const v=points[state.hour];if(Number.isFinite(v)){ctx.beginPath();ctx.arc(x(state.hour),y(v),4,0,Math.PI*2);ctx.fillStyle=mode.color;ctx.fill()}
 $('chartSummary').innerHTML='<span>Выбранный час: <b>'+format(v,1)+' '+mode.unit+'</b></span><span>Макс.: <b>'+format(Math.max(...points.filter(Number.isFinite)),1)+' '+mode.unit+'</b></span>'+(extra.length?'<span>· · · порывы</span>':'');
 canvas.onclick=e=>{const r=canvas.getBoundingClientRect();setHour(Math.round((e.clientX-r.left-margin.l)/cw*72))};
}
function renderAll(){renderPanel();queueMap();drawChart()}
function renderActivities(){
  if(!window.atlasActivities)return;
  window.atlasActivities.render({data:state.data,loaded:state.loaded,cities,seas,loading:state.loading,now:Date.now()},(city,start)=>{
    const i=cities.findIndex(p=>p.name===city);if(i<0)return;
    $('citySelect').value=String(i);$('citySelect').dispatchEvent(new Event('change'));
    setHour(Math.max(0,Math.round((start-state.base)/3600)));
    $('map').scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
  });
}
const api={
 weather:{url:'https://api.open-meteo.com/v1/forecast',points:cities,params:{hourly:'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day,visibility,snow_depth',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max',forecast_days:'7',timezone:'Atlantic/Canary',wind_speed_unit:'kmh'}},
 air:{url:'https://air-quality-api.open-meteo.com/v1/air-quality',points:airPoints,params:{hourly:'dust,pm10,pm2_5',domains:'cams_global',forecast_days:'5',timezone:'Atlantic/Canary'}},
 marine:{url:'https://marine-api.open-meteo.com/v1/marine',points:seas,params:{hourly:'wave_height,wave_period,wave_direction,wind_wave_height,wind_wave_period,wind_wave_direction,swell_wave_height,swell_wave_period,swell_wave_direction',forecast_days:'5',timezone:'Atlantic/Canary',cell_selection:'sea'}}
};
async function fetchKind(kind,force){const spec=api[kind],cacheKey=(kind==='air'?'atlas-v5-city-':kind==='weather'?'atlas-v5-activities-':'atlas-v3-marine-')+kind;let cached=null;try{cached=JSON.parse(localStorage.getItem(cacheKey)||'null')}catch{}if(cached?.data?.length===spec.points.length){state.data[kind]=cached.data;state.loaded[kind]=cached.time;if(!force&&Date.now()-cached.time<30*60*1000)return}
 const params=new URLSearchParams({...spec.params,timeformat:'unixtime',latitude:spec.points.map(p=>p.lat).join(','),longitude:spec.points.map(p=>p.lon).join(',')});
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
 try{const response=await fetch(spec.url+'?'+params,{signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);const json=await response.json(),data=Array.isArray(json)?json:[json];if(data.length!==spec.points.length||data.some(x=>!x.hourly?.time?.length))throw Error('Incomplete forecast');state.data[kind]=data;state.loaded[kind]=Date.now();try{localStorage.setItem(cacheKey,JSON.stringify({time:state.loaded[kind],data}))}catch{} }catch(err){console.warn(kind,err.message)}finally{clearTimeout(timeout)}}
async function load(force=false){if(state.loading)return;state.loading=true;$('refresh').disabled=true;$('status').classList.remove('ok');$('status').querySelector('span').textContent='Загрузка прогноза…';state.base=Math.floor(Date.now()/3600000)*3600;if(force)refreshAirField();renderAll();renderActivities();await Promise.all(Object.keys(api).map(async kind=>{await fetchKind(kind,force);renderAll();renderActivities()}));state.loading=false;$('refresh').disabled=false;const keys=Object.keys(state.data),stale=keys.some(k=>Date.now()-state.loaded[k]>60*60*1000);if(keys.length===3&&!stale){$('status').classList.add('ok');$('status').querySelector('span').textContent='Данные загружены · '+time.format(new Date(Math.min(...Object.values(state.loaded))))}else{$('status').querySelector('span').textContent=keys.length?(stale?'Сохранённые данные · возможна задержка':'Часть прогнозов недоступна'):'Не удалось загрузить данные · повторите';}
 renderAll();renderActivities()}
$('refresh').onclick=()=>load(true);
new ResizeObserver(()=>{queueMap();drawChart()}).observe($('map'));
new ResizeObserver(()=>drawChart()).observe($('chart'));
switchLayer('dust');load();
setInterval(renderActivities,60000);
setInterval(()=>{if(!document.hidden)load(false)},30*60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderActivities();if(Object.keys(api).some(k=>!state.loaded[k]||Date.now()-state.loaded[k]>=30*60*1000))load(false)}});
