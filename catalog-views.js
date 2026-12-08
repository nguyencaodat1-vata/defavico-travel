const categories = ["Luxury Travel","Private Tour","Tour trọn gói","Tour hành hương","Cruise","MICE & Business"];
const catLabels = ["Luxury Travel","Private Tour","Tour trọn gói","Tour hành hương","Cruise","MICE & Business"];
const catText = ["Trải nghiệm và lưu trú cao cấp","Lịch trình riêng cho gia đình, nhóm nhỏ","Hành trình và dịch vụ trọn gói","Những điểm đến của đức tin","Du thuyền đường biển và đường sông","Chương trình dành cho doanh nghiệp"];
const gallerySlides = [{"src":"/defavico-travel/assets/hero-paris.jpg","loc":"Paris, Pháp","name":"Paris","pos":"50% 47%"},{"src":"/defavico-travel/assets/alpine-lake.jpg","loc":"Miền Alps, châu Âu","name":"Miền Alps","pos":"50% 49%"},{"src":"/defavico-travel/assets/venice.jpg","loc":"Venice, Ý","name":"Venice","pos":"50% 51%"}];
const iconPaths = {"arrow":"<path d=\"M4 12h16m-6-6 6 6-6 6\"/>","northeast":"<path d=\"M6 18 18 6M6 6h12v12\"/>","chevron":"<path d=\"m7 10 5 5 5-5\"/>","left":"<path d=\"m14 6-6 6 6 6\"/>","right":"<path d=\"m10 6 6 6-6 6\"/>","pin":"<path d=\"M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z\"/><circle cx=\"12\" cy=\"10\" r=\"2.5\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"M12 7v5l3.5 2\"/>","user":"<circle cx=\"12\" cy=\"8\" r=\"3.4\"/><path d=\"M5 20v-2a7 7 0 0 1 14 0v2\"/>","menu":"<path d=\"M3 6h18M3 12h18M3 18h18\"/>","close":"<path d=\"m5 5 14 14m0-14L5 19\"/>","search":"<circle cx=\"10\" cy=\"10\" r=\"6.3\"/><path d=\"m15 15 5 5\"/>","sliders":"<path d=\"M3 7h7m5 0h6M3 17h11m5 0h2\"/><circle cx=\"12\" cy=\"7\" r=\"2.2\"/><circle cx=\"16\" cy=\"17\" r=\"2.2\"/>","compass":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m15.5 8.5-2 5-5 2 2-5 5-2Z\"/>","mail":"<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"m3 6 9 7 9-7\"/>","diamond":"<path d=\"M12 2c1.6 5.6 4.4 8.4 10 10-5.6 1.6-8.4 4.4-10 10-1.6-5.6-4.4-8.4-10-10 5.6-1.6 8.4-4.4 10-10Z\"/>"};
const gfOffice = {"address":"2 Rue de l’Abreuvoir, 94150 Rungis, France","email":"info@defavico-travel.com","phone":"+33 (0)1 56 30 93 16","tel":"+33156309316"};
const gfCategories = ["Luxury Travel","Private Tour","Tour trọn gói","Tour hành hương","Cruise","MICE & Business"];
function esc(v) {return String(v ?? '').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
function imgUrl(v){
  const x=String(v || '');
  if (x.startsWith('/') && !x.startsWith('//') && !x.includes('\\')) return x;
  try {const u = new URL(x); return u.protocol === 'https:' ? u.href : '';} catch {return '';}
}
function picture(v, alt, className='', eager=false) {
  return '<img class="'+esc(className)+'" src="'+esc(imgUrl(v)||'/assets/alpine-lake.jpg')+'" alt="'+esc(alt)+'" loading="'+(eager?'eager':'lazy')+'" decoding="async">';
}
function ico(id, size=18){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+(iconPaths[id]||'')+'</svg>';}
function routeTour(t){return '/tours/'+encodeURIComponent(t.slug);}
function tranPrice(t){if(t.priceMode==='reference' && t.referencePrice!=null && Number.isFinite(Number(t.referencePrice))){try{return 'Từ '+new Intl.NumberFormat('vi-VN',{style:'currency',currency:t.currency||'VND',maximumFractionDigits:0}).format(Number(t.referencePrice))+'/khách';}catch{return 'Liên hệ báo giá';}}return 'Báo giá theo yêu cầu';}
function nav(path,content){
 const items = [['Trang chủ','/'],['Tour châu Âu','/tours'],['Dịch vụ','/dich-vu'],['Cẩm nang','/cam-nang'],['Giới thiệu','/gioi-thieu'],['Liên hệ','/lien-he']];
 function links(){return items.map(([name,href])=>{
   const active = href==='/'? path==='/':path===href||path.startsWith(href+'/');
   const expandable=href==='/tours'||href==='/dich-vu';
   const sub=href==='/tours'?categories.map(c=>[c,'/tours?dong='+encodeURIComponent(c)]):(content.services||[]).map(s=>[s.title,'/dich-vu?service='+encodeURIComponent(s.slug)]);
   return '<div class="dv-navitem"><a '+(active?'aria-current="page" ':'')+'href="'+href+'">'+name+'</a>'+
    (expandable && sub.length?'<button class="dv-subbtn" aria-expanded="false" aria-label="Mở menu '+name+'">'+ico('chevron',13)+'</button><div class="dv-submenu" hidden>'+sub.map(([n,h])=>'<a href="'+esc(h)+'">'+esc(n)+'</a>').join('')+'</div>':'')+'</div>';}).join('');}
 return '<a href="#dv-main" class="dv-skip">Đến nội dung</a><header class="dv-header"><div class="dv-navwrap"><a class="dv-brand" href="/" aria-label="Trang chủ Defavico Travel"><img src="/assets/logo.png" alt="Defavico Travel"></a><nav class="dv-nav" id="dv-mobile-nav" aria-label="Điều hướng chính">'+links()+'<a class="dv-mobileadmin" href="/admin">'+ico('user',17)+' Trang quản trị</a></nav><div class="dv-headtools"><a class="dv-account" aria-label="Đăng nhập quản trị" title="Đăng nhập quản trị" href="/admin">'+ico('user',19)+'</a><a href="/tu-van" class="dv-navcta">Thiết kế tour '+ico('northeast',15)+'</a><button class="dv-menubtn" aria-controls="dv-mobile-nav" aria-label="Mở menu" aria-expanded="false">'+ico('menu',22)+'</button></div></div></header>';
}
function foot(){return '<footer class="dv-foot"><div class="dv-footbody"><div><a href="/" class="dv-footmark">Defavico <i>Travel</i></a><p>Đồng hành cùng bạn tại châu Âu từ năm 2018.</p></div><div><strong>Khám phá</strong><a href="/tours">Tour châu Âu</a><a href="/dich-vu">Dịch vụ hỗ trợ</a><a href="/cam-nang">Cẩm nang</a></div><div><strong>Defavico Travel</strong><a href="/gioi-thieu">Giới thiệu</a><a href="/doi-tac">Đối tác</a><a href="/lien-he">Liên hệ</a><a href="/gioi-thieu#nguon-anh">Nguồn ảnh</a><a href="/admin">Trang quản trị</a></div><div><strong>Liên hệ tại Pháp</strong><a href="mailto:info@defavico-travel.com">info@defavico-travel.com</a><a href="tel:+33156309316">+33 (0)1 56 30 93 16</a></div></div><div class="dv-copy">Defavico Travel <span>Paris, France</span></div></footer>';}
function kicker(txt){return '<div class="dv-kicker"><i></i>'+esc(txt)+'</div>';}
function trail(arr){return '<nav class="dv-breadcrumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a>'+arr.map(([name,href])=>'<span>/</span>'+(href?'<a href="'+esc(href)+'">'+esc(name)+'</a>':'<b>'+esc(name)+'</b>')).join('')+'</nav>';}
function tourCard(t,eager=false){
 return '<article class="dv-card"><a href="'+routeTour(t)+'" class="dv-cardlink">'+
   '<div class="dv-cardpic">'+picture(t.image||t.gallery?.[0],t.name,'',eager)+'<span class="dv-cardtag">'+esc(t.category)+'</span></div>'+
   '<div class="dv-cardmeta">'+ico('pin',15)+esc((t.destinations||[]).join(' · '))+'</div>'+
   '<h3>'+esc(t.name)+'</h3><div class="dv-cardbottom"><span>'+ico('clock',15)+esc(t.durationDays)+' ngày</span><b>'+esc(tranPrice(t))+'</b></div></a></article>';
}
function postCard(p){return '<article class="dv-postcard"><a href="/cam-nang/'+encodeURIComponent(p.slug)+'">'+picture(p.image,p.title)+'<small>'+esc(p.topic||'Cẩm nang')+'</small><h3>'+esc(p.title)+'</h3><span>Đọc bài viết '+ico('arrow',15)+'</span></a></article>';}
function designCTA(tour){const path=tour ? '/tu-van?tour='+encodeURIComponent(tour.slug) : '/tu-van';return '<section class="dv-invite"><div>'+kicker('Thiết kế tour riêng')+'<h2>Chuyến đi của bạn bắt đầu từ đâu?</h2></div><a class="dv-btn dv-darkbtn" href="'+path+'">Trao đổi với Defavico '+ico('arrow',17)+'</a></section>';}
function homeView(c){
 let featured=c.tours.slice(0,3);
 // Represent the variety of the catalogue without repeating products.
 const targeted=[c.tours.find(t=>t.slug==='french-riviera'),c.tours.find(t=>t.category==='Tour trọn gói'),c.tours.find(t=>t.category==='Tour hành hương')].filter(Boolean);
 featured=Array.from(new Set([...targeted,...featured])).slice(0,3);
 return '<section class="dv-hero" aria-label="Châu Âu cùng Defavico">'+
   '<img class="dv-herophoto" src="'+gallerySlides[0].src+'" alt="Paris, Pháp" fetchpriority="high"><div class="dv-herooverlay"></div>'+
   '<div class="dv-heroinner"><div class="dv-herocopy">'+kicker('European Travel Collection')+'<h1>Châu Âu,<br><em>theo cách của bạn.</em></h1>'+
   '<p>Khám phá châu Âu qua những hành trình riêng, được thiết kế bởi đội ngũ am hiểu từng điểm đến.</p>'+
   '<form class="dv-home-search" role="search" action="/tours" method="get"><label>'+ico('search',18)+'<input type="search" id="dv-home-query" name="q" aria-label="Tìm tour theo tên, mã hoặc điểm đến" placeholder="Tên tour, mã hoặc điểm đến" maxlength="120" enterkeyhint="search"></label><button type="submit">Tìm tour '+ico('arrow',17)+'</button></form></div>'+
   '<div class="dv-herobottom"><div class="dv-slidecontrol"><button aria-label="Ảnh trước" data-slide="-1">'+ico('left',13)+'</button><strong data-counter>01</strong><span class="dv-track"><i></i></span><span>03</span><button aria-label="Ảnh tiếp theo" data-slide="1">'+ico('right',13)+'</button></div><span class="dv-loc">'+ico('pin',15)+'<span data-location>Paris, Pháp</span></span></div></div></section>'+
   (featured.length?'<section class="dv-pad dv-feature">'+kicker('Bộ sưu tập tour')+'<div class="dv-heading"><h2>Hành trình <em>tinh tuyển</em></h2><a class="dv-textlink" href="/tours">Xem tất cả '+c.tours.length+' tour '+ico('arrow',18)+'</a></div><div class="dv-cardgrid">'+featured.map(t=>tourCard(t,true)).join('')+'</div></section>':'')+
   '<section class="dv-typewrap"><div class="dv-pad">'+kicker('Sáu dòng sản phẩm')+'<div class="dv-heading"><h2>Phong cách <em>du lịch</em></h2></div><div class="dv-types">'+categories.map((t,i)=>'<a href="/tours?dong='+encodeURIComponent(t)+'"><div><h3>'+esc(catLabels[i])+'</h3><span>'+catText[i]+'</span></div>'+ico('northeast',19)+'</a>').join('')+'</div></div></section>'+
   (c.posts.length?'<section class="dv-pad dv-journal">'+kicker('Cẩm nang Defavico')+'<div class="dv-heading"><h2>Sổ tay <em>châu Âu</em></h2><a class="dv-textlink" href="/cam-nang">Xem cẩm nang '+ico('arrow',17)+'</a></div><div class="dv-cardgrid">'+c.posts.slice(0,3).map(postCard).join('')+'</div></section>':'')+
   designCTA();
}
function selectOpt(list,val){return list.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===String(val)?'selected':'')+'>'+esc(n)+'</option>').join('');}
function catalogueView(c,url){
 let country=[...new Set(c.tours.flatMap(t=>t.destinations||[]))].sort((a,b)=>a.localeCompare(b,'vi'));
 return '<div class="dv-pad dv-interior">'+trail([['Tour châu Âu']])+kicker('European Travel Collection')+
  '<div class="dv-heading"><h1>Tìm hành trình <em>châu Âu</em></h1></div><div class="dv-filterbar" role="search"><label class="dv-searchlabel">'+ico('search',19)+'<input type="search" id="dv-query" placeholder="Tên tour, mã hoặc điểm đến" aria-label="Tìm tour theo tên, mã hoặc điểm đến" maxlength="120" enterkeyhint="search" value="'+esc(url.searchParams.get('q')||'')+'"></label>'+
  '<button class="dv-mobilefilter" aria-expanded="false" aria-controls="dv-filters">'+ico('sliders',17)+' Bộ lọc<span class="dv-filter-count" hidden></span></button><div id="dv-filters" class="dv-filters">'+
  [['country','Điểm đến',[['','Tất cả điểm đến'],...country.map(x=>[x,x])]],['duration','Thời lượng',[['','Tất cả thời lượng'],['short','Tối đa 7 ngày'],['medium','8–11 ngày'],['long','Từ 12 ngày']]],['price','Mức giá',[['','Tất cả mức giá'],['ask','Báo giá theo yêu cầu'],['ref','Có giá tham khảo'],['under75','Dưới 75 triệu đ/khách'],['from75','Từ 75 triệu đ/khách']]]].map(([key,title,options])=>'<label><span>'+title+'</span><select data-filter="'+key+'">'+selectOpt(options,url.searchParams.get(key)||'')+'</select></label>').join('')+
  '</div></div><div class="dv-catchips" aria-label="Dòng tour">'+['Tất cả',...categories].map((cat,i)=>'<button aria-pressed="'+((url.searchParams.get('dong')||'')===(i?cat:''))+'" data-category="'+esc(i?cat:'')+'">'+cat+'</button>').join('')+'</div><div class="dv-resultline"><p id="dv-count" aria-live="polite"></p><button class="dv-reset" type="button">Xóa bộ lọc</button></div><div class="dv-cardgrid" id="dv-results"></div></div>';
}
function vehicleGalleryView(record) {
 const photos = (record.vehicleGallery || []).filter(photo=>photo && imgUrl(photo.url));
 if (!photos.length) return '';
 return '<section class="dv-vehicle-section"><h3>Phương tiện di chuyển</h3><div class="dv-vehicle-grid">'+photos.map(photo=>
   '<figure>'+picture(photo.url,photo.type || 'Phương tiện di chuyển')+
   ((photo.type || photo.caption)?'<figcaption>'+(photo.type?'<strong>'+esc(photo.type)+'</strong>':'')+
    (photo.caption?'<small>'+esc(photo.caption)+'</small>':'')+'</figcaption>':'')+'</figure>'
 ).join('')+'</div></section>';
}
function detailView(t,c) {
 const days = t.days || [];
 const gallery = [...new Set([t.image,...(t.gallery || [])].map(photo => imgUrl(typeof photo === 'string' ? photo : photo?.url)).filter(Boolean))];
 const related = c.tours.filter(item => item.id !== t.id && item.category === t.category).slice(0,3);
 const destinations = (t.destinations || []).join(' · ');
 const mismatch = days.length && Number(t.durationDays) !== days.length;
 const consult = '/tu-van?tour='+encodeURIComponent(t.slug);
 const thumbs = gallery.length > 1 ? '<div class="dv-thumbs">'+gallery.map((url,i) =>
   '<button type="button" data-ph="'+esc(url)+'" aria-label="Xem ảnh '+(i+1)+' của '+esc(t.name)+'" aria-pressed="'+(i===0)+'">'+picture(url,'')+'</button>').join('')+'</div>' : '';
 const credit = t.imageCredit ? '<p class="dv-imgcredit">'+esc(t.imageCredit)+(String(t.licenseUrl||'').startsWith('https://creativecommons.org/')?' · <a href="'+esc(t.licenseUrl)+'" rel="license noopener" target="_blank">Giấy phép ảnh</a>':'')+'</p>' : '';
 const itinerary = days.map((day,i) => {
   const activities = Array.isArray(day.activities) ? day.activities : [day.activities].filter(Boolean);
   return '<details class="dv-day" '+(i===0?'open':'')+'><summary><span>Ngày '+String(i+1).padStart(2,'0')+'</span><b>'+esc(day.title)+'</b>'+ico('chevron',20)+'</summary><div>'+activities.map(activity=>'<p>'+esc(activity)+'</p>').join('')+(imgUrl(day.imageUrl)?picture(day.imageUrl,day.title):'')+'</div></details>';
 }).join('');
 return '<section class="dv-pad dv-interior">'+trail([['Tour châu Âu','/tours'],[t.name]])+
 '<div class="dv-detail dv-trip"><div class="dv-triphead">'+kicker(t.category)+'<h1>'+esc(t.name)+'</h1></div>'+
 '<div class="dv-tripmedia"><div class="dv-gallery">'+picture(gallery[0],t.name,'dv-galleryhero',true)+(gallery.length>1?'<span class="dv-ph-count" aria-hidden="true">1 / '+gallery.length+'</span>':'')+'</div>'+thumbs+credit+'</div>'+
 '<div class="dv-tripinfo"><p class="dv-detaildesc">'+esc(t.summary)+'</p><div class="dv-dfacts"><span>'+ico('clock')+' <b>'+esc(t.durationDays)+' ngày</b></span>'+
 (destinations?'<span>'+ico('pin')+' <b>'+esc(destinations)+'</b></span>':'')+(t.code?'<span>Mã tour <b>'+esc(t.code)+'</b></span>':'')+
 '</div><div class="dv-pricebox"><small>Chi phí hành trình</small><strong>'+esc(tranPrice(t))+'</strong><div class="dv-tripactions"><a class="dv-btn dv-darkbtn" href="'+consult+'">Tư vấn tour này '+ico('arrow',17)+'</a>'+
 (days.length?'<a class="dv-textlink" href="#lich-trinh">Xem lịch trình</a>':'')+'</div></div></div></div>'+
 '<section class="dv-itin" id="lich-trinh"><div class="dv-itinheading"><h2>Lịch trình <em>từng ngày</em></h2>'+
 (days.length>1?'<button type="button" class="dv-expanddays" aria-controls="dv-days" aria-expanded="false">Mở tất cả</button>':'')+'</div>'+
 (mismatch?'<p class="dv-tripnotice">Tour công bố '+esc(t.durationDays)+' ngày. Lịch trình tham khảo bên dưới có '+days.length+' mục. Defavico sẽ xác nhận chương trình khi tư vấn.</p>':'')+
 '<div id="dv-days">'+(itinerary || '<p>Đội ngũ Defavico sẽ trao đổi lịch trình theo nhu cầu của bạn.</p>')+'</div></section>'+
 vehicleGalleryView(t)+
 (related.length?'<div class="dv-related"><h2>Hành trình <em>liên quan</em></h2><div class="dv-cardgrid">'+related.map(item=>tourCard(item)).join('')+'</div></div>':'')+'</section>'+designCTA(t);
}
function journalView(c,url){const topics=[...new Set(c.posts.map(p=>p.topic).filter(Boolean))], active=url.searchParams.get('chu-de')||'';
 const rows=c.posts.filter(p=>!active||p.topic===active);
 return '<section class="dv-pad dv-interior">'+trail([['Cẩm nang']])+kicker('Cẩm nang Defavico')+'<h1>Sổ tay <em>châu Âu</em></h1><div class="dv-catchips">'+['',...topics].map(t=>'<a '+(active===t?'aria-current="page"':'')+' href="/cam-nang'+(t?'?chu-de='+encodeURIComponent(t):'')+'">'+esc(t||'Tất cả chủ đề')+'</a>').join('')+'</div><div class="dv-cardgrid dv-bloggrid">'+rows.map(postCard).join('')+(rows.length?'':'<p>Chưa có bài viết trong chủ đề này.</p>')+'</div></section>';
}
function articleView(p,c){const more=[...c.posts].filter(q=>q.id!==p.id).sort((a,b)=>Number(b.topic===p.topic)-Number(a.topic===p.topic)).slice(0,3);
 return '<section class="dv-pad dv-interior">'+trail([['Cẩm nang','/cam-nang'],[p.title]])+'<div class="dv-article">'+kicker(p.topic||'Cẩm nang')+'<h1>'+esc(p.title)+'</h1><p class="dv-deck">'+esc(p.summary)+'</p>'+picture(p.image,p.title,'dv-articlehero',true)+'<div class="dv-prose">'+renderRichText(p.body||p.summary)+'</div></div>'+
 (more.length?'<div class="dv-related"><h2>Bài viết <em>liên quan</em></h2><div class="dv-cardgrid">'+more.map(postCard).join('')+'</div></div>':'')+'</section>'+designCTA();
}
function aboutView(c){return '<section class="dv-pad dv-interior">'+trail([['Giới thiệu']])+'<div class="dv-about"><div>'+kicker('Defavico Travel')+'<h1>Hành trình <em>của chúng tôi</em></h1><p class="dv-deck">Thành lập tại Pháp từ năm 2018, Defavico Travel chuyên tổ chức tour và dịch vụ mặt đất trên toàn châu Âu.</p><p>Từ những chuyến đi riêng cho gia đình đến hành trình hành hương và công tác doanh nghiệp, đội ngũ Defavico thiết kế lịch trình theo sở thích, nhịp sống và ngân sách của từng đoàn.</p><a class="dv-btn dv-darkbtn" href="/lien-he">Liên hệ Defavico '+ico('arrow',16)+'</a></div>'+picture('/assets/paris-seine.jpg','Paris bên dòng Seine','',true)+'</div><section class="dv-aboutservice">'+kicker('Đối tác & dịch vụ')+'<h2>Đồng hành <em>trên hành trình</em></h2><p>Defavico phối hợp cùng đối tác lưu trú, vận chuyển và tham quan tại các điểm đến. Đội ngũ tại Pháp đồng hành từ khâu tư vấn, thiết kế đến hỗ trợ trong chuyến đi.</p>'+
 ((c.partners||[]).length?'<div class="dv-partners">'+c.partners.map(p=>'<article>'+(p.image||p.logo?picture(p.image||p.logo,p.title||p.name):'')+'<strong>'+esc(p.title||p.name)+'</strong>'+(p.topic||p.type?'<small>'+esc(p.topic||p.type)+'</small>':'')+'<p>'+esc(p.summary||'')+'</p></article>').join('')+'</div>':'')+
 '<a class="dv-textlink" href="/dich-vu">Xem dịch vụ hỗ trợ '+ico('arrow',17)+'</a></section><section class="dv-credits" id="nguon-anh"><h2>Nguồn ảnh</h2><p>Ảnh du lịch được trích từ catalogue Defavico Travel. Ảnh Lourdes do Père Igor thực hiện, ảnh Fátima do Berthold Werner thực hiện, đăng trên Wikimedia Commons. Hai ảnh được cắt khung, thu nhỏ và sử dụng theo <a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="license">CC BY-SA 3.0</a>.</p></section></section>'+designCTA();}
function notFound(){return '<section class="dv-pad dv-interior dv-empty"><h1>Không tìm thấy trang</h1><p>Liên kết có thể đã thay đổi.</p><a class="dv-btn dv-darkbtn" href="/">Về trang chủ '+ico('arrow',17)+'</a></section>';}
function normalizeText(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();}
function matchesTourQuery(tour, query) {
  const terms = normalizeText(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const text = normalizeText([tour.name, tour.slug, tour.code, tour.category, ...(tour.destinations || []),
    ...(tour.days || []).map(day => day.title)].filter(Boolean).join(' '));
  return terms.every(term => text.includes(term));
}
function bindNav(root){
 let menu=root.querySelector('.dv-menubtn'),nav=root.querySelector('.dv-nav');
 const closeSub=()=>root.querySelectorAll('.dv-subbtn').forEach(b=>{b.setAttribute('aria-expanded','false');b.nextElementSibling.hidden=true;});
 menu.onclick=()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',open);menu.setAttribute('aria-label',open?'Đóng menu':'Mở menu');menu.innerHTML=ico(open?'close':'menu',22);nav.classList.toggle('is-open',open);if(!open)closeSub();};
 root.querySelectorAll('.dv-subbtn').forEach(b=>b.onclick=()=>{const show=b.getAttribute('aria-expanded')!=='true';closeSub();b.setAttribute('aria-expanded',String(show));b.nextElementSibling.hidden=!show;});
 root.querySelector('.dv-site').addEventListener('click',e=>{if(!e.target.closest('.dv-navitem'))closeSub();});
 root.querySelector('.dv-site').addEventListener('keydown',e=>{if(e.key==='Escape'){closeSub();if(menu.getAttribute('aria-expanded')==='true'){menu.click();menu.focus();}}});
}
function bindHero(root){const hero=root.querySelector('.dv-hero');if(!hero)return;let index=0;
 hero.querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>{index=(index+Number(b.dataset.slide)+gallerySlides.length)%gallerySlides.length;const next=gallerySlides[index];
 const img=hero.querySelector('.dv-herophoto');img.src=next.src;img.alt=next.loc;img.style.objectPosition=next.pos;hero.style.setProperty('--scene','url("'+next.src+'")');
 hero.querySelector('[data-counter]').textContent=String(index+1).padStart(2,'0');hero.querySelector('[data-location]').textContent=next.loc;hero.querySelector('.dv-track i').style.width=((index+1)/3*100)+'%';});}
function bindGallery(root){
 const expand = root.querySelector('.dv-expanddays');
 if (expand) {
   const days = [...root.querySelectorAll('.dv-day')];
   const sync = () => {
     const allOpen = days.every(day => day.open);
     expand.setAttribute('aria-expanded', String(allOpen));
     expand.textContent = allOpen ? 'Thu gọn tất cả' : 'Mở tất cả';
   };
   expand.onclick = () => { const open = !days.every(day => day.open); days.forEach(day => { day.open = open; }); sync(); };
   days.forEach(day => day.addEventListener('toggle', sync));
   sync();
 }
 const hero=root.querySelector('.dv-galleryhero');
 if (!hero) return;
 const thumbs = [...root.querySelectorAll('[data-ph]')];
 const counter = root.querySelector('.dv-ph-count');
 thumbs.forEach((button,index) => {
   button.onclick = () => {
     hero.src = button.dataset.ph;
     thumbs.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
     if (counter) counter.textContent = (index+1)+' / '+thumbs.length;
   };
   button.onkeydown = event => {
     if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
     event.preventDefault();
     const step = event.key === 'ArrowRight' ? 1 : -1;
     const next = thumbs[(index+step+thumbs.length)%thumbs.length];
     next.focus();
     next.click();
   };
 });
}
function gfContent(content, url) {
  const tours = (content.tours || []).filter(t => t.published !== false);
  const services = (content.services || []).filter(s => s.published !== false);
  const tour = tours.find(t => t.slug === url.searchParams.get('tour'));
  const service = services.find(s => s.slug === url.searchParams.get('service'));
  const category = gfCategories.includes(url.searchParams.get('dong')) ? url.searchParams.get('dong') : '';
  return { tours, services, tour, service, category };
}
function gfArrow() {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
}
function servicesView(content, url) {
  const {services, service} = gfContent(content, url);
  const hero = service?.image || services.find(s => s.image)?.image;
  const ordered = service ? [service, ...services.filter(item => item !== service)] : services;
  const rows = ordered.map(s => {
    const price = s.priceText || s.priceLabel || '';
    return `<details class="gf-service" data-service-id="${esc(s.id)}" ${s === service ? 'open' : ''}><summary>
      <span><strong>${esc(s.title)}</strong>${s.topic ? `<small>${esc(s.topic)}</small>` : ''}${s.summary ? `<small>${esc(s.summary)}</small>` : ''}</span>
      <b aria-hidden="true">+</b></summary>
      <div class="gf-service-body">${s.body ? renderRichText(s.body) : ''}
        ${vehicleGalleryView(s)}
        ${price ? `<p>${esc(price)}</p>` : ''}
        ${s.rates?.length ? '<table class="dv-rates"><thead><tr><th>Loại xe</th><th>Đơn vị</th><th>Mức giá</th></tr></thead><tbody>'+s.rates.map(r=>'<tr><td>'+esc(r.vehicle)+'</td><td>'+esc(r.unit)+'</td><td>'+esc(r.price==null?'Theo yêu cầu':String(r.price)+' '+(s.currency||''))+'</td></tr>').join('')+'</tbody></table>':''}
        <div class="gf-servicelinks"><a class="gf-link" href="/tu-van?service=${encodeURIComponent(s.slug)}">Tư vấn dịch vụ này ${gfArrow()}</a>${service === s ? '' : '<a href="/dich-vu?service='+encodeURIComponent(s.slug)+'">Xem trang dịch vụ</a>'}</div></div></details>`;
  }).join('');
  return `<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Dịch vụ hỗ trợ</span></nav>
    <div class="gf-services"><header class="gf-service-hero">${hero ? `<img src="${esc(imgUrl(hero))}" alt="">` : ''}
      <div><small>Dịch vụ Defavico</small><h1>${service ? esc(service.title) : 'Dịch vụ hỗ trợ<br>tại châu Âu'}</h1><p>${service ? esc(service.summary || '') : 'Từ giấy tờ trước chuyến đi đến phương tiện và vé tham quan tại điểm đến.'}</p></div></header>
    <section class="gf-service-menu"><h2>Bạn cần hỗ trợ điều gì?</h2>${rows || '<p>Danh mục dịch vụ đang được cập nhật.</p>'}
      ${services.length ? '<a class="gf-allservices" href="/tu-van?service=">Yêu cầu tư vấn dịch vụ '+gfArrow()+'</a>' : '<a class="gf-link" href="/lien-he">Liên hệ Defavico '+gfArrow()+'</a>'}</section></div></div>`;
}
const asText = value => Array.isArray(value) ? value.join('\n') : String(value ?? '');
function linkTarget(value, image = false) {
  const s = String(value || '').trim();
  if (!s || /[\u0000-\u0020\\]/.test(s)) return '';
  if (/^\/(?!\/)/.test(s)) return s;
  if (!/^https?:\/\//i.test(s)) return '';
  try {
    const url = new URL(s);
    if (url.username || url.password || (image && url.protocol !== 'https:' && url.origin !== location.origin)) return '';
    return url.href;
  } catch { return ''; }
}
function inline(text, depth = 0) {
  if (depth > 2) return esc(text);
  const re = /(!?)\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;
  let out = '', pos = 0;
  for (const m of text.matchAll(re)) {
    out += esc(text.slice(pos, m.index));
    if (m[2] !== undefined) {
      const url = linkTarget(m[3], !!m[1]);
      if (m[1]) out += url ? '<img src="'+esc(url)+'" alt="'+esc(m[2])+'" loading="lazy">' : esc(m[2]);
      else out += url ? '<a href="'+esc(url)+'" rel="noopener noreferrer">'+esc(m[2])+'</a>' : esc(m[2]);
    } else if (m[4]) out += '<strong>'+inline(m[4],depth+1)+'</strong>';
    else out += '<em>'+inline(m[5],depth+1)+'</em>';
    pos = m.index + m[0].length;
  }
  return out + esc(text.slice(pos));
}
function renderRichText(value) {
  const lines = asText(value).replace(/\r/g,'').split('\n');
  let out='', paragraph=[], list=[];
  function flush() {
    if (paragraph.length) out += '<p>'+paragraph.map(s=>inline(s)).join('<br>')+'</p>';
    if (list.length) out += '<ul>'+list.map(s=>'<li>'+inline(s)+'</li>').join('')+'</ul>';
    paragraph=[]; list=[];
  }
  for (const line of lines) {
    if (!line.trim()) { flush(); continue; }
    if (/^#{1,3}\s+/.test(line)) {
      flush(); out += '<h2>'+inline(line.replace(/^#{1,3}\s+/,''))+'</h2>'; continue;
    }
    if (/^[-*]\s+/.test(line)) {
      if (paragraph.length) flush();
      list.push(line.replace(/^[-*]\s+/,''));
    } else { if (list.length) flush(); paragraph.push(line); }
  }
  flush();
  return out;
}
const contact = "<div class=\"gf-wrap\"><nav class=\"gf-crumb\" aria-label=\"Đường dẫn\"><a href=\"/\">Trang chủ</a> / <span>Liên hệ</span></nav>\n    <div class=\"gf-contact\"><section class=\"gf-contact-copy\"><small>DEFAVICO TRAVEL</small><h1>Liên hệ với<br>Defavico Travel</h1>\n    <p>Từ văn phòng tại Pháp, chúng tôi đồng hành cùng bạn trong những chuyến đi khắp châu Âu.</p>\n    <dl><div><dt>Văn phòng tại Pháp</dt><dd>2 Rue de l’Abreuvoir, 94150 Rungis, France</dd></div>\n      <div><dt>Email</dt><dd><a href=\"mailto:info@defavico-travel.com\">info@defavico-travel.com</a></dd></div>\n      <div><dt>Điện thoại</dt><dd><a href=\"tel:+33156309316\">+33 (0)1 56 30 93 16</a></dd></div></dl>\n    <div class=\"gf-map-actions\"><a href=\"https://www.google.com/maps/search/?api=1&amp;query=2%20Rue%20de%20l%E2%80%99Abreuvoir%2C%2094150%20Rungis%2C%20France\" target=\"_blank\" rel=\"noopener noreferrer\">Mở Google Maps ↗</a>\n    <button type=\"button\" class=\"gf-map-toggle\" aria-expanded=\"false\" aria-controls=\"gf-map\">Xem bản đồ tại đây</button></div>\n    <div id=\"gf-map\" hidden></div></section>\n    <section class=\"gf-formpane dv-contactnext\"><h2>Trao đổi về chuyến đi</h2><p>Chia sẻ hành trình dự kiến, số khách và thông tin liên hệ để chuyên viên Defavico tư vấn.</p><a class=\"dv-btn dv-darkbtn\" href=\"/tu-van\">Gửi yêu cầu tư vấn <svg aria-hidden=\"true\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 12h16m-6-6 6 6-6 6\"/></svg></a></section></div></div>";
export { esc, nav, foot, ico, homeView, catalogueView, detailView, journalView, articleView, aboutView, notFound, servicesView, tourCard, bindNav, bindHero, bindGallery, matchesTourQuery, gfOffice, categories, contact };