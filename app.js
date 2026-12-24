const $=id=>document.getElementById(id), SVG='http://www.w3.org/2000/svg';
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const panelNames={main32:'Main 32 · 2023–2025',sensitivity32:'Time-matched 32 · 2024–2025',sensitivity38:'Wider 38 · 2024–2025'};
const panelColors={main32:'#146d68',sensitivity32:'#ae662a',sensitivity38:'#4c6197'};
const yearColors={2023:'#2f6896',2024:'#087f6b',2025:'#b05e2a'};
const state={panel:'main32',year:'all',metric:'mean',selected:'51',search:'',sort:'mean-desc'};
let data,geometry,crosswalk,crossByBps,paths=[];
const nfmt=new Intl.NumberFormat('en-US'), fmt=(x,n=2)=>Number.isFinite(Number(x))&&x!==null&&x!==''?Number(x).toFixed(n):'—';
const monthName=x=>months[Number(x)-1]||'—';
const avg=arr=>arr.reduce((s,v)=>s+Number(v),0)/arr.length;
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function svg(tag,attrs={},txt){const n=document.createElementNS(SVG,tag);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));if(txt!==undefined)n.textContent=txt;return n}
function setText(id,v){$(id).textContent=v}
function parseCSV(txt){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<txt.length;i++){const c=txt[i];if(c==='"'){if(quoted&&txt[i+1]==='"'){field+='"';i++}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field=''}else field+=c;}
 if(field||row.length){row.push(field);rows.push(row)}const keys=rows.shift().map(k=>k.replace(/^\uFEFF/,''));return rows.map(r=>Object.fromEntries(keys.map((k,i)=>[k,r[i]])));
}
async function localJson(path){const r=await fetch(path);if(!r.ok)throw Error(path+' is unavailable');return r.json()}
async function localText(path){const r=await fetch(path);if(!r.ok)throw Error(path+' is unavailable');return r.text()}
function validate(){
 if(Object.keys(data.panels).sort().join()!=='main32,sensitivity32,sensitivity38')throw Error('Unexpected analysis panel inventory');
 if(geometry.features.length!==38||crosswalk.length!==38)throw Error('Province reference must contain 38 distinct features');
 const check=new Set(crosswalk.map(r=>r.osm_code));if(check.size!==38||!geometry.features.every(f=>check.has(f.properties.osm_code)))throw Error('Incomplete province crosswalk');
 for(const p of Object.values(data.panels)){
  if(p.province_summary.length!==p.provinces||p.monthly.length!==12||p.province_year.length!==p.provinces*p.years.length||p.province_month.length!==p.provinces*12||p.year_month.length!==p.years.length*12||p.n!==p.provinces*p.years.length*12)throw Error('Panel row reconciliation failed');
 }
 if(data.national.length!==36)throw Error('National series must be separate and complete');
}
const panel=()=>data.panels[state.panel];
const records=()=>state.year==='all'?panel().province_summary:panel().province_year.filter(r=>Number(r.year)===Number(state.year));
const amplitude=r=>state.year==='all'?r.seasonal_amplitude_pp:r.within_year_range_pp;
const mainMetric=r=>state.metric==='mean'?r.mean_tpk_pct:amplitude(r);
function selectedName(code){return crossByBps.get(String(code))?.bps_province||'Unknown province'}
function rangeName(){return state.year==='all'?'Seasonal amplitude':'Within-year range'}
function periodLabel(){const p=panel();return state.year==='all'?(p.years[0]+'–'+p.years.at(-1)):state.year}
function adjustYears(){
 const target=$('year');target.replaceChildren(new Option('All years in panel','all'));
 for(const y of panel().years)target.add(new Option(String(y),String(y)));
 if(state.year!=='all'&&!panel().years.map(String).includes(state.year))state.year='all';
 target.value=state.year;
 $('metric').options[1].textContent=rangeName()+' (pp)';
}
function adjustProvinces(){
 const dropdown=$('province-select');dropdown.replaceChildren();
 for(const r of crosswalk.sort((a,b)=>a.bps_province.localeCompare(b.bps_province))){const label=r.bps_province+(records().some(q=>q.bps_code===r.bps_code)?'':' (excluded)');dropdown.add(new Option(label,r.bps_code))}
 dropdown.value=state.selected;
}
function renderKPIs(){
 const rs=records(),p=panel(),n=state.year==='all'?p.n:rs.length*12,mean=avg(rs.map(r=>r.mean_tpk_pct));
 const med=rs.map(amplitude).sort((a,b)=>a-b),mid=med.length/2,median=med.length%2?med[Math.floor(mid)]:(med[mid-1]+med[mid])/2;
 const pool=state.year==='all'?p.monthly:p.year_month.filter(r=>Number(r.year)===Number(state.year)), peak=pool.reduce((best,cur)=>cur.mean_tpk_pct>best.mean_tpk_pct?cur:best,pool[0]);
 const items=[['Mean room occupancy',fmt(mean)+'%','Equal-weight provincial mean'],['Province-months',nfmt.format(n),rs.length+' provinces · '+periodLabel()],['Median '+rangeName().toLowerCase(),fmt(median)+' pp','Across included provinces'],['Peak calendar month',monthName(peak.month),fmt(peak.mean_tpk_pct)+'% panel monthly mean']];
 const k=$('kpis');k.replaceChildren();for(const [title,val,note]of items){const c=el('div',undefined,'kpi');c.append(el('div',title,'kpi-title'),el('div',val,'kpi-value'),el('div',note,'kpi-detail'));k.append(c)}
 setText('scope-explanation',state.panel==='main32'?'32 stable non-Papua provinces; six Papua-region provinces are intentionally excluded to preserve comparability.':state.panel==='sensitivity32'?'Same 32 provinces restricted to 2024–2025 to isolate time coverage from geography.':'38 complete reporting provinces, 2024–2025 only; two cycles, not a long-term trend.');
}
const bounds={x0:94.35,x1:141.7,y0:-11.8,y1:6.85};
const px=lon=>25+(lon-bounds.x0)/(bounds.x1-bounds.x0)*950;
const py=lat=>15+(bounds.y1-lat)/(bounds.y1-bounds.y0)*375;
function ringPath(r){return r.map(([x,y],i)=>(i?'L':'M')+px(x).toFixed(2)+','+py(y).toFixed(2)).join('')+'Z'}
function featPath(f){const coords=f.geometry.coordinates;return (f.geometry.type==='Polygon'?[coords]:coords).map(poly=>poly.map(ringPath).join('')).join('')}
function initMap(){
 const grid=$('gridlines');
 for(let lon=100;lon<=140;lon+=10){grid.append(svg('path',{d:`M${px(lon)} 15V390`,stroke:'#b3cacc','stroke-dasharray':'3 7','stroke-width':.8}),svg('text',{x:px(lon),y:401,'text-anchor':'middle','font-size':10,fill:'#527677'},lon+'°E'))}
 for(let lat=-10;lat<=5;lat+=5){grid.append(svg('path',{d:`M25 ${py(lat)}H975`,stroke:'#b3cacc','stroke-dasharray':'3 7','stroke-width':.8}),svg('text',{x:5,y:py(lat)+3,'font-size':10,fill:'#527677'},lat===0?'0°':Math.abs(lat)+'°'+(lat>0?'N':'S')))}
 const byOsm=new Map(crosswalk.map(r=>[r.osm_code,r])),group=$('provinces');
 for(const f of geometry.features){const row=byOsm.get(f.properties.osm_code);if(!row)throw Error('Unmatched map polygon');const p=svg('path',{d:featPath(f),class:'province',tabindex:0,role:'button','data-province':row.bps_code,'aria-label':row.bps_province});p.append(svg('title',{},row.bps_province));group.append(p);paths.push({node:p,code:row.bps_code,name:row.bps_province});
  p.addEventListener('pointerenter',e=>showTooltip(e,row.bps_code));p.addEventListener('pointermove',e=>showTooltip(e,row.bps_code));p.addEventListener('pointerleave',()=>{$('map-tip').hidden=true});
  p.addEventListener('click',()=>selectProvince(row.bps_code));p.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectProvince(row.bps_code)}});
 }
}
const colorInfo={
 mean:{thresholds:[30,40,50,60],labels:['< 30','30–<40','40–<50','50–<60','≥ 60'],colors:['#eef1e9','#c5e0d3','#79b9a5','#397f7e','#155757']},
 amplitude:{thresholds:[10,15,20,25,30],labels:['< 10','10–<15','15–<20','20–<25','25–<30','≥ 30'],colors:['#fbefd2','#f5d8a5','#ecad54','#c77a36','#9e4424','#752b20']}
};
function valueColor(v){const i=colorInfo[state.metric].thresholds.findIndex(x=>v<x);return colorInfo[state.metric].colors[i<0?colorInfo[state.metric].colors.length-1:i]}
function showTooltip(e,code){
 const r=records().find(x=>x.bps_code===code),tip=$('map-tip'),name=selectedName(code);tip.replaceChildren(el('strong',name),el('span',r?fmt(mainMetric(r))+(state.metric==='mean'?'%':' pp')+' · '+(state.metric==='mean'?'mean TPK':rangeName().toLowerCase()):'Excluded from selected panel (not zero)'));tip.hidden=false;
 const rect=$('map-stage').getBoundingClientRect();tip.style.left=Math.max(5,Math.min(rect.width-tip.offsetWidth-5,e.clientX-rect.left+11))+'px';tip.style.top=Math.max(5,Math.min(rect.height-tip.offsetHeight-5,e.clientY-rect.top+11))+'px';
}
function renderMap(){
 const rs=new Map(records().map(r=>[r.bps_code,r]));
 for(const {node,code,name}of paths){const r=rs.get(code),val=r?mainMetric(r):null;node.setAttribute('fill',r&&Number.isFinite(Number(val))?valueColor(Number(val)):'url(#excluded-hatch)');node.classList.toggle('selected',code===state.selected);node.setAttribute('aria-pressed',String(code===state.selected));const info=name+': '+(r?fmt(val)+(state.metric==='mean'?'%':' pp'):'excluded from panel (not zero)');node.setAttribute('aria-label',info);node.firstChild.textContent=info}
 setText('map-heading',state.metric==='mean'?'Mean monthly occupancy (%)':rangeName()+' (percentage points)');
 setText('map-subheading',panel().provinces+' included provinces · '+periodLabel()+' · select a province for detail');
 $('amplitude-col').textContent=rangeName()+' (pp)';
 const legend=$('legend');legend.replaceChildren(el('strong',state.metric==='mean'?'TPK (%)':'Range (pp)'));
 for(const [i,label]of colorInfo[state.metric].labels.entries()){const node=el('span',undefined,'legend-item');const sw=el('i',undefined,'swatch');sw.style.background=colorInfo[state.metric].colors[i];node.append(sw,el('span',label));legend.append(node)}
 const ex=el('span',undefined,'legend-item');ex.append(el('i',undefined,'swatch hatched'),el('span','Excluded / no record, not zero'));legend.append(ex)
}
function selectProvince(code){state.selected=String(code);$('province-select').value=state.selected;renderMap();renderProvince();renderTable()}
function renderProvince(){
 const rs=records(),r=rs.find(q=>q.bps_code===state.selected),name=selectedName(state.selected);setText('province-name',name);
 setText('province-context','BPS code '+state.selected+' · '+periodLabel());
 const stats=$('province-stats');stats.replaceChildren();
 if(!r){stats.append(el('p','Excluded from the selected analytical panel. No occupancy value is inferred.'));$('province-chart').replaceChildren();setText('province-note','Switch to the wider 38-province scope (2024–2025) to inspect available records.');return}
 for(const [label,val]of [['Mean occupancy',fmt(r.mean_tpk_pct)+'%'],[rangeName(),fmt(amplitude(r))+' pp'],['Peak month',monthName(r.peak_month_tpk)],['Trough month',monthName(r.trough_month_tpk)]]){const div=el('div');div.append(el('span',label),el('strong',val));stats.append(div)}
 const series=panel().province_month.filter(x=>x.bps_code===state.selected).sort((a,b)=>a.month-b.month);
 drawChart('province-chart',[{label:'Pooled monthly TPK',color:'#146d68',values:series.map(x=>Number(x.month_tpk_mean))}],months,{unit:'%',min:0,max:100,compact:true});
 setText('province-note','Profile pools calendar months across '+panel().years[0]+'–'+panel().years.at(-1)+'. Year-specific KPIs above use only the selected year when a year is chosen.');
}
function filteredRows(){
 const query=state.search.trim().toLowerCase();let rs=records().filter(r=>selectedName(r.bps_code).toLowerCase().includes(query)||r.province_bps_label.toLowerCase().includes(query)||r.bps_code.includes(query));
 if(state.sort==='mean-desc')rs.sort((a,b)=>b.mean_tpk_pct-a.mean_tpk_pct);
 if(state.sort==='mean-asc')rs.sort((a,b)=>a.mean_tpk_pct-b.mean_tpk_pct);
 if(state.sort==='amplitude-desc')rs.sort((a,b)=>amplitude(b)-amplitude(a));
 if(state.sort==='name')rs.sort((a,b)=>selectedName(a.bps_code).localeCompare(selectedName(b.bps_code)));
 return rs;
}
function renderTable(){
 const rows=filteredRows(),tbody=$('province-table');tbody.replaceChildren();setText('table-count',rows.length+' of '+records().length+' provinces');
 if(!rows.length){const tr=el('tr'),td=el('td','No matching provinces.');td.colSpan=6;tr.append(td);tbody.append(tr);return}
 for(const r of rows){const tr=el('tr');tr.classList.toggle('selected',r.bps_code===state.selected);const c=el('td'),b=el('button',selectedName(r.bps_code),'row-button');b.type='button';b.addEventListener('click',()=>selectProvince(r.bps_code));c.append(b);tr.append(c,...[r.bps_code,fmt(r.mean_tpk_pct),fmt(amplitude(r)),monthName(r.peak_month_tpk),monthName(r.trough_month_tpk)].map(x=>el('td',x)));tbody.append(tr)}
}
function csvCell(x){let s=String(x??'');if(/^\s*[=+\-@]/.test(s)&&isNaN(Number(s)))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
function saveCSV(){
 const header=['panel','reference_period','bps_code','province','mean_tpk_pct',state.year==='all'?'seasonal_amplitude_pp':'within_year_range_pp','peak_month','trough_month','source','source_url','accessed_date'];
 const rows=filteredRows().map(r=>[state.panel,periodLabel(),r.bps_code,selectedName(r.bps_code),r.mean_tpk_pct,amplitude(r),r.peak_month_tpk,r.trough_month_tpk,'BPS (Statistics Indonesia); study-derived equal-weight summaries','https://www.bps.go.id/id/statistics-table/2/MTIyIzI%3D/tingkat-penghunian-kamar-pada-hotel-bintang.html','2026-12-24']);
 const text=[header,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download='AJHT-'+state.panel+'-'+state.year+'-provincial-summary.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function drawChart(id,series,xLabels,opt={}){
 const container=$(id);container.replaceChildren();if(!series.length)return;
 const compact=!!opt.compact,w=compact?420:620,h=compact?200:245,pad={l:compact?39:46,r:14,t:16,b:32},vw=w-pad.l-pad.r,vh=h-pad.t-pad.b;
 const vals=series.flatMap(s=>s.values.filter(v=>v!==null&&Number.isFinite(v)));if(!vals.length){container.append(el('p','No observations in this scope.'));return}
 const lo=opt.min??Math.floor(Math.min(...vals)/10)*10,hi=opt.max??Math.ceil(Math.max(...vals)/10)*10,max=hi===lo?lo+10:hi;
 const xx=i=>pad.l+i*(vw/Math.max(1,xLabels.length-1)),yy=v=>pad.t+(max-v)/(max-lo)*vh;
 const s=svg('svg',{viewBox:`0 0 ${w} ${h}`,role:'img','aria-label':series.map(a=>a.label).join('; ')+' chart. '+(opt.unit||'')});
 for(let i=0;i<=5;i++){const v=lo+(max-lo)*i/5,y=yy(v);s.append(svg('line',{x1:pad.l,x2:w-pad.r,y1:y,y2:y,stroke:'#d9e6e3','stroke-width':1}),svg('text',{x:pad.l-6,y:y+3,'text-anchor':'end','font-size':11,fill:'#49666c'},Math.round(v)+(opt.unit==='%'?'%':'')))}
 if(opt.baseline!==undefined&&opt.baseline>=lo&&opt.baseline<=max)s.append(svg('line',{x1:pad.l,x2:w-pad.r,y1:yy(opt.baseline),y2:yy(opt.baseline),stroke:'#6f8587','stroke-dasharray':'5 4','stroke-width':1.4}));
 xLabels.forEach((m,i)=>{s.append(svg('text',{x:xx(i),y:h-9,'text-anchor':'middle','font-size':compact?10:11,fill:'#49666c'},m))});
 for(const se of series){let d='',started=false;se.values.forEach((v,i)=>{if(v===null||!Number.isFinite(v)){started=false;return}d+=(started?'L':'M')+xx(i)+' '+yy(v);started=true});if(d)s.append(svg('path',{d,fill:'none',stroke:se.color,'stroke-width':2.7,'stroke-linejoin':'round','stroke-linecap':'round'}));
 se.values.forEach((v,i)=>{if(v===null||!Number.isFinite(v))return;const dot=svg('circle',{cx:xx(i),cy:yy(v),r:compact?3:3.6,fill:se.color,stroke:'#fff','stroke-width':1.2});dot.append(svg('title',{},se.label+' '+xLabels[i]+': '+fmt(v)+(opt.unit==='%'?'%':opt.unit==='index'?' (index)':'')));s.append(dot)})}
 container.append(s);const key=el('div',undefined,'chart-key');for(const se of series){const item=el('span'),sw=el('i',undefined,'keyline');sw.style.background=se.color;item.append(sw,el('span',se.label));key.append(item)}container.append(key);
}
function seriesYears(rows,years,field){return years.map(y=>({label:String(y),color:yearColors[y],values:months.map((_,i)=>{const row=rows.find(r=>Number(r.year)===Number(y)&&Number(r.month)===i+1);return row?Number(row[field]):null})}))}
function renderCharts(){
 const p=panel();setText('year-line-label',panelNames[state.panel]+' · equal-weight provincial mean (%)');
 drawChart('year-chart',seriesYears(p.year_month,p.years,'mean_tpk_pct'),months,{unit:'%',min:0,max:100});
 const s=Object.entries(data.panels).map(([key,p])=>({label:panelNames[key],color:panelColors[key],values:months.map((_,i)=>Number(p.monthly.find(r=>Number(r.month)===i+1).mean_season_index))}));
 drawChart('season-chart',s,months,{unit:'index',min:70,max:120,baseline:100});
 drawChart('national-chart',seriesYears(data.national,[2023,2024,2025],'tpk_pct'),months,{min:0,max:100,unit:'%'});
 const annual=Object.entries(data.panels).map(([key,p])=>({label:panelNames[key],color:panelColors[key],values:[2023,2024,2025].map(y=>{const row=p.annual.find(x=>Number(x.year)===y);return row?Number(row.mean_tpk_pct):null})}));
 drawChart('annual-chart',annual,['2023','2024','2025'],{unit:'%',min:0,max:100})
}
function renderAssociation(){
 const labels={province_date_fe:'Province + date FE',province_year_month_fe:'Province + year + month FE',province_date_provmonth_fe:'Province + date + province-by-month FE',province_date_fe_two_way_clusters:'Province + date FE; two-way clusters'};
 const b=$('association-table').querySelector('tbody');b.replaceChildren();
 for(const r of data.association){const tr=el('tr');for(const v of [panelNames[r.panel],labels[r.specification]||r.specification,nfmt.format(r.n),fmt(r.pp_per_10pct_trips,3),fmt(r.ci95_low_per_10pct,3)+' to '+fmt(r.ci95_high_per_10pct,3),fmt(r.p_value,3)])tr.append(el('td',v));b.append(tr)}
}
function linkDownload(href,tag,title,desc){
 const a=el('a',undefined,'download-card');a.href=href;a.download=href.endsWith('ajht-reproduction.zip')?'AJHT - Data and Reproducibility Package.zip':href.endsWith('download_manifest.json')?'AJHT - Data Source and Checksum Register.json':'';const info=el('div');info.append(el('strong',title),el('p',desc));a.append(el('span',tag,'file-type'),info,el('span','↓'));$('download-list').append(a)
}
function renderDownloads(){
 linkDownload('downloads/ajht-reproduction.zip','ZIP','Statistical reproduction archive','BPS aggregate snapshots, prepared panel data, scripts, figures and source register');
 linkDownload('data/download_manifest.json','JSON','Source and checksum register','File attribution, source URLs, access dates and SHA-256 checksums');
 linkDownload('data/indonesia-provinces-osm-reference.geojson','GEO','Separate OSM-derived provincial geometry','38 indicative polygons, ODbL 1.0; no statistical attributes');
 linkDownload('data/province-crosswalk.csv','CSV','Statistical-to-geometry crosswalk','38 unique province keys; exact names and documented aliases');
 for(const r of data.downloads){if(!/^(raw|processed)\/[A-Za-z0-9_.-]+\.csv$/.test(r.path))continue;linkDownload('data/'+r.path,'CSV',r.title||r.path,r.kind+' · '+nfmt.format(r.bytes)+' bytes')}
}
function refresh(){
 adjustYears();adjustProvinces();renderKPIs();renderMap();renderProvince();renderTable();renderCharts();
}
function bind(){
 $('panel').addEventListener('change',e=>{state.panel=e.target.value;refresh()});
 $('year').addEventListener('change',e=>{state.year=e.target.value;refresh()});
 $('metric').addEventListener('change',e=>{state.metric=e.target.value;renderMap()});
 $('province-select').addEventListener('change',e=>selectProvince(e.target.value));
 $('search').addEventListener('input',e=>{state.search=e.target.value;renderTable()});
 $('sort').addEventListener('change',e=>{state.sort=e.target.value;renderTable()});
 $('reset').addEventListener('click',()=>{Object.assign(state,{panel:'main32',year:'all',metric:'mean',selected:'51',search:'',sort:'mean-desc'});$('panel').value='main32';$('metric').value='mean';$('search').value='';$('sort').value='mean-desc';refresh()});
 $('download-filtered').addEventListener('click',saveCSV)
}
async function init(){
 try{[data,geometry,crosswalk]=await Promise.all([localJson('data/summary.json'),localJson('data/indonesia-provinces-osm-reference.geojson'),localText('data/province-crosswalk.csv').then(parseCSV)]);
 validate();crossByBps=new Map(crosswalk.map(r=>[r.bps_code,r]));initMap();bind();refresh();renderAssociation();renderDownloads();$('load-state').hidden=true;$('app').hidden=false;
 }catch(e){$('load-state').textContent='The interactive data could not be loaded or validated. Original figures and direct source links remain available. '+String(e.message||e);$('load-state').classList.add('error');console.error(e)}
}
init();

// Consistent cyclic arrow-key navigation for the native literature radio group.
document.querySelector('.lit-views')?.addEventListener('keydown', event => {
  if (!event.target.matches('input[type="radio"][name="lit-view"]')) return;
  const offsets = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1};
  if (!(event.key in offsets)) return;
  event.preventDefault();
  const radios = [...document.querySelectorAll('input[name="lit-view"]')];
  const next = radios[(radios.indexOf(event.target) + offsets[event.key] + radios.length) % radios.length];
  next.checked = true;
  next.focus();
});
