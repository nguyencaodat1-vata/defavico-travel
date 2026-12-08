// Keep the in-progress brief in this tab while the published catalogue refreshes.
let draft = {};
let customDestination = false;
const fields = ['destination','departure','returnDate','travelers','note','phone'];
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
  const office = view.gfOffice;
  const tripFields = [
    field('interest','Hành trình hoặc dịch vụ','<select id="pages-interest" name="interest"><option value="">Chuyến đi thiết kế riêng</option>'+options+'</select>',true),
    input('destination','Điểm đến mong muốn','maxlength="150" placeholder="Ví dụ: Nice, Monaco"',true),
    input('departure','Ngày đi dự kiến','type="date"'),
    input('returnDate','Ngày về dự kiến','type="date"'),
    input('travelers','Số khách <em>(bắt buộc)</em>','type="number" inputmode="numeric" min="1" step="1" required placeholder="Số người tham gia"'),
    input('phone','Điện thoại nếu muốn được gọi lại','type="tel" autocomplete="tel" maxlength="30"'),
    field('note','Nhu cầu khác','<textarea id="inquiry-note" name="note" rows="3" maxlength="1000" aria-describedby="inquiry-error-note" placeholder="Ví dụ: Có người lớn tuổi, muốn đi chậm và ở gần trung tâm"></textarea>',true)
  ].join('');
  const body = `<div class="gf-wrap"><nav class="gf-crumb" aria-label="Đường dẫn"><a href="/">Trang chủ</a> / <span>Yêu cầu tư vấn</span></nav>
<div class="gf-consult"><section class="gf-formpane"><h1>Tư vấn chuyến đi</h1><p class="gf-intro">Chia sẻ dự định của bạn với đội ngũ Defavico tại Pháp. Bạn có thể để trống ngày đi nếu lịch trình còn linh hoạt.</p>
<form id="inquiry-form" class="gf-form" method="dialog" novalidate><div class="gf-fields">${tripFields}</div>
<div class="gf-submit-row"><small>Bạn sẽ kiểm tra và gửi thư trong ứng dụng email của mình.</small><button id="pages-email" class="gf-button" type="submit">Mở bản nháp email ${ico('arrow',16)}</button></div>
<div class="gf-map-actions"><button type="button" id="inquiry-copy" class="gf-map-toggle">Sao chép nội dung</button></div>
<p id="inquiry-status" role="status" aria-live="polite"></p>
<label id="inquiry-manual" class="gf-field" hidden><span>Nội dung để sao chép</span><textarea readonly rows="6"></textarea></label></form>
<p>Gửi đến <a href="mailto:${esc(office.email)}">${esc(office.email)}</a> · <a href="tel:${esc(office.tel)}">${esc(office.phone)}</a></p></section>
<aside class="gf-aside"><img id="pages-interest-photo" src="/assets/riviera.jpg" alt="" loading="lazy"><div><small id="pages-interest-group"></small><h2 id="pages-interest-name"></h2><p id="pages-interest-summary"></p><a href="/tours">Xem các tour ${ico('arrow',16)}</a></div></aside></div></div>`;
  return {body,title:'Yêu cầu tư vấn',state:{interests,email:office.email,defaultImage:localPath('/assets/riviera.jpg')}};
}

function validate(data,date) {
  const errors = {};
  if (!/^\d+$/.test(data.travelers) || !Number.isSafeInteger(Number(data.travelers)) || Number(data.travelers) < 1) errors.travelers='Nhập số khách là số nguyên từ 1 trở lên.';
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
  if(data.phone)lines.push('Số điện thoại liên hệ: '+data.phone);
  if(data.note)lines.push('Nhu cầu khác: '+data.note);
  return {subject:'Yêu cầu tư vấn – '+topic.replace(/[\r\n]/g,' '),body:lines.join('\r\n')};
}

export function setupConsultation(state,{app,localPath}) {
  const form=app.querySelector('#inquiry-form');
  const selector=form.elements.interest;
  const status=form.querySelector('#inquiry-status');
  const manual=form.querySelector('#inquiry-manual');
  const url=new URL(location.href);
  for (const name of fields) if (draft[name]) form.elements[name].value=draft[name];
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
    const generic=url.searchParams.has('service')?'Tư vấn dịch vụ':'Chuyến đi thiết kế riêng';
    app.querySelector('#pages-interest-group').textContent=entry?.group || 'Defavico Travel';
    app.querySelector('#pages-interest-name').textContent=entry?.title || generic;
    app.querySelector('#pages-interest-summary').textContent=entry?.summary || 'Đội ngũ tại Pháp sẽ cùng bạn lựa chọn điểm đến, lịch trình và dịch vụ phù hợp.';
    app.querySelector('#pages-interest-photo').src=entry?.image ? localPath(entry.image) : state.defaultImage;
  }
  function capture() {
    draft=Object.fromEntries(fields.map(name=>[name,form.elements[name].value]));
    form.elements.departure.min=today();
    form.elements.returnDate.min=form.elements.departure.value || today();
  }
  function readBrief() {
    capture();
    const data=Object.fromEntries(fields.map(name=>[name,draft[name].trim()]));
    const errors=validate(data,today());
    for(const name of fields) {
      const control=form.elements[name];
      if (!errors[name] && control.validity.badInput) errors[name]='Kiểm tra lại giá trị đã nhập.';
      form.querySelector('#inquiry-error-'+name).textContent=errors[name] || '';
      if(errors[name]) control.setAttribute('aria-invalid','true');
      else control.removeAttribute('aria-invalid');
    }
    const first=fields.find(name=>errors[name]);
    if(first) {
      form.elements[first].focus();
      status.textContent='Vui lòng kiểm tra ô được đánh dấu.';
      return;
    }
    return messageFor(data,selected()?.title || (url.searchParams.has('service')?'dịch vụ du lịch':'chuyến đi thiết kế riêng'));
  }
  function clearFeedback(event) {
    if (event.target.name === 'destination') customDestination=true;
    capture();
    manual.hidden=true;
    manual.querySelector('textarea').value='';
    status.textContent='';
    const control=event.target;
    if(fields.includes(control.name)){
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
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const message=readBrief();
    if(!message) return;
    status.textContent='Hãy bấm Gửi trong ứng dụng email. Nếu ứng dụng chưa mở, bạn có thể dùng nút Sao chép nội dung.';
    location.href='mailto:'+state.email+'?subject='+encodeURIComponent(message.subject)+'&body='+encodeURIComponent(message.body);
  });
  form.querySelector('#inquiry-copy').addEventListener('click',async()=>{
    const message=readBrief();
    if(!message) return;
    const text=message.subject+'\n\n'+message.body;
    try {
      await navigator.clipboard.writeText(text);
      status.textContent='Đã sao chép. Bạn có thể dán vào email và gửi đến '+state.email+'.';
    } catch {
      const area=manual.querySelector('textarea');
      area.value=text;
      manual.hidden=false;
      area.focus();
      area.select();
      status.textContent='Nội dung thư đã được chọn. Hãy dùng lệnh Sao chép trên thiết bị của bạn.';
    }
  });
}
