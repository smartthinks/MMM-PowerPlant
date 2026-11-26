(function(root){
 function derive(units,now=Date.now()){
  const rooms=(Array.isArray(units)?units:[]).map(u=>{
   const fresh=typeof u.at==='number'&&Number.isFinite(u.at)&&now-u.at>=-5000&&now-u.at<=95000&&!u.error;
   const mode=['heating','cooling','fan','dry','auto'].includes(u.mode)?u.mode:'unknown';
   return {...u,mode,fresh,active:fresh&&u.power===true};
  });
  const active=rooms.filter(u=>u.active&&['heating','cooling'].includes(u.mode));
  const modes=[...new Set(active.map(u=>u.mode))];
  return {rooms,active,mode:modes.length===1?modes[0]:modes.length>1?'mixed':null};
 }
 if(typeof window==='undefined'&&typeof module!=='undefined'&&module.exports)module.exports={derive};else root.PowerplantClimate={derive};
})(typeof window==='undefined'?globalThis:window);
