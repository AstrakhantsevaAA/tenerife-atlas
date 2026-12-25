/* Adaptive CAMS sampling. Points are aligned globally so pans and zooms reuse cached forecasts. */
(function(root){
 'use strict';
 const BASE=.4;
 const normLon=lon=>((lon+180)%360+360)%360-180;
 const round=n=>+n.toFixed(5);
 const key=(lat,lon)=>round(lat)+','+round(normLon(lon));
 function plan(bounds,limit=144){
   const south=Math.max(-85,Math.min(85,bounds.south)),north=Math.max(-85,Math.min(85,bounds.north));
   const west=bounds.west,east=bounds.east;
   if(![south,north,west,east].every(Number.isFinite)||north<south||east<west)return null;
   let step=BASE,ix0,ix1,iy0,iy1,cols,rows;
   // At least the surrounding cells are fetched as a buffer. Increasing the model sampling
   // stride keeps the grid size bounded without claiming extra CAMS detail.
   const strides=[1,2,3,4,5,6,8,10,12,16,20,24,32,48,64,96,128,256,512];
   for(const stride of strides){
     step=BASE*stride;
     ix0=Math.floor(west/step)-1;ix1=Math.ceil(east/step)+1;
     iy0=Math.max(Math.ceil(-90/step),Math.floor(south/step)-1);
     iy1=Math.min(Math.floor(90/step),Math.ceil(north/step)+1);
     cols=ix1-ix0+1;rows=iy1-iy0+1;
     if(cols*rows<=limit)break;
   }
   if(cols*rows>limit||cols<2||rows<2)return null;
   const points=[];
   for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){
     const lat=round(iy*step),lon=round(normLon(ix*step));
     points.push({lat,lon,key:key(lat,lon)});
   }
   return{step,ix0,iy0,cols,rows,points,signature:[round(step),ix0,iy0,cols,rows].join(':')};
 }
 function values(p,read){
   const vals=new Float32Array(p.points.length);vals.fill(NaN);
   for(let i=0;i<vals.length;i++){const v=read(p.points[i].key);if(Number.isFinite(v))vals[i]=v}
   return{...p,vals};
 }
 function sample(p,lat,lon){
   if(!p||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90)return NaN;
   const x=lon/p.step-p.ix0,y=lat/p.step-p.iy0;
   if(x<-.00001||y<-.00001||x>p.cols-1+.00001||y>p.rows-1+.00001)return NaN;
   const i=Math.min(p.cols-2,Math.max(0,Math.floor(x))),j=Math.min(p.rows-2,Math.max(0,Math.floor(y)));
   const fx=Math.max(0,Math.min(1,x-i)),fy=Math.max(0,Math.min(1,y-j)),k=j*p.cols+i;
   const a=p.vals[k],b=p.vals[k+1],c=p.vals[k+p.cols],d=p.vals[k+p.cols+1];
   // Never extend a dust value beyond available model data.
   if(![a,b,c,d].every(Number.isFinite))return NaN;
   return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;
 }
 root.AtlasAirGrid={plan,values,sample,normLon};
})(typeof window==='undefined'?globalThis:window);
