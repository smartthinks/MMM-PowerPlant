(function(root){
 function translator(dictionary,fallback={}){return (key,values={})=>String(dictionary[key]??fallback[key]??key).replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??'{'+name+'}'));}
 function locale(language){const tag=String(language||'en').replace('_','-');try{const valid=Intl.getCanonicalLocales(tag)[0];return valid==='en'?'en-GB':valid;}catch(_){return 'en-GB';}}
 const api={translator,locale};
 if(typeof window==='undefined'&&typeof module!=='undefined'&&module.exports)module.exports=api;else root.PowerplantI18n=api;
})(typeof window==='undefined'?globalThis:window);
