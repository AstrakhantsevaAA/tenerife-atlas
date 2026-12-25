'use strict';
// Curated public trail catalogue. Coordinates are representative weather sampling points, not navigation tracks.
(function(root){
  const points=[
    {name:'Анага · Крус-дель-Кармен',lat:28.531,lon:-16.280,elevation:920,sub:'Анага · прогноз района тропы'},
    {name:'Анага · Сапата',lat:28.533,lon:-16.303,elevation:950,sub:'Анага · прогноз района тропы'},
    {name:'Чиньеро',lat:28.296,lon:-16.757,elevation:1500,sub:'Вулканические тропы · район Чиньеро'},
    {name:'Тено-Альто',lat:28.343,lon:-16.877,elevation:750,sub:'Тено · сельский парк'},
    {name:'Агуаманса',lat:28.362,lon:-16.497,elevation:1065,sub:'Лес над Ла-Оротавой'},
    {name:'Рамбла-де-Кастро',lat:28.393,lon:-16.596,elevation:80,sub:'Лос-Реалехос · побережье'},
    {name:'Мальпаис-де-Гуимар',lat:28.303,lon:-16.371,elevation:50,sub:'Гуимар · природный заповедник'},
    {name:'Вилафлор',lat:28.160,lon:-16.638,elevation:1400,sub:'Южный склон · начало маршрута'},
    {name:'Пейзахе-Лунар',lat:28.177,lon:-16.621,elevation:1800,sub:'Южный склон · верхняя часть района'}
  ].map(p=>({...p,trailPoint:true}));
  const routes=[
    {id:'enigmas',name:'Bosque de los Enigmas',region:'Анага · лавровый лес',km:4.78,minutes:100,difficulty:'Лёгкий',type:'Круговой',points:['Анага · Крус-дель-Кармен','Анага · Сапата'],alt:[600,1250],source:'https://www.tenerifeon.es/en/updates-and-news/7-senderos-circulares-para-descubrir-tenerife-en-una-semana-2'},
    {id:'chinyero',name:'Chinyero',region:'Запад · вулканические поля',km:6.44,minutes:150,difficulty:'Лёгкий',type:'Круговой',points:['Чиньеро'],alt:[1000,2000],source:'https://visitsantiagodelteide.com/que-hacer/que-hacer-senderismo/'},
    {id:'teno',name:'Teno Alto',region:'Тено · западные горы',km:2.77,minutes:80,difficulty:'Лёгкий',type:'Круговой',points:['Тено-Альто'],alt:[450,1050],source:'https://tenerifeon.es/en/routes/hiking/teno-alto-self-guided-trail'},
    {id:'aguamansa',name:'Camino la Orilla del Monte',region:'Агуаманса · северные леса',km:3.6,minutes:90,difficulty:'Лёгкий',type:'Круговой',points:['Агуаманса'],alt:[750,1450],source:'https://www.webtenerife.com/que-hacer/naturaleza/senderismo/senderos/camino-orilla-monte/'},
    {id:'roques',name:'Roques de García',region:'Тейде · плато Лас-Каньядас',km:3.6,minutes:120,difficulty:'Средний',type:'Круговой',points:['Лас-Каньядас'],alt:[1800,2500],high:true,source:'https://www.gobiernodecanarias.org/parquesnacionales/teide/visita/rutas_miradores_y_areas_recreativas/rutas/03_sendero_Roques_Garcia/'},
    {id:'rambla',name:'Rambla de Castro',region:'Лос-Реалехос · побережье',km:4,minutes:120,difficulty:'Лёгкий',type:'Линейный · в одну сторону',points:['Рамбла-де-Кастро'],alt:[0,350],source:'https://www.webtenerife.com/elblog/?p=6557',note:'Заранее организуйте обратный транспорт; не подходите к прибою.'},
    {id:'malpais',name:'Malpaís de Güímar',region:'Восток · лавовое побережье',km:6.11,minutes:180,difficulty:'Средний',type:'Круговой',points:['Мальпаис-де-Гуимар'],alt:[0,350],source:'https://www.webtenerife.com/que-hacer/naturaleza/senderismo/senderos/malpais-guimar-1/'},
    {id:'lunar',name:'Paisaje Lunar',region:'Вилафлор · южные склоны',km:12.9,minutes:240,difficulty:'Средний',type:'Круговой',points:['Вилафлор','Пейзахе-Лунар'],alt:[1100,2300],high:true,source:'https://www.webtenerife.com/que-hacer/naturaleza/senderismo/senderos/camino-de-chasna-paisaje-lunar/'}
  ];
  const api={points,routes};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.atlasHikes=api;
})(typeof globalThis!=='undefined'?globalThis:this);
