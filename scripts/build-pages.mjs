// Build GitHub Pages from the published catalogue in this revision. No runtime credentials needed.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const client = join(project, 'dist/client');
const output = join(project, 'pages-output');
const website = new URL('https://nguyencaodat1-vata.github.io/defavico-travel/');
const live = new URL('https://defavico-travel.nguyencaodat1.chatgpt.site');
const read = path => readFile(path, 'utf8');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const json = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

const raw = JSON.parse(await read(join(project, 'src/seed.json')));
const content = Object.fromEntries(['tours','services','posts','partners'].map(group =>
  [group, raw[group].filter(record => record.published === true)]));
for (const items of Object.values(content)) {
  for (const item of items) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)) throw new Error('Unsafe catalogue slug: '+item.slug);
  }
}
const exported = ['nav','foot','homeView','catalogueView','detailView','tourCard','servicesView','contactView','articleView','journalView','aboutView','notFound','bindNav','bindHero','bindGallery','ico','iconPaths','gallerySlides','gfOffice'];
const templateSource = (await read(join(client,'guest.js')))
  .replace("'./cms.js'", JSON.stringify(pathToFileURL(join(client,'cms.js')).href))
  + '\nexport {'+exported.join(',')+'};';
const view = await import('data:text/javascript;base64,'+Buffer.from(templateSource).toString('base64'));

await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
async function write(path, text) {
  const dst = join(output, path);
  await mkdir(dirname(dst),{recursive:true});
  await writeFile(dst,text);
}
function target(path) {
  if (!path.startsWith('/') || path.startsWith('//')) return path;
  const url = new URL(path, website.origin);
  const adminDetail = url.pathname.startsWith('/admin/') && url.pathname !== '/admin/';
  if (adminDetail || /^\/media(?:\/|$)/.test(url.pathname)) return live.origin + path;
  const local = url.pathname.endsWith('/') || posix.extname(url.pathname) ? url.pathname : url.pathname+'/';
  return website.pathname.slice(0,-1) + local + url.search + url.hash;
}
function localize(markup) {
  return markup.replace(/\b(href|src|data-ph)="(\/(?!\/)[^"]*)"/g,
    (_,field,path) => field+'="'+escape(target(path.replace(/&amp;/g,'&'))) +'"');
}
await Promise.all([
  cp(join(client,'assets'),join(output,'assets'),{recursive:true}),
  cp(join(client,'base.css'),join(output,'base.css')),
  cp(join(client,'favicon.svg'),join(output,'favicon.svg')),
  cp(join(project,'scripts/pages-client.mjs'),join(output,'app.js')),
  write('guest.css',(await read(join(client,'guest.css'))).replaceAll("url('/assets/","url('./assets/")),
  write('.nojekyll','')
]);

const slideshow = view.gallerySlides.map(slide => ({...slide,src:target(slide.src)}));
await write('navigation.js', [
  'const iconPaths = '+json(view.iconPaths)+';',
  'const gallerySlides = '+json(slideshow)+';',
  ...['ico','bindNav','bindHero','bindGallery'].map(name => view[name].toString()),
  'export {bindNav,bindHero,bindGallery};'
].join('\n'));
const docs=[];
const description = 'Khám phá tour châu Âu, lịch trình từng ngày và dịch vụ du lịch của Defavico Travel.';
async function page(path,title,body,opts={}) {
  const {desc=description, image='/assets/hero-paris.jpg', state={}, active=path, missing=false} = opts;
  const address = new URL(target(path),website);
  const fullTitle = title+' | Defavico Travel';
  const main = localize('<div class="dv-site">'+view.nav(active,content)+'<main id="dv-main" tabindex="-1">'+body+'</main>'+view.foot()+'</div>');
  const head = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#163c3f">'
    + '<title>'+escape(fullTitle)+'</title><meta name="description" content="'+escape(desc)+'">'
    + (missing?'<meta name="robots" content="noindex">':'<link rel="canonical" href="'+escape(address.href)+'">')
    + '<meta property="og:title" content="'+escape(fullTitle)+'"><meta property="og:description" content="'+escape(desc)+'">'
    + '<meta property="og:image" content="'+escape(new URL(target(image),website).href)+'">'
    + '<link rel="icon" href="'+target('/favicon.svg')+'"><link rel="stylesheet" href="'+target('/base.css')+'"><link rel="stylesheet" href="'+target('/guest.css')+'">';
  const html='<!doctype html><html lang="vi"><head>'+head+'</head><body><div id="app">'+main+'</div>'
    + '<script type="application/json" id="pages-state">'+json(state)+'</script><script type="module" src="'+target('/app.js')+'"></script></body></html>';
  await write(missing?'404.html':posix.join(path.slice(1),'index.html'),html);
  if (!missing) docs.push(address.href);
}

await page('/','Châu Âu, theo cách của bạn',view.homeView(content));
const empty='<div class="dv-empty" hidden id="pages-empty"><h3>Chưa tìm thấy hành trình phù hợp</h3><p>Bạn có thể thay đổi bộ lọc hoặc gửi nhu cầu để Defavico thiết kế tour riêng.</p><div class="dv-emptyactions"><a class="dv-btn dv-darkbtn" href="/tu-van">Yêu cầu thiết kế tour '+view.ico('arrow',15)+'</a><button class="dv-reset" type="button">Xóa bộ lọc</button></div></div>';
const tours=view.catalogueView(content,new URL('/tours',website))
  .replace('id="dv-results"></div>','id="dv-results">'+content.tours.map(t=>view.tourCard(t)).join('')+'</div>'+empty)
  .replace('id="dv-count" aria-live="polite"></p>','id="dv-count" aria-live="polite">'+content.tours.length+' hành trình</p>');
await page('/tours','Tour châu Âu',tours,{state:{tours:content.tours.map(({name,destinations,category,durationDays,priceMode,referencePrice,currency})=>({name,destinations,category,durationDays,priceMode,referencePrice,currency}))}});
for(const tour of content.tours) await page('/tours/'+tour.slug,tour.name,view.detailView(tour,content),{desc:tour.summary,image:tour.image});
const serviceState={services:content.services.map(s=>s.slug)};
await page('/dich-vu','Dịch vụ hỗ trợ',view.servicesView(content,new URL('/dich-vu',website)),{state:serviceState});
for(const service of content.services){
  const url=new URL('/dich-vu',website);url.searchParams.set('service',service.slug);
  await page('/dich-vu/'+service.slug,service.title,view.servicesView(content,url),{state:serviceState,desc:service.summary,image:service.image});
}
const journal = view.journalView(content,new URL('/cam-nang',website)).replace('</section>','<p id="pages-no-posts" hidden>Chưa có bài viết trong chủ đề này.</p></section>');
await page('/cam-nang','Cẩm nang du lịch châu Âu',journal,{state:{topics:content.posts.map(p=>p.topic)}});
for(const post of content.posts) await page('/cam-nang/'+post.slug,post.seoTitle||post.title,view.articleView(post,content),{desc:post.seoDescription||post.summary,image:post.image});
await page('/gioi-thieu','Giới thiệu Defavico Travel',view.aboutView(content));
await page('/doi-tac','Đối tác của Defavico',view.aboutView(content),{state:{partners:true}});
const contact = view.contactView(content,new URL('/lien-he',website))
  .replace(/<form class="gf-form"[^>]*>[\s\S]*?<\/form>/,'<a class="dv-btn dv-darkbtn" href="'+live.origin+'/lien-he">Mở biểu mẫu liên hệ '+view.ico('arrow',16)+'</a><p class="gf-intro">Biểu mẫu mở trên website Defavico có đăng nhập. Bạn cũng có thể liên hệ trực tiếp qua email hoặc điện thoại.</p>');
await page('/lien-he','Liên hệ',contact,{state:{address:view.gfOffice.address}});
const interests=[
  ...content.tours.map(t=>({key:'tour',value:t.slug,title:t.name,group:'Hành trình',image:target(t.image),summary:t.summary})),
  ...content.services.map(s=>({key:'service',value:s.slug,title:s.title,group:'Dịch vụ',image:target(s.image),summary:s.summary})),
  ...['Luxury Travel','Private Tour','Tour trọn gói','Tour hành hương','Cruise','MICE & Business'].map(c=>({key:'dong',value:c,title:c,group:'Dòng tour'}))
];
const options=['Hành trình','Dịch vụ','Dòng tour'].map(group=>'<optgroup label="'+group+'">'+interests.map((entry,index)=>entry.group===group?'<option value="'+index+'">'+escape(entry.title)+'</option>':'').join('')+'</optgroup>').join('');
const consultation='<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Yêu cầu tư vấn</span></nav><div class="gf-consult"><section class="gf-formpane"><h1>Tư vấn chuyến đi</h1><p class="gf-intro">Chọn hành trình hoặc dịch vụ, sau đó trao đổi trực tiếp với đội ngũ Defavico tại Pháp.</p><label class="gf-field"><span>Bạn quan tâm đến</span><select id="pages-interest"><option value="">Hành trình thiết kế riêng</option>'+options+'</select></label><p><a id="pages-email" class="dv-btn dv-darkbtn" href="mailto:'+escape(view.gfOffice.email)+'?subject='+encodeURIComponent('Tư vấn hành trình châu Âu')+'">Tư vấn qua email '+view.ico('arrow',16)+'</a></p><p>Điện thoại: <a class="dv-textlink" href="tel:'+escape(view.gfOffice.tel)+'">'+escape(view.gfOffice.phone)+'</a></p><p class="gf-intro">Nếu có quyền truy cập website Defavico, bạn cũng có thể <a id="pages-online" href="'+live.origin+'/tu-van">gửi yêu cầu qua biểu mẫu trực tuyến</a>.</p></section><aside class="gf-aside"><img id="pages-interest-photo" src="/assets/riviera.jpg" alt="" loading="lazy"><div><small id="pages-interest-group">Defavico Travel</small><h2 id="pages-interest-name">Hành trình châu Âu</h2><p id="pages-interest-summary">Đội ngũ tại Pháp sẽ trao đổi lịch trình, thời gian và dịch vụ theo nhu cầu của bạn.</p><a href="/tours">Khám phá các tour '+view.ico('arrow',16)+'</a></div></aside></div></div>';
await page('/tu-van','Yêu cầu tư vấn',consultation,{state:{interests,email:view.gfOffice.email,online:live.origin+'/tu-van',defaultImage:target('/assets/riviera.jpg')}});
await page('/404.html','Không tìm thấy trang',view.notFound(),{missing:true});

for (const route of ['admin']){
  const destination=new URL('/'+route,live).href;
  const label='Mở trang quản trị';
  const html='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>'+label+' | Defavico Travel</title><link rel="stylesheet" href="'+target('/base.css')+'"></head><body><main class="startup-shell"><h1>'+label+'</h1><a id="destination" href="'+escape(destination)+'">'+label+' trên website Defavico Travel</a></main><script>location.replace(document.getElementById("destination").href+location.search+location.hash);</script></body></html>';
  await write(route+'/index.html',html);
}
await write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+docs.map(url=>'<url><loc>'+escape(url)+'</loc></url>').join('')+'</urlset>\n');
console.log('Built '+docs.length+' public pages plus the authenticated admin entry and a 404 page in pages-output/.');
