const {validZone,meterTime,dayAt}=require('./gas-time');
// Gas is an interval indication, never an instantaneous burner measurement.
class GasTracker {
 constructor(storage,options={}){this.timezone=validZone(options.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone);this.meterTimezone=this.timezone;this.previous=null;this.activeUntil=0;this.storage=storage;try{this.day=JSON.parse(require('node:fs').readFileSync(storage,'utf8'));}catch(_){this.day=null;}}
 daily(total,now,stamp){
  if(!Number.isFinite(total)||total<0)return {gasTodayM3:null,gasDayPartial:true};
  const measuredAt=meterTime(stamp,now,this.meterTimezone)??now;
  const day=dayAt(measuredAt,this.timezone);
  if(this.day&&this.day.timezone===this.timezone&&day<this.day.date)return {gasTodayM3:Math.max(0,this.day.last-this.day.start),gasDayPartial:this.day.partial};
  const old=this.day;
  if(!old||old.timezone!==this.timezone||!Number.isFinite(old.start)||!Number.isFinite(old.last)||total<old.last||old.date!==day){
   // On rollover use the last observed previous-day total only across a short gap.
   const complete=old&&old.timezone===this.timezone&&old.date!==day&&total>=old.last&&now-old.at<=10*60000;
   this.day={date:day,timezone:this.timezone,start:complete?old.last:total,last:total,at:now,partial:!complete};
  }else this.day={...old,last:total,at:now};
  if(this.storage)try{const fs=require('node:fs'),path=require('node:path');fs.mkdirSync(path.dirname(this.storage),{recursive:true});fs.writeFileSync(this.storage+'.tmp',JSON.stringify(this.day),{mode:0o600});fs.renameSync(this.storage+'.tmp',this.storage);}catch(_){}
  return {gasTodayM3:Math.max(0,total-this.day.start),gasDayPartial:this.day.partial,gasDay:day,gasTimezone:this.timezone};
 }
 update(sample,now=Date.now()){
  const external=sample.external?.find(x=>x.type==='gas_meter'&&x.unit==='m3');
  const total=Number.isFinite(sample.total_gas_m3)?sample.total_gas_m3:external?.value;
  const stamp=sample.gas_timestamp??external?.timestamp;
  if(!Number.isFinite(total)||total<0){this.dailyResult=this.daily(total,now,stamp);this.previous=null;this.activeUntil=0;return {active:false,until:0};}
  const token=stamp==null?null:String(stamp);
  const old=this.previous;
  const measuredAt=meterTime(stamp,now,this.meterTimezone);
  if(old&&token!==null&&old.token===token&&old.measuredAt===measuredAt)return {active:now<this.activeUntil,until:this.activeUntil};
  if(old&&token!==null&&old.token!==null&&token<old.token&&(measuredAt===null||measuredAt<=old.measuredAt))return {active:now<this.activeUntil,until:this.activeUntil};
  // Without gas timestamps, unchanged totals provide no new evidence of consumption.
  if(old&&token===null&&old.total===total)return {active:now<this.activeUntil,until:this.activeUntil};
  this.dailyResult=this.daily(total,now,stamp);
  if(old&&now-old.at<=65*60000&&total>old.total){
   const interval=Math.max(60000,now-old.at);
   this.activeUntil=now+Math.min(65*60000,Math.max(10*60000,interval*1.5));
  }else this.activeUntil=0;
  this.previous={total,token,at:now,measuredAt};
  return {active:now<this.activeUntil,until:this.activeUntil};
 }
}
module.exports={GasTracker};
