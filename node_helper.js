const {GridDayTracker}=require('./grid-day');
const {GasTracker}=require('./gas');
const {readUnit}=require('./mitsubishi');
const {readUnits}=require('./climate-config');
const GoodweHelper=require('./goodwe-helper');
// Subclass the actual helper, preserving both prototype methods (older MM)
// and methods installed on each instance (current MM NodeHelper.create).
const helper={};
helper.start=function(){
 this.state={errors:{}};this.timers=[];this.gasTracker=new GasTracker(require('node:path').join(require('node:os').homedir(),'.config/magicmirror/powerplant-gas.json'));
 this.gridDayTracker=new GridDayTracker(require('node:path').join(require('node:os').homedir(),'.config/magicmirror/powerplant-grid-day.json'));
 this.solarStart.call(this);
};
helper.publish=function(){this.sendSocketNotification('PP_STATE',this.state);};
// NodeHelper's socket transport is installed by MagicMirror; intercept only solar output.
helper.captureStation=async function(){
 if(this.stationBusy)return null;this.stationBusy=true;
 try{
  const watts=await this.stationPower();
  if(typeof watts!=='number'||!Number.isFinite(watts)||watts<0)return null;
  this.state.pv={at:Date.now(),cloud:true,source:'semsStation',watts,partial:false,energy:this.state.pv?.energy||{}};
  delete this.state.errors.pv;this.publish();return watts;
 }catch(_){return null;}finally{this.stationBusy=false;}
};
helper.captureSolar=async function(){
 if(this.pvBusy)return;this.pvBusy=true;
 const stationWatts=await this.captureStation();
 const transport=this.sendSocketNotification;
 this.sendSocketNotification=(n,p)=>{
  if(n==='SOLAR_DATA'){
   const known=p.inverter.filter(i=>typeof i.powerWatts==='number'&&Number.isFinite(i.powerWatts)&&i.powerWatts>=0);
   if(stationWatts!==null){this.state.pv={...this.state.pv,energy:p.energy};delete this.state.errors.pv;return;}
   if(!known.length){this.state.errors.pv='NO_SOLAR_MEASUREMENTS';return;}
   this.state.pv={at:Date.now(),cloud:true,source:'sems',watts:known.reduce((s,i)=>s+i.powerWatts,0),partial:known.length!==p.inverter.length,knownInverters:known.length,totalInverters:p.inverter.length,energy:p.energy};
   delete this.state.errors.pv;
  }else if(n!=='LOAD_OPTIONS')transport.call(this,n,p);
 };
 try{await this.solar();}catch(_){if(stationWatts===null)this.state.errors.pv=true;}
 finally{this.sendSocketNotification=transport;this.pvBusy=false;this.publish();}
};
helper.readMeter=async function(key,ip){
 if(!ip)return;
 // Only an IPv4 address is accepted; no arbitrary URLs or redirects.
 if(!/^192\.168\.\d{1,3}\.\d{1,3}$|^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$|^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(ip)||ip.split('.').some(x=>Number(x)>255)){this.state.errors[key]=true;this.publish();return;}
 try{const r=await fetch(`http://${ip}/api/v1/data`,{signal:AbortSignal.timeout(4000),redirect:'error'});if(!r.ok)throw Error();const d=await r.json();
 const fields=key==='p1'?['active_power_w','total_gas_m3']:['active_liter_lpm','total_liter_m3'];
 if(!Number.isFinite(d[fields[0]]))throw Error();
 const gas=key==='p1'?this.gasTracker.update(d):null;
 const gridDay=key==='p1'?this.gridDayTracker.update(d):{};
 this.state[key]={at:Date.now(),...gridDay,...(gas?{...this.gasTracker.dailyResult,gasActive:gas.active,gasActiveUntil:gas.until,gas_timestamp:d.gas_timestamp??null}:{}),...Object.fromEntries(fields.map(k=>[k,Number.isFinite(d[k])?d[k]:null]))};delete this.state.errors[key];
 }catch(_){this.state.errors[key]=true;}this.publish();
};
helper.readClimate=async function(units){
 if(this.climateBusy)return;this.climateBusy=true;
 try{
  const oldUnits=new Map((this.state.climate?.units||[]).map(u=>[u.id,u]));
  const readings=await Promise.all(units.map(async unit=>{
   try{return await readUnit(unit);}
   catch(_){return {...(oldUnits.get(unit.id)||{id:unit.id,name:unit.name,power:null,mode:'unknown',setpoint:null,at:null}),error:'UNREACHABLE'};}
  }));
  this.state.climate={units:readings};this.publish();
 }finally{this.climateBusy=false;}
};
helper.socketNotificationReceived=function(n,c){
 if(n!=='PP_START')return;
 const signature=JSON.stringify(c);
 if(this.startConfigSignature===signature){this.publish();return;}
 this.startConfigSignature=signature;
 this.timers.forEach(clearInterval);this.timers=[];
 this.gasTracker=new GasTracker(require('node:path').join(require('node:os').homedir(),'.config/magicmirror/powerplant-gas.json'),{timezone:c.timezone});
 this.gridDayTracker=new GridDayTracker(require('node:path').join(require('node:os').homedir(),'.config/magicmirror/powerplant-grid-day.json'),{timezone:c.timezone});
 this.config={totalCapacity:Number(c.totalCapacity)||7500};
 const meters=()=>{this.readMeter('p1',c.p1Ip);this.readMeter('water',c.waterIp);};
 meters();this.timers.push(setInterval(meters,5000));
 if(c.solarSource!=='goodweModule'){this.captureSolar();this.timers.push(setInterval(()=>this.captureSolar(),180000));}
 else{this.captureStation();this.timers.push(setInterval(()=>this.captureStation(),180000));}
 if(c.heatpumpEnabled===true){
  let units;
  try{units=readUnits(c);delete this.state.errors.climate;}
  catch(_){this.state.errors.climate='MITSUBISHI_CONFIG_INVALID';this.state.climate={units:[]};this.publish();return;}
  if(!units.length)return;
  const interval=Math.max(20,Number(c.heatpumpPollSeconds)||30)*1000;
  this.readClimate(units);this.timers.push(setInterval(()=>this.readClimate(units),interval));
 }
};
helper.stop=function(){this.timers.forEach(clearInterval);this.startConfigSignature=null;};
module.exports=class PowerplantHelper extends GoodweHelper {
 constructor(...args){
  super(...args);
  this.solarStart=this.start;
  Object.assign(this,helper);
 }
};
