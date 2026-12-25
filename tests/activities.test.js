'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {plan,MAX_AGE,render}=require('../activities.js');
const H=3600;
const midnight=Date.UTC(2026,11,25)/1000;
const now=(midnight+9*H+1800)*1000;
const cities=['Эль-Медано','Алькала','Лос-Кристианос','Лас-Каньядас','Коста-Адехе','Пуэрто-де-ла-Крус','Ла-Лагуна','Санта-Крус'].map(name=>({name}));
const seas=['Эль-Медано','Запад Тенерифе','Юг Тенерифе'].map(name=>({name}));
function row(values,elevation=0) {
  const time=Array.from({length:48},(_,i)=>midnight+i*H);
  const hourly={time};
  for(const [k,v] of Object.entries(values)) hourly[k]=time.map((_,i)=>typeof v==='function'?v(i):v);
  return {elevation,hourly};
}
function fixture() {
  const data={weather:cities.map(c=>row({
    is_day:i=>i%24>=8&&i%24<=17?1:0,temperature_2m:c.name==='Лас-Каньядас'?15:24,
    apparent_temperature:c.name==='Лас-Каньядас'?13:23,wind_speed_10m:6,wind_gusts_10m:12,
    precipitation:0,precipitation_probability:5,weather_code:1,visibility:18000,snow_depth:0
  },c.name==='Лас-Каньядас'?2152:20)),air:cities.map(()=>row({dust:5,pm10:10,pm2_5:5})),
    marine:seas.map(s=>row({wave_height:s.name==='Эль-Медано'?1:0.3,wave_period:7}))};
  return {data,loaded:{weather:now-60000,air:now-60000,marine:now-60000},cities,seas,now};
}
const card=(p,id)=>p.cards.find(c=>c.id===id);
test('finds four activities in daylight only, with full future windows',()=>{
  const result=plan(fixture());assert.ok(result.best);assert.equal(result.cards.filter(c=>c.status==='match').length,4);
  for(const c of result.cards){assert.ok(c.start*1000>=now);assert.ok(c.end<=midnight+17*H);assert.ok(c.end-c.start>=2*H)}
  assert.equal(card(result,'hike').end-card(result,'hike').start,3*H);
  assert.equal(card(result,'surf').loc.city,'Эль-Медано');
});
test('selects another snorkelling location if the western offshore forecast is rough',()=>{
  const input=fixture();input.data.marine[1].hourly.wave_height.fill(1.7);
  const c=card(plan(input),'snorkel');assert.equal(c.status,'match');assert.equal(c.loc.city,'Лос-Кристианос');
});
test('rejects all outdoor options during dust event',()=>{
  const input=fixture();input.data.air.forEach(a=>a.hourly.pm10.fill(300));const result=plan(input);
  assert.equal(result.best,null);assert.ok(result.cards.every(c=>c.status==='closed'&&c.reason.includes('пыль')&&c.evidence[0].includes('300')));
});
test('missing or stale marine forecast blocks water sports but permits inland activities',()=>{
  const input=fixture();input.loaded.marine=now-MAX_AGE-1;const result=plan(input);
  assert.equal(card(result,'surf').status,'unknown');assert.equal(card(result,'snorkel').status,'unknown');assert.equal(card(result,'walk').status,'match');
});
test('thunderstorm, snow and wind prevent recommendations',()=>{
  const input=fixture();input.data.weather[0].hourly.weather_code.fill(95);input.data.weather[3].hourly.snow_depth.fill(0.1);
  input.data.weather[1].hourly.wind_gusts_10m.fill(60);input.data.weather[2].hourly.wind_gusts_10m.fill(60);
  const result=plan(input);assert.equal(card(result,'surf').status,'closed');assert.equal(card(result,'snorkel').status,'closed');assert.equal(card(result,'hike').status,'closed');
});
test('missing individual hour breaks the window; tonight or tomorrow does not fill today',()=>{
  const input=fixture();input.data.weather[0].hourly.wind_speed_10m=input.data.weather[0].hourly.wind_speed_10m.map((v,i)=>i%2===0?v:null);
  assert.equal(card(plan(input),'surf').status,'unknown');
  const late=fixture();late.now=(midnight+18*H)*1000;for(const k in late.loaded)late.loaded[k]=late.now-60000;
  assert.equal(plan(late).best,null);assert.ok(plan(late).cards.every(c=>c.status==='closed'));
});
test('does not use a low-elevation model point for the Teide recommendation',()=>{
  const input=fixture();input.data.weather[3].elevation=150;
  assert.equal(card(plan(input),'hike').status,'unknown');
});
test('renderer displays results and the forecast button selects the corresponding city and time',()=>{
  class Element{constructor(){this.children=[];this.handlers={};this.classList={toggle(){}}}append(...els){this.children.push(...els)}replaceChildren(){this.children=[]}setAttribute(){}addEventListener(e,fn){this.handlers[e]=fn}}
  const ids={};global.document={getElementById:id=>ids[id]||(ids[id]=new Element()),createElement:()=>new Element()};
  let selected;const input=fixture();render(input,(city,start)=>{selected={city,start}});
  assert.equal(ids.activitiesGrid.children.length,4);assert.ok(ids.activitiesHeadline.textContent.includes('Лучший вариант'));
  const buttons=ids.activitiesGrid.children.flatMap(e=>e.children.filter(c=>c.className==='activity-details'));
  assert.equal(buttons.length,4);buttons[0].handlers.click();assert.equal(selected.city,plan(input).best.loc.city);assert.ok(selected.start*1000>=now);
  delete global.document;
});
