const sectionTitles = {
  '/':'Voyages en Europe', '/tours':'Tour châu Âu', '/dich-vu':'Dịch vụ hỗ trợ',
  '/cam-nang':'Cẩm nang du lịch', '/gioi-thieu':'Giới thiệu Defavico Travel',
  '/lien-he':'Liên hệ', '/tu-van':'Yêu cầu tư vấn', '/doi-tac':'Đối tác'
};
const groupRoutes = {'tours':'tours','dich-vu':'services','cam-nang':'posts'};
const safeHTML = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const inlineJson = obj => JSON.stringify(obj).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
function serveFile(req, asset) {
  const [type, tag, encoded] = asset;
  const headers = {'Content-Type':type,'ETag':tag,'Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'};
  if (req.headers.get('If-None-Match')===tag) return new Response(null,{status:304,headers});
  const data = req.method==='HEAD' ? null : Uint8Array.from(atob(encoded), c=>c.charCodeAt(0));
  return new Response(data,{headers});
}
function details(path,content,admin) {
  if(admin) return {title:'Quản trị Defavico Travel',status:200};
  const [, area, slug, extra] = path.split('/');
  if (Object.hasOwn(sectionTitles,path)) return {title:sectionTitles[path],status:200};
  const record=slug && !extra && content[groupRoutes[area]]?.find(i=> i.slug===slug || i.id===slug);
  if (record) return {title:record.seoTitle || record.name || record.title, record,status:200};
  return {title:'Không tìm thấy trang',status:404};
}
function documentFor(url, path, content, admin) {
  const {title,record,status} = details(path,content,admin);
  const brand='Defavico Travel';
  const pageTitle=path==='/'?brand+' | Du lịch châu Âu theo yêu cầu':title+' | '+brand;
  const desc=record?.seoDescription || record?.summary || 'Khám phá hành trình châu Âu, xem lịch trình từng ngày và gửi yêu cầu tư vấn đến Defavico Travel.';
  const cover=record?.image || '/assets/hero-paris.jpg';
  const validImage=/^\/(?:assets|media)\/[\w.\-/]+$/.test(cover) || /^https:\/\//i.test(cover);
  const coverUrl=new URL(validImage?cover:'/assets/hero-paris.jpg',url.origin).href;
  const canonical=new URL(path,url.origin).href;
  const css=admin ? ['/admin.css','/cms.css'] : ['/guest.css'];
  const itemUrl=(group,item)=>'/'+group+'/'+encodeURIComponent(item.slug||item.id);
  const listLinks = (group,items) => '<ul>'+items.map(i=>'<li><a href="'+safeHTML(itemUrl(group,i))+'">'+safeHTML(i.name||i.title)+'</a></li>').join('')+'</ul>';
  const schema={ '@context':'https://schema.org','@type':record && path.startsWith('/cam-nang/')?'Article':path==='/'?'TravelAgency':'WebPage',name:title,description:desc,url:canonical,image:coverUrl};
  const helper=admin?'':path==='/'||path==='/tours'?listLinks('tours',content.tours || []):path==='/cam-nang'?listLinks('cam-nang',content.posts || []):'';
  const dayList=(record?.days||[]).map((day,index)=>'<li><strong>Ngày '+(index+1)+' · '+safeHTML(day.title)+'</strong><p>'+safeHTML(day.activities)+'</p></li>').join('');
  const fallback=admin?'<h1>Quản trị Defavico Travel</h1>':'<h1>'+safeHTML(path==='/'?'Khám phá châu Âu':title)+'</h1><p>'+safeHTML(desc)+'</p>'+(status===200?'<img src="'+safeHTML(coverUrl)+'" alt="">':'')+helper+(dayList?'<ol>'+dayList+'</ol>':'')+(record?.body?'<p>'+safeHTML(record.body)+'</p>':'')+'<p><a href="/tours">Khám phá tour</a> · <a href="/tu-van">Yêu cầu tư vấn</a></p>';
  const html='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#163c3f"><title>'+safeHTML(pageTitle)+'</title><meta name="description" content="'+safeHTML(desc)+'"><link rel="canonical" href="'+safeHTML(canonical)+'"><meta property="og:title" content="'+safeHTML(pageTitle)+'"><meta property="og:description" content="'+safeHTML(desc)+'"><meta property="og:image" content="'+safeHTML(coverUrl)+'"><meta property="og:url" content="'+safeHTML(canonical)+'"><meta property="og:locale" content="vi_VN">'+(admin||status===404?'<meta name="robots" content="noindex,nofollow">':'<script type="application/ld+json">'+inlineJson(schema)+'</script>')+'<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/base.css">'+css.map(p=>'<link rel="stylesheet" href="'+p+'">').join('')+'<script type="module" src="/main.js"></script></head><body><div id="app"><main class="startup-shell">'+fallback+'</main></div>'+(!admin?'<script id="defavico-content" type="application/json">'+inlineJson(content)+'</script>':'')+'</body></html>';
  return {html,status};
}
export default {
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    let path; try{path=decodeURIComponent(url.pathname).replace(/\/+$/,'')||'/';}catch{return new Response('URL không hợp lệ',{status:400});}
    if (/^\/(?:api|media)(?:\/|$)/.test(path) || ['/robots.txt','/sitemap.xml'].includes(path)) return backend.api.fetch(request,env,ctx);
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    if (Object.hasOwn(assetTable,path)) return serveFile(request,assetTable[path]);
    if (path.startsWith('/assets/') || /\.(?:js|css|svg|jpg|png|woff2|ico)$/.test(path)) return new Response('Tệp không tồn tại',{status:404});
    const admin=path==='/admin'||path.startsWith('/admin/');
    let catalog={};
    if(!admin) {
      try { catalog=await backend.getContent(env); }
      catch (error) {
        console.error('Defavico catalog unavailable',error?.message);
        return new Response('<!doctype html><html lang="vi"><meta charset="utf-8"><title>Defavico Travel</title><h1>Defavico Travel</h1><p>Chưa tải được danh mục tour. Vui lòng tải lại trang sau ít phút.</p><a href="/">Tải lại</a></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Retry-After':'30'}});
      }
    }
    const {html,status}=documentFor(url,path,catalog,admin);
    return new Response(request.method==='HEAD'?null:html,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
  }
};
