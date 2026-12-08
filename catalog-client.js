import * as view from './catalog-views.js';

const base = new URL('.', import.meta.url).pathname;
const catalogURL = 'https://defavico-admin.nguyencaodat1.chatgpt.site/api/public/catalog';
const onlineSite = 'https://defavico-travel.nguyencaodat1.chatgpt.site';
const app = document.querySelector('#app');
const description = 'Khám phá tour châu Âu, lịch trình từng ngày và dịch vụ du lịch của Defavico Travel.';
const groups = {tours: 'tours', 'dich-vu': 'services', 'cam-nang': 'posts'};
const {esc, ico} = view;

function localPath(path) {
  if (!path.startsWith('/') || path.startsWith('//') || (base !== '/' && path.startsWith(base))) return path;
  const url = new URL(path, location.origin);
  const [, section, slug] = url.pathname.replace(/\/$/, '').split('/');
  if (Object.hasOwn(groups, section)) {
    const id = slug || (section === 'dich-vu' && url.searchParams.get('service'));
    if (id) {
      url.pathname = '/'+section+'/';
      url.searchParams.set('id', slug ? decodeURIComponent(slug) : id);
      if (section === 'dich-vu') url.searchParams.delete('service');
    }
  }
  if (!url.pathname.endsWith('/') && !/\.[^/]+$/.test(url.pathname)) url.pathname += '/';
  return base + url.pathname.slice(1) + url.search + url.hash;
}
function localize(markup) {
  return markup.replace(/\b(href|src|data-ph)="(\/(?!\/)[^"]*)"/g, (_, attr, path) => {
    try { return attr+'="'+esc(localPath(path.replace(/&amp;/g, '&'))) +'"'; }
    catch { return attr+'="#"'; }
  });
}
function pageAddress() {
  const url = new URL(location.href);
  const relative = url.pathname.startsWith(base) ? url.pathname.slice(base.length) : '';
  const [section, encodedSlug, ...extra] = relative.replace(/\/+$/, '').split('/');
  let slug;
  try { slug = encodedSlug ? decodeURIComponent(encodedSlug) : url.searchParams.get('id'); }
  catch { return {section: null, url}; }
  return {section:extra.length ? null : section, slug, url, pretty:Boolean(encodedSlug)};
}
const emptyTours = '<div class="dv-empty" hidden id="pages-empty"><h3>Chưa tìm thấy hành trình phù hợp</h3><p>Bạn có thể thay đổi bộ lọc hoặc gửi nhu cầu để Defavico thiết kế tour riêng.</p><div class="dv-emptyactions"><a class="dv-btn dv-darkbtn" href="/tu-van">Yêu cầu thiết kế tour '+ico('arrow',15)+'</a><button class="dv-reset" type="button">Xóa bộ lọc</button></div></div>';

function consultation(content) {
  const interests = [
    ...content.tours.map(t=>({key:'tour',value:t.slug,title:t.name,group:'Hành trình',image:localPath(t.image || '/assets/riviera.jpg'),summary:t.summary})),
    ...content.services.map(s=>({key:'service',value:s.slug,title:s.title,group:'Dịch vụ',image:localPath(s.image || '/assets/riviera.jpg'),summary:s.summary})),
    ...view.categories.map(c=>({key:'dong',value:c,title:c,group:'Dòng tour'}))
  ];
  const options = ['Hành trình','Dịch vụ','Dòng tour'].map(group => '<optgroup label="'+group+'">'+interests.map((entry,index) =>
    entry.group===group ? '<option value="'+index+'">'+esc(entry.title)+'</option>' : '').join('')+'</optgroup>').join('');
  const body = `<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Yêu cầu tư vấn</span></nav>
<div class="gf-consult"><section class="gf-formpane"><h1>Tư vấn chuyến đi</h1><p class="gf-intro">Chọn hành trình hoặc dịch vụ, sau đó trao đổi trực tiếp với đội ngũ Defavico tại Pháp.</p>
<label class="gf-field"><span>Bạn quan tâm đến</span><select id="pages-interest"><option value="">Hành trình thiết kế riêng</option>${options}</select></label>
<p><a id="pages-email" class="dv-btn dv-darkbtn" href="mailto:${view.gfOffice.email}">Tư vấn qua email ${ico('arrow',16)}</a></p>
<p>Điện thoại: <a class="dv-textlink" href="tel:${view.gfOffice.tel}">${view.gfOffice.phone}</a></p>
<p class="gf-intro">Nếu có quyền truy cập website Defavico, bạn cũng có thể <a id="pages-online" href="${onlineSite}/tu-van">gửi yêu cầu qua biểu mẫu trực tuyến</a>.</p></section>
<aside class="gf-aside"><img id="pages-interest-photo" src="/assets/riviera.jpg" alt="" loading="lazy"><div><small id="pages-interest-group"></small><h2 id="pages-interest-name"></h2><p id="pages-interest-summary"></p><a href="/tours">Khám phá các tour ${ico('arrow',16)}</a></div></aside></div></div>`;
  return {body, title:'Yêu cầu tư vấn', state:{interests,email:view.gfOffice.email,online:onlineSite+'/tu-van',defaultImage:localPath('/assets/riviera.jpg')}};
}

function selectPage(content, route) {
  const {section, slug, url} = route;
  const missing = {body:view.notFound(), title:'Không tìm thấy trang', missing:true};
  if (slug && !Object.hasOwn(groups, section)) return missing;
  if (!section && section !== '') return missing;
  if (section === '') return {body:view.homeView(content), title:'Châu Âu, theo cách của bạn'};
  if (section === 'tours') {
    if (slug) {
      const tour = content.tours.find(record => record.slug === slug);
      return tour ? {body:view.detailView(tour,content), title:tour.name, desc:tour.summary, image:tour.image} : missing;
    }
    const html = view.catalogueView(content,url).replace('id="dv-results"></div>', 'id="dv-results">'+content.tours.map(t=>view.tourCard(t)).join('')+'</div>'+emptyTours);
    return {body:html,title:'Tour châu Âu',state:{tours:content.tours}};
  }
  if (section === 'dich-vu') {
    const wanted = slug || url.searchParams.get('service');
    const service = content.services.find(record => record.slug === wanted);
    if (wanted && !service) return missing;
    const serviceURL = new URL(url);
    if (service) serviceURL.searchParams.set('service',service.slug);
    return {body:view.servicesView(content,serviceURL),title:service?.title || 'Dịch vụ hỗ trợ',desc:service?.summary,image:service?.image,state:{serviceIDs:content.services.map(record=>record.id)}};
  }
  if (section === 'cam-nang') {
    if (!slug) return {body:view.journalView(content,url), title:'Cẩm nang du lịch châu Âu'};
    const post = content.posts.find(record => record.slug === slug);
    return post ? {body:view.articleView(post,content),title:post.seoTitle || post.title,desc:post.seoDescription || post.summary,image:post.image} : missing;
  }
  if (section === 'gioi-thieu' || section === 'doi-tac') return {body:view.aboutView(content),title:section === 'doi-tac' ? 'Đối tác của Defavico' : 'Giới thiệu Defavico Travel'};
  if (section === 'lien-he') return {body:view.contact,title:'Liên hệ',state:{address:view.gfOffice.address}};
  if (section === 'tu-van') return consultation(content);
  return missing;
}

function normalize(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
}
function setupCatalogue(state) {
  const search = app.querySelector('#dv-query');
  const controls = [...app.querySelectorAll('[data-filter]')];
  const chips = [...app.querySelectorAll('[data-category]')];
  const articles = [...app.querySelectorAll('#dv-results > article')];
  const empty = app.querySelector('#pages-empty');
  const url = new URL(location.href);
  let category = url.searchParams.get('dong') || '';

  search.value = url.searchParams.get('q') || '';
  for (const control of controls) {
    const value = url.searchParams.get(control.dataset.filter);
    if (value && [...control.options].some(option => option.value === value)) control.value = value;
  }
  function refresh(write) {
    const filters = Object.fromEntries(controls.map(control => [control.dataset.filter, control.value]));
    const query = normalize(search.value.trim());
    let count = 0;
    for (const [index, card] of articles.entries()) {
      const tour = state.tours[index];
      const price = Number(tour.referencePrice);
      const reference = tour.priceMode === 'reference' && tour.referencePrice != null;
      const durations = {short: tour.durationDays <= 7, medium: tour.durationDays >= 8 && tour.durationDays <= 11, long: tour.durationDays >= 12};
      const prices = {ask: tour.priceMode === 'onRequest', ref: reference, under75: reference && tour.currency === 'VND' && price < 75000000, from75: reference && tour.currency === 'VND' && price >= 75000000};
      const matches = (!category || category === tour.category)
        && (!filters.country || tour.destinations.includes(filters.country))
        && (!filters.duration || durations[filters.duration])
        && (!filters.price || prices[filters.price])
        && (!query || normalize([tour.name, ...tour.destinations].join(' ')).includes(query));
      card.hidden = !matches;
      if (matches) count++;
    }
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.category === category));
    app.querySelector('#dv-count').textContent = count + ' hành trình';
    empty.hidden = count > 0;
    const formLink = new URL(empty.querySelector('a').href);
    if (category) formLink.searchParams.set('dong', category);
    else formLink.searchParams.delete('dong');
    empty.querySelector('a').href = formLink.href;
    if (write) {
      for (const [key, value] of Object.entries({...filters, dong: category, q: search.value})) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history.replaceState(history.state, '', url.href);
    }
  }
  function reset() {
    category = '';
    search.value = '';
    controls.forEach(control => {control.value = '';});
    refresh(true);
  }
  search.addEventListener('input', () => refresh(true));
  controls.forEach(control => control.addEventListener('change', () => refresh(true)));
  chips.forEach(chip => chip.addEventListener('click', () => {category = chip.dataset.category;refresh(true);}));
  app.querySelectorAll('.dv-reset').forEach(button => button.addEventListener('click', reset));
  const toggle = app.querySelector('.dv-mobilefilter');
  toggle.onclick = () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    app.querySelector('.dv-filterbar').classList.toggle('show-filters', open);
  };
  refresh(false);
}

function setupMap(state) {
  const mapToggle = app.querySelector('.gf-map-toggle');
  if (!mapToggle) return;
  mapToggle.onclick = () => {
    const map = app.querySelector('#gf-map');
    map.hidden = !map.hidden;
    mapToggle.setAttribute('aria-expanded', String(!map.hidden));
    mapToggle.textContent = map.hidden ? 'Xem bản đồ tại đây' : 'Thu gọn bản đồ';
    if (!map.hidden && !map.firstChild) {
      const frame = document.createElement('iframe');
      frame.title = 'Bản đồ văn phòng Defavico tại Rungis';
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.src = 'https://maps.google.com/maps?output=embed&q=' + encodeURIComponent(state.address);
      map.appendChild(frame);
    }
  };
}

function setupConsultation(state) {
  const selector = app.querySelector('#pages-interest');
  const url = new URL(location.href);
  const keys = ['tour', 'service', 'dong'];
  const entries = state.interests;
  const selected = entries.findIndex(entry => url.searchParams.get(entry.key) === entry.value);
  selector.value = selected < 0 ? '' : String(selected);
  function setInterest(write) {
    const entry = selector.value === '' ? null : entries[Number(selector.value)];
    if (write) {
      for (const key of keys) url.searchParams.delete(key);
      if (entry) url.searchParams.set(entry.key, entry.value);
      history.replaceState(history.state, '', url.href);
    }
    const topic = entry?.title || (url.searchParams.has('service') ? 'Dịch vụ du lịch' : 'Hành trình châu Âu');
    const subject = 'Yêu cầu tư vấn – '+topic;
    const body = 'Chào Defavico Travel,\n\nTôi muốn được tư vấn về '+topic+'.\nNgày đi dự kiến: \nSố khách: \nNhu cầu của tôi: ';
    app.querySelector('#pages-email').href = 'mailto:'+state.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    const online = new URL(state.online);
    if (entry) online.searchParams.set(entry.key, entry.value);
    else if (url.searchParams.has('service')) online.searchParams.set('service', '');
    app.querySelector('#pages-online').href = online.href;
    app.querySelector('#pages-interest-group').textContent = entry?.group || 'Defavico Travel';
    app.querySelector('#pages-interest-name').textContent = topic;
    app.querySelector('#pages-interest-summary').textContent = entry?.summary || 'Đội ngũ tại Pháp sẽ trao đổi lịch trình, thời gian và dịch vụ theo nhu cầu của bạn.';
    app.querySelector('#pages-interest-photo').src = entry?.image || state.defaultImage;
  }
  setInterest(false);
  selector.addEventListener('change',()=>setInterest(true));
}

function setMeta(attribute, name, value) {
  let el = document.head.querySelector('meta['+attribute+'="'+name+'"]');
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute,name);
    document.head.append(el);
  }
  el.content = value;
}
function updateHead(page, route) {
  document.title = page.title+' | Defavico Travel';
  setMeta('name','description',page.desc || description);
  setMeta('property','og:title',document.title);
  setMeta('property','og:description',page.desc || description);
  setMeta('property','og:image',new URL(localPath(page.image || '/assets/hero-paris.jpg'), location.origin).href);
  setMeta('name','robots',page.missing ? 'noindex' : 'index,follow');
  let link = document.head.querySelector('link[rel="canonical"]');
  if (page.missing) { link?.remove(); return; }
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.append(link); }
  const canonical = new URL(base+(route.section ? route.section+'/' : ''), location.origin);
  const selected = route.slug || (route.section==='dich-vu' && route.url.searchParams.get('service'));
  if (selected) canonical.searchParams.set('id',selected);
  link.href = canonical.href;
}

let displayed;
function captureInteraction() {
  const active = document.activeElement;
  const filterOpen = app.querySelector('.dv-mobilefilter')?.getAttribute('aria-expanded') === 'true';
  const selectedPhoto = app.querySelector('[data-ph][aria-pressed="true"]')?.dataset.ph;
  const details = new Map();
  app.querySelectorAll('details').forEach((el,i) => {
    const key = el.classList.contains('gf-service') ? displayed.state.serviceIDs?.[i] : i;
    if (key != null) details.set(key, el.open);
  });
  return {activeId:active?.id, filter:active?.dataset.filter, query:active?.id==='dv-query' ? [active.value, active.selectionStart, active.selectionEnd] : null, filterOpen, selectedPhoto, details};
}
function restoreInteraction(info, state) {
  if (info.filterOpen) app.querySelector('.dv-mobilefilter')?.click();
  const photo = [...app.querySelectorAll('[data-ph]')].find(el => el.dataset.ph===info.selectedPhoto);
  photo?.click();
  app.querySelectorAll('details').forEach((el,i) => {
    const key = el.classList.contains('gf-service') ? state.serviceIDs?.[i] : i;
    if (info.details.has(key)) el.open = info.details.get(key);
  });
  const focus = info.filter ? [...app.querySelectorAll('[data-filter]')].find(el=>el.dataset.filter===info.filter) : document.getElementById(info.activeId || '');
  if (focus) {
    focus.focus({preventScroll:true});
    if (info.query && focus.id==='dv-query') {
      const [value, start, end] = info.query;
      focus.value = value;
      focus.setSelectionRange(start, end);
      focus.dispatchEvent(new Event('input'));
    }
  }
}
function display(content, page, route) {
  const state = page.state || {};
  const header = localize(view.nav('/'+(route.section || ''),content));
  const body = localize(page.body);
  const stateKey = JSON.stringify(state);
  const bodyChanged = !displayed || displayed.body!==body || displayed.stateKey!==stateKey;
  const headerChanged = !displayed || displayed.header!==header;
  const oldMain = app.querySelector('#dv-main');
  const previous = displayed;
  const interaction = previous && bodyChanged && !previous.error && !page.error ? captureInteraction() : null;
  if (headerChanged || !oldMain) {
    const oldBody = oldMain && !bodyChanged ? oldMain : null;
    app.innerHTML = '<div class="dv-site">'+header+'<main id="dv-main" tabindex="-1">'+body+'</main>'+localize(view.foot())+'</div>';
    if (oldBody) app.querySelector('#dv-main').replaceWith(oldBody);
    view.bindNav(app);
  } else if (bodyChanged) {
    oldMain.innerHTML = body;
  }
  if (bodyChanged) {
    if (state.tours) setupCatalogue(state);
    if (state.interests) setupConsultation(state);
    if (state.address) setupMap(state);
    view.bindHero(app);
    view.bindGallery(app);
    if (page.error) app.querySelector('#pages-retry').onclick = refresh;
    if (interaction) restoreInteraction(interaction,state);
  }
  displayed = {body, header, stateKey, state, error:page.error};
  updateHead(page,route);
  if (!previous || previous.error) {
    const anchor = route.section === 'doi-tac' ? '.dv-aboutservice' : route.url.hash === '#nguon-anh' ? '#nguon-anh' : null;
    if (anchor) requestAnimationFrame(()=>app.querySelector(anchor)?.scrollIntoView());
  }
}

let inFlight = false;
let currentData;
async function refresh() {
  if (inFlight || document.visibilityState === 'hidden') return;
  inFlight = true;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),12000);
  try {
    const response = await fetch(catalogURL, {headers:{Accept:'application/json'}, credentials:'omit', cache:'no-store', signal:controller.signal});
    if (!response.ok) throw new Error('Catalogue unavailable');
    const content = await response.json();
    if (!['tours','services','posts','partners'].every(key => Array.isArray(content[key]))) throw new Error('Invalid catalogue');
    const signature = JSON.stringify(content);
    if (signature !== currentData || displayed?.error) {
      const route = pageAddress();
      display(content,selectPage(content,route),route);
      currentData = signature;
    }
  } catch {
    currentData = undefined;
    const body = '<section class="dv-pad dv-interior dv-empty"><h1>Chưa tải được nội dung mới nhất</h1><p>Vui lòng kiểm tra kết nối hoặc liên hệ <a href="mailto:'+view.gfOffice.email+'">'+view.gfOffice.email+'</a>.</p><button id="pages-retry" class="dv-btn dv-darkbtn" type="button">Thử lại</button></section>';
    display({services:[]}, {body, title:'Chưa tải được nội dung',missing:true,error:true}, pageAddress());
  } finally {
    clearTimeout(timeout);
    inFlight = false;
  }
}

const initial = pageAddress();
if (initial.pretty && initial.slug && Object.hasOwn(groups, initial.section) && document.querySelector('meta[name="robots"][content="noindex"]')) {
  const canonical = new URL(base + initial.section+'/',location.origin);
  canonical.search = initial.url.search;
  canonical.searchParams.set('id',initial.slug);
  canonical.hash = initial.url.hash;
  location.replace(canonical.href);
} else {
  refresh();
  window.addEventListener('focus',refresh);
  window.addEventListener('pageshow',event=>{ if(event.persisted) refresh(); });
  window.addEventListener('online',refresh);
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh,20000);
}
