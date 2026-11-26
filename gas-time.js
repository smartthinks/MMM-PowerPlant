// DSMR timestamps are local meter time. Convert before applying the dashboard day.
function validZone(zone){try{return new Intl.DateTimeFormat('en',{timeZone:zone}).resolvedOptions().timeZone;}catch(_){return Intl.DateTimeFormat().resolvedOptions().timeZone;}}
function parts(at,zone){return Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(at).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));}
function wall(at,zone){const p=parts(at,zone);return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);}
function meterTime(stamp,now,zone){
 const s=String(stamp??'');if(!/^\d{12}[SW]?$/.test(s))return null;
 const target=Date.UTC(2000+Number(s.slice(0,2)),Number(s.slice(2,4))-1,Number(s.slice(4,6)),Number(s.slice(6,8)),Number(s.slice(8,10)),Number(s.slice(10,12)));
 const offsets=new Set([-36,0,36].map(h=>{const at=target+h*3600000;return wall(at,zone)-at;}));
 let candidates=[...offsets].map(offset=>target-offset).filter(at=>wall(at,zone)===target);
 // During the repeated autumn hour choose the latest matching reading not in the future.
 const past=candidates.filter(at=>at<=now+60000);if(past.length)candidates=past;
 return candidates.sort((a,b)=>Math.abs(now-a)-Math.abs(now-b))[0]??null;
}
function dayAt(at,zone){const p=parts(at,zone);return `${p.year}-${String(p.month).padStart(2,'0')}-${String(p.day).padStart(2,'0')}`;}
module.exports={validZone,meterTime,dayAt};
