// Build a static shell. The catalogue is read from the public CMS at page load.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const client = join(root, 'dist/client');
const output = join(root, 'pages-output');
const website = 'https://nguyencaodat1-vata.github.io/defavico-travel/';
const base = new URL(website).pathname;
const read = path => readFile(path, 'utf8');
async function write(path, body) {
  const file = join(output, path);
  await mkdir(dirname(file), {recursive: true});
  await writeFile(file, body);
}

// Keep the Pages templates and supported rich text formatting identical to the CMS guest view.
const values = ['categories','catLabels','catText','gallerySlides','iconPaths','gfOffice','gfCategories'];
const functions = [
  'esc','imgUrl','picture','ico','routeTour','tranPrice','nav','foot','kicker','trail','tourCard',
  'postCard','designCTA','homeView','selectOpt','catalogueView','detailView','journalView',
  'articleView','aboutView','notFound','bindNav','bindHero','bindGallery','gfContent','gfArrow','servicesView'
];
async function importWithExports(source, names) {
  const text = source + '\nexport { ' + names.join(', ') + ' };';
  return import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'));
}
const guestSource = (await read(join(client,'guest.js'))).replace("'./cms.js'", JSON.stringify(pathToFileURL(join(client,'cms.js')).href));
const guest = await importWithExports(guestSource, [...values, ...functions, 'contactView']);
const cms = await importWithExports(await read(join(client,'cms.js')), ['asText','linkTarget','inline']);
const contact = guest.contactView({tours:[],services:[]}, new URL(website))
  .replace(/<form class="gf-form"[^>]*>[\s\S]*?<\/form>/, '<a class="dv-btn dv-darkbtn" href="https://defavico-travel.nguyencaodat1.chatgpt.site/lien-he">Mở biểu mẫu liên hệ '+guest.ico('arrow',16)+'</a><p class="gf-intro">Bạn có thể dùng email, điện thoại hoặc mở biểu mẫu bằng tài khoản Defavico.</p>');

await rm(output, {recursive:true,force:true});
await mkdir(output, {recursive:true});
await Promise.all([
  cp(join(client,'assets'), join(output,'assets'), {recursive:true}),
  cp(join(client,'base.css'), join(output,'base.css')),
  cp(join(client,'favicon.svg'), join(output,'favicon.svg')),
  cp(join(root,'scripts/pages-client.mjs'), join(output,'catalog-client.js')),
  write('admin/index.html', await read(join(root,'scripts/pages-admin.html'))),
  write('guest.css', (await read(join(client,'guest.css'))).replaceAll("url('/assets/", "url('./assets/")),
  write('.nojekyll','')
]);
const exported = ['esc','nav','foot','ico','homeView','catalogueView','detailView','journalView','articleView','aboutView','notFound','servicesView','tourCard','bindNav','bindHero','bindGallery','gfOffice','categories','contact'];
await write('catalog-views.js', [
  ...values.map(name => {
    const value = name === 'gallerySlides' ? guest[name].map(slide => ({...slide, src:base+slide.src.slice(1)})) : guest[name];
    return 'const '+name+' = '+JSON.stringify(value)+';';
  }),
  ...functions.map(name => guest[name].toString()),
  'const asText = '+cms.asText.toString()+';',
  ...['linkTarget','inline','renderRichText'].map(name => cms[name].toString()),
  'const contact = '+JSON.stringify(contact)+';',
  'export { '+exported.join(', ')+' };'
].join('\n'));

const titles = new Map([
  ['', 'Châu Âu, theo cách của bạn'], ['tours','Tour châu Âu'], ['dich-vu','Dịch vụ hỗ trợ'],
  ['cam-nang','Cẩm nang du lịch châu Âu'], ['gioi-thieu','Giới thiệu Defavico Travel'], ['doi-tac','Đối tác của Defavico'],
  ['lien-he','Liên hệ'], ['tu-van','Yêu cầu tư vấn']
]);
function shell(title, missing = false) {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#163c3f"><title>${title} | Defavico Travel</title>${missing?'<meta name="robots" content="noindex">':''}
<link rel="icon" href="${base}favicon.svg"><link rel="stylesheet" href="${base}base.css"><link rel="stylesheet" href="${base}guest.css"><link rel="preconnect" href="https://defavico-admin.nguyencaodat1.chatgpt.site"></head>
<body><div id="app"><div class="dv-site"><header class="dv-header"><div class="dv-navwrap"><a class="dv-brand" href="${base}"><img src="${base}assets/logo.png" alt="Defavico Travel"></a></div></header>
<main class="dv-pad dv-interior" aria-busy="true"><p role="status">Đang tải nội dung Defavico Travel…</p><noscript>Vui lòng bật JavaScript để xem danh mục đã xuất bản. Liên hệ <a href="mailto:${guest.gfOffice.email}">${guest.gfOffice.email}</a> để được tư vấn.</noscript></main></div></div><script type="module" src="${base}catalog-client.js"></script></body></html>`;
}
for (const [path, title] of titles) await write(join(path,'index.html'), shell(title));
// Keep previously shared addresses working. Newly published items link through existing section indexes.
const seed = JSON.parse(await read(join(root,'src/seed.json')));
for (const [group, section] of [['tours','tours'],['services','dich-vu'],['posts','cam-nang']]) {
  for (const {slug, published} of seed[group]) {
    if (published === true && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) await write(join(section,slug,'index.html'), shell(titles.get(section)));
  }
}
await write('404.html', shell('Defavico Travel', true));
await write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
  + [...titles.keys()].map(path => '<url><loc>'+website+(path?path+'/':'')+'</loc></url>').join('')+'</urlset>\n');
console.log('Built public catalogue pages and the authenticated admin entry in pages-output/.');
