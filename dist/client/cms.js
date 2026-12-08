const CMS = {
  tours: { title: 'Tour & lịch trình', item: 'tour', create: 'Thêm tour', empty: 'Chưa có tour nào.', image: 'Ảnh bìa tour' },
  services: { title: 'Dịch vụ hỗ trợ', item: 'dịch vụ', create: 'Thêm dịch vụ', empty: 'Chưa có dịch vụ nào.', image: 'Ảnh đại diện' },
  partners: { title: 'Đối tác', item: 'đối tác', create: 'Thêm đối tác', empty: 'Chưa có đối tác nào.', image: 'Logo đối tác' },
  posts: { title: 'Cẩm nang', item: 'bài viết', create: 'Viết bài mới', empty: 'Chưa có bài viết nào.', image: 'Ảnh đại diện' },
  users: { title: 'Tài khoản nhân viên', item: 'tài khoản', create: 'Thêm tài khoản', empty: 'Chưa có tài khoản nào.' }
};
const categories = ['Luxury Travel', 'Private Tour', 'Tour trọn gói', 'Tour hành hương', 'Cruise', 'MICE & Business'];
const roles = { Admin: 'Quản trị viên', TourManager: 'Quản lý Tour', CSKH: 'Nhân viên CSKH' };
const attrMap = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => attrMap[c]);
const asText = value => Array.isArray(value) ? value.join('\n') : String(value ?? '');
const base = r => '/admin/' + r;
const viewPath = (r,id) => base(r) + '/' + encodeURIComponent(id);
const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const imageIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/></svg>';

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

// Serialize only the formatting supported by both CMS and public pages.
export function renderRichText(value) {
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

function fromEditor(node) {
  const walk = el => {
    if (el.nodeType === 3) return el.textContent.replace(/\u00a0/g,' ');
    if (el.nodeType !== 1) return '';
    const children = [...el.childNodes].map(walk).join('');
    switch (el.tagName) {
      case 'BR': return '\n';
      case 'B': case 'STRONG': return '**'+children+'**';
      case 'I': case 'EM': return '*'+children+'*';
      case 'H1': case 'H2': case 'H3': return '\n\n## '+children.trim()+'\n\n';
      case 'LI': return '- '+children.trim()+'\n';
      case 'P': case 'DIV': case 'UL': case 'OL': return '\n\n'+children+'\n\n';
      case 'A': {
        const url = linkTarget(el.getAttribute('href'));
        return url && children.trim() ? '['+children.trim()+']('+url+')' : children;
      }
      case 'IMG': {
        const url = linkTarget(el.getAttribute('src'),true);
        return url ? '\n\n!['+(el.alt || 'Ảnh minh họa').replace(/[\[\]]/g,'')+']('+url+')\n\n' : '';
      }
      default: return children;
    }
  };
  return [...node.childNodes].map(walk).join('').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}

// Downscale large uploads while preserving the original aspect ratio and transparency.
async function optimizedImage(file) {
  let objectUrl, bitmap;
  try {
    let decoded;
    if (typeof createImageBitmap === 'function') {
      try { bitmap=await createImageBitmap(file); decoded=bitmap; } catch { /* Use the browser image decoder as fallback. */ }
    }
    if (!decoded) {
      objectUrl=URL.createObjectURL(file);
      decoded=await new Promise((resolve,reject)=>{
        const img=new Image();
        img.onload=()=>resolve(img);
        img.onerror=()=>reject(Error('Không đọc được ảnh. Vui lòng chọn tệp ảnh hợp lệ.'));
        img.src=objectUrl;
      });
    }
    const width=decoded.naturalWidth || decoded.width, height=decoded.naturalHeight || decoded.height;
    if(!width || !height) throw Error('Không đọc được kích thước ảnh.');
    const scale=Math.min(1,1920/Math.max(width,height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(width*scale));
    canvas.height=Math.max(1,Math.round(height*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)return file;
    ctx.drawImage(decoded,0,0,canvas.width,canvas.height);
    const out=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.86));
    return out && out.type==='image/webp' && out.size<=8*1024*1024 ? out : file;
  } finally { if (objectUrl) URL.revokeObjectURL(objectUrl); if (bitmap) bitmap.close(); }

}

async function api(url, options = {}) {
  const response = await fetch(url,{credentials:'same-origin',...options});
  let data = {}; try { data = await response.json(); } catch {}
  if (!response.ok) {
    const message = response.status === 403 ? 'Tài khoản chưa có quyền thực hiện thao tác này.' :
      response.status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' :
      response.status === 413 ? 'Tệp quá lớn. Hãy chọn ảnh nhỏ hơn.' :
      (typeof data.error === 'string' ? data.error : data.message) || 'Không lưu được thay đổi. Vui lòng thử lại.';
    throw Error(message);
  }
  return data;
}

function blank(r) {
  const common = {title:'',slug:'',summary:'',image:'',published:false};
  if (r==='tours') return {...common,name:'',category:categories[0],destinations:[],durationDays:1,days:[],priceMode:'onRequest',referencePrice:null,currency:'EUR',gallery:[]};
  if (r==='users') return {name:'',email:'',role:'CSKH',active:true};
  return {...common,body:'',topic:r==='partners'?'Lưu trú':'',rates:[]};
}
function slugify(text) {
  return String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function field(name,label,value='',type='text',opt={}) {
  const id = 'cm-f-'+name;
  const a = 'id="'+esc(id)+'" name="'+esc(name)+'" '+(opt.required?'required ':'')+(opt.attrs || '');
  let widget = '';
  if (type==='select') {
    const data = opt.options || [];
    widget = '<select '+a+'>'+data.map(v=>{
      const [key,shown] = Array.isArray(v) ? v : [v,v];
      return '<option value="'+esc(key)+'" '+(String(key)===String(value)?'selected':'')+'>'+esc(shown)+'</option>';
    }).join('')+'</select>';
  } else if (type==='area') widget='<textarea '+a+' rows="'+(opt.rows || 3)+'">'+esc(value)+'</textarea>';
  else widget='<input type="'+type+'" '+a+' value="'+esc(value)+'">';
  return '<div class="cm-field"><label for="'+id+'">'+esc(label)+(opt.required?' <span class="cm-star">*</span>':'')+'</label>'+widget+(opt.hint?'<small>'+esc(opt.hint)+'</small>':'')+'</div>';
}
const btn = (label,action,cl='') => '<button type="button" data-cm="'+action+'" class="cm-btn '+cl+'">'+label+'</button>';
const tag = (label,published=false) => '<span class="cm-tag '+(published?'is-live':'')+'">'+esc(label)+'</span>';
const emptyPic = '<span class="cm-img-empty">'+imageIcon+'</span>';
function thumb(url,alt='') { const u=linkTarget(url,true);return u?'<img class="cm-thumb" src="'+esc(u)+'" alt="'+esc(alt)+'" loading="lazy">':emptyPic; }

function dialog(title,body,choices) {
  return new Promise(resolve=>{
    const el=document.createElement('dialog');
    el.className='cm-dialog'; el.innerHTML='<h2>'+esc(title)+'</h2><p>'+esc(body)+'</p><div class="cm-dialog-actions"></div>';
    const close = v=>{ el.close(); el.remove(); resolve(v); };
    for (const [k,label,cls] of choices) {
      const b=document.createElement('button'); b.type='button'; b.className='cm-btn '+cls; b.textContent=label;
      b.addEventListener('click',()=>close(k)); el.lastElementChild.append(b);
    }
    el.addEventListener('cancel',e=>{e.preventDefault();close('cancel');});
    document.body.append(el); el.showModal();
  });
}
function ensureStyles() {
  if (!document.querySelector('link[href$="/cms.css"]')) {
    const el=document.createElement('link'); el.rel='stylesheet'; el.href='/cms.css'; document.head.append(el);
  }
}

export async function renderCMS(root,path,session) {
  ensureStyles();
  const [resource,idPart] = String(path).split('?')[0].split('/').filter(Boolean).slice(1);
  const meta=CMS[resource];
  if (!meta) {root.textContent='Không tìm thấy chức năng.';return;}
  if (!(session?.role==='Admin' || (session?.role==='TourManager' && resource!=='users'))) {
    root.innerHTML='<div class="cm-area"><div class="cm-empty"><h2>Quyền truy cập</h2><p>Tài khoản này chưa được cấp quyền vào chức năng đã chọn.</p></div></div>';return;
  }
  let id; try {id=idPart && decodeURIComponent(idPart);} catch {id=idPart;}
  root.innerHTML='<div class="cm-area"><p class="cm-loading" role="status">Đang tải '+esc(meta.title.toLowerCase())+'…</p></div>';
  try {
    if (id==='new') { editor(root,resource,blank(resource),false); return; }
    const {items=[]} = await api('/api/admin/'+resource);
    if (!id) { listing(root,resource,items); return; }
    const found=items.find(v=>String(v.id)===id);
    if (!found) throw Error('Không tìm thấy bản ghi. Bản ghi có thể đã được xóa.');
    if (resource==='users' && found.owner) {
      root.innerHTML='<div class="cm-area"><a class="cm-back" href="/admin/users">← Tài khoản nhân viên</a><div class="cm-card"><h2>Chủ sở hữu website</h2><p>'+esc(found.email)+'</p>'+tag('Quản trị viên',true)+'<p class="cm-sub">Quyền sở hữu được quản lý qua tài khoản của website.</p></div></div>';return;
    }
    editor(root,resource,{...blank(resource),...found},true);
  } catch(error) {
    root.innerHTML='<div class="cm-area"><div class="cm-empty"><h2>'+esc(meta.title)+'</h2><p role="alert">'+esc(error.message)+'</p><a class="cm-btn" href="'+base(resource)+'">Về danh sách</a></div></div>';
  }
}

function listing(root,r,items) {
  const config=CMS[r], isUser=r==='users';
  const subtitle={tours:'Lịch trình, điểm đến và giá của sáu dòng tour.',services:'Nội dung dịch vụ và bảng giá thuê xe.',partners:'Hồ sơ và logo đối tác lưu trú, vận chuyển.',posts:'Biên tập bài viết, chủ đề và nội dung tìm kiếm.',users:'Gán vai trò cho nhân viên sử dụng trang quản trị.'}[r];
  const extra=isUser?'Vai trò':r==='tours'?'Dòng tour':r==='posts'?'Chủ đề':r==='partners'?'Nhóm đối tác':'Loại dịch vụ';
  root.innerHTML='<section class="cm-area"><div class="cm-title"><div><h1>'+esc(config.title)+'</h1><p>'+subtitle+'</p></div><a class="cm-btn cm-primary" href="'+viewPath(r,'new')+'"><b>＋</b> '+esc(config.create)+'</a></div><div class="cm-panel"><div class="cm-filters"><label class="cm-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Tìm kiếm" placeholder="Tìm theo '+(isUser?'email':'tên hoặc nội dung')+'"></label><select aria-label="'+(isUser?'Lọc vai trò':'Lọc trạng thái')+'"><option value="">'+(isUser?'Mọi vai trò':'Mọi trạng thái')+'</option>'+(isUser?Object.entries(roles).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join(''):'<option value="live">Đã đăng</option><option value="draft">Bản nháp</option>')+'</select><span class="cm-count" aria-live="polite"></span></div><div class="cm-table-wrap"><table class="cm-table"><thead><tr><th>'+(isUser?'Nhân viên':r==='tours'?'Hành trình':r==='posts'?'Bài viết':config.title)+'</th><th>'+extra+'</th><th>'+(r==='tours'?'Thời lượng':'Trạng thái')+'</th>'+(r==='tours'?'<th>Trạng thái</th>':'')+'<th><span class="cm-sr">Thao tác</span></th></tr></thead><tbody></tbody></table></div><div class="cm-empty cm-none"></div></div></section>';
  const search=root.querySelector('input'), filter=root.querySelector('select'), tbody=root.querySelector('tbody'), none=root.querySelector('.cm-none');
  const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
  const draw=()=>{
    const q=fold(search.value.trim()), f=filter.value;
    const shown=items.filter(x=>(!q || fold([x.name,x.title,x.summary,x.email,x.topic,x.category].join(' ')).includes(q)) && (!f || (isUser? x.role===f : Boolean(x.published)===(f==='live'))));
    root.querySelector('.cm-count').textContent=shown.length+' '+(isUser?'tài khoản':config.item);
    tbody.innerHTML=shown.map(x=>{
      const href=viewPath(r,x.id), name=x.name || x.title || x.email || 'Chưa đặt tên';
      const pic=isUser?'<span class="cm-letter">'+esc((x.email||'?')[0].toUpperCase())+'</span>':thumb(x.image);
      const secondary=r==='tours'?(x.destinations || []).join(' · '):isUser?x.email:(x.slug || '');
      const extraVal=r==='tours'?x.category:isUser?(roles[x.role]||x.role):x.topic || '—';
      return '<tr><td><a class="cm-row-title" href="'+href+'">'+pic+'<span><strong>'+esc(name)+'</strong>'+(secondary?'<small>'+esc(secondary)+'</small>':'')+'</span></a></td><td>'+esc(extraVal)+'</td><td>'+(r==='tours'?esc(x.durationDays)+' ngày':isUser?tag(x.active===false?'Tạm khóa':'Hoạt động',x.active!==false):tag(x.published?'Đã đăng':'Bản nháp',x.published))+'</td>'+(r==='tours'?'<td>'+tag(x.published?'Đã đăng':'Bản nháp',x.published)+'</td>':'')+'<td><a class="cm-open" href="'+href+'" aria-label="Chỉnh sửa '+esc(name)+'">'+(x.owner?'Xem':'Sửa')+' '+arrow+'</a></td></tr>';
    }).join('');
    none.hidden=!!shown.length;
    if (!shown.length) {
      none.innerHTML=q||f?'<h3>Không tìm thấy kết quả</h3><p>Thử đổi từ khóa hoặc bộ lọc.</p>':'<h3>'+config.empty+'</h3><a class="cm-text" href="'+viewPath(r,'new')+'">'+esc(config.create)+'</a>';
    }
  };
  search.oninput=draw; filter.onchange=draw; draw();
}

function editor(root,r,model,existing) {
  const config=CMS[r], isTour=r==='tours', isPost=r==='posts', isUser=r==='users';
  const tabs = isTour ? [['general','Thông tin chung'],['days','Lịch trình'],['price','Bảng giá'],['gallery','Thư viện ảnh']] :
    isPost ? [['general','Nội dung'],['seo','SEO & ảnh']] :
    r==='services' ? [['general','Thông tin dịch vụ'],['rates','Bảng giá xe']] : [['general','Thông tin chung']];
  let active='general',dirty=false,busy=false,message='',tone='',lastSelection=null;
  const gallery=()=>model.gallery || (model.gallery=[]);
  const days=()=>model.days || (model.days=[]);
  const rates=()=>model.rates || (model.rates=[]);
  const isPrice=()=>model.priceMode==='reference';
  const changed=()=>{ dirty=true; };
  const protect=e=>{ if(dirty && root.isConnected){e.preventDefault();e.returnValue='';} };
  if(root.cmGuard) window.removeEventListener('beforeunload',root.cmGuard);
  root.cmGuard=protect; window.addEventListener('beforeunload',protect);
  const resourceUrl='/api/admin/'+r;
  const pageTitle=()=>existing?(model.name || model.title || model.email || config.item):config.create;
  function announce(msg,level='') {
    message=msg;tone=level;
    const out=root.querySelector('.cm-notice');
    if(out){out.textContent=message;out.className='cm-notice '+tone;out.hidden=!msg;}
  }
  function toggleBusy(value) {
    busy=value;
    root.querySelectorAll('button[data-cm],.cm-drop input[type=file]').forEach(b=>{b.disabled=value;});
    root.setAttribute('aria-busy',String(value));
  }
  function uploadArea(kind, multi=false) {
    return '<label class="cm-drop" data-drop="'+kind+'">'+imageIcon+'<span><b>'+(multi?'Thêm nhiều hình ảnh':'Chọn hình ảnh')+'</b><small>Kéo thả hoặc chọn tệp JPG, PNG, WebP</small></span><input type="file" aria-label="Tải hình ảnh" accept="image/jpeg,image/png,image/webp" '+(multi?'multiple':'')+' data-upload="'+kind+'"></label>';
  }
  function coverField() {
    return '<section class="cm-card"><h2>'+esc(config.image)+'</h2>'+(linkTarget(model.image,true)?'<div class="cm-cover '+(r==='partners'?'cm-logo':'')+'"><img src="'+esc(linkTarget(model.image,true))+'" alt="Ảnh hiện tại"></div><div class="cm-cover-action">'+btn('Gỡ ảnh','clear-cover','cm-small')+'</div>':'')+uploadArea('cover')+'</section>';
  }
  function rich(markdown) {
    return '<div class="cm-rich"><div class="cm-toolbar" aria-label="Định dạng văn bản">'+
      [['bold','<b>B</b>','In đậm'],['italic','<i>I</i>','In nghiêng'],['h2','H2','Tiêu đề mục'],['list','• Danh sách','Danh sách'],['link','Liên kết','Chèn liên kết'],['img','Ảnh','Chèn ảnh từ máy']].map(([key,label,title])=>'<button type="button" data-cm="fmt-'+key+'" title="'+title+'" aria-label="'+title+'">'+label+'</button>').join('')+'</div><div class="cm-editor" contenteditable="true" role="textbox" aria-label="Nội dung chính" aria-multiline="true" data-placeholder="Bắt đầu viết nội dung…">'+renderRichText(markdown)+'</div><input class="cm-sr" type="file" tabindex="-1" accept="image/png,image/jpeg,image/webp" data-upload="inline"></div>';
  }
  function general() {
    if(isUser) return '<section class="cm-card"><h2>Thông tin tài khoản</h2>'+field('name','Tên nhân viên',model.name)+field('email','Email đăng nhập',model.email,'email',{required:true,attrs:'autocomplete="off"'})+field('role','Vai trò',model.role,'select',{required:true,options:Object.entries(roles)})+field('active','Trạng thái',String(model.active!==false),'select',{options:[['true','Hoạt động'],['false','Tạm khóa']]})+'<div class="cm-help"><b>Quyền theo vai trò</b><p>Quản trị viên quản lý toàn bộ hệ thống. Quản lý Tour biên tập nội dung. Nhân viên CSKH theo dõi và xử lý yêu cầu tư vấn.</p></div></section>';
    const slugHint='Ví dụ: '+(isTour?'french-riviera':isPost?'dao-buoc-ven-song-seine':r==='partners'?'doi-tac-luu-tru':'ho-so-visa');
    const titleField=field(isTour?'name':'title', isTour?'Tên tour':isPost?'Tiêu đề bài viết':r==='partners'?'Tên đối tác':'Tên dịch vụ',model.name || model.title,'text',{required:true});
    const slugField=field('slug','Đường dẫn (slug)',model.slug,'text',{hint:slugHint,attrs:'autocomplete="off" spellcheck="false"'});
    let inner=titleField+slugField;
    if (isTour) {
      inner+='<div class="cm-two">'+field('category','Dòng tour',model.category,'select',{options:categories})+field('durationDays','Thời lượng (ngày)',model.durationDays,'number',{required:true,attrs:'min="1" step="1"'})+'</div>';
      inner+=field('destinations','Điểm đến',(model.destinations || []).join(', '),'text',{hint:'Phân cách các điểm đến bằng dấu phẩy.'});
    }
    if (r==='partners') inner+=field('topic','Nhóm đối tác',model.topic || 'Lưu trú','select',{options:['Lưu trú','Vận chuyển','Khác']});
    if (isPost || r==='services') inner+=field('topic',isPost?'Chủ đề':'Nhóm dịch vụ',model.topic,'text',{attrs:'placeholder="'+(isPost?'Ví dụ: Trải nghiệm':'Ví dụ: Di chuyển')+'"'});
    inner+=field('summary',isUser?'Mô tả':'Giới thiệu ngắn',model.summary,'area',{rows:3});
    if(isPost || r==='services') inner+='<div class="cm-field"><h3>Nội dung chính</h3>'+rich(model.body)+'</div>';
    return '<div class="cm-layout"><section class="cm-card"><h2>'+(isTour?'Thông tin hành trình':isPost?'Bài cẩm nang':r==='partners'?'Hồ sơ đối tác':'Nội dung dịch vụ')+'</h2>'+inner+'</section>'+(isPost?'<aside class="cm-card cm-aside"><h2>Xuất bản</h2>'+tag(model.published?'Đã đăng':'Bản nháp',model.published)+'<p>Kiểm tra nội dung, ảnh đại diện và mô tả tìm kiếm trước khi xuất bản.</p></aside>':coverField())+'</div>';
  }
  function dayTab() {
    return '<section class="cm-card"><div class="cm-card-top"><div><h2>Lịch trình từng ngày</h2><p>Thứ tự các mục chính là thứ tự hiển thị trên trang tour.</p></div>'+btn('＋ Thêm ngày','add-day')+'</div>'+
      (days().length?'<div class="cm-days">'+days().map((d,i)=>'<section class="cm-day"><div class="cm-day-head"><b>Ngày '+(i+1)+'</b><span>'+btn('↑','up-day:'+i,'cm-mini')+btn('↓','down-day:'+i,'cm-mini')+btn('Xóa','del-day:'+i,'cm-mini cm-danger')+'</span></div>'+field('dtitle-'+i,'Điểm đến / tiêu đề',d.title)+field('dactivities-'+i,'Hoạt động chính',asText(d.activities),'area',{rows:3})+
      (linkTarget(d.imageUrl,true)?'<div class="cm-day-photo">'+thumb(d.imageUrl,'Ảnh ngày '+(i+1))+btn('Gỡ ảnh','day-clear:'+i,'cm-small')+'</div>':'')+uploadArea('day:'+i)+'</section>').join('')+'</div>':'<div class="cm-empty"><h3>Chưa có ngày trong lịch trình</h3><p>Thêm ngày đầu tiên và nhập các hoạt động của hành trình.</p></div>')+'</section>';
  }
  function priceTab() {
    return '<div class="cm-layout"><section class="cm-card"><h2>Giá tour</h2>'+field('priceMode','Cách hiển thị giá',model.priceMode,'select',{options:[['onRequest','Báo giá theo yêu cầu'],['reference','Giá tham khảo công khai']]})+(isPrice()?'<div class="cm-two">'+field('referencePrice','Giá từ / khách',model.referencePrice ?? '','number',{required:true,attrs:'min="0.01" step="any"'})+field('currency','Tiền tệ',model.currency || 'EUR','select',{options:['EUR','VND','USD',...(['EUR','VND','USD'].includes(model.currency)||!model.currency?[]:[model.currency])]})+'</div>':'<p class="cm-sub">Khách gửi yêu cầu để được báo giá theo lịch khởi hành và số người.</p>')+'</section><aside class="cm-card cm-aside"><h2>Khách hàng sẽ thấy</h2><strong class="cm-display-price">'+esc(displayPrice())+'</strong></aside></div>';
  }
  function displayPrice() {
    if (!isPrice()) return 'Báo giá theo yêu cầu';
    if (!(Number(model.referencePrice)>0)) return 'Nhập giá tham khảo';
    try{return 'Từ '+new Intl.NumberFormat('vi-VN',{style:'currency',currency:model.currency || 'EUR'}).format(Number(model.referencePrice))+' / khách';}catch{return String(model.referencePrice)+' '+model.currency+' / khách';}
  }
  function galleryTab() {
    return '<section class="cm-card"><div class="cm-card-top"><div><h2>Thư viện ảnh tour</h2><p>Tải nhiều ảnh cùng lúc. Dùng mũi tên để đổi thứ tự trình chiếu.</p></div><span class="cm-tag">'+gallery().length+' ảnh</span></div>'+uploadArea('gallery',true)+'<div class="cm-gallery">'+gallery().map((src,i)=>'<div class="cm-photo"><img src="'+esc(linkTarget(src,true))+'" alt="Ảnh số '+(i+1)+'"><div><span>'+(i+1)+'</span>'+btn('←','up-photo:'+i,'cm-mini')+btn('→','down-photo:'+i,'cm-mini')+btn('Gỡ','del-photo:'+i,'cm-mini cm-danger')+'</div></div>').join('')+'</div></section>';
  }
  function seoTab() {
    return '<div class="cm-layout"><section class="cm-card"><h2>Hiển thị trên công cụ tìm kiếm</h2>'+field('seoTitle','Tiêu đề SEO',model.seoTitle || '','text',{hint:'Để trống để dùng tiêu đề bài viết.'})+field('seoDescription','Mô tả SEO',model.seoDescription || '','area',{hint:'Để trống để dùng phần giới thiệu ngắn.'})+'<div class="cm-google"><small>Defavico Travel · Cẩm nang</small><strong>'+esc(model.seoTitle || model.title || 'Tiêu đề bài viết')+'</strong><p>'+esc(model.seoDescription || model.summary || '')+'</p></div></section>'+coverField()+'</div>';
  }
  function ratesTab() {
    return '<section class="cm-card"><div class="cm-card-top"><div><h2>Bảng giá thuê xe</h2><p>Dùng cho dịch vụ có biểu giá. Mỗi dòng gồm loại xe, đơn vị tính và đơn giá.</p></div>'+btn('＋ Thêm dòng','add-rate')+'</div>'+rates().map((d,i)=>'<div class="cm-rate">'+field('vehicle-'+i,'Loại xe',d.vehicle)+field('unit-'+i,'Đơn vị',d.unit)+field('amount-'+i,'Đơn giá',d.price ?? '','number',{attrs:'min="0" step="any"'})+btn('Xóa','del-rate:'+i,'cm-mini cm-danger')+'</div>').join('')+(rates().length?field('currency','Tiền tệ',model.currency || 'EUR','select',{options:['EUR','VND','USD']}):'<div class="cm-empty"><p>Chưa có dòng giá.</p></div>')+'</section>';
  }
  function draw() {
    const title=pageTitle();
    root.innerHTML='<div class="cm-area"><a class="cm-back" href="'+base(r)+'">← '+esc(config.title)+'</a><div class="cm-title"><div><h1>'+esc(title)+'</h1><p>'+(isUser?'Phân quyền cho địa chỉ email đăng nhập trên hệ thống.':existing?'Chỉnh sửa nội dung và kiểm tra trước khi đăng.':'Nhập thông tin để tạo '+config.item+' mới.')+'</p></div><div class="cm-actions">'+(isUser?'':btn('Xem trước','preview')+btn('Lưu nháp','draft'))+btn(isUser?'Lưu tài khoản':model.published?'Lưu & cập nhật':'Xuất bản',isUser?'user-save':'publish','cm-primary')+'</div></div><div class="cm-notice '+tone+'" role="status" '+(message?'':'hidden')+'>'+esc(message)+'</div>'+
      (tabs.length>1?'<nav class="cm-tabs" aria-label="Các phần biên tập">'+tabs.map(([v,l])=>'<button type="button" class="'+(active===v?'current':'')+'" data-cm="tab:'+v+'" aria-current="'+(active===v?'page':'false')+'">'+l+'</button>').join('')+'</nav>':'')+
      '<form class="cm-form" novalidate>'+({general,days:dayTab,price:priceTab,gallery:galleryTab,seo:seoTab,rates:ratesTab}[active])()+'</form>'+
      (existing?'<div class="cm-footer">'+btn('Xóa '+config.item,'delete','cm-small cm-danger')+'</div>':'')+'</div>';
    bind();
  }
  function onField(el) {
    const k=el.name;
    if(!k)return;
    const [prefix,idx]=k.split('-'), i=Number(idx);
    if (prefix==='dtitle') days()[i].title=el.value;
    else if (prefix==='dactivities') days()[i].activities=el.value;
    else if (['vehicle','unit','amount'].includes(prefix)) rates()[i][prefix==='amount'?'price':prefix]=prefix==='amount'?(el.value===''?null:Number(el.value)):el.value;
    else if(k==='destinations') model.destinations=el.value.split(',').map(s=>s.trim()).filter(Boolean);
    else if(['referencePrice','durationDays'].includes(k)) model[k]=el.value===''?null:Number(el.value);
    else if(k==='priceMode') {model.priceMode=el.value;if(!model.currency)model.currency='EUR';}
    else if(k==='active') model.active=el.value==='true';
    else model[k]=el.value;
    if (k==='referencePrice' || k==='currency') {const val=root.querySelector('.cm-display-price');if(val)val.textContent=displayPrice();}
    changed();
  }

  function bind() {
    const area=root.querySelector('.cm-area');
    area.oninput=e=>{
      const el=e.target;
      if (el.closest('.cm-editor')) {model.body=fromEditor(el.closest('.cm-editor')); changed(); return;}
      if(el.matches('input:not([type=file]),textarea,select')) onField(el);
    };
    area.onchange=e=>{
      const el=e.target;
      if(el.matches('input[type=file]')){ if(el.files.length) doUpload(el.dataset.upload,[...el.files]); return; }
      if(el.matches('select')){onField(el);if(el.name==='priceMode')draw();}
    };
    area.onmousedown=e=>{if(e.target.closest('.cm-toolbar button'))e.preventDefault();};
    area.onclick=e=>{
      const button=e.target.closest('[data-cm]');
      if(button) action(button.dataset.cm);
    };
    area.ondragover=e=>{
      if(e.target.closest('.cm-drop')) {e.preventDefault(); e.dataTransfer.dropEffect='copy';}
    };
    area.ondrop=e=>{
      const zone=e.target.closest('.cm-drop');
      if(zone) {e.preventDefault(); doUpload(zone.dataset.drop,[...e.dataTransfer.files]);}
      if(e.target.closest('.cm-editor')) e.preventDefault();
    };
    area.onpaste=e=>{
      if(e.target.closest('.cm-editor')){
        e.preventDefault();
        document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));
      }
    };
    const richBox=area.querySelector('.cm-editor');
    function saveRange() {
      const sel=window.getSelection();
      if(sel?.rangeCount && richBox?.contains(sel.anchorNode))lastSelection=sel.getRangeAt(0).cloneRange();
    }
    if(richBox) {richBox.onmouseup=saveRange;richBox.onkeyup=saveRange;richBox.onblur=saveRange;}
    area.querySelector('.cm-form').onsubmit=e=>e.preventDefault();
  }

  function richFocus() {
    const box=root.querySelector('.cm-editor');
    if(!box)return null;
    box.focus();
    const sel=window.getSelection();
    if(lastSelection && box.contains(lastSelection.commonAncestorContainer)) {
      sel.removeAllRanges();sel.addRange(lastSelection);
    } else if(!sel.rangeCount || !box.contains(sel.anchorNode)) {
      const range=document.createRange();range.selectNodeContents(box);range.collapse(false);
      sel.removeAllRanges();sel.addRange(range);
    }
    return box;
  }

  function inputDialog(title,label,initial='') {
    return new Promise(resolve=>{
      const d=document.createElement('dialog');d.className='cm-dialog';
      d.innerHTML='<form method="dialog"><h2>'+esc(title)+'</h2>'+field('prompt',label,initial,'text',{required:true})+'<div class="cm-dialog-actions">'+btn('Hủy','unused')+'<button class="cm-btn cm-primary" value="ok">Chèn</button></div></form>';
      d.querySelector('[data-cm]').onclick=()=>d.close('cancel');
      d.onclose=()=>{const v=d.returnValue==='ok'?d.querySelector('input').value.trim():'';d.remove();resolve(v);};
      document.body.append(d);d.showModal();
    });
  }

  async function format(key) {
    let box=richFocus(); if(!box)return;
    let selection=window.getSelection();
    if(selection?.rangeCount)lastSelection=selection.getRangeAt(0).cloneRange();
    if(key==='img'){root.querySelector('input[data-upload="inline"]').click();return;}
    if(key==='link'){
      const url=await inputDialog('Chèn liên kết','Địa chỉ liên kết');
      if(!url)return;
      const target=linkTarget(url);
      if(!target){announce('Vui lòng nhập đường dẫn https:// hoặc đường dẫn bắt đầu bằng /.','error');return;}
      box=richFocus();
      if(window.getSelection()?.isCollapsed){
        const a=document.createElement('a');a.href=target;a.textContent=target;
        document.execCommand('insertHTML',false,a.outerHTML);
      }else document.execCommand('createLink',false,target);
    } else if(key==='h2') document.execCommand('formatBlock',false,'h2');
    else document.execCommand(key==='list'?'insertUnorderedList':key,false,null);
    model.body=fromEditor(box); changed();
  }

  async function doUpload(where,files) {
    if(busy || !files.length)return;
    const selected=where==='gallery'?files:files.slice(0,1);
    if(selected.some(f=>!['image/png','image/jpeg','image/webp'].includes(f.type) || f.size>8*1024*1024)) {
      announce('Hãy chọn JPG, PNG hoặc WebP, tối đa 8 MB mỗi ảnh.','error');return;
    }
    toggleBusy(true); announce('Đang tải '+selected.length+' ảnh…');
    let uploaded=0;
    try {
      for(const file of selected){
        const blob=await optimizedImage(file);
        const {url}=await api('/api/admin/media',{method:'POST',headers:{'Content-Type':blob.type},body:blob});
        const safe=linkTarget(url,true);if(!safe)throw Error('Máy chủ không trả về địa chỉ ảnh hợp lệ.');
        if(where==='gallery')gallery().push(safe);
        else if(where==='cover')model.image=safe;
        else if(where.startsWith('day:'))days()[Number(where.split(':')[1])].imageUrl=safe;
        else if(where==='inline'){
          const box=richFocus();if(!box)throw Error('Không tìm thấy trình soạn thảo.');
          const img=document.createElement('img');img.src=safe;img.alt=file.name.replace(/\.[^.]+$/,'') || 'Ảnh minh họa';
          document.execCommand('insertHTML',false,img.outerHTML);model.body=fromEditor(box);
        }
        uploaded++;changed();
      }
      announce('Đã tải '+uploaded+' ảnh. Lưu nội dung để áp dụng.','success');
    }catch(err){announce((uploaded?'Đã thêm '+uploaded+' ảnh. ':'')+err.message,'error');}
    finally{toggleBusy(false);lastSelection=null;draw();}
  }
  function move(list,i,offset) {
    const j=i+offset;
    if(j<0 || j>=list.length || i<0 || i>=list.length)return;
    [list[i],list[j]]=[list[j],list[i]];changed();draw();
  }
  function validate(publish) {
    if(isUser){
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(model.email || ''))return ['general','email','Nhập email đăng nhập hợp lệ.'];
      if(!roles[model.role])return ['general','role','Chọn một vai trò nội bộ.'];
      return null;
    }
    const titleKey=isTour?'name':'title';
    if(!(model[titleKey] || '').trim())return ['general',titleKey,'Nhập '+(isTour?'tên tour':isPost?'tiêu đề bài viết':'tên '+config.item)+'.'];
    if(!model.slug)model.slug=slugify(model[titleKey]);
    if(!model.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(model.slug))return ['general','slug','Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang.'];
    if(isTour && (!Number.isInteger(Number(model.durationDays)) || Number(model.durationDays)<1))return ['general','durationDays','Nhập số ngày lớn hơn 0.'];
    if(isTour && publish && !model.destinations?.length)return ['general','destinations','Bổ sung ít nhất một điểm đến trước khi xuất bản.'];
    if(isTour && publish && days().some(d=>!d.title?.trim() || !asText(d.activities).trim()))return ['days',null,'Bổ sung tiêu đề và hoạt động cho các ngày đã tạo.'];
    if(isTour && isPrice() && (!Number.isFinite(Number(model.referencePrice)) || !(Number(model.referencePrice)>0)))return ['price','referencePrice','Nhập giá tham khảo lớn hơn 0.'];
    if(r==='services' && rates().some(z=>!z.vehicle?.trim()||!z.unit?.trim()||z.price===null||z.price===''||!Number.isFinite(Number(z.price))||Number(z.price)<0))return ['rates',null,'Mỗi dòng giá cần loại xe, đơn vị và đơn giá hợp lệ.'];
    return null;
  }
  function payload(publish) {
    if (isUser)return {...model,email:model.email.trim().toLowerCase(),name:(model.name || model.email).trim(),active:model.active!==false};
    const value={...model,slug:model.slug.trim(),published:publish,status:publish?'published':'draft'};
    if(isTour) {
      value.name=value.name.trim();value.durationDays=Number(value.durationDays);value.referencePrice=isPrice()?Number(value.referencePrice):null;
      value.days=days().map((d,i)=>({...d,dayNo:i+1}));value.currency=isPrice()?(model.currency || 'EUR'):null;delete value.title;
    } else value.title=value.title.trim();
    return value;
  }
  async function save(publish) {
    if(busy)return;
    const problem=validate(publish);
    if(problem){active=problem[0];announce(problem[2],'error');draw();if(problem[1])root.querySelector('[name="'+problem[1]+'"]')?.focus();return;}
    if(existing && model.published && !publish && !isUser){
      const decision=await dialog('Chuyển về bản nháp?','Sau khi lưu, nội dung sẽ được gỡ khỏi trang khách hàng.',[['cancel','Giữ nguyên',''],['ok','Lưu nháp','cm-primary']]);
      if(decision!=='ok')return;
    }
    toggleBusy(true);announce('Đang lưu thay đổi…');
    try {
      const data=payload(publish);
      const response=await api(existing?resourceUrl+'/'+encodeURIComponent(model.id):resourceUrl,{
        method:existing?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
      });
      const item=response.item || (response.id?response:null);
      if(!item?.id)throw Error('Hệ thống chưa xác nhận mã bản ghi. Kiểm tra danh sách trước khi thử lại.');
      model={...data,...item};existing=true;dirty=false;lastSelection=null;
      history.replaceState(history.state,'',viewPath(r,item.id));
      announce(isUser?'Đã lưu tài khoản.':publish?'Nội dung đã được đăng trên website.':'Đã lưu bản nháp.','success');
    } catch(err){announce(err.message,'error');}
    finally{toggleBusy(false);draw();}
  }
  function preview() {
    const d=document.createElement('dialog');d.className='cm-dialog cm-preview';
    let body='';
    if(isTour)body='<div class="cm-preview-meta">'+esc(model.category)+' · '+esc(model.durationDays || 0)+' ngày</div><p>'+esc((model.destinations||[]).join(' → '))+'</p><p class="cm-display-price">'+esc(displayPrice())+'</p>'+days().map((x,i)=>'<section><h3>Ngày '+(i+1)+' · '+esc(x.title)+'</h3><p>'+esc(asText(x.activities)).replace(/\n/g,'<br>')+'</p>'+(linkTarget(x.imageUrl,true)?'<img src="'+esc(linkTarget(x.imageUrl,true))+'" alt="">':'')+'</section>').join('')+(gallery().length?'<div class="cm-gallery">'+gallery().map(u=>thumb(u)).join('')+'</div>':'');
    else {body=renderRichText(model.body);
      if(r==='services' && rates().length)body+='<h3>Bảng giá thuê xe</h3><table class="cm-table"><thead><tr><th>Loại xe</th><th>Đơn vị</th><th>Đơn giá</th></tr></thead><tbody>'+rates().map(v=>'<tr><td>'+esc(v.vehicle)+'</td><td>'+esc(v.unit)+'</td><td>'+esc(v.price ?? '')+' '+esc(model.currency || 'EUR')+'</td></tr>').join('')+'</tbody></table>';
    }
    d.innerHTML='<div class="cm-preview-bar"><b>Xem trước nội dung</b>'+btn('Đóng','close')+'</div><article>'+(model.image&&linkTarget(model.image,true)?'<img class="cm-preview-hero" src="'+esc(linkTarget(model.image,true))+'" alt="">':'')+'<h2>'+esc(model.name || model.title || 'Chưa đặt tên')+'</h2><p>'+esc(model.summary)+'</p>'+body+'</article>';
    d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();
  }
  async function action(actionName) {
    if(busy)return;
    const [key,value]=actionName.split(':'), i=Number(value);
    if(key==='tab'){active=value;lastSelection=null;draw();return;}
    if(key.startsWith('fmt-')){await format(key.slice(4));return;}
    if(key==='draft' || key==='publish' || key==='user-save'){await save(key==='publish');return;}
    if(key==='preview'){preview();return;}
    if(key==='delete'){
      const answer=await dialog('Xóa '+config.item+'?','Bạn đang xóa “'+pageTitle()+'”. Hãy xác nhận để tiếp tục.',[['cancel','Giữ lại',''],['yes','Xóa '+config.item,'cm-destructive']]);
      if(answer!=='yes')return;
      toggleBusy(true);
      try{await api(resourceUrl+'/'+encodeURIComponent(model.id),{method:'DELETE'});dirty=false;location.assign(base(r));}
      catch(e){toggleBusy(false);announce(e.message,'error');}return;
    }
    if(key==='add-day')days().push({title:'',activities:'',imageUrl:''});
    else if(key==='clear-cover')model.image='';
    else if(key==='day-clear')days()[i].imageUrl='';
    else if(key==='del-day')days().splice(i,1);
    else if(key==='add-rate')rates().push({vehicle:'',unit:'ngày',price:null});
    else if(key==='del-rate')rates().splice(i,1);
    else if(key==='del-photo')gallery().splice(i,1);
    else if(key.endsWith('-day') || key.endsWith('-photo')) {
      move(key.endsWith('-day')?days():gallery(),i,key.startsWith('up')?-1:1);return;
    }else return;
    changed();draw();
    if(key==='add-day')root.querySelector('[name="dtitle-'+(days().length-1)+'"]')?.focus();
    if(key==='add-rate')root.querySelector('[name="vehicle-'+(rates().length-1)+'"]')?.focus();
  }
  draw();
}
