import { bindNav, bindHero, bindGallery } from './navigation.js';

const state = JSON.parse(document.querySelector('#pages-state').textContent);
const app = document.querySelector('#app');
bindNav(app);
if (app.querySelector('.dv-hero')) bindHero(app);
if (app.querySelector('.dv-galleryhero')) bindGallery(app);

function normalize(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
}
function setupCatalogue() {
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
      for (const [key, value] of Object.entries({...filters, dong: category, q: search.value.trim()})) {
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
if (state.tours) setupCatalogue();

if (state.topics) {
  const topic = new URLSearchParams(location.search).get('chu-de') || '';
  const cards = [...app.querySelectorAll('.dv-bloggrid > article')];
  cards.forEach((card, index) => {card.hidden = Boolean(topic && state.topics[index] !== topic);});
  app.querySelectorAll('.dv-catchips a').forEach(link => {
    if ((new URL(link.href).searchParams.get('chu-de') || '') === topic) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  app.querySelector('#pages-no-posts').hidden = cards.some(card => !card.hidden);
}
if (state.services) {
  const selected = new URLSearchParams(location.search).get('service');
  if (state.services.includes(selected)) {
    app.querySelectorAll('.gf-service').forEach((details, index) => {details.open = state.services[index] === selected;});
  }
}
const mapToggle = app.querySelector('.gf-map-toggle');
if (mapToggle) {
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
if (state.partners) app.querySelector('.dv-aboutservice')?.scrollIntoView();

if (state.interests) {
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
