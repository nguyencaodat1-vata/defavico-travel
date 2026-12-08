// Keep the in-progress brief in this tab while the published catalogue refreshes.
let draft = {};
let customDestination = false;
const fields = ['destination','departure','returnDate','travelers','note','fullName','email','phone'];
const endpoint = 'https://defavico-admin.nguyencaodat1.chatgpt.site/api/public/consultations';
let delivery = {phase:'idle'};
let currentForm;
const groups = [['tour','Hành trình'],['service','Dịch vụ'],['dong','Dòng tour']];

function today() {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
function prettyDate(date) {
  return date ? date.split('-').reverse().join('/') : '';
}
function field(name,label,control,wide=false) {
  return '<label class="gf-field'+(wide?' gf-wide':'')+'"><span>'+label+'</span>'+control+'<small id="inquiry-error-'+name+'" aria-live="polite"></small></label>';
}
function input(name,label,attrs,wide=false) {
  return field(name,label,'<input id="inquiry-'+name+'" name="'+name+'" aria-describedby="inquiry-error-'+name+'" '+attrs+'>',wide);
}

export function consultation(content,{view,esc,ico,localPath}) {
  const categories = new Set([...view.categories,...content.tours.map(t => t.category).filter(Boolean)]);
  const interests = [
    ...content.tours.map(t=>({key:'tour',value:t.slug,title:t.name,group:'Hành trình',image:t.image,summary:t.summary,destination:(t.destinations || []).join(', ')})),
    ...content.services.map(s=>({key:'service',value:s.slug,title:s.title,group:'Dịch vụ',image:s.image,summary:s.summary})),
    ...[...categories].map(c=>({key:'dong',value:c,title:c,group:'Dòng tour'}))
  ];
  const options = groups.map(([key,label]) => {
    const choices = interests.filter(entry => entry.key === key);
    if (!choices.length) return '';
    return '<optgroup label="'+label+'">'+choices.map(entry=>'<option value="'+esc(key+':'+entry.value)+'">'+esc(entry.title)+'</option>').join('')+'</optgroup>';
  }).join('');
  const office = view.designSection(content,'contact');
  const page = view.designSection(content,'consultation');
  const image = page.image ? localPath(page.image) : '';
  const tripFields = [
    field('interest','Hành trình hoặc dịch vụ','<select id="pages-interest" name="interest"><option value="">Chuyến đi thiết kế riêng</option>'+options+'</select>',true),
    input('destination','Điểm đến mong muốn','maxlength="200" placeholder="Ví dụ: Nice, Monaco"',true),
    input('departure','Ngày đi dự kiến','type="date"'),
    input('returnDate','Ngày về dự kiến','type="date"'),
    input('travelers','Số khách <em>(bắt buộc)</em>','type="number" inputmode="numeric" min="1" max="10000" step="1" required placeholder="Số người tham gia"'),
    field('note','Nhu cầu khác','<textarea id="inquiry-note" name="note" rows="3" maxlength="2000" aria-describedby="inquiry-error-note" placeholder="Ví dụ: Có người lớn tuổi, muốn đi chậm và ở gần trung tâm"></textarea>',true)
  ].join('');
  const contactFields = [
    input('fullName','Họ và tên <em>(bắt buộc)</em>','autocomplete="name" minlength="2" maxlength="100" required',true),
    input('email','Email','type="email" autocomplete="email" maxlength="254"'),
    input('phone','Số điện thoại','type="tel" autocomplete="tel" maxlength="30"')
  ].join('');
  const body = `<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Yêu cầu tư vấn</span></nav>
<div class="gf-consult"><section class="gf-formpane"><h1>${view.designHeading(page.title)}</h1>${page.description?'<p class="gf-intro">'+esc(page.description)+'</p>':''}
<form id="inquiry-form" class="gf-form" method="dialog" novalidate>
<fieldset id="inquiry-details" class="di-fields"><legend>Chuyến đi của bạn</legend><div class="gf-fields">${tripFields}</div>
<h2 class="di-contact-heading">Thông tin liên hệ</h2><p class="di-help">Điền email hoặc số điện thoại để chuyên viên phản hồi.</p><div class="gf-fields">${contactFields}</div>
<div class="di-consent"><label><input id="inquiry-consent" name="consent" type="checkbox" aria-describedby="inquiry-error-consent"> <span>Tôi đồng ý để Defavico lưu thông tin trong yêu cầu này và liên hệ tư vấn chuyến đi.</span></label><small id="inquiry-error-consent" aria-live="polite"></small></div></fieldset>
<div class="di-actions"><button id="inquiry-send" class="gf-button" type="submit">Gửi yêu cầu tư vấn</button><p id="inquiry-status" role="status" aria-live="polite"></p></div>
<details class="di-alternative"><summary>Liên hệ qua email</summary><p>Tự gửi thư tới <a href="${esc(view.designLink('mailto:'+office.email))}">${esc(office.email)}</a> bằng ứng dụng email của bạn.</p>
<div class="gf-map-actions"><button id="pages-email" class="gf-map-toggle" type="button">Mở bản nháp email</button><button type="button" id="inquiry-copy" class="gf-map-toggle">Sao chép nội dung</button></div>
<p id="inquiry-email-status" role="status" aria-live="polite"></p><label id="inquiry-manual" class="gf-field" hidden><span>Nội dung để sao chép</span><textarea readonly rows="6"></textarea></label></details></form>
<section id="inquiry-receipt" class="gf-confirm" tabindex="-1" hidden><h2>Đã nhận yêu cầu tư vấn</h2><p>Mã yêu cầu của bạn <strong id="inquiry-reference"></strong></p><p>Chuyên viên Defavico sẽ phản hồi qua thông tin liên hệ bạn đã cung cấp. Hãy giữ mã để tiện trao đổi.</p><button id="inquiry-new" type="button" class="gf-map-toggle">Tạo yêu cầu khác</button></section>
<p class="di-phone">Điện thoại <a href="${esc(view.designLink('tel:'+office.tel))}">${esc(office.phone)}</a></p></section>
<aside class="gf-aside"><img id="pages-interest-photo" ${image?'src="'+esc(image)+'"':'class="di-image-hidden"'} alt="${esc(page.imageAlt)}" loading="lazy"><div><small id="pages-interest-group"></small><h2 id="pages-interest-name"></h2><p id="pages-interest-summary"></p><a href="${esc(view.designLink(page.ctaUrl))}">${esc(page.ctaLabel)} ${ico('arrow',16)}</a></div></aside></div></div>`;
  return {body,title:page.title.replace(/\s+/g,' '),desc:page.description,image:page.image,state:{
    interests,email:office.email,defaultImage:image,defaultImageAlt:page.imageAlt,
    asideEyebrow:page.asideEyebrow,asideTitle:page.asideTitle,asideDescription:page.asideDescription
  }};
}

function validate(data,date,send) {
  const errors = {};
  if (!/^\d+$/.test(data.travelers) || Number(data.travelers)<1 || Number(data.travelers)>10000) errors.travelers='Nhập số khách từ 1 đến 10.000 người.';
  if (send && data.fullName.length<2) errors.fullName='Nhập họ và tên của bạn.';
  if (send && !data.email && !data.phone) errors.email='Điền ít nhất email hoặc số điện thoại.';
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email='Kiểm tra địa chỉ email.';
  if (data.phone && (!/^\+?[\d.()\s-]+$/.test(data.phone) || !/^\d{7,15}$/.test(data.phone.replace(/\D/g,'')))) errors.phone='Nhập số điện thoại có từ 7 đến 15 chữ số.';
  if (send && !data.consent) errors.consent='Cần đồng ý để Defavico tiếp nhận và liên hệ về yêu cầu này.';
  if (data.departure && data.departure < date) errors.departure='Chọn ngày đi từ hôm nay trở đi.';
  if (data.returnDate && data.returnDate < (data.departure || date)) errors.returnDate=data.departure ? 'Ngày về phải từ ngày đi trở đi.' : 'Chọn ngày về từ hôm nay trở đi.';
  return errors;
}

function messageFor(data,topic) {
  const day=prettyDate(data.departure), back=prettyDate(data.returnDate);
  const lines=['Chào Defavico Travel,','','Tôi muốn được tư vấn về '+topic+'.'];
  if(data.destination)lines.push('Điểm đến mong muốn: '+data.destination);
  if(day)lines.push('Ngày đi dự kiến: '+day);
  if(back)lines.push('Ngày về dự kiến: '+back);
  lines.push('Số khách: '+data.travelers);
  if(data.fullName)lines.push('Họ và tên: '+data.fullName);
  if(data.email)lines.push('Email liên hệ: '+data.email);
  if(data.phone)lines.push('Số điện thoại liên hệ: '+data.phone);
  if(data.note)lines.push('Nhu cầu khác: '+data.note);
  return {subject:'Yêu cầu tư vấn – '+topic.replace(/[\r\n]/g,' '),body:lines.join('\r\n')};
}

export function setupConsultation(state,{app,localPath}) {
  const form=app.querySelector('#inquiry-form');
  const selector=form.elements.interest;
  const status=form.querySelector('#inquiry-status');
  const emailStatus=form.querySelector('#inquiry-email-status');
  const manual=form.querySelector('#inquiry-manual');
  const url=new URL(location.href);
  for (const name of fields) if (draft[name]) form.elements[name].value=draft[name];
  form.elements.consent.checked=Boolean(draft.consent);
  function existingInterest() {
    return state.interests.find(entry => url.searchParams.get(entry.key)===entry.value);
  }
  const requested=existingInterest();
  selector.value=requested ? requested.key+':'+requested.value : '';
  function selected() {
    return state.interests.find(entry=>selector.value===entry.key+':'+entry.value);
  }
  function showInterest(write) {
    const entry=selected();
    if(write) {
      for(const [key] of groups)url.searchParams.delete(key);
      if(entry)url.searchParams.set(entry.key,entry.value);
      history.replaceState(history.state,'',url.href);
    }
    if (!customDestination) form.elements.destination.value=entry?.destination || '';
    const generic=url.searchParams.has('service')?'Tư vấn dịch vụ':state.asideTitle;
    app.querySelector('#pages-interest-group').textContent=entry?.group || state.asideEyebrow;
    app.querySelector('#pages-interest-name').textContent=entry?.title || generic;
    app.querySelector('#pages-interest-summary').textContent=entry?.summary || state.asideDescription;
    const photo=app.querySelector('#pages-interest-photo');
    const src=entry?.image ? localPath(entry.image) : state.defaultImage;
    photo.classList.toggle('di-image-hidden',!src);
    if(src)photo.src=src;
    else photo.removeAttribute('src');
    photo.alt=entry?.image ? entry.title : state.defaultImageAlt;
  }
  function capture() {
    draft=Object.fromEntries(fields.map(name=>[name,form.elements[name].value]));
    draft.consent=form.elements.consent.checked;
    form.elements.departure.min=today();
    form.elements.returnDate.min=form.elements.departure.value || today();
  }
  function readBrief(send) {
    capture();
    const data=Object.fromEntries(fields.map(name=>[name,draft[name].trim()]));
    data.consent=draft.consent;
    const errors=validate(data,today(),send);
    const controls=[...fields,'consent'];
    for(const name of controls) {
      const control=form.elements[name];
      if (!errors[name] && control.validity.badInput) errors[name]='Kiểm tra lại giá trị đã nhập.';
      form.querySelector('#inquiry-error-'+name).textContent=errors[name] || '';
      if(errors[name]) control.setAttribute('aria-invalid','true');
      else control.removeAttribute('aria-invalid');
    }
    const first=controls.find(name=>errors[name]);
    if(first) {
      form.elements[first].focus();
      (send?status:emailStatus).textContent='Vui lòng kiểm tra ô được đánh dấu.';
      return;
    }
    return data;
  }
  function clearFeedback(event) {
    if (event.target.name === 'destination') customDestination=true;
    capture();
    manual.hidden=true;
    manual.querySelector('textarea').value='';
    if (delivery.phase==='idle') {delivery.notice='';status.textContent='';}
    emailStatus.textContent='';
    const control=event.target;
    if(fields.includes(control.name) || control.name==='consent'){
      form.querySelector('#inquiry-error-'+control.name).textContent='';
      control.removeAttribute('aria-invalid');
    }
  }
  showInterest(false);
  if (!requested && groups.some(([key]) => url.searchParams.get(key))) {
    status.textContent='Lựa chọn trong liên kết đã thay đổi. Bạn có thể chọn lại hành trình hoặc dịch vụ.';
  }
  capture();
  selector.addEventListener('change',()=>showInterest(true));
  form.addEventListener('input',clearFeedback);
  form.addEventListener('change',clearFeedback);
  const submitButton=form.querySelector('#inquiry-send');
  const receipt=app.querySelector('#inquiry-receipt');
  function reflect(focus=false) {
    const phase=delivery.phase;
    form.hidden=phase==='confirmed';
    receipt.hidden=phase!=='confirmed';
    form.querySelector('#inquiry-details').disabled=phase==='sending'||phase==='uncertain';
    submitButton.disabled=phase==='sending';
    form.setAttribute('aria-busy',String(phase==='sending'));
    submitButton.textContent=phase==='sending'?'Đang gửi…':phase==='uncertain'?'Thử lại yêu cầu này':'Gửi yêu cầu tư vấn';
    if (phase==='confirmed') {
      app.querySelector('#inquiry-reference').textContent=delivery.reference;
      form.reset();
      manual.querySelector('textarea').value='';
      if(focus)receipt.focus();
    }
    if (delivery.notice) status.textContent=delivery.notice;
  }
  currentForm=reflect;
  reflect();
  app.querySelector('#inquiry-new').addEventListener('click',()=>{
    delivery={phase:'idle'};draft={};customDestination=false;
    form.reset();status.textContent='';emailStatus.textContent='';
    manual.hidden=true;form.querySelector('.di-alternative').open=false;
    selector.value=requested?requested.key+':'+requested.value:'';
    showInterest(true);reflect();selector.focus();
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (delivery.phase==='sending'||delivery.phase==='confirmed')return;
    let payload=delivery.payload;
    if(!payload){
      const data=readBrief(true);
      if(!data)return;
      const entry=selected();
      payload={requestKey:crypto.randomUUID(),fullName:data.fullName,email:data.email,phone:data.phone,partySize:Number(data.travelers),destination:data.destination,departureDate:data.departure,returnDate:data.returnDate,notes:data.note,consent:true};
      if(entry?.key==='tour')payload.tourSlug=entry.value;
      if(entry?.key==='service')payload.serviceSlug=entry.value;
      if(entry?.key==='dong')payload.category=entry.value;
    }
    delivery={phase:'sending',payload,notice:'Đang chuyển yêu cầu tới Defavico…'};
    currentForm();
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',body:JSON.stringify(payload),signal:controller.signal});
      const result=await response.json().catch(()=>null);
      if([200,201].includes(response.status) && typeof result?.reference==='string' && /^TV-[A-Z0-9-]{3,60}$/i.test(result.reference)){
        delivery={phase:'confirmed',reference:result.reference};draft={};customDestination=false;
      }else if(response.status>=400 && response.status<500 && response.status!==408){
        const fallback=response.status===429?'Bạn gửi yêu cầu khá nhanh. Vui lòng đợi ít phút rồi thử lại.':'Chưa thể tiếp nhận yêu cầu. Hãy kiểm tra thông tin và thử lại.';
        delivery={phase:'idle',notice:typeof result?.message==='string'?result.message:fallback};
      }else{
        throw new Error('unconfirmed');
      }
    }catch{
      delivery={phase:'uncertain',payload,notice:'Chưa nhận được mã xác nhận. Bấm “Thử lại yêu cầu này” để kiểm tra hoặc gửi lại cùng mã, tránh tạo yêu cầu trùng.'};
    }finally{
      clearTimeout(timeout);
      currentForm(true);
    }
  });
  function emailBrief() {
    const data=readBrief(false);
    return data && messageFor(data,selected()?.title || (url.searchParams.has('service')?'dịch vụ du lịch':'chuyến đi thiết kế riêng'));
  }
  form.querySelector('#pages-email').addEventListener('click',()=>{
    const message=emailBrief();
    if(!message)return;
    emailStatus.textContent='Hãy bấm Gửi trong ứng dụng email. Nếu ứng dụng chưa mở, bạn có thể dùng nút Sao chép nội dung.';
    location.href='mailto:'+state.email+'?subject='+encodeURIComponent(message.subject)+'&body='+encodeURIComponent(message.body);
  });
  form.querySelector('#inquiry-copy').addEventListener('click',async()=>{
    const message=emailBrief();
    if(!message) return;
    const text=message.subject+'\n\n'+message.body;
    try {
      await navigator.clipboard.writeText(text);
      emailStatus.textContent='Đã sao chép. Bạn có thể dán vào email và gửi đến '+state.email+'.';
    } catch {
      const area=manual.querySelector('textarea');
      area.value=text;
      manual.hidden=false;
      area.focus();
      area.select();
      emailStatus.textContent='Nội dung thư đã được chọn. Hãy dùng lệnh Sao chép trên thiết bị của bạn.';
    }
  });
}
