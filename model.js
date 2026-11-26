(function(root){
 const climateModel=typeof window==='undefined'?require('./climate'):root.PowerplantClimate;
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 const getLighting=typeof window==='undefined'?require('./daylight').lighting:root.powerplantLighting;
 function derive(s,options={},now=Date.now()){
  const fresh=(x,age)=>x&&finite(x.at)&&now-x.at>=-5000&&now-x.at<=age;
  // Keep the last known readings visible, explicitly mark stale data, never replace it with zero.
  const pvPartial=s.pv?.partial===true;
  const reportedPv=finite(s.pv?.watts)&&s.pv.watts>=0?s.pv.watts:null;
  // A subtotal is never the installation total, even when estimation is enabled.
  const pv=pvPartial?null:reportedPv;
  const pvAvailable=!!fresh(s.pv,360000)&&reportedPv!==null;
  const grid=finite(s.p1?.active_power_w)?s.p1.active_power_w:null;
  const pvFresh=pvAvailable&&pv!==null,gridFresh=!!fresh(s.p1,20000)&&grid!==null&&!s.errors?.p1;
  const cloud=s.pv?.cloud===true;
  const aligned=finite(s.pv?.at)&&finite(s.p1?.at)&&Math.abs(s.pv.at-s.p1.at)<=15000;
  const canEstimate=cloud&&options.allowEstimatedHomePower===true;
  const batteryWatts=finite(s.battery?.watts)&&fresh(s.battery,90000)?s.battery.watts:0;
  const actualSky=getLighting?.(null,{...options,daylightMode:'auto',daylightSource:'position'},now);
  const pvStatusVisible=pvAvailable&&reportedPv>0;
  const nightEstimate=options.estimateNightHome!==false&&!(pvPartial&&pvAvailable&&reportedPv>0)&&actualSky?.elevation<0&&(!pvFresh||pv===0)&&gridFresh&&grid-batteryWatts>=0;
  // Explicitly enabled estimates may use a known PV subtotal; never call it complete.
  const partialHomeEstimate=pvPartial&&pvAvailable&&options.allowEstimatedHomePower===true;
  const homePv=partialHomeEstimate?reportedPv:pv;
  const calculatedHome=nightEstimate?grid-batteryWatts:(pvFresh||partialHomeEstimate)&&gridFresh&&(canEstimate||partialHomeEstimate||(!cloud&&aligned))&&homePv+grid-batteryWatts>=0?homePv+grid-batteryWatts:null;
  // Never display an old consumption estimate alongside a different current P1 balance.
  const home=calculatedHome;
  const homeLastKnown=false;
  const charger=fresh(s.charger,90000)&&s.charger.charging===true&&finite(s.charger.watts)&&s.charger.watts>0?s.charger.watts:null;
  const legacyHeatpump=fresh(s.heatpump,90000)&&['heating','cooling'].includes(s.heatpump.mode)?{mode:s.heatpump.mode,watts:finite(s.heatpump.watts)&&s.heatpump.watts>=0?s.heatpump.watts:null}:null;
  const climate=climateModel?climateModel.derive(s.climate?.units,now):{rooms:[],active:[],mode:null};
  const heatpump=s.climate?(climate.mode?{mode:climate.mode,modes:[...new Set(climate.active.map(u=>u.mode))],watts:null,fromUnits:true}:null):legacyHeatpump;
  return {climate,heatpump,charger,pvStatusVisible,pv,grid,pvFresh,gridFresh,cloud,home,homeFresh:calculatedHome!==null,homeLastKnown,homeEstimateAt:null,pvPartial,pvAvailable,reportedPv,homeNightEstimated:nightEstimate,homeEstimated:(cloud||nightEstimate||partialHomeEstimate)&&home!==null,
   today:s.pv?.energy?.today??null,water:fresh(s.water,20000)?s.water.active_liter_lpm:null,
   gas:s.p1?.total_gas_m3??null,waterTotal:s.water?.total_liter_m3??null};
 }
 if(typeof window==='undefined'&&typeof module!=='undefined'&&module.exports)module.exports={derive};else root.PowerplantModel={derive};
})(typeof window==='undefined'?globalThis:window);
