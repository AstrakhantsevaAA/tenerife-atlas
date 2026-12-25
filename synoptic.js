'use strict';
(() => {
  const section = document.getElementById('synoptic');
  if (!section) return;
  const byId = id => document.getElementById(id);
  const modes = {
    wind: { name:'Ветер', overlay:'wind', product:'ecmwf', description:'Цвет — скорость ветра, частицы движутся по его направлению. Изобары соединяют точки равного давления.' },
    pressure: { name:'Давление', overlay:'pressure', product:'ecmwf', description:'Распределение атмосферного давления. Замкнутые области низкого давления помогают отслеживать циклоны.' },
    gust: { name:'Порывы', overlay:'gust', product:'ecmwf', description:'Модельный прогноз порывов ветра; шкала показывает их интенсивность в км/ч.' },
    satellite: { name:'Спутник', overlay:'satellite', product:'satellite', observation:true, description:'Спутниковые изображения облачности. Анимация позволяет проследить перемещение облачных систем и фронтов.' },
    radar: { name:'Радар', overlay:'radar', product:'radar', observation:true, description:'Радиолокационные наблюдения осадков. Доступность зависит от покрытия радаров; пустая область не гарантирует отсутствия дождя.' },
    rain: { name:'Осадки', overlay:'rain', product:'ecmwf', description:'Прогноз дождя и снега. Используйте временную шкалу карты, чтобы увидеть движение зон осадков.' }
  };
  const regions = {
    island:{lat:28.30,lon:-16.52,zoom:9,mobile:8},
    canaries:{lat:28.55,lon:-15.83,zoom:7,mobile:6},
    atlantic:{lat:35.0,lon:-20.4,zoom:5,mobile:4}
  };
  let mode='wind', region='island', isolines=true;
  const iframe=byId('synopticFrame');
  const layerButtons=[...section.querySelectorAll('[data-synoptic-layer]')];
  const regionButtons=[...section.querySelectorAll('[data-synoptic-region]')];
  const narrow=window.matchMedia('(max-width: 700px)');
  function mapUrl() {
    const m=modes[mode],r=regions[region];
    const query=new URLSearchParams({type:'map',location:'coordinates',metricRain:'mm',metricTemp:'°C',metricWind:'km/h',zoom:String(narrow.matches?r.mobile:r.zoom),overlay:m.overlay,product:m.product,level:'surface',lat:String(r.lat),lon:String(r.lon),calendar:'now'});
    if(isolines&&!m.observation)query.set('pressure','true');
    return 'https://embed.windy.com/embed.html?'+query.toString();
  }
  function updateMap() {
    const m=modes[mode],url=mapUrl();
    layerButtons.forEach(b=>{const active=b.dataset.synopticLayer===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    regionButtons.forEach(b=>{const active=b.dataset.synopticRegion===region;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));});
    byId('isolineControl').hidden=!!m.observation;
    byId('synopticType').textContent=m.observation?'НАБЛЮДЕНИЯ':'ПРОГНОЗ · ECMWF';
    byId('synopticDescription').textContent=m.description;
    byId('synopticSource').textContent=m.observation?(mode==='satellite'?'Спутниковые наблюдения':'Радиолокационные наблюдения'):'ECMWF, модельный прогноз';
    byId('synopticTimeNote').textContent=m.observation?'Время снимка и история наблюдений указаны на карте Windy.':'Используйте собственную временную шкалу Windy. Она не синхронизирована с прогнозом выше.';
    iframe.title='Интерактивная карта Windy: '+m.name;
    byId('synopticOfficial').href=url;
    if(iframe.getAttribute('src')!==url)iframe.src=url;
  }
  layerButtons.forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.synopticLayer;updateMap();}));
  regionButtons.forEach(b=>b.addEventListener('click',()=>{region=b.dataset.synopticRegion;updateMap();}));
  byId('isolineToggle').addEventListener('change',e=>{isolines=e.target.checked;updateMap();});
  byId('synopticFullscreen').addEventListener('click',async ()=>{
    const map=byId('synopticMap');
    if(map.requestFullscreen){try{await map.requestFullscreen();return;}catch{}}
    window.open(mapUrl(),'_blank','noopener');
  });
  // Only calculate the initial region responsively; users can freely pan and zoom within Windy.
  updateMap();
})();
