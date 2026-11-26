'use strict';
const MODES={0:'auto',4:'dry',8:'cooling',12:'fan',16:'heating'};
function decodeStatus(encoded){
 if(typeof encoded!=='string'||!encoded.length||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('INVALID_STATUS');
 const bytes=Buffer.from(encoded,'base64');
 if(bytes.length<24)throw Error('SHORT_STATUS');
 const offset=bytes[18]*4+21;
 if(offset+4>=bytes.length)throw Error('SHORT_STATUS');
 const flags=bytes[offset+2],powerBits=flags&3;
 const power=powerBits===1?true:[0,2].includes(powerBits)?false:null;
 const setpoint=bytes[offset+4]/2;
 return {power,mode:MODES[flags&60]||'unknown',setpoint:setpoint>=5&&setpoint<=40?setpoint:null};
}
function privateIp(value){return typeof value==='string'&&/^(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(value)&&value.split('.').every(n=>Number(n)<=255);}
function requestJson(url,options){
 const http=require('node:http');
 return new Promise((resolve,reject)=>{
  const target=new URL(url),body=options.body;
  const req=http.request({hostname:target.hostname,port:target.port,path:target.pathname,method:'POST',agent:false,
   headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body),'Connection':'close'}},res=>{
   let data='';res.setEncoding('utf8');res.on('data',chunk=>{data+=chunk;if(data.length>65536)req.destroy(Error('RESPONSE_TOO_LARGE'));});
   res.on('end',()=>resolve({ok:res.statusCode>=200&&res.statusCode<300,json:async()=>JSON.parse(data)}));res.on('error',reject);
  });
  req.setTimeout(6000,()=>req.destroy(Error('TIMEOUT')));req.on('error',reject);req.end(body);
 });
}
async function readUnit(unit,fetcher=requestJson){
 if(!privateIp(unit.host)||!/^[0-9a-f]{12}$/i.test(unit.airconId))throw Error('INVALID_UNIT');
 const command='getAirconStat';
 const response=await fetcher(`http://${unit.host}:51443/beaver/command/${command}`,{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),headers:{'Content-Type':'application/json'},
  body:JSON.stringify({apiVer:'1.0',command,deviceId:'powerplant-status',operatorId:'powerplant-status',timestamp:Math.floor(Date.now()/1000),contents:{airconId:unit.airconId}})
 });
 if(!response.ok)throw Error('HTTP_ERROR');
 const result=await response.json();
 if(result.result!==0)throw Error('UNIT_ERROR');
 return {id:unit.id,name:unit.name,...decodeStatus(result.contents?.airconStat),at:Date.now(),error:null};
}
module.exports={decodeStatus,readUnit};
