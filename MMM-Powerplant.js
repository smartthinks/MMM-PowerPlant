Module.register('MMM-Powerplant', {
 defaults: {
  fireworks: { start: "31-12 22:00", durationMinutes: 480 },
  showChristmas: true, christmasStart: '06-12', christmasEnd: '06-01',
  showSnow: true,
  transparentBackground: true, showWeatherBackground: true,
  showChimney: true, showGasStatus: true, showPwallStatus: true, showPwallDayTotal: true, showChargerStatus: true, showHeatpumpStatus: true, showSolarStatus: true, showGridStatus: true, showGridImportToday: true, showGridExportToday: true, showHomeStatus: true, showPwall: true, showHeatpump: true, showCharger: true, showAnimation: true, showExtraData: false, showStatusDetails: false, width: 760,
  P1_IP: null, WM_IP: null, totalCapacity: 7500,
  daylightMode: 'auto', daylightSource: 'weather', latitude: undefined, longitude: undefined,
  heatpumpEnabled: true, heatpumpPollSeconds: 30, showIndoorUnits: true,
  solarSource: 'auto', solarModuleName: 'MMM-Goodwe-SemsPortal-V3', allowEstimatedHomePower: false, estimateNightHome: true
 },
 getTranslations() { return {en:'translations/en.json',nl:'translations/nl.json',de:'translations/de.json',fr:'translations/fr.json'}; },
 getScripts() { return ['i18n.js', 'daylight.js', 'weather.js', 'snow.js', 'climate.js', 'model.js', 'view.js'].map(p => this.file(p)); },
 getHeader() { return null; },
 getStyles() { return [this.file('powerplant.css')]; },
 resolveTimezone() {
  const globalConfig=globalThis.config||{};
  const clock=(globalConfig.modules||[]).find(m=>m.module==='clock'&&!m.disabled&&m.config?.timezone);
  const zone=globalConfig.timezone||globalConfig.timeZone||clock?.config.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone;
  try{return new Intl.DateTimeFormat('en',{timeZone:zone}).resolvedOptions().timeZone;}catch(_){return Intl.DateTimeFormat().resolvedOptions().timeZone;}
 },
 resolveLocation(settings) {
  const valid = (value, limit) =>
   (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) &&
   Number.isFinite(Number(value)) && Math.abs(Number(value)) <= limit;
  const pair = settings?.locatie;
  if (valid(pair?.latitude, 90) && valid(pair?.longitude, 180)) {
   return {latitude: Number(pair.latitude), longitude: Number(pair.longitude)};
  }
  return {};
 },
 start() {
  const settings = typeof config !== 'undefined' ? config : globalThis.config;
  Object.assign(this.config, this.resolveLocation(settings));
  this.timezone=this.resolveTimezone();
  if (this.config.showSnow) this.snowCover = new window.PowerplantSnow(this.config.latitude, this.config.longitude);
  this.activeSolarSource = this.config.solarSource === 'auto' ? (this.findSolarModule() ? 'goodweModule' : 'sems') : this.config.solarSource;
  this.serverSamples = {};
  this.state = {};
  this.sendSocketNotification('PP_START', {
   timezone:this.timezone, p1Ip: this.config.P1_IP ?? this.config.p1Ip ?? '',
   waterIp: this.config.WM_IP ?? this.config.waterIp ?? '', totalCapacity: this.config.totalCapacity, solarSource: this.activeSolarSource,
   heatpumpEnabled: this.config.heatpumpEnabled, heatpumpPollSeconds: this.config.heatpumpPollSeconds, heatpumpUnits: this.config.heatpumpUnits
  });
  this.readSolarModule();
  this.resume();
 },
 suspend() {
  this.fireworks?.pause(); clearInterval(this.clock); },
 resume() {
  const schedule = this.config.vuurwerk ?? this.config.fireworks;
  if (schedule?.start) {
    this.fireworks ||= this.makeFireworks(schedule);
    this.fireworks.config = schedule;
    this.fireworks.paused = false;
    this.fireworks.updateSchedule();
  } else {
    this.fireworks?.pause();
  }
  clearInterval(this.clock);
  this.snowCover?.refresh();
  this.clock = setInterval(() => {
   this.snowCover?.refresh();
   this.readSolarModule();
   this.rememberHomeEstimate();
   this.updateDom(0);
  }, 5000);
 },
 rememberHomeEstimate() {
  if(!window.PowerplantModel)return;
  const result=window.PowerplantModel.derive(this.state,this.config);
  if(result.homeFresh)this.lastHomeEstimate={watts:result.home,at:Date.now(),partial:result.pvPartial};
  this.state.homeEstimate=this.lastHomeEstimate;
 },
 findSolarModule() {
  if(typeof MM==='undefined'||!MM.getModules)return null;
  let found=null;const modules=MM.getModules();
  const visit=m=>{if(m!==this&&(m.name||m.data?.name)===this.config.solarModuleName&&!m.config?.testMode)found=m;};
  if(modules.enumerate)modules.enumerate(visit);else modules.forEach(visit);
  return found;
 },
 readSolarModule() {
  if(this.activeSolarSource!=='goodweModule')return;
  if(this.state.pv?.source==='semsStation'&&Date.now()-this.state.pv.at<=360000){
   const peer=this.findSolarModule();if(peer?.energyTotals)this.state.pv.energy={...peer.energyTotals};return;
  }
  const source=this.findSolarModule();
  this.state.errors={...this.state.errors};
  if(!source?.loaded||!Array.isArray(source.inverters)||!source.inverters.length){this.state.errors.pv='WAITING_FOR_GOODWE';return;}
  if(source.errorCode){this.state.errors.pv='GOODWE_SOURCE_ERROR';return;}
  const reported=source.inverters.map(i=>{
   if(typeof i.powerWatts==='number'&&Number.isFinite(i.powerWatts)&&i.powerWatts>=0)return i.powerWatts;
   // Older source helpers only supplied out_pac; do not reinterpret an explicit null as zero.
   if(!Object.prototype.hasOwnProperty.call(i,'powerWatts')&&i.invert_full?.status===1&&typeof i.out_pac==='number'&&Number.isFinite(i.out_pac)&&i.out_pac>=0)return i.out_pac;
   return null;
  });
  const known=reported.filter(v=>v!==null);
  if(!known.length){this.state.errors.pv='NO_SOLAR_MEASUREMENTS';return;}
  delete this.state.errors.pv;
  // The source replaces its inverter array on each successful SOLAR_DATA response.
  // Unchanged values are not treated as new measurements every five seconds.
  if(this.solarSample===source.inverters)return;
  this.solarSample=source.inverters;
  this.state.pv={at:Date.now(),cloud:true,source:'goodweModule',
   watts:known.reduce((sum,v)=>sum+v,0),partial:known.length!==source.inverters.length,knownInverters:known.length,totalInverters:source.inverters.length,
   energy:{...(source.energyTotals||{})}};
 },
 socketNotificationReceived(n, p) {
  if (n === 'PP_STATE') {
   const previous=this.state;
   const received={...p};
   for(const key of ['p1','water','pv']){
    const sample=p[key];if(!sample)continue;
    if(this.serverSamples[key]===sample.at)received[key]=previous[key];
    else{this.serverSamples[key]=sample.at;received[key]={...sample,serverAt:sample.at,at:Date.now()};}
   }
   if(p.climate){
    const oldUnits=new Map((previous.climate?.units||[]).map(u=>[u.id,u]));
    received.climate={...p.climate,units:(p.climate.units||[]).map(u=>{
     if(typeof u.at!=='number')return u;
     const key='climate:'+u.id;
     if(this.serverSamples[key]===u.at&&oldUnits.has(u.id))return {...u,serverAt:u.at,at:oldUnits.get(u.id).at};
     this.serverSamples[key]=u.at;return {...u,serverAt:u.at,at:Date.now()};
    })};
   }
   if(this.activeSolarSource==='goodweModule'&&received.pv?.source!=='semsStation'){
    received.pv=previous.pv;
    received.errors={...p.errors,...(previous.errors?.pv?{pv:previous.errors.pv}:{})};
   }
   this.state = {...received, homeEstimate:this.lastHomeEstimate, weather: this.weather, charger: this.charger, heatpump: this.heatpump, pwallDay: this.pwallDay};
   this.rememberHomeEstimate();
   this.updateDom(0);
  }
 },
 notificationReceived(n, p) {
  if(n==='POWERPLANT_POWERWALL_DAY_DATA'){
   // A future battery source must provide the actual calendar-day energy total.
   this.pwallDay={day:typeof p?.day==='string'?p.day:null,kwh:typeof p?.kwh==='number'&&Number.isFinite(p.kwh)&&p.kwh>=0?p.kwh:null};
   this.state={...this.state,pwallDay:this.pwallDay};this.updateDom(0);return;
  }

  if (n === 'POWERPLANT_HEATPUMP_DATA') {
   this.heatpump = {at: Date.now(), mode: ['heating','cooling'].includes(p?.mode) ? p.mode : 'off', watts: typeof p?.watts === 'number' && Number.isFinite(p.watts) ? p.watts : null};
   this.state = {...this.state, heatpump: this.heatpump}; this.updateDom(0); return;
  }
  if (n === 'POWERPLANT_CHARGER_DATA') {
   this.charger = {at: Date.now(), charging: p?.charging === true, watts: typeof p?.watts === 'number' && Number.isFinite(p.watts) ? p.watts : null};
   this.state = {...this.state, charger: this.charger}; this.updateDom(0); return;
  }
  const appearance=window.PowerplantWeather?.appearance(n,p);
  if(appearance&&(!this.weatherAppearance||Date.now()-this.weatherAppearance.at>=3*60*60*1000||(appearance.priority||1)>=(this.weatherAppearance.priority||1))){this.weatherAppearance={...appearance,at:Date.now()};this.updateDom(0);}
  const incoming=window.PowerplantWeather?.read(n,p);
  if(!incoming)return;
  this.weather=window.PowerplantWeather.choose(this.weather,incoming);
  this.state={...this.state,weather:this.weather};this.updateDom(0);
 },
 makeFireworks(config) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2";
  return {
    config, canvas, context: canvas.getContext("2d"),
    pause() {
      this.paused = true;
      clearTimeout(this.timer);
      cancelAnimationFrame(this.frame);
      this.canvas.remove();
    },
windowFor(config, now = Date.now()) {
    const annual = /^(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(config.start);
    const legacy = /^\d{4}-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(config.start);
    const minutes = config.durationMinutes ?? config.duurMinuten;
    if ((!annual && !legacy) || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return null;
    const [, day, month, hour, minute] = (annual || [null, legacy[2], legacy[1], legacy[3], legacy[4]]).map(Number);
    const currentYear = new Date(now).getFullYear();
    // Include yesterday's show across New Year and the next valid leap day.
    for (let year = currentYear - 1; year <= currentYear + 8; year++) {
      const date = new Date(year, month - 1, day, hour, minute);
      if (date.getMonth() !== month - 1 || date.getDate() !== day ||
          date.getHours() !== hour || date.getMinutes() !== minute) continue;
      const start = date.getTime();
      const end = start + minutes * 60000;
      if (end > now) return { start, end };
    }
    return null;
  },

  updateSchedule() {
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.canvas.remove();
    if (this.paused) return;
    const now = Date.now();
    const period = this.windowFor(this.config, now);
    if (!period) {
      if (this.config.start) console.warn(this.name, "Check start and durationMinutes (1 to 1440).");
      return;
    }

    if (now < period.start) {
      this.timer = setTimeout(() => this.updateSchedule(), Math.min(60000, period.start - now));
      return;
    }
    document.body.append(this.canvas);
    this.timer = setTimeout(() => this.updateSchedule(), period.end - now);
    this.particles = this.particles || this.makeParticles();
    let previous = -Infinity;
    const tick = time => {
      const wallTime = Date.now();
      if (wallTime < period.start || wallTime >= period.end) return this.updateSchedule();
      if (time - previous >= 40) {
        this.draw((wallTime - period.start) / 1000);
        previous = time;
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  },

  makeParticles() {
    const random = n => { const value = Math.sin(n * 78.233) * 43758.5453; return value - Math.floor(value); };
    return Array.from({ length: 168 }, (_, i) => {
      const angle = i * 2.39996 + random(i + 78) * 0.09;
      const core = i % 4 === 0;
      const speed = (core ? 0.48 : 1) * (0.60 + 0.4 * Math.sqrt(random(i + 384)));
      return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed, core, life: random(i + 64), phase: random(i + 2) * 6.28 };
    });
  },

  draw(seconds) {
    const c = this.context;
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    c.clearRect(0, 0, w, h);
    const house = this.host?.querySelector(".pp-scene .pp-house");
    const rect = house && house.getBoundingClientRect();
    const anchored = rect && rect.width && rect.height && rect.bottom > 0 && rect.top < h;
    const area = anchored ? rect : { left: w * 0.15, top: h * 0.26, width: w * 0.70, height: h * 0.64 };
    c.save();
    if (anchored) {
      const outline = this.houseOutline;
      c.beginPath();
      c.rect(0, 0, w, h);
      outline.forEach(([x,y], index) => {
        const px = rect.left + x * rect.width / 1000, py = rect.top + y * rect.height / 667;
        if (index === 0) c.moveTo(px, py); else c.lineTo(px, py);
      });
      c.closePath();
      c.clip("evenodd");
    }
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";
    for (const [start, x, y, size, color, coreColor, willow] of this.bursts) {
      const age = (seconds + 20 - start) % 10 - 0.65;
      if (age > 2.8) continue;
      const radius = Math.min(size * area.width, w * 0.18, h * 0.22);
      const cx = Math.max(radius, Math.min(w - radius, area.left + x * area.width));
      const cy = Math.max(radius, Math.min(h - radius, area.top + y * area.height));
      if (age < 0) {
        const p = -age / 0.65;
        c.globalAlpha = 0.95; c.strokeStyle = "#ffcd7a"; c.lineWidth = 2;
        c.beginPath();c.moveTo(cx - p * 16, cy + radius * p * p);
        c.lineTo(cx - p * 16 - 1, cy + radius * p * p + 9); c.stroke();
        continue;
      }
      const spread = radius * (1 - Math.exp(-2.85 * age));
      const gravity = radius * (willow ? 0.17 : 0.09);
      const tail = Math.max(0, age - (willow ? 0.48 : 0.19));
      const middle = (tail + age) / 2;
      const trail = radius * (1 - Math.exp(-2.85 * tail));
      const mid = radius * (1 - Math.exp(-2.85 * middle));
      for (const p of this.particles) {
        const fade = Math.min(1, ((willow ? 2.1 : 1.55) + p.life * 0.65 - age) * 1.8);
        if (fade <= 0) continue;
        const hx = cx + spread * p.x, hy = cy + spread * p.y + gravity * age * age;
        c.strokeStyle = p.core ? coreColor : color;
        c.globalAlpha = fade * 0.7; c.lineWidth = 1.5;
        c.beginPath();c.moveTo(cx + trail * p.x, cy + trail * p.y + gravity * tail * tail);
        c.lineTo(cx + mid * p.x, cy + mid * p.y + gravity * middle * middle);
        c.lineTo(hx, hy);c.stroke();
        if (Math.sin(19 * age + p.phase) > 0.4) {
          c.fillStyle = "#fff4d2"; c.globalAlpha = fade; c.fillRect(hx, hy, 1.6, 1.6);
        }
      }
    }
    c.restore();
  },

  bursts: [
    [0,.49,-.09,.35,"#ffa739","#ffedb7",true],[.65,-.01,.24,.29,"#ff427c","#ffc151",false],
    [1.35,1.02,.22,.31,"#408dff","#e3edff",false],[2.3,.23,-.12,.27,"#a457ff","#ff65a0",false],
    [3.05,.82,-.04,.34,"#ffac43","#fff1cf",true],[3.8,-.03,.43,.23,"#32e7b3","#fff4cd",false],
    [4.6,.55,-.14,.34,"#499aff","#ffc153",false],[5.35,1.05,.39,.24,"#ff548f","#ffebda",false],
    [6,.09,.02,.33,"#ffac41","#ffefb8",true],[6.9,.69,-.16,.27,"#a65cff","#48dfc8",false],
    [7.6,1.02,.25,.27,"#3adac2","#ffc358",false],[8.25,.34,-.08,.31,"#ff528b","#ffd164",false],
    [8.85,-.04,.33,.25,"#4a9aff","#fff0da",false],[9.25,.88,.02,.32,"#ffaa42","#ff789d",true]
  ],
  houseOutline: [[59.2, 514.6], [121.0, 508.3], [121.0, 301.5], [119.0, 299.5], [233.1, 293.1], [233.1, 286.6], [229.8, 284.6], [228.5, 280.7], [228.5, 239.1], [229.8, 233.8], [233.7, 230.6], [275.4, 218.2], [280.6, 218.2], [308.6, 220.8], [312.5, 222.8], [314.4, 226.7], [314.4, 288.6], [335.3, 263.8], [335.3, 166.1], [331.4, 165.4], [331.4, 158.9], [505.9, 140.7], [778.0, 110.7], [905.0, 308.8], [859.0, 323.5], [859.0, 512.3], [934.0, 513.6], [939.5, 517.6], [938.8, 527.0], [934.2, 530.2], [914.7, 532.8], [870.4, 539.3], [780.0, 552.4], [669.3, 568.6], [602.9, 578.4], [582.7, 581.7], [559.9, 583.0], [516.9, 581.7], [450.5, 578.4], [268.9, 568.6], [176.4, 552.4], [109.4, 539.3], [76.2, 532.8], [63.1, 529.6], [59.2, 524.3]]
  };
 },
 getDom() {
  const host = document.createElement('div');
  if(typeof window.renderPowerplant!=='function'||!window.PowerplantModel||!window.powerplantLighting){
   host.textContent=this.translate('FILES_NOT_LOADED'); return host;
  }
  window.renderPowerplant(host, this.state, {...this.config,
   snowCover:this.snowCover,
   christmasTreeImage:this.file('assets/christmas-tree.png'),
   christmasImage:this.file('assets/christmas-3.1.png'),
   weatherAppearance:this.weatherAppearance,weatherIconBase:this.file('assets/weather/'),timezone:this.timezone||this.resolveTimezone(),language:globalThis.config?.language||this.config.language||'en',timeFormat:globalThis.config?.timeFormat||24,translate:(key,values)=>this.translate(key,values),
   image: this.file('assets/dusk-dormer.png'), dayImage: this.file('assets/day-dormer-interior.png'), nightImage: this.file('assets/night-dormer.png'),
   cleanImage:this.file('assets/dusk-dormer-clean.png'),cleanDayImage:this.file('assets/day-dormer-interior-clean.png'),cleanNightImage:this.file('assets/night-dormer-clean.png'),indoorUnitImage:this.file('assets/indoor-unit.png'),chimneyImage:this.file('assets/chimney-v2.png')
  });
  if (this.fireworks) this.fireworks.host = host;
  return host;
 }
});
