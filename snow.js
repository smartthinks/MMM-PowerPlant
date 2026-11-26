(function(root){
  class SnowCover {
    constructor(latitude, longitude) {
      this.latitude = latitude;
      this.longitude = longitude;
      this.storageKey = 'powerplant-snow:' + latitude + ',' + longitude;
      this.nextUpdate = 0;
      try {
        const saved = JSON.parse(localStorage.getItem(this.storageKey));
        if (Number.isFinite(saved?.mm) && saved.mm >= 0 && typeof saved.visible === 'boolean') this.sample = saved;
      } catch {}
    }
    async refresh(now = Date.now()) {
      if (now < this.nextUpdate || this.loading) return;
      const {latitude,longitude} = this;
      if (!Number.isFinite(latitude) || Math.abs(latitude)>90 || !Number.isFinite(longitude) || Math.abs(longitude)>180) return;
      this.loading = true;
      this.nextUpdate = now + 300000;
      try {
        const url = new URL('https://api.open-meteo.com/v1/forecast');
        url.search = new URLSearchParams({latitude, longitude, hourly:'snow_depth',timeformat:'unixtime',timezone:'GMT',forecast_days:1});
        const response = await fetch(url,{signal:AbortSignal.timeout(12000)});
        if (!response.ok) return;
        const data = await response.json();
        const hour = Math.floor(now / 3600000) * 3600;
        const index = data.hourly.time.indexOf(hour);
        const meters = data.hourly.snow_depth[index];
        if (data.hourly_units.snow_depth !== 'm' || !Number.isFinite(meters) || meters < 0) return;
        const mm = meters * 1000;
        this.sample = {mm, visible:mm > 1 || (mm > 0 && this.sample?.visible === true)};
        this.nextUpdate = (hour+3600)*1000;
        try { localStorage.setItem(this.storageKey,JSON.stringify(this.sample)); } catch {}
      } catch { /* Keep the previous snow cover until a valid hourly value arrives. */ }
      finally { this.loading = false; }
    }
    image(showHeatpump) {
      if (!this.sample?.visible) return null;
      const key = this.sample.mm + '/' + showHeatpump;
      if (this.imageKey !== key) {
        const canvas = document.createElement('canvas');
        canvas.width=1000; canvas.height=667;
        paint(canvas.getContext('2d'),this.sample.mm,showHeatpump);
        this.imageUrl = canvas.toDataURL();
        this.imageKey = key;
      }
      return this.imageUrl;
    }
  }
  root.PowerplantSnow = SnowCover;
  function paint(ctx,mm,showHeatpump) {
function shape(points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
 const d=Math.min(mm/30,1),h=.6+2*Math.min(mm/10,1);
 ctx.save();shape([[60,514],[121,506],[254,521],[410,514],[624,536],[850,512],[859,506],[939,515],[561,577],[254,553]]);ctx.clip();
 for(let y=506;y<578;y++)for(let x=60;x<940;x++){
 const sill=Math.max(0,1-Math.abs(y-(535-(x-655)*.132))/15)*(x>642&&x<860);
 const waves=.52*Math.sin(x*.069+y*.145)+.31*Math.cos(x*.034-y*.27)+.17*Math.cos(x*.12+y*.48);
 const rim=Math.max(0,1-Math.abs(y-(578-(x-561)*.165))/8)*(x>550);
 const coverage=d*.95+.51*sill+.2*waves+.16*rim+(x-500)*.0002;
 const alpha=Math.min(1,(coverage-.45)*6);
 if(alpha<=0)continue;
 const n=Math.sin(x*93.7+y*37.1)*43758.5453;
 const shade=Math.round(225+15*(n-Math.floor(n))+6*waves);
 ctx.fillStyle='rgba('+shade+','+(shade+4)+','+Math.min(255,shade+10)+','+alpha+')';ctx.fillRect(x,y,1,1);
 }
 ctx.restore();
 ctx.fillStyle='#eff4fc';
 for(const [x,y,xx,yy,f] of [[333,159,505,141,.9],[505,141,776,112,.9],[355,288,474,285,.7],[363,301,628,294,.9],[130,299,230,295,.65],[230,233,280,219,.65],[280,219,311,222,.6],[232,294,321,292,.8]]){
 if (!showHeatpump && y < 240 && x < 315) continue;
 const pts=[[x,y],[xx,yy]],steps=Math.ceil(Math.hypot(xx-x,yy-y)/2);
 for(let i=steps;i>=0;i--){const t=i/steps;pts.push([x+(xx-x)*t,y+(yy-y)*t-h*f*(1+.25*Math.sin(i*.7)+.22*Math.cos(i*.21))])}
 shape(pts);ctx.fill()
 }
 for(const [x,y] of [[577,144],[657,135],[548,188],[625,183],[515,237],[587,234],[485,286],[554,284],[625,282],[665,231],[705,178],[741,131]]){shape([[x,y],[x+7,y-.5],[x+2,y-h]]);ctx.fill()}
}
})(window);
