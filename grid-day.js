const fs=require('node:fs'),path=require('node:path');
const {validZone,dayAt}=require('./gas-time');
class GridDayTracker{
 constructor(storage,options={}){this.storage=storage;this.timezone=validZone(options.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone);this.savedAt=0;try{this.day=JSON.parse(fs.readFileSync(storage,'utf8'));}catch(_){this.day=null;}}
 update(sample,now=Date.now()){
  const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
  const incoming=sample.total_power_import_kwh,outgoing=sample.total_power_export_kwh;
  if(!valid(incoming)||!valid(outgoing))return {};
  const date=dayAt(now,this.timezone),old=this.day;
  if(old&&now<old.at)return this.result();
  const reusable=old&&old.timezone===this.timezone&&valid(old.importStart)&&valid(old.exportStart)&&valid(old.importLast)&&valid(old.exportLast)&&incoming>=old.importLast&&outgoing>=old.exportLast;
  const rollover=reusable&&old.date!==date;
  const boundary=rollover&&now-old.at<=90000;
  const reset=!reusable||rollover;
  this.day=reset?{date,timezone:this.timezone,importStart:boundary?old.importLast:incoming,exportStart:boundary?old.exportLast:outgoing,partial:!boundary,importLast:incoming,exportLast:outgoing,at:now}:{...old,importLast:incoming,exportLast:outgoing,at:now};
  // Persist baselines immediately, checkpoint running totals once a minute.
  if(this.storage&&(reset||now-this.savedAt>=60000))try{fs.mkdirSync(path.dirname(this.storage),{recursive:true});fs.writeFileSync(this.storage+'.tmp',JSON.stringify(this.day),{mode:0o600});fs.renameSync(this.storage+'.tmp',this.storage);this.savedAt=now;}catch(_){}
  return this.result();
 }
 result(){const d=this.day;return d?{gridDay:d.date,gridTimezone:d.timezone,gridDayPartial:d.partial,gridImportTodayKwh:Math.max(0,d.importLast-d.importStart),gridExportTodayKwh:Math.max(0,d.exportLast-d.exportStart)}:{};}
}
module.exports={GridDayTracker};
