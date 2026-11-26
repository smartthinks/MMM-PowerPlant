(function(root){
 // Centres of lit bulbs on the 1086 × 1448 tree sprite, in twinkle order.
 const treeBulbs = [[541,141],[785,688],[373,831],[686,983],[409,339],[845,1286],
  [506,605],[198,889],[653,345],[528,1167],[759,547],[391,1315]];
 // Recurring calendar dates in the configured timezone. End is exclusive.
 function calendarKey(value) {
  const match = /^(\d{1,2})-(\d{1,2})$/.exec(String(value));
  if (!match) return null;
  const day = Number(match[1]), month = Number(match[2]);
  const days = [31,29,31,30,31,30,31,31,30,31,30,31];
  return day >= 1 && day <= days[month - 1] ? month * 100 + day : null;
 }
 function christmasVisible(config, now = new Date()) {
  if (!config.showChristmas) return false;
  const start = calendarKey(config.christmasStart);
  const end = calendarKey(config.christmasEnd);
  if (start === null || end === null || start === end) return false;
  const parts = new Intl.DateTimeFormat('en-GB', {
   timeZone: config.timezone || undefined, month: 'numeric', day: 'numeric'
  }).formatToParts(now);
  const part = type => Number(parts.find(entry => entry.type === type).value);
  const today = part('month') * 100 + part('day');
  return start < end ? today >= start && today < end : today >= start || today < end;
 }
 root.renderPowerplant=function(host,state,config){
  const locale=root.PowerplantI18n.locale(config.language);
  const t=config.translate||root.PowerplantI18n.translator(config.messages||root.powerplantMessages||{});
  const fmt=(v,d=1)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString(locale,{maximumFractionDigits:d}):'—';
  const time=at=>new Date(at).toLocaleTimeString(locale,{hour12:config.timeFormat===12,...(config.timezone?{timeZone:config.timezone}:{})});
  const roomName=room=>{const names={woonkamer:['Woonkamer','Living room','ROOM_LIVING'],'slaapkamer-voor':['Slaapkamer voor','Front bedroom','ROOM_FRONT'],'slaapkamer-achter':['Slaapkamer achter','Rear bedroom','ROOM_REAR']};const entry=names[room.id];return entry&&(!room.name||entry.slice(0,2).includes(room.name))?t(entry[2]):room.name;};
  const m=root.PowerplantModel.derive(state,config);
  const lighting=root.powerplantLighting(state.weather,config);
  const roomLayout={woonkamer:{left:66,top:57,width:7.5,x:697,y:405},'slaapkamer-voor':{left:69.5,top:37,width:7.5,x:732,y:274},'slaapkamer-achter':{left:38,top:29.8,width:7,x:405,y:221}};
  const enabled=(key,alias)=>typeof config[alias]==='boolean'?config[alias]:config[key]!==false;
  const showPwall=enabled('showPwall','Showpwall'),showHeatpump=enabled('showHeatpump','Showheatpump'),showCharger=enabled('showCharger','Showcharger');
  const phase=lighting.phase==='day'?'day':lighting.phase==='night'?'night':'dusk';
  const batteryLayout={day:{x:322.5,y:409,h:95},night:{x:332.5,y:413,h:95},dusk:{x:329.5,y:403,h:97}}[(phase==='day'?config.dayImage:phase==='night'?config.nightImage:config.image)?.includes('-dormer')?'dusk':phase];
  host.replaceChildren();host.className='powerplant pp-'+lighting.phase;host.style.width=`${Math.max(360,Math.min(1200,Number(config.width)||760))}px`;
  const el=(tag,cls,text,parent=host)=>{const e=document.createElement(tag);e.className=cls;if(text!==undefined)e.textContent=text;parent.append(e);return e;};
  const top=el('header','pp-header');el('div','pp-title',t('TITLE'),top);el('span','pp-badge',t('LIVE_BADGE'),top);
  const scene=el('div','pp-scene');
  scene.style.cssText='--pp-status-width:'+Math.min(112,Math.max(360,Math.min(1200,Number(config.width)||760))*.15)+'px';
  if(config.transparentBackground!==false)host.className+=' pp-transparent';
  const appearance=config.weatherAppearance;
  if(config.showWeatherBackground!==false&&appearance?.icon&&Date.now()-appearance.at<3*60*60*1000&&config.weatherIconBase){
   const weatherIcon=el('img','pp-weather-symbol',undefined,scene);weatherIcon.src=config.weatherIconBase+appearance.icon;weatherIcon.alt='';weatherIcon.setAttribute('aria-hidden','true');
  }
  const original=phase==='day'&&config.dayImage?config.dayImage:phase==='night'&&config.nightImage?config.nightImage:config.image;
  const clean=phase==='day'?config.cleanDayImage:phase==='night'?config.cleanNightImage:config.cleanImage;
  const allVisible=showPwall&&showHeatpump&&showCharger;
  const img=el('img','pp-house',undefined,scene);img.src=allVisible?original:clean||original;img.alt=t('HOUSE_ALT');
  if(!allVisible&&clean){
   for(const [show,kind] of [[showPwall,'pwall'],[showHeatpump,'heatpump'],[showCharger,'charger']]){
    if(!show)continue;
    const layer=el('img','pp-device-layer pp-device-'+kind,undefined,scene);layer.src=original;layer.alt='';layer.setAttribute('aria-hidden','true');
   }
  }
  const snowImage = config.snowCover?.image(showHeatpump);
  if (snowImage) {
   const snow = el('img','pp-snow-cover',undefined,scene);
   snow.src=snowImage; snow.alt=''; snow.setAttribute('aria-hidden','true');
  }
  el('div','pp-daylight-glow',undefined,scene);
  const showChristmasDecorations = config.christmasImage && christmasVisible(config);
  if (showChristmasDecorations) {
   for (const room of ['dormer','gable','living','side']) {
    el('div','pp-christmas-window pp-christmas-'+room,undefined,scene).setAttribute('aria-hidden','true');
   }
   // The sleigh and neon sign share the original overlay.
   const ornaments = [
    {name:'sleigh', clip:'inset(0 0 70% 0)', left:'-4.291667%', top:'calc(-0.725% - 6px)', transform:'scale(1.10)', origin:'42.333333% 23.875%'},
    {name:'neon', clip:'inset(30% 0 0 60%)', left:'-2.6%', transform:'scale(0.8067041375)', origin:'74.5% 45.375%'}
   ];
   for (const ornament of ornaments) {
    const image = el('img','pp-christmas-decorations pp-christmas-'+ornament.name,undefined,scene);
    image.alt = ornament.name === 'sleigh' ? t('CHRISTMAS_DECORATIONS') : '';
    image.style.clipPath = ornament.clip;
    image.style.left = ornament.left || '0';
    image.style.top = ornament.top || '0';
    image.style.transformOrigin = ornament.origin;
    image.style.transform = ornament.transform;
    image.src = config.christmasImage;
   }
   const tree = el('div','pp-christmas-tree',undefined,scene);
   tree.setAttribute('aria-hidden','true');
   const branches = el('img','pp-tree-branches',undefined,tree);
   branches.src = config.christmasTreeImage;
   branches.alt = '';
   // Absolute time keeps the sequence continuous when MagicMirror rebuilds the DOM.
   const now = Date.now();
   const cycle = treeBulbs.length * 1000;
   treeBulbs.forEach(([x,y], index) => {
    const bulb = el('span','pp-tree-twinkle',undefined,tree);
    bulb.style.left = (100*x/1086)+'%';
    bulb.style.top = (100*y/1448)+'%';
    bulb.style.animationDuration = cycle+'ms';
    bulb.style.animationDelay = -((now + cycle - index*1000) % cycle)+'ms';
   });
  }
  if(showHeatpump&&config.showIndoorUnits!==false&&config.indoorUnitImage){
   const rooms=[['woonkamer','Woonkamer'],['slaapkamer-voor','Slaapkamer voor'],['slaapkamer-achter','Slaapkamer achter']].map(([id,name])=>m.climate.rooms.find(room=>room.id===id)||{id,name,active:false,fresh:false,mode:'unknown'});
   for(const room of rooms){
    const layout=roomLayout[room.id];if(!layout)continue;
    const container=el('div','pp-indoor pp-indoor-'+room.id+(room.active?' active '+room.mode:''),undefined,scene);
    container.style.left=layout.left+'%';container.style.top=layout.top+'%';container.style.width=layout.width+'%';
    const photo=el('img','pp-indoor-photo',undefined,container);photo.src=config.indoorUnitImage;photo.alt=t('INDOOR_ALT',{room:roomName(room)});
    const words={heating:t('HEATING'),cooling:t('COOLING'),fan:t('FAN'),dry:t('DRY'),auto:t('AUTO'),unknown:t('UNKNOWN')};
    const description=!room.fresh?t('NO_CURRENT_STATUS'):!room.active?t('OFF'):words[room.mode];
    container.title=roomName(room)+' · '+description+(typeof room.setpoint==='number'?' · '+t('SETPOINT',{value:fmt(room.setpoint)}):'');
    if(room.active && config.showHeatpumpStatus!==false){
     const status = words[room.mode]+(typeof room.setpoint==='number'?' · '+fmt(room.setpoint)+'°':'');
     el('span','pp-room-label',status,container);
    }
   }
  }
  // Reuse the real window mullion above the indoor unit to keep it behind the glass.
  if(showHeatpump&&config.showIndoorUnits!==false){
   const frame=el('img','pp-house pp-window-mullion',undefined,scene);frame.src=original;frame.alt='';frame.setAttribute('aria-hidden','true');
   if((original||'').includes('-dormer')){const rearFrame=el('img','pp-house pp-window-mullion pp-window-mullion-rear',undefined,scene);rearFrame.src=original;rearFrame.alt='';rearFrame.setAttribute('aria-hidden','true');}
  }
  const flow=el('div','pp-flow',undefined,scene);
  const svgNS='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 1000 667');svg.setAttribute('class','pp-streams');svg.setAttribute('aria-label',t('FLOW_ALT'));flow.append(svg);

  if(config.showChimney!==false){
   const chimney=document.createElementNS(svgNS,'g');chimney.setAttribute('class','pp-chimney');chimney.setAttribute('aria-label',t('CHIMNEY'));
   const shape=(tag,attrs,parent=chimney)=>{const e=document.createElementNS(svgNS,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e;};
   // Rendered stucco chimney matches the house materials and lighting.
   shape('image',{href:config.chimneyImage,x:509,y:86,width:52,height:60,preserveAspectRatio:'none'});
   const smoking=state.p1&&!state.errors?.p1&&Date.now()-state.p1.at<30000&&state.p1.gasActive===true&&Date.now()<state.p1.gasActiveUntil;
   if(smoking){const smoke=shape('g',{class:'pp-smoke','aria-label':t('GAS_RECENT')});for(let i=0;i<5;i++)shape('ellipse',{cx:535,cy:90,rx:3+i*.7,ry:2+i*.5,style:'animation-delay:'+(-i*1.1)+'s'},smoke);}
   svg.append(chimney);
   // Put the original front roof trim over the flashing so the flue sits behind it.
   const roofClip=document.createElementNS(svgNS,'clipPath');roofClip.setAttribute('id','pp-chimney-roof-edge');
   const roofEdge=document.createElementNS(svgNS,'path');roofEdge.setAttribute('d','M 510 144 L 560 138 L 560 153 L 510 159 Z');roofClip.append(roofEdge);svg.append(roofClip);
   const roofMask=document.createElementNS(svgNS,'image');roofMask.setAttribute('href',img.src);roofMask.setAttribute('width','1000');roofMask.setAttribute('height','667');roofMask.setAttribute('preserveAspectRatio','none');roofMask.setAttribute('clip-path','url(#pp-chimney-roof-edge)');roofMask.setAttribute('aria-hidden','true');svg.append(roofMask);
  }
  const soc=0; // No battery telemetry connection is configured yet.
  if(showPwall&&typeof soc==='number'&&Number.isFinite(soc)&&soc>=0&&soc<=100){
   const gauge=document.createElementNS(svgNS,'g');gauge.setAttribute('class','pp-battery-gauge');gauge.setAttribute('role','meter');gauge.setAttribute('aria-label',t('BATTERY_PLACEHOLDER'));gauge.setAttribute('data-placeholder','true');gauge.setAttribute('aria-valuemin','0');gauge.setAttribute('aria-valuemax','100');gauge.setAttribute('aria-valuenow',String(soc));
   const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
   const rgb=soc<=50?mix([239,68,68],[245,158,11],soc/50):mix([245,158,11],[34,197,94],(soc-50)/50);
   const color='rgb('+rgb.join(',')+')';
   const rect=(attrs)=>{const e=document.createElementNS(svgNS,'rect');for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));gauge.append(e);};
   rect({x:batteryLayout.x-5,y:batteryLayout.y,width:10,height:batteryLayout.h,rx:3,fill:'#111823',stroke:'#718093','stroke-width':1});
   const active=Math.max(1,Math.ceil(soc/10));
   for(let i=0;i<10;i++)rect({x:batteryLayout.x-3,y:batteryLayout.y+2+(9-i)*(batteryLayout.h-4)/10,width:6,height:(batteryLayout.h-4)/10-2,rx:1.2,fill:i<active?color:'#303b4a',class:i<active?'pp-battery-lit':'',style:'color:'+color});
   const label=document.createElementNS(svgNS,'text');label.setAttribute('x',String(batteryLayout.x));label.setAttribute('y',String(batteryLayout.y+batteryLayout.h+14));label.setAttribute('text-anchor','middle');label.setAttribute('class','pp-battery-percent');label.textContent=Math.round(soc)+'%';gauge.append(label);svg.append(gauge);
  }
  const line=(path,kind,watts)=>{const e=document.createElementNS(svgNS,'path');e.setAttribute('d',path);e.setAttribute('class','pp-stream '+kind+(watts>0?' flowing':' idle'));svg.append(e);return e;};
  const importing=m.gridFresh&&m.grid>0;
  // P1 proves export independently of SEMS completeness. All AC branches share this decision.
  const pvEnough=m.gridFresh&&(m.grid<0||(m.grid===0&&m.pvAvailable&&m.reportedPv>0));
  const supply=importing?'supply-grid':pvEnough?'supply-pv':'distribution';
  const heatpumpActive=m.heatpump?.fromUnits?(m.climate.active.length>0):((m.heatpump?.watts??0)>0);
  const batteryActive=false;
  if(showCharger||showHeatpump||showPwall)line(`M 530 545 L ${showCharger||showHeatpump?265:batteryLayout.x} 545`,'distribution '+supply,(showCharger&&m.charger>0)||(showHeatpump&&heatpumpActive)||(showPwall&&batteryActive)?1:null);
  if(showCharger)line('M 265 545 L 143 545 Q 128 545 128 530 L 128 390 Q 128 380 138 380 L 155 380','charger '+supply,m.charger);
  if(showHeatpump&&m.heatpump){
   const modes=m.heatpump.modes||[m.heatpump.mode];
   for(const [index,mode] of modes.entries()){
    if(!['heating','cooling'].includes(mode))continue;
    const air=document.createElementNS(svgNS,'g');air.setAttribute('class','pp-air '+mode);air.setAttribute('aria-label',mode==='heating'?t('HEATING_WAVES'):t('COOLING_WAVES'));
    for(let i=0;i<3;i++){const p=document.createElementNS(svgNS,'path');p.setAttribute('d',`M ${253+i*9} ${260+i*7+index*12} C ${220+i*8} ${275+i*7+index*12} ${215+i*5} ${300+i*8+index*12} ${175+i*6} ${310+i*10+index*12}`);p.setAttribute('style',`animation-delay:${i*-.3}s`);air.append(p);}svg.append(air);
   }
  }
  if(showHeatpump&&config.showIndoorUnits!==false){
   for(const room of m.climate.active){
    const layout=roomLayout[room.id];if(!layout)continue;
    const air=document.createElementNS(svgNS,'g');air.setAttribute('class','pp-room-air '+room.mode);air.setAttribute('aria-label',roomName(room)+' · '+t(room.mode==='heating'?'HEATING':'COOLING'));
    for(let i=0;i<3;i++){const p=document.createElementNS(svgNS,'path');const x=layout.x+(i-1)*9,y=layout.y;p.setAttribute('d',`M ${x} ${y} C ${x-6} ${y+8} ${x+6} ${y+14} ${x} ${y+24}`);p.setAttribute('style',`animation-delay:${i*-.25}s`);air.append(p);}svg.append(air);
   }
  }
  if(showHeatpump)line('M 265 545 L 265 335 Q 265 325 267 325 L 267 300','heatpump-electric '+supply,m.heatpump?.fromUnits?(m.climate.active.length?1:null):m.heatpump?.watts??null);
  if(showPwall){
   const x=batteryLayout.x,end=batteryLayout.y+batteryLayout.h;
   const watts=0;
   line(watts<0?`M ${x} ${end} L ${x} 545`:`M ${x} 545 L ${x} ${end}`,'battery-electric '+(watts<0?'supply-pv':supply),Math.abs(watts));
  }
  const solarHome=m.homeLastKnown||m.home===null||m.pv===null?null:Math.min(m.home,m.pv);
  // Panelen naar bovenzijde omvormer; woning en net delen de AC-aansluiting onderaan.
  line((original||'').includes('-dormer')?'M 610 285 L 610 330 Q 610 350 590 350 L 550 350 Q 530 350 530 370 L 530 392':'M 450 245 L 450 330 Q 450 350 470 350 L 510 350 Q 530 350 530 370 L 530 392','solar',m.pvAvailable?m.reportedPv:null);
  line('M 530 455 L 530 545','supply-pv',m.pvAvailable?m.reportedPv:null);
  const homePathTo=(x,y)=>{const wall=Math.min(855,x-15),radius=15;return `M 530 545 L ${wall-15} 545 Q ${wall} 545 ${wall} 530 L ${wall} ${y+radius} Q ${wall} ${y} ${wall+radius} ${y} L ${x} ${y}`;};
  const sceneWidth=Math.max(360,Math.min(1200,Number(config.width)||760));
  const homeEdge=880;
  const homeStream=line(homePathTo(config.showHomeStatus===false?850:homeEdge,420),supply,importing?m.grid:pvEnough?1:null);
  // Netstroom gaat tot de gezamenlijke aansluiting; de woninglijn toont netto kostenstatus.
  const gridImportPath='M 530 594 L 530 545';
  const gridStream=line(m.grid<0?'M 530 545 L 530 594':gridImportPath,m.grid<0?'supply-pv':'supply-grid',m.gridFresh?Math.abs(m.grid):null);
  const junction=(x,y)=>{const dot=document.createElementNS(svgNS,'circle');dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));dot.setAttribute('r','3');dot.setAttribute('fill','#e1def5');dot.setAttribute('class','pp-junction');dot.setAttribute('aria-label',t('JUNCTION'));svg.append(dot);};
  junction(530,545);
  if(showCharger&&showHeatpump)junction(265,545);
  if(showPwall&&(showCharger||showHeatpump))junction(batteryLayout.x,545);
  const card=(name,val,unit,cls,parent=flow)=>{const c=el('div','pp-card '+cls,undefined,parent);el('span','pp-label',name,c);el('strong','',fmt(val,unit==='W'?0:unit==='kW'?2:1)+' '+unit,c);return c;};
  const powerCard=(name,watts,cls,parent=flow)=>{const kw=watts===null||Math.abs(watts)>1500;return card(name,watts===null?null:kw?watts/1000:watts,kw?'kW':'W',cls,parent);};
  const sampleTime=v=>v?.at?time(v.at):t('NO_SAMPLE');
  if(config.showSolarStatus!==false&&m.pvStatusVisible){
  const pvCard=powerCard(t('SOLAR')+(config.showStatusDetails===true?(m.pvPartial?t('PARTIAL_SUFFIX'):m.cloud?t('SEMS_SUFFIX'):''):''),m.pvPartial?m.reportedPv:m.pv,'pp-solar'+(m.pvAvailable?'':' pp-stale'));
  if(m.pvPartial)pvCard.setAttribute('title',t('PARTIAL_SEMS'));
  if(config.showStatusDetails===true)el('small','pp-source',(m.pvPartial?t('INVERTERS_KNOWN',{known:state.pv.knownInverters,total:state.pv.totalInverters}):'')+t(m.pvFresh?'RECEIVED':'STALE_SOURCE',{time:sampleTime(state.pv)}),pvCard);
  }
  let homeCard;
  if(config.showHomeStatus!==false){
  homeCard=powerCard(t('HOME'),m.home,'pp-home');
  if(m.pvPartial&&m.home!==null)homeCard.setAttribute('title',t('PARTIAL_SEMS'));
  if(config.showStatusDetails===true){
   if(m.homeNightEstimated)el('small','pp-source',t('NIGHT_ESTIMATE'),homeCard);
   else if(m.homeLastKnown)el('small','pp-source',t('LAST_ESTIMATE',{time:time(m.homeEstimateAt)}),homeCard);
   else if(m.cloud)el('small','pp-source',m.pvPartial?t('PARTIAL_SEMS'):m.homeEstimated?t('SEMS_ESTIMATE'):t('SEMS_DELAYED'),homeCard);
  }

  }
  if(homeCard&&typeof root.requestAnimationFrame==='function')root.requestAnimationFrame(()=>{
   if(!host.isConnected)return;
   const sceneRect=scene.getBoundingClientRect(),cardRect=homeCard.getBoundingClientRect();
   if(sceneRect.width<=0||sceneRect.height<=0)return;
   const x=(cardRect.left-sceneRect.left)/sceneRect.width*1000;
   const y=(cardRect.top+cardRect.height/2-sceneRect.top)/sceneRect.height*667;
   // Leave half a stroke outside the card so rounded flow dots never enter its background.
   const endpoint=x-2.5/sceneRect.width*1000;
   homeStream.setAttribute('d',homePathTo(endpoint,y));
  });
  const dailyEnabled=config.showGridImportToday!==false||config.showGridExportToday!==false;
  const gridRow=dailyEnabled?el('div','pp-grid-daily-row',undefined,flow):flow;
  if(dailyEnabled)gridRow.style.cssText='--pp-grid-card-width:'+Math.min(112,sceneWidth*.15)+'px';
  let gridCard;
  if(config.showGridStatus!==false){
   gridCard=powerCard(m.grid===null?t('GRID'):m.grid<0?t('EXPORT'):t('IMPORT'),m.grid===null?null:Math.abs(m.grid),'pp-grid'+(m.gridFresh?'':' pp-stale'),gridRow);
   if(config.showStatusDetails===true)el('small','pp-source',t('P1_SOURCE',{time:sampleTime(state.p1)}),gridCard);
  }
  const gridDate=new Intl.DateTimeFormat('en-CA',{timeZone:config.timezone||state.p1?.gridTimezone||Intl.DateTimeFormat().resolvedOptions().timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
  for(const [option,key,label,cls]of [['showGridImportToday','gridImportTodayKwh','GRID_IMPORT_TODAY','pp-grid-import-today'],['showGridExportToday','gridExportTodayKwh','GRID_EXPORT_TODAY','pp-grid-export-today']]){
   if(config[option]===false)continue;
   const value=state.p1?.gridDay===gridDate?state.p1[key]:null;
   if(key==='gridExportTodayKwh'&&(!Number.isFinite(value)||value<=0))continue;
   const dailyCard=card(t(label),value,'kWh',cls,gridRow);
   const known=Number.isFinite(value),useKwh=!known||value>1.5;
   dailyCard.children[1].textContent=known?(useKwh?value.toLocaleString(locale,{maximumFractionDigits:2})+' kWh':Math.round(value*1000).toLocaleString(locale)+' Wh'):'— kWh';
   dailyCard.title=t(state.p1?.gridDayPartial?'GRID_DAY_PARTIAL':'GRID_DAY_DESCRIPTION');
  }
  if(config.showChimney!==false&&config.showGasStatus!==false){
   const today=new Intl.DateTimeFormat('en-CA',{timeZone:config.timezone||state.p1?.gasTimezone||Intl.DateTimeFormat().resolvedOptions().timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now());
   const gasToday=state.p1?.gasDay&&state.p1.gasDay!==today?null:state.p1?.gasTodayM3??null;
   // Match the one-decimal visible value: do not display a 0.0 m³ balloon.
   if(Number.isFinite(gasToday)&&gasToday>0){
    const gasCard=card(t('GAS_TODAY'),gasToday,'m³','pp-gas');
    gasCard.children[1].textContent=gasToday.toLocaleString(locale,{minimumFractionDigits:gasToday<0.1?3:1,maximumFractionDigits:gasToday<0.1?3:1})+' m³';
    if(state.p1?.gasDayPartial) gasCard.title=t('GAS_PARTIAL');
   }
  }

  const pwallDayValue=state.pwallDay?.day===gridDate?state.pwallDay.kwh:null;
  const showPwallDaily=showPwall&&config.showPwallDayTotal!==false&&Number.isFinite(pwallDayValue)&&pwallDayValue>0;
  if(showPwallDaily){
   const dailyCard=card(t('PW_DAY_TOTAL'),pwallDayValue,'kWh','pp-pwall-day');
   dailyCard.children[1].textContent=pwallDayValue>1.5?pwallDayValue.toLocaleString(locale,{maximumFractionDigits:2})+' kWh':Math.round(pwallDayValue*1000).toLocaleString(locale)+' Wh';
   dailyCard.title=t('PW_DAY_TOTAL_DETAIL');
  }
  if(showPwall&&config.showPwallStatus!==false&&!showPwallDaily){
   const batteryCard=card(t('UI_BATTERY'),null,'','pp-pwall-status pp-pwall-unlinked');
   batteryCard.children[1].textContent=t('PW_NOT_CONNECTED');
   batteryCard.title=t('BATTERY_PLACEHOLDER');
  }

  if(showCharger&&config.showChargerStatus!==false&&m.charger!==null)powerCard(t('CAR_CHARGING'),m.charger,'pp-charger');
  if(showHeatpump&&config.showHeatpumpStatus!==false&&m.heatpump&&!m.heatpump.fromUnits)powerCard(m.heatpump.mode==='heating'?t('HP_HEATING'):t('HP_COOLING'),m.heatpump.watts,'pp-hp-status '+m.heatpump.mode);
  const status=el('div','pp-flow-summary');
  const summary=m.grid===null?t('GRID_UNKNOWN'):m.grid>0?t('GRID_IMPORT_SUMMARY',{value:fmt(m.grid/1000,2)}):m.grid<0?t('GRID_EXPORT_SUMMARY',{value:fmt(-m.grid/1000,2)}):t('GRID_ZERO_SUMMARY');
  el('strong','',(m.gridFresh?'':t('LAST_KNOWN'))+summary,status);
  if(solarHome!==null)el('span','',t('SOLAR_TO_HOME',{value:fmt(solarHome/1000,2)})+(m.grid>0?' · '+t('GRID_TO_HOME',{value:fmt(m.grid/1000,2)}):m.grid<0?' · '+t('SOLAR_TO_GRID',{value:fmt(-m.grid/1000,2)}):''),status);
  if(showCharger&&m.charger!==null)el('span','',t('CHARGER_SUMMARY',{value:fmt(m.charger/1000,2)}),status);
  if(showHeatpump&&m.climate.rooms.length){
   const roomInfo=el('div','pp-climate-summary');
   const words={heating:t('HEATING'),cooling:t('COOLING'),fan:t('FAN'),dry:t('DRY'),auto:t('AUTO'),unknown:t('UNKNOWN_MODE')};
   for(const room of m.climate.rooms)el('span','',roomName(room)+': '+(!room.fresh?t('UNREACHABLE'):room.power===false?t('OFF'):room.power===true?words[room.mode]:t('UNKNOWN_STATUS'))+(typeof room.setpoint==='number'?' · '+t('SETPOINT',{value:fmt(room.setpoint)}):''),roomInfo);
  }
  const bottom=el('div','pp-bottom');card(t('TODAY_YIELD'),m.today,'kWh','',bottom);card(t('WATER_NOW'),m.water,'l/min','',bottom);card(t('WATER_TOTAL'),m.waterTotal,'m³','',bottom);card(t('GAS_TOTAL'),m.gas,'m³','',bottom);
  const times=el('div','pp-times');
  const lightSource=t(lighting.sourceKey||'LIGHT_POSITION')+(lighting.provider?' · '+lighting.provider:'');
  el('span','',t('DAYLIGHT',{source:lightSource,phase:t('PHASE_'+lighting.phase.toUpperCase())})+(Number.isFinite(lighting.elevation)?t('SUN_ELEVATION',{value:fmt(lighting.elevation)}):''),times);
  for(const [key,name] of [['p1','P1'],['water',t('WATER')],['pv','GoodWe']]){const sample=state[key];el('span','',name+': '+(sample?.at?time(sample.at):t('NO_SAMPLE'))+(state.errors?.[key]?t('SOURCE_UNAVAILABLE'):''),times);}
  el('p','pp-note',t('DATA_NOTE'));
  if(config.showExtraData!==true&&config.showAnimation!==false){
   host.classList.add('pp-house-only');
   host.querySelectorAll('.pp-header,.pp-flow-summary,.pp-climate-summary,.pp-bottom,.pp-times,.pp-note').forEach(e=>e.remove());
  }
  if(config.showAnimation===false){
   host.classList.add('pp-data-only');
   const values=document.createElement('div');values.className='pp-data-values';
   scene.querySelectorAll('.pp-card').forEach(e=>values.append(e));
   host.insertBefore(values,scene);scene.remove();
  }
 };
})(window);
