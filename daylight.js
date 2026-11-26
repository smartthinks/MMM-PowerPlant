(function(root){
 const rad=Math.PI/180;
 // NOAA fractional-year approximation: solar elevation from UTC clock and coordinates.
 function solar(date,lat,lon){
  const year=date.getUTCFullYear(),d=(date-Date.UTC(year,0,1))/86400000+1;
  const days=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;
  const g=2*Math.PI/days*(d-1.5);
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const mins=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const h=(((mins+eq+4*lon)%1440+1440)%1440)/4-180;
  const elevation=Math.asin(Math.sin(lat*rad)*Math.sin(dec)+Math.cos(lat*rad)*Math.cos(dec)*Math.cos(h*rad))/rad;
  return {elevation,morning:h<0};
 }
 root.powerplantLighting=function(weather,config={},at=Date.now()){
  const date=new Date(at);
  const mode=config.daylightMode||'auto';
  if(mode!=='auto')return {phase:mode,source:'Manual selection',sourceKey:'LIGHT_MANUAL'};
  const now=date.getTime(),rise=weather?.sunrise,set=weather?.sunset;
  if(config.daylightSource==='weather'&&Number.isFinite(rise)&&Number.isFinite(set)&&set>rise&&now>rise-12*3600000&&now<set+12*3600000){
   const phase=now>=rise&&now<set?'day':now>=set&&now<set+3600000?'evening':now>=rise-3600000&&now<rise?'morning':'night';return {phase,source:'Weather · sun times',sourceKey:'LIGHT_WEATHER',provider:weather.provider};
  }
  const lat=Number(config.latitude),lon=Number(config.longitude);
  if(config.daylightSource!=='clock'&&Number.isFinite(lat)&&Math.abs(lat)<=90&&Number.isFinite(lon)&&Math.abs(lon)<=180){
   const s=solar(date,lat,lon);return {phase:s.elevation>0?'day':s.elevation< -6?'night':s.morning?'morning':'evening',source:'GPS position + clock',sourceKey:config.daylightSource==='weather'?'LIGHT_POSITION_FALLBACK':'LIGHT_POSITION',elevation:s.elevation};
  }
  const h=date.getHours();return {phase:h<6||h>=22?'night':h<9?'morning':h<18?'day':'evening',source:'Local clock',sourceKey:'LIGHT_CLOCK'};
 };
 root.powerplantDaylight=(weather,override)=>root.powerplantLighting(weather,{daylightMode:override}).phase;
 if(typeof window==='undefined'&&typeof module!=='undefined'&&module.exports)module.exports={solar,lighting:root.powerplantLighting};
})(typeof window==='undefined'?globalThis:window);
