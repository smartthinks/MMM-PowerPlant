(function(root){
 const stamp=value=>{
  if(value===null||value===undefined||value==='')return NaN;
  let n=Number(value);
  if(!Number.isFinite(n)&&typeof value==='string')n=Date.parse(value);
  return Number.isFinite(n)?(n<1e11?n*1000:n):NaN;
 };
 function read(notification,payload,now=Date.now()){
  let candidates=[],priority=0,provider='';
  if(notification==='CURRENTWEATHER_DATA'){
   const sys=payload?.data?.sys;
   candidates=[sys];priority=3;provider='OpenmapWeather';
  }else if(notification==='WEATHER_UPDATED'){
   if(payload?.currentWeather){candidates.push(payload.currentWeather);priority=2;}
   candidates.push(...(Array.isArray(payload?.forecastArray)?payload.forecastArray:[]));
   if(!priority)priority=1;
   provider=payload?.providerName||'';
  }else return null;
  const today=new Date(now).toDateString();
  const valid=candidates.map(v=>({sunrise:stamp(v?.sunrise),sunset:stamp(v?.sunset)})).filter(v=>Number.isFinite(v.sunrise)&&Number.isFinite(v.sunset)&&v.sunset>v.sunrise&&new Date(v.sunrise).toDateString()===today);
  return valid.length?{...valid[0],priority,provider}:null;
 }
 function choose(previous,incoming,now=Date.now()){
  if(!incoming)return previous;
  const currentDay=previous&&new Date(previous.sunrise).toDateString()===new Date(now).toDateString();
  return currentDay&&(previous.priority||0)>incoming.priority?previous:incoming;
 }
 const icons={'01d':'sunny.png','02d':'partlysunny.png','03d':'partlycloudy.png','04d':'cloudy.png','09d':'sleet.png','10d':'rain.png','11d':'tstorms.png','13d':'snow.png','50d':'fog.png','01n':'nt_clear.png','02n':'nt_cloudy.png','03n':'nt_mostlycloudy.png','04n':'cloudy.png','09n':'nt_sleet.png','10n':'nt_rain.png','11n':'nt_tstorms.png','13n':'nt_snow.png','50n':'nt-alt-cloudy-windy.png'};
 function appearance(notification,payload){
  if(notification==='CURRENTWEATHER_DATA'){
   const code=payload?.data?.weather?.[0]?.icon;
   return icons[code]?{icon:icons[code],priority:3}:null;
  }
  if(notification==='CURRENTWEATHER_TYPE'){
   const value=typeof payload==='string'?payload:payload?.type;
   const normalized=typeof value==='string'?value.replace(/\.png$/,'').replace(/^wi[-_]/,'').replace(/-/g,'_'):'';
   const icon=Object.values(icons).find(v=>v.slice(0,-4).replace(/-/g,'_')===normalized);
   // Some standard weather providers use Weather Icons names instead of PNG names.
   const standard={'day_sunny':'sunny.png','day_cloudy':'partlysunny.png','cloudy':'cloudy.png','rain':'rain.png','showers':'rain.png','snow':'snow.png','fog':'fog.png','thunderstorm':'tstorms.png','night_clear':'nt_clear.png','night_alt_cloudy':'nt_mostlycloudy.png','night_cloudy':'nt_cloudy.png','cloudy_windy':'cloudy.png','night_showers':'nt_sleet.png','night_rain':'nt_rain.png','night_thunderstorm':'nt_tstorms.png','night_snow':'nt_snow.png','night_alt_cloudy_windy':'nt-alt-cloudy-windy.png'};
   return icon||standard[normalized]?{icon:icon||standard[normalized],priority:2}:null;
  }
  if(notification==='WEATHER_UPDATED'){
   const current=payload?.currentWeather;
   const code=current?.weather?.[0]?.icon||current?.icon;
   return icons[code]?{icon:icons[code]}:null;
  }
  return null;
 }
 const api={read,choose,appearance};
 if(typeof window==='undefined'&&typeof module!=='undefined'&&module.exports)module.exports=api;else root.PowerplantWeather=api;
})(typeof window==='undefined'?globalThis:window);
