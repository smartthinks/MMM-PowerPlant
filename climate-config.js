'use strict';
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
function readUnits(config={},file=path.join(os.homedir(),'.config','magicmirror','mitsubishi.json')){
 // Keep an explicit existing config override working.
 if(Array.isArray(config.heatpumpUnits))return config.heatpumpUnits;
 if(!fs.existsSync(file))return [];
 let data;
 try{data=JSON.parse(fs.readFileSync(file,'utf8'));}catch(_){throw Error('MITSUBISHI_CONFIG_INVALID');}
 const units=Array.isArray(data)?data:data.units;
 if(!Array.isArray(units)||!units.length||units.some(u=>!u||typeof u.id!=='string'||typeof u.name!=='string'||typeof u.host!=='string'||typeof u.airconId!=='string')||new Set(units.map(u=>u.id)).size!==units.length)throw Error('MITSUBISHI_CONFIG_INVALID');
 return units;
}
module.exports={readUnits};
