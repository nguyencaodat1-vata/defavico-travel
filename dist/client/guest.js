import { renderRichText } from './cms.js';
import designSchema from './site-design-schema.json' with {type:'json'};
const designDefaults = Object.fromEntries(designSchema.sections.map(section=>[section.id,Object.fromEntries(section.fields.map(field=>[field.key,field.default]))]));

const categories = ['Luxury Travel','Private Tour','Tour trọn gói','Tour hành hương','Cruise','MICE & Business'];
function esc(v) {return String(v ?? '').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
function imgUrl(v){
  const x=String(v || '');
  if (x.startsWith('/') && !x.startsWith('//') && !x.includes('\\')) return x;
  try {const u = new URL(x); return u.protocol === 'https:' ? u.href : '';} catch {return '';}
}
function picture(v, alt, className='', eager=false) {
  return '<img class="'+esc(className)+'" src="'+esc(imgUrl(v)||'/assets/alpine-lake.jpg')+'" alt="'+esc(alt)+'" loading="'+(eager?'eager':'lazy')+'" decoding="async">';
}
const iconPaths={
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>', northeast:'<path d="M6 18 18 6M6 6h12v12"/>',
 chevron:'<path d="m7 10 5 5 5-5"/>', left:'<path d="m14 6-6 6 6 6"/>', right:'<path d="m10 6 6 6-6 6"/>',
 pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
 user:'<circle cx="12" cy="8" r="3.4"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>', close:'<path d="m5 5 14 14m0-14L5 19"/>',
 search:'<circle cx="10" cy="10" r="6.3"/><path d="m15 15 5 5"/>',
 sliders:'<path d="M3 7h7m5 0h6M3 17h11m5 0h2"/><circle cx="12" cy="7" r="2.2"/><circle cx="16" cy="17" r="2.2"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
 diamond:'<path d="M12 2c1.6 5.6 4.4 8.4 10 10-5.6 1.6-8.4 4.4-10 10-1.6-5.6-4.4-8.4-10-10 5.6-1.6 8.4-4.4 10-10Z"/>'
};
function ico(id, size=18){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+(iconPaths[id]||'')+'</svg>';}
function routeTour(t){return '/tours/'+encodeURIComponent(t.slug);}
function tranPrice(t){if(t.priceMode==='reference' && t.referencePrice!=null && Number.isFinite(Number(t.referencePrice))){try{return 'Từ '+new Intl.NumberFormat('vi-VN',{style:'currency',currency:t.currency||'VND',maximumFractionDigits:0}).format(Number(t.referencePrice))+'/khách';}catch{return 'Liên hệ báo giá';}}return 'Báo giá theo yêu cầu';}
function designSection(content,key) {
  const section = content?.siteDesign?.[key];
  return section && typeof section === 'object' && !Array.isArray(section)
    ? {...designDefaults[key], ...section} : (designDefaults[key] || {});
}
function designHeading(value, lineBreak=false) {
  const [first='', ...rest] = String(value || '').split(/\r?\n/);
  return esc(first) + (rest.length ? (lineBreak ? '<br>' : ' ') + '<em>'+esc(rest.join(' '))+'</em>' : '');
}
function designLink(value) {
  const path=String(value || '').trim();
  if (!path || /[\x00-\x1f\x7f\\]/.test(path) || path.startsWith('//')) return '';
  if (path.startsWith('/') || path.startsWith('#') || path.startsWith('?')) return path;
  try {
    const url=new URL(path);
    return (url.protocol==='https:' && !url.username && !url.password && /^https:\/\//i.test(path))
      || (url.protocol==='mailto:' && /^mailto:[^?\s@]+@[^?\s@]+$/i.test(path))
      || (url.protocol==='tel:' && /^tel:\+?[\d ().-]+$/i.test(path)) ? path : '';
  } catch { return ''; }
}
function siteAnchor(label, value, className='', icon='') {
  const href=designLink(value);
  if (!label || !href) return '';
  return '<a'+(className?' class="'+className+'"':'')+' href="'+esc(href)+'">'+esc(label)+(icon?' '+ico(icon,16):'')+'</a>';
}
function nav(path,content) {
  const h=designSection(content,'header');
  function itemLink(item) {
    const href=designLink(item.url);
    if (!href || !item.label) return '';
    const normalized=href.split(/[?#]/)[0].replace(/\/+$/,'') || '/';
    const active=href.startsWith('/') && (normalized==='/' ? path==='/' : path===normalized || path.startsWith(normalized+'/'));
    let links=[];
    if (item.submenu==='tours') links=categories.map(name=>({label:name,url:'/tours?dong='+encodeURIComponent(name)}));
    if (item.submenu==='services') links=(content.services || []).map(s=>({label:s.title,url:'/dich-vu?service='+encodeURIComponent(s.slug)}));
    if (item.submenu==='custom') links=(h.submenuLinks || []).filter(s=>s.parentUrl===item.url);
    const submenu=links.map(s=>siteAnchor(s.label,s.url)).join('');
    return '<div class="dv-navitem"><a '+(active?'aria-current="page" ':'')+'href="'+esc(href)+'">'+esc(item.label)+'</a>'+
      (submenu?'<button class="dv-subbtn" aria-expanded="false" aria-label="Mở menu '+esc(item.label)+'">'+ico('chevron',13)+'</button><div class="dv-submenu" hidden>'+submenu+'</div>':'')+'</div>';
  }
  const logo=imgUrl(h.logo);
  const brand=logo ? '<img src="'+esc(logo)+'" alt="'+esc(h.logoAlt)+'">' : esc(h.logoAlt || 'Trang chủ');
  return '<a href="#dv-main" class="dv-skip">Đến nội dung</a><header class="dv-header"><div class="dv-navwrap"><a class="dv-brand" href="'+esc(designLink(h.logoUrl)||'/')+'" aria-label="'+esc(h.logoAlt || 'Trang chủ')+'">'+brand+'</a>'+
    '<nav class="dv-nav" id="dv-mobile-nav" aria-label="Điều hướng chính">'+(h.menu||[]).map(itemLink).join('')+'<a class="dv-mobileadmin" href="/admin">'+ico('user',17)+' Trang quản trị</a></nav>'+
    '<div class="dv-headtools"><a class="dv-account" aria-label="Đăng nhập quản trị" title="Đăng nhập quản trị" href="/admin">'+ico('user',19)+'</a>'+siteAnchor(h.ctaLabel,h.ctaUrl,'dv-navcta','northeast')+
    '<button class="dv-menubtn" aria-controls="dv-mobile-nav" aria-label="Mở menu" aria-expanded="false">'+ico('menu',22)+'</button></div></div></header>';
}
function foot(content) {
  const f=designSection(content,'footer'), contact=designSection(content,'contact');
  function column(title,links) {
    const html=(links || []).map(link=>siteAnchor(link.label,link.url)).join('');
    return (title || html) ? '<div>'+(title?'<strong>'+esc(title)+'</strong>':'')+html+'</div>' : '';
  }
  const brand=String(f.brand||'').split(/\s+/);
  const tail=brand.length>1 ? ' <i>'+esc(brand.pop())+'</i>' : '';
  const logo=imgUrl(f.logo);
  const wordmark=logo ? '<img class="dv-footer-logo" src="'+esc(logo)+'" alt="'+esc(f.logoAlt||String(f.brand||'').replace(/\s+/g,' '))+'">' : esc(brand.join(' '))+tail;
  return '<footer class="dv-foot"><div class="dv-footbody"><div><a href="'+esc(designLink(f.brandUrl)||'/')+'" class="dv-footmark">'+wordmark+'</a>'+
    (f.tagline?'<p>'+esc(f.tagline)+'</p>':'')+'</div>'+column(f.exploreTitle,f.exploreLinks)+column(f.companyTitle,f.companyLinks)+
    column(f.contactTitle,[{label:contact.email,url:'mailto:'+contact.email},{label:contact.phone,url:'tel:'+contact.tel},...(f.contactLinks||[])])+
    '</div><div class="dv-copy">'+esc(f.copyright)+' <span>'+esc(f.location)+'</span></div></footer>';
}
function kicker(txt){return '<div class="dv-kicker"><i></i>'+esc(txt)+'</div>';}
function trail(arr){return '<nav class="dv-breadcrumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a>'+arr.map(([name,href])=>'<span>/</span>'+(href?'<a href="'+esc(href)+'">'+esc(name)+'</a>':'<b>'+esc(name)+'</b>')).join('')+'</nav>';}
function tourCard(t,eager=false){
 return '<article class="dv-card"><a href="'+routeTour(t)+'" class="dv-cardlink">'+
   '<div class="dv-cardpic">'+picture(t.image||t.gallery?.[0],t.name,'',eager)+'<span class="dv-cardtag">'+esc(t.category)+'</span></div>'+
   '<div class="dv-cardmeta">'+ico('pin',15)+esc((t.destinations||[]).join(' · '))+'</div>'+
   '<h3>'+esc(t.name)+'</h3><div class="dv-cardbottom"><span>'+ico('clock',15)+esc(t.durationDays)+' ngày</span><b>'+esc(tranPrice(t))+'</b></div></a></article>';
}
function postCard(p){return '<article class="dv-postcard"><a href="/cam-nang/'+encodeURIComponent(p.slug)+'">'+picture(p.image,p.title)+'<small>'+esc(p.topic||'Cẩm nang')+'</small><h3>'+esc(p.title)+'</h3><span>Đọc bài viết '+ico('arrow',15)+'</span></a></article>';}
function designCTA(tour,content) {
  const block=designSection(content,'invitation');
  let url=designLink(block.ctaUrl);
  if (tour && url && /^\/tu-van\/?(?:[?#]|$)/.test(url)) {
    const internal=new URL(url,'https://defavico.invalid');
    if (!internal.searchParams.has('tour')) internal.searchParams.set('tour',tour.slug);
    url=internal.pathname+internal.search+internal.hash;
  }
  return '<section class="dv-invite"><div>'+(block.eyebrow?kicker(block.eyebrow):'')+(block.title?'<h2>'+designHeading(block.title)+'</h2>':'')+'</div>'+siteAnchor(block.ctaLabel,url,'dv-btn dv-darkbtn','arrow')+'</section>';
}
function homeView(c) {
  const home=designSection(c,'home');
  const slides=(home.slides||[]).filter(s=>imgUrl(s.image));
  const first=slides[0];
  function select(records,picks,automatic) {
    if (!(picks||[]).length) return automatic;
    const bySlug=new Map(records.map(r=>[r.slug,r]));
    return [...new Set(picks.map(p=>bySlug.get(p.slug)).filter(Boolean))];
  }
  const targeted=[c.tours.find(t=>t.slug==='french-riviera'),c.tours.find(t=>t.category==='Tour trọn gói'),c.tours.find(t=>t.category==='Tour hành hương')].filter(Boolean);
  const featured=select(c.tours,home.featuredTours,[...new Set([...targeted,...c.tours])].slice(0,3));
  const posts=select(c.posts,home.featuredPosts,c.posts.slice(0,3));
  const image=first ? esc(imgUrl(first.image)) : '';
  const heroImage=first ? '<img class="dv-hero-scene" src="'+image+'" aria-hidden="true" alt=""><img class="dv-herophoto" src="'+image+'" alt="'+esc(first.alt)+'" fetchpriority="high">' : '';
  const controls=slides.length>1 ? '<div class="dv-slidecontrol"><button aria-label="Ảnh trước" data-slide="-1">'+ico('left',13)+'</button><strong data-counter>01</strong><progress class="dv-track" aria-label="Vị trí ảnh" max="'+slides.length+'" value="1"></progress><span>'+String(slides.length).padStart(2,'0')+'</span><button aria-label="Ảnh tiếp theo" data-slide="1">'+ico('right',13)+'</button></div>' : '';
  function heading(title,label,href) {
    return '<div class="dv-heading"><h2>'+designHeading(title)+'</h2>'+siteAnchor(label,href,'dv-textlink','arrow')+'</div>';
  }
  return '<section class="dv-hero" aria-label="'+esc(String(home.title || 'Trang chủ').replace(/\s+/g,' '))+'">'+heroImage+'<div class="dv-herooverlay"></div>'+
    '<div class="dv-heroinner"><div class="dv-herocopy">'+(home.eyebrow?kicker(home.eyebrow):'')+'<h1>'+designHeading(home.title,true)+'</h1>'+
    (home.description?'<p>'+esc(home.description)+'</p>':'')+
    '<form class="dv-home-search" role="search" action="/tours" method="get"><label>'+ico('search',18)+'<input type="search" id="dv-home-query" name="q" aria-label="'+esc(home.searchPlaceholder || 'Tìm tour')+'" placeholder="'+esc(home.searchPlaceholder)+'" maxlength="120" enterkeyhint="search"></label><button type="submit">'+esc(home.searchButton || 'Tìm tour')+' '+ico('arrow',17)+'</button></form></div>'+
    '<div class="dv-herobottom">'+controls+(first?'<span class="dv-loc"'+(first.location?'':' hidden')+'>'+ico('pin',15)+'<span data-location>'+esc(first.location)+'</span></span>':'')+'</div></div></section>'+
    (home.featuredVisible!=='hide' && featured.length?'<section class="dv-pad dv-feature">'+(home.featuredEyebrow?kicker(home.featuredEyebrow):'')+heading(home.featuredTitle,String(home.featuredLinkLabel||'').replaceAll('{count}',String(c.tours.length)),home.featuredLinkUrl)+'<div class="dv-cardgrid">'+featured.map(t=>tourCard(t,true)).join('')+'</div></section>':'')+
    (home.stylesVisible!=='hide' && (home.styles||[]).length?'<section class="dv-typewrap"><div class="dv-pad">'+(home.stylesEyebrow?kicker(home.stylesEyebrow):'')+heading(home.stylesTitle)+'<div class="dv-types">'+home.styles.map(s=>{
      const href=designLink(s.url);
      return href && s.label ? '<a href="'+esc(href)+'"><div><h3>'+esc(s.label)+'</h3>'+(s.description?'<span>'+esc(s.description)+'</span>':'')+'</div>'+ico('northeast',19)+'</a>' : '';
    }).join('')+'</div></div></section>':'')+
    (home.journalVisible!=='hide' && posts.length?'<section class="dv-pad dv-journal">'+(home.journalEyebrow?kicker(home.journalEyebrow):'')+heading(home.journalTitle,home.journalLinkLabel,home.journalLinkUrl)+'<div class="dv-cardgrid">'+posts.map(postCard).join('')+'</div></section>':'')+
    designCTA(null,c);
}
function selectOpt(list,val){return list.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===String(val)?'selected':'')+'>'+esc(n)+'</option>').join('');}
function innerImage(src, alt, className='dv-pagecover') {
 return imgUrl(src) ? picture(src,alt || '',className,true) : '';
}
function innerCta(label, url, className='dv-textlink') {
 const href = designLink(url);
 return label && href ? '<a class="'+esc(className)+'" href="'+esc(href)+'">'+esc(label)+' '+ico('arrow',17)+'</a>' : '';
}
function catalogueView(c,url){
 const page=designSection(c,'tours');
 let country=[...new Set(c.tours.flatMap(t=>t.destinations||[]))].sort((a,b)=>a.localeCompare(b,'vi'));
 return '<div class="dv-pad dv-interior">'+trail([['Tour châu Âu']])+(page.eyebrow?kicker(page.eyebrow):'')+
  '<div class="dv-heading"><h1>'+designHeading(page.title)+'</h1></div>'+(page.description?'<p class="dv-page-intro">'+esc(page.description)+'</p>':'')+innerImage(page.image,page.imageAlt)+'<div class="dv-filterbar" role="search"><label class="dv-searchlabel">'+ico('search',19)+'<input type="search" id="dv-query" placeholder="'+esc(page.searchPlaceholder)+'" aria-label="Tìm tour theo tên, mã hoặc điểm đến" maxlength="120" enterkeyhint="search" value="'+esc(url.searchParams.get('q')||'')+'"></label>'+
  '<button class="dv-mobilefilter" aria-expanded="false" aria-controls="dv-filters">'+ico('sliders',17)+' Bộ lọc<span class="dv-filter-count" hidden></span></button><div id="dv-filters" class="dv-filters">'+
  [['country','Điểm đến',[['','Tất cả điểm đến'],...country.map(x=>[x,x])]],['duration','Thời lượng',[['','Tất cả thời lượng'],['short','Tối đa 7 ngày'],['medium','8–11 ngày'],['long','Từ 12 ngày']]],['price','Mức giá',[['','Tất cả mức giá'],['ask','Báo giá theo yêu cầu'],['ref','Có giá tham khảo'],['under75','Dưới 75 triệu đ/khách'],['from75','Từ 75 triệu đ/khách']]]].map(([key,title,options])=>'<label><span>'+title+'</span><select data-filter="'+key+'">'+selectOpt(options,url.searchParams.get(key)||'')+'</select></label>').join('')+
  '</div></div><div class="dv-catchips" aria-label="Dòng tour">'+['Tất cả',...categories].map((cat,i)=>'<button aria-pressed="'+((url.searchParams.get('dong')||'')===(i?cat:''))+'" data-category="'+esc(i?cat:'')+'">'+cat+'</button>').join('')+'</div><div class="dv-resultline"><p id="dv-count" aria-live="polite"></p><button class="dv-reset" type="button">Xóa bộ lọc</button></div><div class="dv-cardgrid" id="dv-results"></div></div>';
}
function normalizeText(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();}
function matchesTourQuery(tour, query) {
  const terms = normalizeText(query).trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const text = normalizeText([tour.name, tour.slug, tour.code, tour.category, ...(tour.destinations || []),
    ...(tour.days || []).map(day => day.title)].filter(Boolean).join(' '));
  return terms.every(term => text.includes(term));
}
function bindCatalogue(root,c,url){
 const query=root.querySelector('#dv-query'), state=new URLSearchParams(url.search);
 const update=(field,val)=>{if(val)state.set(field,val);else state.delete(field);sync();};
 function sync(){
   const v=k=>state.get(k)||'', queryText=normalizeText(v('q')).trim();
   const rows=c.tours.filter(t=>{
     const days=Number(t.durationDays), price=Number(t.referencePrice);
     return (!v('dong')||t.category===v('dong'))&&(!v('country')||(t.destinations||[]).includes(v('country')))&&
     matchesTourQuery(t,queryText)&&
     (!v('duration')||({short:days<=7,medium:days>=8&&days<=11,long:days>=12})[v('duration')])&&
     (!v('price')||({ask:t.priceMode==='onRequest',ref:t.priceMode==='reference',under75:t.priceMode==='reference'&&t.currency==='VND'&&t.referencePrice!=null&&price<75000000,from75:t.priceMode==='reference'&&t.currency==='VND'&&t.referencePrice!=null&&price>=75000000})[v('price')]);
   });
   root.querySelector('#dv-count').textContent=rows.length+' hành trình';
   root.querySelector('#dv-results').innerHTML=rows.length?rows.map(t=>tourCard(t)).join(''):'<div class="dv-empty"><h3>Chưa tìm thấy hành trình phù hợp</h3><p>Bạn có thể thay đổi bộ lọc hoặc gửi nhu cầu để Defavico thiết kế tour riêng.</p><div class="dv-emptyactions"><a class="dv-btn dv-darkbtn" href="/tu-van'+(v('dong')?'?dong='+encodeURIComponent(v('dong')):'')+'">Yêu cầu thiết kế tour '+ico('arrow',15)+'</a><button class="dv-reset" data-clearall>Xóa bộ lọc</button></div></div>';
   root.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===v('dong'))));
   const next=url.pathname+(state.size?'?'+state.toString():'');
   if(location.pathname+location.search!==next)history.replaceState(history.state,'',next);
 }
 function clear(){[...state.keys()].forEach(k=>state.delete(k));query.value='';root.querySelectorAll('[data-filter]').forEach(s=>s.value='');sync();}
 query.addEventListener('input',()=>update('q',query.value.trim()));
 root.querySelectorAll('[data-filter]').forEach(s=>s.onchange=()=>update(s.dataset.filter,s.value));
 root.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>update('dong',b.dataset.category));
 root.querySelector('.dv-reset').onclick=clear;
 root.querySelector('#dv-results').addEventListener('click',e=>{if(e.target.closest('[data-clearall]'))clear();});
 root.querySelector('.dv-mobilefilter').onclick=e=>{const b=e.currentTarget, open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',open);root.querySelector('.dv-filterbar').classList.toggle('show-filters',open);};sync();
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
function catalogueOriginal(t) {
 const url = imgUrl(t.catalogueUrl);
 if (!url && !t.catalogueText) return '';
 const page = t.cataloguePage ? ' · Trang '+esc(t.cataloguePage) : '';
 return '<section class="dv-cat-original"><h3>Catalogue Defavico Travel</h3>'+
   '<p>European Travel Collection'+page+'</p>'+
   (url?'<a class="dv-textlink" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">Xem trang catalogue gốc '+ico('northeast',15)+'</a>':'')+
   (t.catalogueText?'<details><summary>Đọc nội dung bản gốc</summary><p class="dv-cat-transcript">'+esc(t.catalogueText)+'</p></details>':'')+'</section>';
}
function detailView(t,c) {
 const page=designSection(c,'tours');
 const days = t.days || [];
 const photoMetadata = new Map((t.galleryDetails || t.gallery || []).filter(photo => photo && typeof photo==='object').map(photo => [imgUrl(photo.url),photo]));
 const gallery = [...new Set([t.image,...(t.gallery || [])].map(photo => imgUrl(typeof photo === 'string' ? photo : photo?.url)).filter(Boolean))].map((url,index)=>{
   const photo=photoMetadata.get(url) || {};
   const license=photo.licenseUrl || (index===0 ? t.licenseUrl : '');
   return {url,alt:photo.alt || photo.caption || t.name,caption:photo.caption || '',
     credit:photo.credit || (index===0 ? t.imageCredit : '') || '',
     license:String(license || '').startsWith('https://creativecommons.org/') ? license : ''};
 });
 const related = c.tours.filter(item => item.id !== t.id && item.category === t.category).slice(0,3);
 const destinations = (t.destinations || []).join(' · ');
 const mismatch = days.length && Number(t.durationDays) !== days.length;
 const consult = '/tu-van?tour='+encodeURIComponent(t.slug);
 const first = gallery[0] || {url:'',alt:t.name,caption:'',credit:'',license:''};
 const thumbs = gallery.length>1 ? '<div class="dv-thumbs">'+gallery.map((photo,i)=>
   '<button type="button" data-ph="'+esc(photo.url)+'" data-alt="'+esc(photo.alt)+'" data-caption="'+esc(photo.caption)+'" data-credit="'+esc(photo.credit)+'" data-license="'+esc(photo.license)+'" aria-label="Xem ảnh '+(i+1)+' · '+esc(photo.alt)+'" aria-pressed="'+(i===0)+'">'+picture(photo.url,'')+'</button>').join('')+'</div>' : '';
 const credit = '<div class="dv-photo-info" aria-live="polite"><p class="dv-photo-caption"'+(first.caption?'':' hidden')+'>'+esc(first.caption)+'</p>'+
   '<small class="dv-imgcredit"'+(first.credit?'':' hidden')+'>'+esc(first.credit)+'</small>'+
   '<a class="dv-photo-license" rel="license noopener" target="_blank"'+(first.license?' href="'+esc(first.license)+'"':' hidden')+'>Giấy phép ảnh</a></div>';
 const itinerary = days.map((day,i) => {
   const activities = Array.isArray(day.activities) ? day.activities : [day.activities].filter(Boolean);
   return '<details class="dv-day" '+(i===0?'open':'')+'><summary><span>Ngày '+String(i+1).padStart(2,'0')+'</span><b>'+esc(day.title)+'</b>'+ico('chevron',20)+'</summary><div>'+activities.map(activity=>'<p>'+esc(activity)+'</p>').join('')+(imgUrl(day.imageUrl)?picture(day.imageUrl,day.title):'')+'</div></details>';
 }).join('');
 return '<section class="dv-pad dv-interior">'+trail([['Tour châu Âu','/tours'],[t.name]])+
 '<div class="dv-detail dv-trip"><div class="dv-triphead">'+kicker(t.category)+'<h1>'+esc(t.name)+'</h1>'+(t.subtitle && t.subtitle!==t.summary?'<p class="dv-trip-subtitle">'+esc(t.subtitle)+'</p>':'')+'</div>'+
 '<div class="dv-tripmedia"><div class="dv-gallery">'+picture(first.url,first.alt,'dv-galleryhero',true)+(gallery.length>1?'<span class="dv-ph-count" aria-hidden="true">1 / '+gallery.length+'</span>':'')+'</div>'+thumbs+credit+'</div>'+
 '<div class="dv-tripinfo"><p class="dv-detaildesc">'+esc(t.summary)+'</p>'+
 (t.introduction && t.introduction!==t.summary?'<p class="dv-trip-intro">'+esc(t.introduction)+'</p>':'')+
 '<div class="dv-dfacts"><span>'+ico('clock')+' <b>'+esc(t.durationDays)+' ngày'+(t.nights!=null && t.nights!==''?' · '+esc(t.nights)+' đêm':'')+'</b></span>'+
 (destinations?'<span>'+ico('pin')+' <b>'+esc(destinations)+'</b></span>':'')+(t.code?'<span>Mã tour <b>'+esc(t.code)+'</b></span>':'')+
 '</div>'+(t.route?'<p class="dv-trip-route"><strong>Tuyến hành trình</strong>'+esc(t.route)+'</p>':'')+
 '<div class="dv-pricebox"><small>Chi phí hành trình</small><strong>'+esc(tranPrice(t))+'</strong><div class="dv-tripactions"><a class="dv-btn dv-darkbtn" href="'+consult+'">'+esc(page.consultLabel)+' '+ico('arrow',17)+'</a>'+
 (days.length?'<a class="dv-textlink" href="#lich-trinh">Xem lịch trình</a>':'')+'</div></div></div></div>'+
 '<section class="dv-itin" id="lich-trinh"><div class="dv-itinheading"><h2>'+designHeading(page.itineraryTitle)+'</h2>'+
 (days.length>1?'<button type="button" class="dv-expanddays" aria-controls="dv-days" aria-expanded="false">Mở tất cả</button>':'')+'</div>'+
 (mismatch?'<p class="dv-tripnotice">Tour công bố '+esc(t.durationDays)+' ngày. Lịch trình tham khảo bên dưới có '+days.length+' mục. Defavico sẽ xác nhận chương trình khi tư vấn.</p>':'')+
 '<div id="dv-days">'+(itinerary || '<p>Đội ngũ Defavico sẽ trao đổi lịch trình theo nhu cầu của bạn.</p>')+'</div></section>'+
 (t.suggestedHotels?'<section class="dv-trip-hotels"><h3>Khách sạn đề xuất</h3><p>'+esc(t.suggestedHotels)+'</p></section>':'')+
 (t.closing?'<p class="dv-trip-closing">'+esc(t.closing)+'</p>':'')+
 vehicleGalleryView(t)+catalogueOriginal(t)+
 (related.length?'<div class="dv-related"><h2>'+designHeading(page.relatedTitle)+'</h2><div class="dv-cardgrid">'+related.map(item=>tourCard(item)).join('')+'</div></div>':'')+'</section>'+designCTA(t,c);
}
function journalView(c,url){const page=designSection(c,'journal'); const topics=[...new Set(c.posts.map(p=>p.topic).filter(Boolean))], active=url.searchParams.get('chu-de')||'';
 const rows=c.posts.filter(p=>!active||p.topic===active);
 return '<section class="dv-pad dv-interior">'+trail([['Cẩm nang']])+(page.eyebrow?kicker(page.eyebrow):'')+'<h1>'+designHeading(page.title)+'</h1>'+(page.description?'<p class="dv-page-intro">'+esc(page.description)+'</p>':'')+innerImage(page.image,page.imageAlt)+'<div class="dv-catchips">'+['',...topics].map(t=>'<a '+(active===t?'aria-current="page"':'')+' href="/cam-nang'+(t?'?chu-de='+encodeURIComponent(t):'')+'">'+esc(t||'Tất cả chủ đề')+'</a>').join('')+'</div><div class="dv-cardgrid dv-bloggrid">'+rows.map(postCard).join('')+(rows.length?'':'<p>Chưa có bài viết trong chủ đề này.</p>')+'</div></section>';
}
function articleView(p,c){const page=designSection(c,'journal');const more=[...c.posts].filter(q=>q.id!==p.id).sort((a,b)=>Number(b.topic===p.topic)-Number(a.topic===p.topic)).slice(0,3);
 return '<section class="dv-pad dv-interior">'+trail([['Cẩm nang','/cam-nang'],[p.title]])+'<div class="dv-article">'+kicker(p.topic||'Cẩm nang')+'<h1>'+esc(p.title)+'</h1><p class="dv-deck">'+esc(p.summary)+'</p>'+picture(p.image,p.title,'dv-articlehero',true)+'<div class="dv-prose">'+renderRichText(p.body||p.summary)+'</div></div>'+
 (more.length?'<div class="dv-related"><h2>'+designHeading(page.relatedTitle)+'</h2><div class="dv-cardgrid">'+more.map(postCard).join('')+'</div></div>':'')+'</section>'+designCTA(null,c);
}
function aboutView(c, section='gioi-thieu') {
 const about=designSection(c,'about'), partners=designSection(c,'partners');
 const partnersOnly=section==='doi-tac';
 const crumb=partnersOnly?'Đối tác':'Giới thiệu';
 const records=(c.partners || []).map(partner => {
   const name=partner.title || partner.name;
   return '<article>'+innerImage(partner.image || partner.logo,name,'')+'<strong>'+esc(name)+'</strong>'+
     ((partner.topic || partner.type)?'<small>'+esc(partner.topic || partner.type)+'</small>':'')+
     '<p>'+esc(partner.summary || '')+'</p></article>';
 }).join('');
 const intro='<div class="dv-about'+(about.image?'':' dv-no-cover')+'"><div>'+(about.eyebrow?kicker(about.eyebrow):'')+'<h1>'+designHeading(about.title)+'</h1>'+
   (about.description?'<p class="dv-deck">'+esc(about.description)+'</p>':'')+(about.body?'<p>'+esc(about.body)+'</p>':'')+
   innerCta(about.ctaLabel,about.ctaUrl,'dv-btn dv-darkbtn')+'</div>'+innerImage(about.image,about.imageAlt,'')+'</div>';
 const tag=partnersOnly?'h1':'h2';
 return '<section class="dv-pad dv-interior">'+trail([[crumb]])+(partnersOnly ? '' : intro)+
   '<section class="dv-aboutservice'+(partnersOnly?' dv-partners-page':'')+'">'+(partners.eyebrow?kicker(partners.eyebrow):'')+
   '<'+tag+'>'+designHeading(partners.title)+'</'+tag+'>'+
   (partners.description?'<p>'+esc(partners.description)+'</p>':'')+innerImage(partners.image,partners.imageAlt)+
   (records?'<div class="dv-partners">'+records+'</div>':'')+innerCta(partners.ctaLabel,partners.ctaUrl)+'</section>'+
   '<section class="dv-credits" id="nguon-anh"><h2>Nguồn ảnh</h2><p>Ảnh du lịch được trích từ catalogue Defavico Travel. Ảnh Lourdes do Père Igor thực hiện, ảnh Fátima do Berthold Werner thực hiện, đăng trên Wikimedia Commons. Hai ảnh được cắt khung, thu nhỏ và sử dụng theo <a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="license">CC BY-SA 3.0</a>.</p></section></section>'+designCTA(null,c);
}
function notFound(){return '<section class="dv-pad dv-interior dv-empty"><h1>Không tìm thấy trang</h1><p>Liên kết có thể đã thay đổi.</p><a class="dv-btn dv-darkbtn" href="/">Về trang chủ '+ico('arrow',17)+'</a></section>';}
function bindNav(root){
 if (root.dvNavigationEvents) root.dvNavigationEvents.abort();
 const events=new AbortController(); root.dvNavigationEvents=events;
 let menu=root.querySelector('.dv-menubtn'),nav=root.querySelector('.dv-nav');
 const closeSub=()=>root.querySelectorAll('.dv-subbtn').forEach(b=>{b.setAttribute('aria-expanded','false');b.nextElementSibling.hidden=true;});
 menu.onclick=()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',open);menu.setAttribute('aria-label',open?'Đóng menu':'Mở menu');menu.innerHTML=ico(open?'close':'menu',22);nav.classList.toggle('is-open',open);if(!open)closeSub();};
 root.querySelectorAll('.dv-subbtn').forEach(b=>b.onclick=()=>{const show=b.getAttribute('aria-expanded')!=='true';closeSub();b.setAttribute('aria-expanded',String(show));b.nextElementSibling.hidden=!show;});
 root.querySelector('.dv-site').addEventListener('click',e=>{if(!e.target.closest('.dv-navitem'))closeSub();},{signal:events.signal});
 root.querySelector('.dv-site').addEventListener('keydown',e=>{if(e.key==='Escape'){closeSub();if(menu.getAttribute('aria-expanded')==='true'){menu.click();menu.focus();}}},{signal:events.signal});
}
function bindHero(root,content,resolvePath=url=>url) {
  const hero=root.querySelector('.dv-hero');
  if (!hero) return;
  const slides=(designSection(content,'home').slides || []).filter(slide=>imgUrl(slide.image));
  if (slides.length<2) return;
  let index=0;
  const photo=hero.querySelector('.dv-herophoto'), scene=hero.querySelector('.dv-hero-scene');
  const place=hero.querySelector('[data-location]'), progress=hero.querySelector('.dv-track');
  for (const button of hero.querySelectorAll('[data-slide]')) button.onclick=()=>{
    index=(index+Number(button.dataset.slide)+slides.length)%slides.length;
    const next=slides[index], url=resolvePath(imgUrl(next.image));
    photo.src=url;photo.alt=next.alt || '';
    scene.src=url;
    place.textContent=next.location || '';
    place.parentElement.hidden=!next.location;
    hero.querySelector('[data-counter]').textContent=String(index+1).padStart(2,'0');
    progress.value=index+1;
  };
}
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
     if (button.dataset.alt) hero.alt=button.dataset.alt;
     const caption=root.querySelector('.dv-photo-caption'), credit=root.querySelector('.dv-imgcredit'), license=root.querySelector('.dv-photo-license');
     if(caption){caption.textContent=button.dataset.caption || '';caption.hidden=!caption.textContent;}
     if(credit){credit.textContent=button.dataset.credit || '';credit.hidden=!credit.textContent;}
     if(license){
       if(button.dataset.license) license.href=button.dataset.license;
       else license.removeAttribute('href');
       license.hidden=!button.dataset.license;
     }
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
function meta(title,desc){document.title=title+' | Defavico Travel';for(const [attribute,key,val] of [['name','description',desc],['property','og:title',document.title],['property','og:description',desc]]){let el=document.head.querySelector('meta['+attribute+'="'+key+'"]');if(!el){el=document.createElement('meta');el.setAttribute(attribute,key);document.head.append(el);}el.content=val||'Defavico Travel – tour và dịch vụ tại châu Âu.';}}
let serial=0;
export async function renderGuest(root,path){
 const job=++serial;
 const supplied=path instanceof URL?path:new URL(path||location.href,location.origin);
 const url=(!supplied.search && location.pathname===supplied.pathname)?new URL(location.href):supplied;
 let route=url.pathname.replace(/\/$/,'')||'/';
 let c;try{const embedded=document.getElementById('defavico-content')?.textContent;
 if(embedded){try{c=JSON.parse(embedded);}catch{c=null;}}
 if(!c||!Array.isArray(c.tours)){const resp=await fetch('/api/content',{headers:{Accept:'application/json'}});if(!resp.ok)throw new Error();c=await resp.json();}}
 catch{if(serial!==job)return;root.innerHTML='<div class="dv-site">'+nav(route,{services:[]})+'<main id="dv-main" class="dv-pad dv-interior dv-empty"><h1>Chưa tải được nội dung</h1><button id="dv-retry" class="dv-btn dv-darkbtn">Thử lại</button></main>'+foot()+'</div>';bindNav(root);root.querySelector('#dv-retry').onclick=()=>renderGuest(root,url);return;}
 if(job!==serial)return;
 for(const key of ['tours','posts','services','partners'])c[key]=(c[key]||[]).filter(x=>x.published!==false);
 let html='',title='Châu Âu, theo cách của bạn',desc='Defavico Travel thiết kế tour và cung cấp dịch vụ mặt đất tại châu Âu.';
 function find(list,slug){try{return list.find(x=>x.slug===decodeURIComponent(slug));}catch{return null;}}
 if(route==='/')html=homeView(c);
 else if(route==='/tours'){html=catalogueView(c,url);title='Tour châu Âu';}
 else if(route.startsWith('/tours/')){const t=find(c.tours,route.slice(7));html=t?detailView(t,c):notFound();title=t?.name||'Không tìm thấy tour';desc=t?.summary||desc;}
 else if(route==='/tu-van'){html=formView(c,url);title='Yêu cầu tư vấn';}
 else if(route==='/dich-vu'||route.startsWith('/dich-vu/')){
 const service=route.startsWith('/dich-vu/')?find(c.services,route.slice(9)):null;
 if(service)url.searchParams.set('service',service.slug);
 if(route!=='/dich-vu'&&!service){html=notFound();title='Không tìm thấy dịch vụ';}
 else{html=servicesView(c,url);title=service?.title||'Dịch vụ hỗ trợ';route='/dich-vu';}}
 else if(route==='/cam-nang'){html=journalView(c,url);title='Cẩm nang du lịch châu Âu';}
 else if(route.startsWith('/cam-nang/')){const p=find(c.posts,route.slice(10));html=p?articleView(p,c):notFound();title=p?.seoTitle||p?.title||'Không tìm thấy bài viết';desc=p?.seoDescription||p?.summary||desc;}
 else if(route==='/gioi-thieu'||route==='/doi-tac'){html=aboutView(c,route.slice(1));title=route==='/doi-tac'?'Đối tác của Defavico':'Giới thiệu Defavico Travel';}
 else if(route==='/lien-he'){html=contactView(c,url);title='Liên hệ';}
 else{html=notFound();title='Không tìm thấy trang';}
 root.innerHTML='<div class="dv-site">'+nav(route,c)+'<main id="dv-main" tabindex="-1">'+html+'</main>'+foot(c)+'</div>';
 bindNav(root);if(route==='/')bindHero(root,c);if(route==='/tours')bindCatalogue(root,c,url);if(route.startsWith('/tours/'))bindGallery(root);if(['/tu-van','/lien-he','/dich-vu'].includes(route))bindForms(root,c,url);
 meta(title,desc);if(route==='/doi-tac')requestAnimationFrame(()=>root.querySelector('.dv-aboutservice')?.scrollIntoView());else if(location.hash==='#nguon-anh')requestAnimationFrame(()=>root.querySelector('#nguon-anh')?.scrollIntoView());
}

const gfCategories = ['Luxury Travel', 'Private Tour', 'Tour trọn gói', 'Tour hành hương', 'Cruise', 'MICE & Business'];
const gfOffice = {
  address: '2 Rue de l’Abreuvoir, 94150 Rungis, France',
  email: 'info@defavico-travel.com', phone: '+33 (0)1 56 30 93 16', tel: '+33156309316'
};

function gfDateToday() {
  return new Date().toISOString().slice(0, 10);
}

function gfContent(content, url) {
  const tours = (content.tours || []).filter(t => t.published !== false);
  const services = (content.services || []).filter(s => s.published !== false);
  const tour = tours.find(t => t.slug === url.searchParams.get('tour'));
  const service = services.find(s => s.slug === url.searchParams.get('service'));
  const category = gfCategories.includes(url.searchParams.get('dong')) ? url.searchParams.get('dong') : '';
  return { tours, services, tour, service, category };
}

function gfField(name, title, input, wide = false) {
  return `<label class="gf-field${wide ? ' gf-wide' : ''}"><span>${title}</span>${input}
    <small id="gf-error-${name}" aria-live="polite"></small></label>`;
}

function gfInput(name, title, options, wide = false) {
  return gfField(name, title, `<input name="${name}" ${options} aria-describedby="gf-error-${name}">`, wide);
}

function gfTextArea(label, text, required = false) {
  return gfField('notes', label,
    `<textarea name="notes" rows="4" maxlength="2000" aria-describedby="gf-error-notes" ${required ? 'required' : ''} placeholder="${esc(text)}"></textarea>`, true);
}

function gfArrow() {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
}

function gfSubmit(kind, context, content) {
  const {tour, service, tours, services} = context;
  const selectedCategory = tour?.category || context.category;
  const categories = [...new Set([...gfCategories, ...tours.map(t => t.category).filter(Boolean)])];
  let fields = gfInput('fullName', 'Họ và tên <em>*</em>', 'required minlength="2" maxlength="120" autocomplete="name" placeholder="Họ và tên của bạn"') +
    gfInput('email','Email <em>*</em>', 'type="email" required maxlength="254" autocomplete="email" placeholder="Địa chỉ nhận phản hồi"') +
    gfInput('phone','Số điện thoại', 'type="tel" maxlength="30" autocomplete="tel" placeholder="Số liên hệ (nếu có)"');
  if (kind === 'tour') {
    fields += gfField('category', 'Dòng tour <em>*</em>',
      `<select required name="category" aria-describedby="gf-error-category"><option value="">Chọn dòng tour</option>${categories.map(c =>
        `<option ${c === selectedCategory ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`);
    fields += gfInput('destination','Điểm đến <em>*</em>', `required maxlength="150" placeholder="Ví dụ: Pháp, Monaco" value="${esc((tour?.destinations || []).join(', '))}"`);
  }
  if (kind === 'service') {
    fields += gfField('serviceSlug', 'Dịch vụ <em>*</em>', `<select required name="serviceSlug" aria-describedby="gf-error-serviceSlug"><option value="">Chọn dịch vụ</option>${services.map(s =>
      `<option value="${esc(s.slug)}" ${s === service ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</select>`);
  }
  if (kind !== 'contact') {
    fields += gfInput('departureDate','Ngày đi dự kiến', `type="date" min="${gfDateToday()}"`) +
      gfInput('partySize','Số khách <em>*</em>', 'type="number" min="1" max="10000" step="1" required value="1"') +
      gfTextArea('Yêu cầu riêng','Khách sạn, xe riêng, phiên dịch hoặc điều bạn mong muốn…');
  } else {
    fields += gfTextArea('Nội dung liên hệ <em>*</em>', 'Bạn muốn trao đổi điều gì với Defavico?', true);
  }
  return `<form class="gf-form" data-gf-form="${kind}" novalidate><div class="gf-fields">${fields}</div>
    <div class="gf-submit-row"><small>* Thông tin cần điền</small><button class="gf-button" type="submit">
      <span>${kind === 'contact' ? 'Gửi liên hệ' : 'Gửi yêu cầu tư vấn'}</span>${gfArrow()}</button></div>
    <p class="gf-submit-error" role="alert" hidden></p></form>`;
}

function formView(content, url) {
  const context = gfContent(content, url);
  const {tour, service} = context;
  const forService = url.searchParams.has('service');
  const kind = forService ? 'service' : 'tour';
  const image = service?.image || tour?.image || content.tours?.find(t => t.image && t.published !== false)?.image;
  const title = forService ? 'Tư vấn dịch vụ' : 'Thiết kế chuyến đi của bạn';
  const description = forService ? 'Chia sẻ dịch vụ, thời gian và nhu cầu của bạn để nhận tư vấn phù hợp.' :
    'Chia sẻ dự định để Defavico Travel tư vấn lịch trình và dịch vụ phù hợp.';
  const label = service?.title || tour?.name || 'Hành trình châu Âu';
  const meta = tour ? [tour.category, tour.durationDays ? tour.durationDays + ' ngày' : ''].filter(Boolean).join(' · ') : '';
  return `<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Yêu cầu tư vấn</span></nav>
    <div class="gf-consult"><div class="gf-formpane"><h1>${title}</h1><p class="gf-intro">${description}</p>
    ${gfSubmit(kind,context,content)}</div>
    <aside class="gf-aside">${image ? `<img src="${esc(imgUrl(image))}" alt="" loading="lazy">` : ''}
    <div><small>${service ? 'Dịch vụ đã chọn' : tour ? 'Hành trình đã chọn' : 'Defavico Travel'}</small>
    <h2>${esc(label)}</h2>${meta ? `<p>${esc(meta)}</p>` : ''}<p>${esc(service?.summary || tour?.summary || 'Đội ngũ Defavico đồng hành cùng bạn từ khi lên ý tưởng đến lúc hoàn thiện lịch trình.')}</p>
    <a href="${forService ? '/dich-vu' : '/tours'}">${forService ? 'Xem các dịch vụ' : 'Khám phá các tour'} ${gfArrow()}</a></div></aside></div></div>`;
}

function servicesView(content, url) {
  const page=designSection(content,'services');
  const {services, service} = gfContent(content, url);
  const hero = service?.image || page.image || services.find(s => s.image)?.image;
  const heroAlt = service?.image ? service.title : page.image ? page.imageAlt : '';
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
        <div class="gf-servicelinks"><a class="gf-link" href="/tu-van?service=${encodeURIComponent(s.slug)}">${esc(page.consultLabel)} ${gfArrow()}</a>${service === s ? '' : '<a href="/dich-vu?service='+encodeURIComponent(s.slug)+'">Xem trang dịch vụ</a>'}</div></div></details>`;
  }).join('');
  return `<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Dịch vụ hỗ trợ</span></nav>
    <div class="gf-services"><header class="gf-service-hero">${hero ? `<img src="${esc(imgUrl(hero))}" alt="${esc(heroAlt)}">` : ''}
      <div><small>${esc(page.eyebrow)}</small><h1>${service ? esc(service.title) : designHeading(page.title,true)}</h1><p>${esc(service ? service.summary || '' : page.description)}</p></div></header>
    <section class="gf-service-menu"><h2>${designHeading(page.listTitle)}</h2>${rows || '<p>Danh mục dịch vụ đang được cập nhật.</p>'}
      ${services.length ? '<a class="gf-allservices" href="/tu-van?service=">'+esc(page.allConsultLabel)+' '+gfArrow()+'</a>' : '<a class="gf-link" href="/lien-he">Liên hệ Defavico '+gfArrow()+'</a>'}</section></div></div>`;
}

function publicContactView(content, formMarkup='') {
  const page=designSection(content,'contact');
  const map='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(page.address);
  const email=designLink('mailto:'+page.email), phone=designLink('tel:'+page.tel);
  const next=formMarkup || '<section class="gf-formpane dv-contactnext">'+
    (page.formTitle?'<h2>'+designHeading(page.formTitle)+'</h2>':'')+
    (page.formDescription?'<p>'+esc(page.formDescription)+'</p>':'')+
    innerCta(page.ctaLabel,page.ctaUrl,'dv-btn dv-darkbtn')+'</section>';
  return '<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Liên hệ</span></nav>'+
    '<div class="gf-contact"><section class="gf-contact-copy">'+
    (page.eyebrow?'<small>'+esc(page.eyebrow)+'</small>':'')+
    '<h1>'+designHeading(page.title,true)+'</h1>'+
    (page.description?'<p>'+esc(page.description)+'</p>':'')+
    innerImage(page.image,page.imageAlt)+
    '<dl><div><dt>'+esc(page.officeLabel || 'Địa chỉ')+'</dt><dd>'+esc(page.address)+'</dd></div>'+
    '<div><dt>Email</dt><dd><a href="'+esc(email)+'">'+esc(page.email)+'</a></dd></div>'+
    '<div><dt>Điện thoại</dt><dd><a href="'+esc(phone)+'">'+esc(page.phone)+'</a></dd></div></dl>'+
    '<div class="gf-map-actions"><a href="'+esc(map)+'" target="_blank" rel="noopener noreferrer">Mở Google Maps ↗</a>'+
    '<button type="button" class="gf-map-toggle" aria-expanded="false" aria-controls="gf-map">Xem bản đồ tại đây</button></div>'+
    '<div id="gf-map" hidden></div></section>'+next+'</div></div>';
}

function contactView(content, url) {
  const context=gfContent(content,url);
  const form='<section class="gf-formpane"><h2>Gửi lời nhắn</h2><p class="gf-intro">Để lại thông tin liên hệ và nội dung bạn muốn trao đổi.</p>'+
    gfSubmit('contact',context,content)+'</section>';
  return publicContactView(content,form);
}

function gfRequestKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
  const h = Array.from(b, x => x.toString(16).padStart(2,'0')).join('');
  return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');
}

function gfErrors(form, errors) {
  const fields = Array.from(form.querySelectorAll('[name]'));
  fields.forEach(field => {
    const msg = errors[field.name] || '';
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    const note = form.querySelector('#gf-error-'+field.name);
    if (note) note.textContent = Array.isArray(msg) ? msg.join(' ') : msg;
  });
  const first = fields.find(f=>errors[f.name]);
  if(first) first.focus();
  return !!first;
}

function gfValidate(form) {
  const errors = {};
  const get = n => (form.elements.namedItem(n)?.value || '').trim();
  if (get('fullName').length < 2) errors.fullName = 'Vui lòng nhập họ và tên (ít nhất 2 ký tự).';
  if (!get('email') || !form.elements.email.validity.valid) errors.email = 'Vui lòng nhập địa chỉ email hợp lệ.';
  if(get('phone') && !/^[+0-9().\s-]{7,30}$/.test(get('phone'))) errors.phone = 'Vui lòng kiểm tra số điện thoại (7–30 ký tự).';
  if(form.elements.category && !get('category')) errors.category = 'Vui lòng chọn dòng tour.';
  if(form.elements.destination && !get('destination')) errors.destination = 'Vui lòng nhập điểm đến bạn quan tâm.';
  if(form.elements.serviceSlug && !get('serviceSlug')) errors.serviceSlug = 'Vui lòng chọn dịch vụ.';
  if(form.elements.partySize && (!Number.isInteger(Number(get('partySize'))) || Number(get('partySize')) < 1 || Number(get('partySize')) >10000)) errors.partySize = 'Vui lòng nhập số khách nguyên từ 1 đến 10.000.';
  if(get('departureDate') && (get('departureDate') < gfDateToday() || !form.elements.departureDate.validity.valid)) errors.departureDate = 'Vui lòng chọn hôm nay hoặc một ngày trong tương lai.';
  if(form.elements.notes.required && !get('notes')) errors.notes = 'Vui lòng nhập nội dung liên hệ.';
  return errors;
}

function bindForms(root, content, url) {
  const toggle = root.querySelector('.gf-map-toggle');
  if (toggle) toggle.onclick = () => {
    const map = root.querySelector('#gf-map');
    map.hidden = !map.hidden;
    toggle.setAttribute('aria-expanded', String(!map.hidden));
    toggle.textContent = map.hidden ? 'Xem bản đồ tại đây' : 'Thu gọn bản đồ';
    if (!map.hidden && !map.firstChild) {
      const frame = document.createElement('iframe');
      frame.title = 'Bản đồ văn phòng Defavico tại Rungis';
      frame.loading = 'lazy'; frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.src = 'https://maps.google.com/maps?output=embed&q='+encodeURIComponent(gfOffice.address);
      map.appendChild(frame);
    }
  };
  const form = root.querySelector('[data-gf-form]');
  if(!form || form.dataset.gfBound) return;
  form.dataset.gfBound = 'true';
  const kind = form.dataset.gfForm;
  const button = form.querySelector('button[type=submit]');
  const message = form.querySelector('.gf-submit-error');
  const c = gfContent(content, url);
  let lastPayload = '', key = '', busy = false;
  form.addEventListener('input', e => {
    const f = e.target;
    if (f.name && f.getAttribute('aria-invalid') === 'true') {
      f.removeAttribute('aria-invalid');
      const note = form.querySelector('#gf-error-'+f.name);
      if(note) note.textContent = '';
    }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if(busy) return;
    message.hidden = true;
    if (gfErrors(form, gfValidate(form))) return;
    const fields=Object.fromEntries(new FormData(form));
    const get = n => String(fields[n] || '').trim();
    const data = {kind, tourId: kind==='tour' ? c.tour?.id || null : null, fullName:get('fullName'),
      email:get('email'), phone:get('phone'), departureDate:get('departureDate') || null,
      notes:get('notes'), category:get('category'), destination:get('destination')};
    if(kind !== 'contact') data.partySize = Number(get('partySize'));
    if(kind === 'service') data.serviceSlug = get('serviceSlug');
    const signature = JSON.stringify(data);
    if(signature !== lastPayload || !key) { key = gfRequestKey(); lastPayload = signature; }
    data.requestKey = key;
    busy=true; button.disabled=true; button.setAttribute('aria-busy','true');
    const text = button.querySelector('span'), original=text.textContent;
    text.textContent='Đang gửi…';
    try {
      const res = await fetch('/api/consultations',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(data)});
      const payload = await res.json().catch(()=>({}));
      if (!res.ok || typeof payload.reference !== 'string' || !payload.reference.trim()) {
        const invalid = res.status === 400 && payload.errors && typeof payload.errors === 'object';
        const matched = invalid && gfErrors(form,payload.errors);
        throw new Error(matched ? 'Vui lòng kiểm tra các trường đã được đánh dấu.' :
          res.status===429 ? 'Bạn đang gửi quá nhanh. Vui lòng đợi một lát rồi thử lại.' :
          'Chưa xác nhận được kết quả gửi. Bạn có thể thử lại với cùng thông tin.');
      }
      const selected = kind === 'contact' ? '' : (kind === 'service' ?
        c.services.find(s=>s.slug === data.serviceSlug)?.title : c.tour?.name || get('destination'));
      const confirmation = document.createElement('section');
      confirmation.className = 'gf-confirm'; confirmation.tabIndex = -1;
      confirmation.setAttribute('aria-live','polite');
      confirmation.innerHTML = `<div class="gf-tick" aria-hidden="true">✓</div>
        <h2>${kind === 'contact' ? 'Đã nhận lời nhắn của bạn' : 'Đã nhận yêu cầu của bạn'}</h2>
        <p>Cảm ơn ${esc(data.fullName)}. Defavico Travel đã ghi nhận thông tin bạn vừa gửi.</p>
        <dl><div><dt>Mã yêu cầu</dt><dd>${esc(payload.reference)}</dd></div>
        ${selected ? '<div><dt>'+(kind==='service'?'Dịch vụ':'Hành trình')+'</dt><dd>'+esc(selected)+'</dd></div>' : ''}
        ${data.departureDate ? '<div><dt>Ngày dự kiến</dt><dd>'+esc(data.departureDate.split('-').reverse().join('/'))+'</dd></div>':''}
        <div><dt>Email liên hệ</dt><dd>${esc(data.email)}</dd></div></dl>
        <a href="/tours" class="gf-link">Trở về danh mục tour ${gfArrow()}</a>`;
      form.replaceWith(confirmation); confirmation.focus();
    } catch(err) {
      if (!form.isConnected) return;
      message.textContent = err instanceof TypeError ? 'Kết nối bị gián đoạn. Hãy kiểm tra mạng và thử gửi lại.' : err.message;
      message.hidden = false;
    } finally {
      busy=false; button.disabled=false; button.removeAttribute('aria-busy'); text.textContent=original;
    }
  });
}
