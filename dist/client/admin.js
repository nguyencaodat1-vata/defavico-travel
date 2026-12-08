import { renderCMS } from './cms.js';

const statuses = ['Mới tiếp nhận', 'Đang tư vấn', 'Đã chốt', 'Hủy'];
const menus = [
  ['dashboard', 'Tổng quan', 'chart', ['Admin', 'CSKH']],
  ['consultations', 'Yêu cầu tư vấn', 'inbox', ['Admin', 'CSKH']],
  ['tours', 'Tour & lịch trình', 'compass', ['Admin', 'TourManager']],
  ['services', 'Dịch vụ hỗ trợ', 'suitcase', ['Admin', 'TourManager']],
  ['partners', 'Đối tác', 'users', ['Admin', 'TourManager']],
  ['posts', 'Cẩm nang', 'book', ['Admin', 'TourManager']],
  ['users', 'Tài khoản', 'key', ['Admin']]
];
const roleLabels = {Admin:'Quản trị viên', TourManager:'Quản lý Tour', CSKH:'Nhân viên CSKH'};

const shapes = {
  chart:'<path d="M4 3v17h17M8 15v-4m5 4V6m5 9v-6"/>',
  inbox:'<path d="m3 14 3-9h12l3 9v5H3zM3 14h5l2 3h4l2-3h5"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.6 5.4L8 16l2.6-5.4z"/>',
  suitcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M8 11v5m8-5v5"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3.5 3.5 0 0 1 0 7m2 2c2 1 3 3 3 6"/>',
  book:'<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14"/>',
  key:'<circle cx="8" cy="9" r="4"/><path d="m11 12 8 8 2-2-2-2 1-1-2-2-1 1"/>',
  home:'<path d="m3 11 9-8 9 8M5 10v10h14V10m-10 10v-7h6v7"/>',
  open:'<path d="M13 4h7v7m0-7-10 10M9 6H4v14h14v-5"/>',
  right:'<path d="m9 5 7 7-7 7"/>', left:'<path d="m15 5-7 7 7 7"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>', cross:'<path d="m5 5 14 14m0-14L5 19"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  trend:'<path d="m3 16 6-6 4 4 8-9m-6 0h6v6"/>',
  search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/>',
  filter:'<path d="M3 5h18l-7 8v5l-4 2v-7z"/>',
  pin:'<path d="m9 4 10 5-3 2-2 5-3-2-5 6 3-7-3-2 4-3z"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  note:'<path d="M4 4h16v12l-5 4H4zm11 16v-5h5M8 8h8m-8 4h6"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a16 16 0 0 1 0 18 16 16 0 0 1 0-18"/>',
  swap:'<path d="m4 9 3-3 3 3M7 6v12m7-3 3 3 3-3m-3 3V6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  check:'<path d="m4 12 5 5L20 6"/>', arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>'
};
const icon = (key, size=18) => '<svg class="da-icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(shapes[key] || '')+'</svg>';
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s||'').toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const badge = status => '<span class="da-badge da-tag-'+Math.max(0,statuses.indexOf(status))+'"><i></i>'+esc(status || 'Chưa cập nhật')+'</span>';
const adminUrl = key => key === 'dashboard' ? '/admin/dashboard' : '/admin/'+ key;
const detailUrl = id => '/admin/consultations/'+encodeURIComponent(id);
const fmt = number => new Intl.NumberFormat('vi-VN').format(number);
const dayFormatter = new Intl.DateTimeFormat('en-CA',{ timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
const timeFormatter = new Intl.DateTimeFormat('vi-VN',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric',hour12:false});
function isoDay(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(+date)) return '';
  const parts = Object.fromEntries(dayFormatter.formatToParts(date).map(p=>[p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}
function shiftDay(day, offset) {const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10);}
function displayDate(iso) {const p=iso?.slice(0,10).split('-');return p?.length === 3 ? p.reverse().join('/') : '—';}
function displayTime(value) {const date=new Date(value);return value&&Number.isFinite(+date)?timeFormatter.format(date):'—';}
function requireCss(href) {
  if(document.querySelector('link[data-da-style="'+href+'"]'))return;
  const link=document.createElement('link'); link.rel='stylesheet'; link.href=href;link.dataset.daStyle=href;document.head.append(link);
}
async function api(path, opts={}) {
  const response=await fetch(path,{credentials:'same-origin',cache:'no-store',...opts});
  if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(typeof data.error==='string'?data.error:'Không thể tải dữ liệu ('+response.status+').');}
  return response.status===204?{}:response.json();
}
function authNotice(root,session,failed=false) {
  const signed=Boolean(session?.email),returnTo=encodeURIComponent(location.pathname+location.search);
  root.innerHTML='<div class="da da-auth"><div class="da-authbox"><img src="/assets/logo.png" alt="Defavico Travel"><span class="da-authicon">'+icon('lock',30)+'</span><h1>'+(failed?'Chưa thể tải trang quản trị':signed?'Tài khoản chưa có quyền quản trị':'Đăng nhập trang quản trị')+'</h1><p>'+(failed?'Kiểm tra kết nối rồi thử tải lại.':signed?'Vui lòng liên hệ quản trị viên để được cấp vai trò phù hợp.':'Dùng tài khoản được cấp quyền để quản lý nội dung và yêu cầu tư vấn.')+'</p>'+(!signed?'<a class="da-button da-primary" href="/signin-with-chatgpt?return_to='+returnTo+'">Đăng nhập với ChatGPT</a>':'')+'<button class="da-button" type="button" data-reload>Thử lại</button><a class="da-backlink" href="/">Về website</a></div></div>';
  root.querySelector('[data-reload]').onclick=()=>location.reload();
}
function shell(root,session,active){
  const links=menus.filter(m=>m[3].includes(session.role));
  const groups=[['Kinh doanh',['dashboard','consultations']],['Nội dung',['tours','services','partners','posts']],['Hệ thống',['users']]];
  const side=groups.map(([name,keys])=>{const items=links.filter(m=>keys.includes(m[0]));return !items.length?'':'<div class="da-navgroup"><div class="da-navlabel">'+name+'</div>'+items.map(([key,title,ic])=>'<a class="da-navlink'+(key===active?' da-selected':'')+'" href="'+adminUrl(key)+'" '+(key===active?'aria-current="page"':'')+'>'+icon(ic)+'<span>'+title+'</span></a>').join('')+'</div>';}).join('');
  const current=menus.find(m=>m[0]===active)?.[1] || 'Quản trị';
  const role=roleLabels[session.role]||'Nhân viên';
  root.innerHTML='<div class="da da-shell"><aside class="da-side"><div class="da-logogroup"><a href="/admin" class="da-logo"><img src="/assets/logo.png" alt="Defavico Travel"></a><button class="da-close" aria-label="Đóng thực đơn">'+icon('cross')+'</button></div><nav aria-label="Quản trị">'+side+'</nav><a class="da-gosite" href="/">'+icon('globe')+'Xem website'+icon('open',14)+'</a></aside><button class="da-shade" aria-label="Đóng thực đơn"></button><div class="da-work"><header class="da-bar"><button class="da-menubtn" aria-label="Mở thực đơn" aria-expanded="false">'+icon('menu',22)+'</button><div class="da-crumb"><span>Quản trị</span>'+icon('right',12)+'<strong>'+esc(current)+'</strong></div><div class="da-actor"><div><b>'+esc(role)+'</b>'+(session.email?'<small>'+esc(session.email)+'</small>':'')+'</div><span class="da-avatar">'+esc((session.email || role).slice(0,2).toUpperCase())+'</span></div></header><main class="da-main"></main></div></div>';
  const wrap=root.querySelector('.da-shell'), menuBtn=wrap.querySelector('.da-menubtn');
  const toggle=open=>{wrap.classList.toggle('da-open',open);menuBtn.setAttribute('aria-expanded',String(open));if(open)wrap.querySelector('.da-close').focus();else menuBtn.focus();};
  menuBtn.onclick=()=>toggle(true);wrap.querySelector('.da-close').onclick=wrap.querySelector('.da-shade').onclick=()=>toggle(false);
  wrap.onkeydown=e=>{if(e.key==='Escape'&&wrap.classList.contains('da-open'))toggle(false);};
  return wrap.querySelector('.da-main');
}
function empty(iconName,title,text){return '<div class="da-empty"><span>'+icon(iconName,24)+'</span><b>'+esc(title)+'</b><p>'+esc(text)+'</p></div>';}
function heading(title,sub,actions=''){return '<div class="da-heading"><div><h1>'+esc(title)+'</h1><p>'+esc(sub)+'</p></div>'+actions+'</div>';}
function actionLink(label,href,kind='',ic='right'){return '<a class="da-button '+kind+'" href="'+esc(href)+'">'+esc(label)+icon(ic,15)+'</a>';}
function stat(label,num,help,ic){return '<article class="da-stat"><div class="da-stat-top"><span>'+esc(label)+'</span><i>'+icon(ic,20)+'</i></div><b>'+esc(num)+'</b><small>'+esc(help)+'</small></article>';}
function weekRange(offset){
  const today=isoDay(new Date()),weekday=new Date(today+'T12:00:00Z').getUTCDay();
  const from=shiftDay(today,-((weekday+6)%7)+offset*7);
  return {today,from,to:shiftDay(from,6)};
}
function dayGraph(days){
  const max=Math.max(4,...days.map(d=>d.count)),ceil=Math.ceil(max/4)*4;
  const x=i=>35+i*74,y=n=>159-(n/ceil)*122;
  const dots=days.map((d,i)=>x(i)+','+y(d.count)), points=dots.join(' ');
  const grid=[0,1,2,3,4].map(t=>'<line x1="34" y1="'+y(t*ceil/4)+'" x2="479" y2="'+y(t*ceil/4)+'" stroke="#dce6e6" stroke-dasharray="3 5"/><text x="12" y="'+(y(t*ceil/4)+4)+'" text-anchor="middle">'+fmt(t*ceil/4)+'</text>').join('');
  return '<svg class="da-graph" viewBox="0 0 510 197" role="img" aria-label="'+esc(days.map(d=>d.label+' '+d.count+' yêu cầu').join(', '))+'">'+grid+'<polygon points="35,159 '+points+' 479,159" fill="#e3f3f1"/><polyline points="'+points+'" fill="none" stroke="#127e80" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/>'+days.map((d,i)=>'<circle cx="'+x(i)+'" cy="'+y(d.count)+'" r="4" fill="white" stroke="#127e80" stroke-width="2.5"/><text x="'+x(i)+'" y="'+(y(d.count)-11)+'" text-anchor="middle" class="da-graph-val">'+d.count+'</text><text x="'+x(i)+'" y="185" text-anchor="middle">'+d.label+'</text>').join('')+'</svg>';
}
function drawDashboard(content,items,offset=0){
  const {today,from,to}=weekRange(offset);
  const rangeItems=items.filter(l=>{const dt=isoDay(l.createdAt);return dt&&dt>=from&&dt<=to;});
  const categories=new Map(), perDay=new Map();
  rangeItems.forEach(item=>{const day=isoDay(item.createdAt);perDay.set(day,(perDay.get(day)||0)+1);if(item.category)categories.set(item.category,(categories.get(item.category)||0)+1);});
  const rank=[...categories].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'vi'));
  const days=['T2','T3','T4','T5','T6','T7','CN'].map((label,i)=>({label,count:perDay.get(shiftDay(from,i))||0}));
  const period=displayDate(from)+' – '+displayDate(to);
  const actions='<div class="da-datebar"><button type="button" class="da-square" data-prev aria-label="Tuần trước">'+icon('left',17)+'</button><span>'+icon('calendar',16)+esc(period)+'</span><button type="button" class="da-square" data-next '+(offset===0?'disabled':'')+' aria-label="Tuần sau">'+icon('right',17)+'</button></div>';
  const rankHtml=rank.length?'<div class="da-ranks">'+rank.map(([name,n])=>'<div class="da-rank"><div><span>'+esc(name)+'</span><b>'+fmt(n)+'</b></div><div class="da-meter"><i style="width:'+(100*n/rank[0][1]).toFixed(2)+'%"></i></div></div>').join('')+'</div>':empty('compass','Chưa có dữ liệu dòng tour','Yêu cầu có dòng tour sẽ xuất hiện tại đây.');
  const recents=rangeItems.slice().sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'')).slice(0,4);
  content.innerHTML=heading('Tổng quan tư vấn','Theo dõi yêu cầu của khách và mức độ quan tâm theo dòng tour.',actions)
    +'<div class="da-stats">'+stat('Tiếp nhận hôm nay',fmt(items.filter(i=>isoDay(i.createdAt)===today).length),'Ngày '+displayDate(today)+' · giờ Paris','inbox')
    +stat('Tiếp nhận trong tuần',fmt(rangeItems.length),period,'calendar')+stat('Dòng tour được quan tâm nhất',rank[0]?.[0]||'—',rank[0]?fmt(rank[0][1])+' yêu cầu trong kỳ':'Chưa có yêu cầu theo dòng tour','compass')+'</div>'
    +'<div class="da-insights"><section class="da-panel"><div class="da-phead"><h2>Yêu cầu theo ngày</h2><small>Tuần đã chọn</small></div>'+dayGraph(days)+'</section><section class="da-panel"><div class="da-phead"><h2>Mức quan tâm theo dòng tour</h2></div>'+rankHtml+'</section></div>'
    +'<section class="da-panel da-latest"><div class="da-phead"><h2>Yêu cầu gần nhất trong tuần</h2><a href="/admin/consultations">Xem tất cả '+icon('arrow',16)+'</a></div>'
    +(recents.length?'<div class="da-recent">'+recents.map(l=>'<a href="'+detailUrl(l.id)+'"><span class="da-smallava">'+esc((l.fullName||'K').trim().slice(0,1).toUpperCase())+'</span><span class="da-recent-name"><b>'+esc(l.fullName||'Khách hàng')+'</b><small>'+esc(l.reference||l.id)+' · '+displayTime(l.createdAt)+'</small></span><span class="da-recent-dest">'+esc(l.tourName||l.destination||'—')+'</span>'+badge(l.status)+icon('right',14)+'</a>').join('')+'</div>':empty('inbox','Chưa có yêu cầu trong tuần','Khi khách gửi biểu mẫu, yêu cầu sẽ hiển thị tại đây.'))+'</section>';
  content.querySelector('[data-prev]').onclick=()=>drawDashboard(content,items,offset-1);
  content.querySelector('[data-next]').onclick=()=>{if(offset<0)drawDashboard(content,items,offset+1);};
}

const sheetHeaders=['Mã yêu cầu','Khách hàng','Email','Điện thoại','Dòng tour','Điểm đến','Tour','Ngày đi','Số khách','Trạng thái','Tiếp nhận (Paris)','Yêu cầu riêng'];
function cellValues(l){return [l.reference||l.id,l.fullName,l.email,l.phone,l.category,l.destination,l.tourName,l.departureDate?displayDate(l.departureDate):'',l.partySize??'',l.status,displayTime(l.createdAt),l.notes];}
function xml(value) {
  return String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').slice(0,32767).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}
function crc32(bytes){
  let crc=0xffffffff;
  for(const byte of bytes){crc^=byte;for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
function zipStored(parts){
  const enc=new TextEncoder(),local=[],central=[];let offset=0,totalCentral=0;
  for(const [path,contents] of Object.entries(parts)){
    const name=enc.encode(path),data=enc.encode(contents),crc=crc32(data);
    const makeRecord=(len,sig)=>{const bytes=new Uint8Array(len+name.length);new DataView(bytes.buffer).setUint32(0,sig,true);bytes.set(name,len);return bytes;};
    const header=makeRecord(30,0x04034b50),view=new DataView(header.buffer);
    view.setUint16(4,20,true);view.setUint16(12,33,true);view.setUint32(14,crc,true);view.setUint32(18,data.length,true);view.setUint32(22,data.length,true);view.setUint16(26,name.length,true);
    const entry=makeRecord(46,0x02014b50),dir=new DataView(entry.buffer);
    dir.setUint16(4,20,true);dir.setUint16(6,20,true);dir.setUint16(14,33,true);dir.setUint32(16,crc,true);dir.setUint32(20,data.length,true);dir.setUint32(24,data.length,true);dir.setUint16(28,name.length,true);dir.setUint32(42,offset,true);
    local.push(header,data);central.push(entry);offset+=header.length+data.length;totalCentral+=entry.length;
  }
  const end=new Uint8Array(22),endView=new DataView(end.buffer);
  endView.setUint32(0,0x06054b50,true);endView.setUint16(8,central.length,true);endView.setUint16(10,central.length,true);endView.setUint32(12,totalCentral,true);endView.setUint32(16,offset,true);
  return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export function makeLeadWorkbook(items) {
  const xns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pack='http://schemas.openxmlformats.org/package/2006/relationships';
  const data=[sheetHeaders,...items.map(cellValues)];
  const rows=data.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>{const cell=String.fromCharCode(65+c)+(r+1);return typeof v==='number'&&Number.isFinite(v)?'<c r="'+cell+'"><v>'+v+'</v></c>':'<c r="'+cell+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';}).join('')+'</row>').join('');
  return zipStored({
    '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':'<Relationships xmlns="'+pack+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':'<workbook xmlns="'+xns+'" xmlns:r="'+rel+'"><sheets><sheet name="Yêu cầu tư vấn" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+pack+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+xns+'"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>'+[16,24,32,18,21,28,30,15,12,20,24,60].map((n,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+n+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows+'</sheetData><autoFilter ref="A1:L'+data.length+'"/></worksheet>'
  });
}
function downloadExcel(items){
  const url=URL.createObjectURL(makeLeadWorkbook(items)),a=document.createElement('a');a.href=url;a.download='Defavico_Yeu_cau_tu_van_'+isoDay(new Date())+'.xlsx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const cols=[
  ['reference','Mã yêu cầu'],['fullName','Khách hàng'],['category','Dòng tour'],['dest','Điểm đến / Tour'],['createdAt','Tiếp nhận'],['status','Trạng thái']
];
function normalizedRows(items){return items.map(l=>({...l,reference:l.reference||String(l.id),dest:l.tourName||l.destination||l.serviceSlug||'',search:norm([l.reference,l.id,l.fullName,l.email,l.phone,l.tourName,l.destination,l.serviceSlug].join(' '))}));}
function drawQueue(content,source){
  const data=normalizedRows(source),state={q:'',category:'',status:'',from:'',to:'',sort:'createdAt',asc:false,pin:true,page:1};
  const perPage=10;
  const cats=[...new Set(data.map(l=>l.category).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'vi'));
  content.innerHTML=heading('Yêu cầu tư vấn','Tra cứu nhu cầu và theo dõi từng lần trao đổi với khách.','<button class="da-button da-primary" type="button" data-export>'+icon('download')+'Xuất Excel</button>')+
    '<div class="da-panel da-queue"><div class="da-query"><label class="da-qsearch">'+icon('search')+'<input data-query placeholder="Mã, tên, email hoặc điểm đến" aria-label="Tìm yêu cầu"></label><button data-pin type="button" class="da-button da-pin" aria-pressed="true">'+icon('pin',16)+'<span>Bỏ ghim mã</span></button></div><div class="da-filters"><label>Dòng tour<select data-k="category"><option value="">Tất cả dòng tour</option>'+cats.map(c=>'<option>'+esc(c)+'</option>').join('')+'</select></label><label>Trạng thái<select data-k="status"><option value="">Tất cả trạng thái</option>'+statuses.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></label><label>Nhận từ ngày<input type="date" data-k="from"></label><label>Đến ngày<input type="date" data-k="to"></label><button type="button" class="da-clear" data-clear>Xóa bộ lọc</button></div><div class="da-rangeerr" role="status"></div><div class="da-results"></div></div>';
  const results=content.querySelector('.da-results'),query=content.querySelector('[data-query]'), exporter=content.querySelector('[data-export]');
  let filtered=[];
  function draw(){
    const q=norm(state.q.trim());
    const invalid=Boolean(state.from && state.to && state.from>state.to);
    content.querySelector('.da-rangeerr').textContent=invalid?'Ngày kết thúc phải từ ngày bắt đầu trở đi.':'';
    filtered=invalid?[]:data.filter(l=>{const day=isoDay(l.createdAt);return (!q||l.search.includes(q))&&(!state.category||state.category===l.category)&&(!state.status||l.status===state.status)&&(!state.from||day>=state.from)&&(!state.to||day<=state.to);});
    filtered.sort((a,b)=>{const cmp=String(a[state.sort]||'').localeCompare(String(b[state.sort]||''),'vi',{numeric:true,sensitivity:'base'});return (state.asc?cmp:-cmp)||String(a.reference).localeCompare(String(b.reference),'vi',{numeric:true});});
    const max=Math.max(1,Math.ceil(filtered.length/perPage));state.page=Math.min(state.page,max);
    const subset=filtered.slice((state.page-1)*perPage,state.page*perPage);
    exporter.disabled=!filtered.length;
    const thead='<thead><tr>'+cols.map(([key,title])=>'<th scope="col" aria-sort="'+(state.sort===key?(state.asc?'ascending':'descending'):'none')+'"><button type="button" data-sort="'+key+'">'+title+(state.sort===key?(state.asc?' ↑':' ↓'):icon('swap',13))+'</button></th>').join('')+'</tr></thead>';
    const body=subset.map(l=>'<tr><td><a href="'+detailUrl(l.id)+'">'+esc(l.reference)+'</a></td><td><a class="da-human" href="'+detailUrl(l.id)+'">'+esc(l.fullName||'Khách hàng')+'</a></td><td>'+esc(l.category||'—')+'</td><td>'+esc(l.dest||'—')+'</td><td>'+esc(displayTime(l.createdAt))+'</td><td>'+badge(l.status)+'</td></tr>').join('');
    const enabled=Boolean(state.q||state.category||state.status||state.from||state.to);
    content.querySelector('[data-clear]').disabled=!enabled;
    results.innerHTML='<div class="da-tablescroll"><table class="da-table '+(state.pin?'da-pinned':'')+'">'+thead+'<tbody>'+body+'</tbody></table></div>'+(subset.length?'':empty('inbox',enabled?'Không tìm thấy yêu cầu phù hợp':'Chưa có yêu cầu tư vấn',enabled?'Thử thay đổi từ khóa hoặc xóa bộ lọc.':'Yêu cầu mới từ website sẽ xuất hiện trong bảng.'))+'<div class="da-pagination"><span>'+(filtered.length?((state.page-1)*perPage+1)+'–'+Math.min(state.page*perPage,filtered.length)+' / ':'')+fmt(filtered.length)+' yêu cầu</span><div><button type="button" data-turn="-1" class="da-square" '+(state.page<=1?'disabled':'')+' aria-label="Trang trước">'+icon('left',15)+'</button><span>Trang '+state.page+' / '+max+'</span><button type="button" data-turn="1" class="da-square" '+(state.page>=max?'disabled':'')+' aria-label="Trang sau">'+icon('right',15)+'</button></div></div>';
    results.querySelectorAll('[data-sort]').forEach(btn=>btn.onclick=()=>{const key=btn.dataset.sort;state.asc=key===state.sort?!state.asc:key!=='createdAt';state.sort=key;state.page=1;draw();});
    results.querySelectorAll('[data-turn]').forEach(btn=>btn.onclick=()=>{state.page+=Number(btn.dataset.turn);draw();});
  }
  query.oninput=()=>{state.q=query.value;state.page=1;draw();};
  content.querySelectorAll('[data-k]').forEach(el=>el.onchange=()=>{state[el.dataset.k]=el.value;state.page=1;draw();});
  content.querySelector('[data-clear]').onclick=()=>{for(const k of ['q','category','status','from','to'])state[k]='';query.value='';content.querySelectorAll('[data-k]').forEach(el=>el.value='');state.page=1;draw();};
  const pin=content.querySelector('[data-pin]');
  pin.onclick=()=>{state.pin=!state.pin;pin.setAttribute('aria-pressed',String(state.pin));pin.querySelector('span').textContent=state.pin?'Bỏ ghim mã':'Ghim mã';draw();};
  exporter.onclick=()=>downloadExcel(filtered);draw();
}
function pair(key,value){return '<div><dt>'+esc(key)+'</dt><dd>'+esc(value||'—')+'</dd></div>';}
function drawRecord(content,lead,role,success=''){
  const delivery={pending:'Chờ gửi',accepted:'Dịch vụ gửi thư đã tiếp nhận',review:'Cần kiểm tra'};
  const notifications=lead.notifications||{};
  const emails=['customer','sales'].filter(key=>notifications[key]).map(key=>'<div><span>'+ (key==='customer'?'Gửi khách hàng':'Báo cho kinh doanh')+'</span><b>'+esc(delivery[notifications[key]]||notifications[key])+'</b></div>').join('');
  const mailPanel=emails?'<section class="da-panel da-mail"><div class="da-phead"><h2>Thông báo email</h2>'+icon('mail')+'</div>'+emails+(role==='Admin'&&Object.values(notifications).includes('pending')?'<button type="button" data-retrymail class="da-button">Thử gửi các thư đang chờ</button><p aria-live="polite"></p>':'')+'</section>':'';
  const events=Array.isArray(lead.history)?lead.history.slice().sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))):[];
  const eventHtml=events.length?events.map(e=>'<li><span></span><div><div class="da-eventtop"><time>'+esc(displayTime(e.at))+'</time>'+(e.actor || e.by?' · '+esc(e.actor || e.by):'')+'</div>'+(e.status?'<strong>'+esc(e.status)+'</strong>':'')+(e.note?'<p>'+esc(e.note)+'</p>':'')+'</div></li>').join(''):'<li class="da-noevent">Chưa có lần trao đổi được ghi lại.</li>';
  const current=lead.status||statuses[0];
  content.innerHTML='<a class="da-backlink" href="/admin/consultations">'+icon('left',15)+'Danh sách yêu cầu</a>'+heading('Hồ sơ '+(lead.reference||lead.id),'Tiếp nhận '+displayTime(lead.createdAt)+' · giờ Paris')+
    '<div class="da-record"><section class="da-panel da-customer"><div class="da-personhead"><span>'+esc((lead.fullName||'K').trim().slice(0,1).toUpperCase())+'</span><div><h2>'+esc(lead.fullName||'Khách hàng')+'</h2><small>'+esc(lead.reference || lead.id)+'</small></div></div><dl class="da-datalist">'+pair('Email',lead.email)+pair('Điện thoại',lead.phone)+pair('Dòng tour',lead.category)+pair('Điểm đến',lead.destination)+pair('Tour quan tâm',lead.tourName)+(lead.serviceSlug?pair('Dịch vụ',lead.serviceName||lead.serviceSlug):'')+pair('Khởi hành dự kiến',displayDate(lead.departureDate))+pair('Quy mô đoàn',lead.partySize?lead.partySize+' khách':'')+pair('Yêu cầu riêng',lead.notes)+'</dl></section><div class="da-recordright"><section class="da-panel"><div class="da-phead"><h2>Chăm sóc khách hàng</h2>'+badge(current)+'</div><form class="da-followform"><label>Trạng thái tư vấn<select name="status">'+statuses.map(s=>'<option '+(s===current?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label><label>Ghi chú mới<textarea name="note" rows="3" maxlength="2000" placeholder="Ghi nội dung trao đổi hoặc việc cần theo dõi…"></textarea></label><div class="da-savebar"><span role="status" class="da-feedback">'+esc(success)+'</span><button disabled class="da-button da-primary">'+icon('check',16)+'Lưu cập nhật</button></div></form></section><section class="da-panel da-hist"><div class="da-phead"><h2>Lịch sử tư vấn</h2></div><ol>'+eventHtml+'</ol></section>'+mailPanel+'</div></div>';
  const retryMail=content.querySelector('[data-retrymail]');
  if(retryMail)retryMail.onclick=async()=>{
    retryMail.disabled=true;const msg=retryMail.nextElementSibling;msg.textContent='Đang kiểm tra…';
    try{await api('/api/admin/consultations/'+encodeURIComponent(lead.id)+'/retry-email',{method:'POST'});const fresh=await api('/api/admin/consultations/'+encodeURIComponent(lead.id));drawRecord(content,fresh,role,'Đã kiểm tra các thư đang chờ.');}
    catch(err){msg.textContent=err.message;retryMail.disabled=false;}
  };
  const form=content.querySelector('.da-followform'),{note,status}=form.elements;
  const submit=form.querySelector('button'),out=form.querySelector('.da-feedback');
  const refresh=()=>{submit.disabled=!note.value.trim()&&status.value===current;};
  form.oninput=form.onchange=refresh;
  form.onsubmit=async e=>{
    e.preventDefault();if(submit.disabled)return;const text=note.value.trim(),next=status.value;
    submit.disabled=true;note.disabled=status.disabled=true;out.textContent='Đang lưu…';out.classList.remove('da-error');
    try{
      await api('/api/admin/consultations/'+encodeURIComponent(lead.id)+'/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:next,note:text,previousStatus:current})});
    }catch(err){note.disabled=status.disabled=false;out.textContent=err.message;out.classList.add('da-error');refresh();return;}
    note.value='';out.textContent='Đã lưu.';
    try{const data=await api('/api/admin/consultations');const fresh=data.items.find(i=>String(i.id)===String(lead.id));if(!fresh)throw new Error();drawRecord(content,fresh,role,'Đã lưu cập nhật.');}
    catch{out.textContent='Đã lưu. Tải lại trang để xem lịch sử mới.';const reload=document.createElement('button');reload.type='button';reload.className='da-button';reload.textContent='Tải lại';reload.onclick=()=>location.reload();submit.replaceWith(reload);}
  };
}
export async function renderAdmin(root,path=location.pathname) {
  requireCss('/admin.css');
  let session;
  try{session=await api('/api/session');}catch{authNotice(root,null,true);return;}
  if(session.role==='Quản lý Tour') session={...session,role:'TourManager'};
  if(!roleLabels[session.role]){authNotice(root,session);return;}
  const parts=path.split('?')[0].replace(/\/+$/,'').split('/'),requested=parts[2]||'';
  const home=session.role==='TourManager'?'tours':session.role==='CSKH'?'consultations':'dashboard';
  const active=requested||home,menu=menus.find(m=>m[0]===active);
  const content=shell(root,session,active);
  document.title=(menu?.[1]||'Quản trị')+' · Defavico Travel';
  if(!menu||!menu[3].includes(session.role)){content.innerHTML=heading(menu?'Quyền truy cập hạn chế':'Không tìm thấy trang','Chọn một chức năng trong thực đơn quản trị.',actionLink('Về trang quản trị','/admin'));return;}
  if(active!=='dashboard'&&active!=='consultations'){
    try{await renderCMS(content,requested?path:'/admin/'+active,session);}
    catch(err){content.innerHTML=empty('note','Chưa thể mở nội dung',err.message);}
    return;
  }
  content.innerHTML='<p class="da-loading" role="status">Đang tải dữ liệu…</p>';
  try{
    const {items=[]}=await api('/api/admin/consultations');
    if(active==='dashboard'){drawDashboard(content,items);return;}
    if(parts[3]){
      let id=parts[3];try{id=decodeURIComponent(id);}catch{}
      const lead=items.find(l=>String(l.id)===id||l.reference===id);
      if(lead)drawRecord(content,lead,session.role);else content.innerHTML=heading('Không tìm thấy yêu cầu','Hồ sơ có thể đã thay đổi hoặc tài khoản chưa được cấp quyền.',actionLink('Danh sách yêu cầu','/admin/consultations'));
      return;
    }
    drawQueue(content,items);
  }catch(err){content.innerHTML=empty('inbox','Chưa thể tải dữ liệu',err.message)+'<button class="da-button" data-retry>Thử lại</button>';content.querySelector('[data-retry]').onclick=()=>renderAdmin(root,path);}
}
