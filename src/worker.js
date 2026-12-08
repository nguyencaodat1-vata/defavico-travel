import seed from './seed.json';

const groups = ['tours','services','posts','partners'];
const statuses = ['Mới tiếp nhận','Đang tư vấn','Đã chốt','Hủy'];
const localRoles = ['Admin','TourManager','CSKH'];
const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const clean = value => typeof value === 'string' ? value.trim() : '';
const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
const keyOf = item => String(item.id || item.slug);
const problem = (status,message,extra={}) => { throw Object.assign(new Error(message),{status,...extra}); };
const slugify = value => clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,160);
const bodyLimit = 120000;
const readBody = async (req,limit) => {
  if (+req.headers.get('Content-Length')>limit) problem(413,'Dữ liệu vượt quá dung lượng cho phép.');
  const reader=req.body?.getReader(); if(!reader) return new Uint8Array();
  const parts=[]; let length=0;
  while(true){const {value,done}=await reader.read(); if(done)break; length+=value.byteLength; if(length>limit){await reader.cancel();problem(413,'Dung lượng vượt quá giới hạn.');} parts.push(value);}
  const data=new Uint8Array(length); let p=0; for(const part of parts){data.set(part,p);p+=part.byteLength;} return data;
};
async function readJson(req) {
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) problem(415,'Yêu cầu dữ liệu JSON.');
  const bytes=await readBody(req,bodyLimit); let b; try{b=JSON.parse(new TextDecoder().decode(bytes));}catch{problem(400,'JSON không hợp lệ.');}
  if (!b || Array.isArray(b) || typeof b !== 'object') problem(400,'Yêu cầu đối tượng JSON.');
  return b;
}
const list = async statement => (await statement.all()).results || [];
const roleName = value => ({admin:'Admin',tourmanager:'TourManager','quản lý tour':'TourManager',cskh:'CSKH'})[clean(value).toLowerCase()] || null;
const statusName = value => ({'Mới':'Mới tiếp nhận','Huỷ':'Hủy'})[value] || value;
function publishing(record,defaultValue) {
  if (typeof record.published==='boolean') return record.published;
  if (typeof record.status==='string') return ['published','đã đăng','đã xuất bản','đang hiển thị','đang hiển thị công khai'].includes(record.status.toLowerCase());
  return defaultValue;
}

async function content(env,includeDrafts=false) {
  const all=Object.fromEntries(groups.map(group=>[group,new Map((seed[group]||[]).map(item=>[keyOf(item),{...item,id:keyOf(item),published:publishing(item,true)}]))]));
  const rows=await list(env.DB.prepare('SELECT resource,id,data,published,deleted FROM site_content ORDER BY updated_at,id'));
  for (const row of rows) {
    if(!all[row.resource]) continue;
    if(row.deleted) all[row.resource].delete(row.id);
    else all[row.resource].set(row.id,{...JSON.parse(row.data),id:row.id,published:!!row.published});
  }
  return Object.fromEntries(groups.map(group=>[group,[...all[group].values()].filter(item=>includeDrafts || item.published)]));
}
export const getContent = env => content(env);

async function session(req,env) {
  const id=clean(req.headers.get('oai-authenticated-user-id'));
  const email=clean(req.headers.get('oai-authenticated-user-email')).toLowerCase();
  const basic={id:null,email:null,role:null,authenticated:false};
  if (!id || !isEmail(email)) return basic;
  if (env.OWNER_EMAIL && email===clean(env.OWNER_EMAIL).toLowerCase()) return {id,email,role:'Admin',authenticated:true,owner:true};
  let account=await env.DB.prepare('SELECT id,role,active,subject FROM staff WHERE email=?').bind(email).first();
  if (account?.active && !account.subject) {
    await env.DB.prepare('UPDATE staff SET subject=? WHERE id=? AND subject IS NULL AND active=1').bind(id,account.id).run();
    account=await env.DB.prepare('SELECT id,role,active,subject FROM staff WHERE email=?').bind(email).first();
  }
  return {id,email,role:account?.active && account.subject===id ? account.role : null,authenticated:true,owner:false};
}

async function editContent(req,env,group,id) {
  const records=(await content(env,true))[group];
  const existing=id && records.find(r=>keyOf(r)===id || r.slug===id);
  if (id && !existing) problem(404,'Nội dung không tồn tại.');
  if (req.method==='DELETE') {
    const stableId=keyOf(existing);
    await env.DB.prepare(`INSERT INTO site_content(resource,id,slug,published,deleted,data,updated_at) VALUES(?,?,?,0,1,?,?)
      ON CONFLICT(resource,id) DO UPDATE SET deleted=1,published=0,updated_at=excluded.updated_at`).bind(group,stableId,existing.slug||stableId,JSON.stringify(existing),now()).run();
    return json({id:stableId,deleted:true});
  }
  const b=await readJson(req);
  const item={...existing,...b};
  delete item.__proto__; delete item.constructor; delete item.prototype;
  const title=clean(item.name)||clean(item.title);
  if(!title || title.length>250) problem(400,'Tên hoặc tiêu đề cần có từ 1 đến 250 ký tự.');
  const slug=slugify(item.slug||title);
  if(!slug) problem(400,'Đường dẫn không hợp lệ.');
  const stableId=existing ? keyOf(existing) : uuid();
  if(records.some(r=>r.slug===slug && keyOf(r)!==stableId)) problem(409,'Đường dẫn này đã được sử dụng.');
  if(group==='tours'){
    if(!['reference','onRequest'].includes(item.priceMode)) problem(400,'Chọn cách hiển thị giá.');
    if(!Number.isInteger(Number(item.durationDays)) || Number(item.durationDays)<1) problem(400,'Số ngày phải là số nguyên dương.');
    if(!Array.isArray(item.destinations) || !item.destinations.every(x=>typeof x==='string')) problem(400,'Danh sách điểm đến không hợp lệ.');
    if(!Array.isArray(item.days) || !item.days.every(d=>d && typeof d==='object' && typeof d.title==='string' &&
       (typeof d.activities==='string'||(Array.isArray(d.activities)&&d.activities.every(x=>typeof x==='string'))))) problem(400,'Lịch trình từng ngày không hợp lệ.');
    if(!Array.isArray(item.gallery) || !item.gallery.every(x=>typeof x==='string'||(x && typeof x==='object' && typeof x.url==='string'))) problem(400,'Thư viện ảnh không hợp lệ.');
    if(item.priceMode==='reference' && (!Number.isFinite(Number(item.referencePrice)) || Number(item.referencePrice)<=0 || !clean(item.currency))) problem(400,'Giá tham khảo cần có số tiền dương và loại tiền.');
    if(item.priceMode==='onRequest'){item.referencePrice=null;item.currency=null;}
  }
  const published=publishing(b,existing?.published||false);
  Object.assign(item,{id:stableId,slug,published,status:published?'published':'draft'});
  try{
    await env.DB.prepare(`INSERT INTO site_content(resource,id,slug,published,deleted,data,updated_at) VALUES(?,?,?,?,0,?,?)
      ON CONFLICT(resource,id) DO UPDATE SET slug=excluded.slug,published=excluded.published,deleted=0,data=excluded.data,updated_at=excluded.updated_at`).bind(group,stableId,slug,+published,JSON.stringify(item),now()).run();
  } catch(e){if(String(e.message).includes('UNIQUE')) problem(409,'Đường dẫn này đã được sử dụng.');throw e;}
  return json(item,existing?200:201);
}

function cleanInquiry(b) {
  const kind=clean(b.kind)||'tour', fullName=clean(b.fullName), email=clean(b.email).toLowerCase(), phone=clean(b.phone);
  const departureDate=clean(b.departureDate)||null, notes=clean(b.notes||b.message), partySize=b.partySize==null||b.partySize===''?null:Number(b.partySize);
  const tourId=clean(b.tourId||b.tourSlug)||null, serviceSlug=clean(b.serviceSlug)||null;
  const category=clean(b.category||b.tourCategory), destination=clean(b.destination||b.destinations);
  const errors={};
  if(!['tour','service','contact'].includes(kind)) errors.kind=['Loại yêu cầu không hợp lệ.'];
  if(fullName.length<2 || fullName.length>120) errors.fullName=['Nhập họ tên từ 2 đến 120 ký tự.'];
  if(!isEmail(email)) errors.email=['Nhập email hợp lệ.'];
  if(phone && (!/^[+()0-9.\s\-]{7,30}$/.test(phone)||phone.replace(/\D/g,'').length<6)) errors.phone=['Kiểm tra số điện thoại.'];
  if((kind==='tour'||partySize!==null) && (!Number.isInteger(partySize)||partySize<1||partySize>10000)) errors.partySize=['Nhập số khách từ 1 đến 10.000.'];
  if(departureDate && (!/^\d{4}-\d{2}-\d{2}$/.test(departureDate)||isNaN(Date.parse(departureDate)) || new Date(departureDate).toISOString().slice(0,10)!==departureDate || departureDate<now().slice(0,10))) errors.departureDate=['Chọn ngày hợp lệ từ hôm nay.'];
  if(notes.length>2000 || (kind==='contact' && !notes)) errors.notes=['Nhập nội dung tối đa 2.000 ký tự.'];
  if([category,destination,tourId,serviceSlug].some(s=>s && s.length>220)) errors.destination=['Thông tin hành trình quá dài.'];
  if(Object.keys(errors).length) problem(400,'Kiểm tra các trường đã đánh dấu.',{errors});
  return {kind,fullName,email,phone,departureDate,partySize,notes,tourId,serviceSlug,category,destination};
}

async function sha(text) {const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(hash), n=>n.toString(16).padStart(2,'0')).join('');}

async function createInquiry(req,env,ctx) {
  const b=await readJson(req), data=cleanInquiry(b), key=clean(b.requestKey || req.headers.get('idempotency-key')) || uuid();
  if(!/^[a-zA-Z0-9_-]{12,90}$/.test(key)) problem(400,'Mã yêu cầu không hợp lệ.');
  const hash=await sha(JSON.stringify(data));
  const byKey=()=>env.DB.prepare('SELECT id,reference,payload_hash FROM inquiries WHERE request_key=?').bind(key).first();
  function existingReply(row) {
    if(row.payload_hash!==hash) problem(409,'Mã này gắn với một nội dung yêu cầu khác.');
    return json({id:row.id,reference:row.reference,status:statuses[0]},200);
  }
  const prior=await byKey();
  if(prior) return existingReply(prior);
  if(data.tourId || data.serviceSlug){
    const catalog=await getContent(env);
    if(data.tourId){
      const tour=catalog.tours.find(t=>keyOf(t)===data.tourId || t.slug===data.tourId);
      if(!tour) problem(400,'Tour chưa được công bố.',{errors:{tourId:['Chọn một tour đang hiển thị.']}});
      data.tourName=tour.name||tour.title; data.category ||= tour.category||''; data.destination ||= (Array.isArray(tour.destinations)?tour.destinations.join(', '):clean(tour.destinations));
    }
    if(data.serviceSlug){
      const service=catalog.services.find(s=>s.slug===data.serviceSlug||keyOf(s)===data.serviceSlug);
      if(!service) problem(400,'Dịch vụ chưa được công bố.',{errors:{serviceSlug:['Chọn một dịch vụ đang hiển thị.']}});
      data.serviceName=service.name||service.title;
    }
  }
  const id=uuid(), reference='TV-'+id.replaceAll('-','').slice(0,12).toUpperCase(), at=now(), status=statuses[0];
  try{
    await env.DB.batch([
      env.DB.prepare('INSERT INTO inquiries(id,reference,request_key,payload_hash,data,status,created_at) VALUES(?,?,?,?,?,?,?)').bind(id,reference,key,hash,JSON.stringify(data),status,at),
      env.DB.prepare('INSERT INTO inquiry_events(id,inquiry_id,status,note,author,created_at) VALUES(?,?,?,?,?,?)').bind(uuid(),id,status,'Tiếp nhận qua website.','Website',at),
      ...['customer','sales'].map(kind=>env.DB.prepare('INSERT INTO notification_outbox(id,inquiry_id,recipient_kind) VALUES(?,?,?)').bind(uuid(),id,kind))
    ]);
  }catch(e){const row=await byKey();if(row)return existingReply(row);throw e;}
  if(mailConfigured(env) && ctx?.waitUntil) ctx.waitUntil(deliverPending(env,id).catch(()=>{}));
  return json({id,reference,status},201);
}

const mailConfigured = env=>!!(env.RESEND_API_KEY && env.MAIL_FROM && isEmail(clean(env.SALES_EMAIL)));
async function deliverPending(env,inquiryId) {
  if(!mailConfigured(env)) return;
  const inquiry=await env.DB.prepare('SELECT reference,data FROM inquiries WHERE id=?').bind(inquiryId).first();
  if(!inquiry)return;
  const request=JSON.parse(inquiry.data);
  const entries=await list(env.DB.prepare("SELECT * FROM notification_outbox WHERE inquiry_id=? AND state='pending'").bind(inquiryId));
  for (const e of entries){
    const first=e.attempted_at||now();
    if(Date.now()-Date.parse(first)>23*60*60*1000){
      await env.DB.prepare("UPDATE notification_outbox SET state='review' WHERE id=? AND state='pending'").bind(e.id).run();
      continue;
    }
    const customer=e.recipient_kind==='customer', address=customer?request.email:env.SALES_EMAIL;
    const message={from:env.MAIL_FROM,to:[address],subject:(customer?'Defavico đã tiếp nhận yêu cầu ':'Yêu cầu tư vấn mới ')+inquiry.reference,
      text:customer?`Xin chào ${request.fullName},\n\nDefavico Travel đã nhận yêu cầu ${inquiry.reference}. Chuyên viên tư vấn sẽ liên hệ với bạn.\n\nDefavico Travel`:`Mã yêu cầu: ${inquiry.reference}\nKhách hàng: ${request.fullName}\nEmail: ${request.email}\nĐiện thoại: ${request.phone||'Không cung cấp'}\nXem nội dung trong mục Yêu cầu tư vấn của trang quản trị.`};
    // Freeze the provider message and first attempt timestamp before making a retryable external request.
    await env.DB.prepare("UPDATE notification_outbox SET payload=COALESCE(payload,?),attempted_at=COALESCE(attempted_at,?) WHERE id=? AND state='pending'").bind(JSON.stringify(message),first,e.id).run();
    const ready=await env.DB.prepare("SELECT payload FROM notification_outbox WHERE id=? AND state='pending'").bind(e.id).first();
    if(!ready)continue;
    const result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Authorization':'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':e.id},body:ready.payload});
    if(result.ok){
      const data=await result.json();
      if(data.id) await env.DB.prepare("UPDATE notification_outbox SET state='accepted',provider_id=?,accepted_at=? WHERE id=?").bind(String(data.id),now(),e.id).run();
    }
  }
}

async function inquiries(env,id) {
  const bind=(sql)=>id?env.DB.prepare(sql).bind(id):env.DB.prepare(sql);
  const [requests, events, mail]=await env.DB.batch([
    bind('SELECT id,reference,status,data,created_at FROM inquiries '+(id?'WHERE id=? ':'')+'ORDER BY created_at DESC,id DESC'),
    bind('SELECT * FROM inquiry_events '+(id?'WHERE inquiry_id=? ':'')+'ORDER BY created_at,id'),
    bind('SELECT inquiry_id,recipient_kind,state FROM notification_outbox '+(id?'WHERE inquiry_id=?':''))
  ]);
  const history=new Map(), delivery=new Map();
  for(const e of events.results){
    if(!history.has(e.inquiry_id)) history.set(e.inquiry_id,[]);
    history.get(e.inquiry_id).push({id:e.id,at:e.created_at,createdAt:e.created_at,by:e.author,author:e.author,status:e.status,note:e.note});
  }
  for(const e of mail.results){
    if(!delivery.has(e.inquiry_id))delivery.set(e.inquiry_id,{});
    delivery.get(e.inquiry_id)[e.recipient_kind]=e.state;
  }
  return requests.results.map(row=>({...JSON.parse(row.data),id:row.id,reference:row.reference,status:row.status,createdAt:row.created_at,history:history.get(row.id)||[],notifications:delivery.get(row.id)||{}}));
}

async function addEvent(req,env,user,id) {
  const b=await readJson(req), note=clean(b.note||b.notes), desired=statusName(clean(b.status)), before=clean(b.previousStatus);
  if(desired && !statuses.includes(desired)) problem(400,'Trạng thái không hợp lệ.');
  if(note.length>2000 || (!note&&!desired)) problem(400,'Nhập ghi chú hoặc chọn trạng thái mới.');
  const current=await env.DB.prepare('SELECT status FROM inquiries WHERE id=?').bind(id).first();
  if(!current)problem(404,'Không tìm thấy yêu cầu.');
  const target=desired||current.status;
  if(before && statusName(before)!==current.status)problem(409,'Yêu cầu vừa được cập nhật, vui lòng tải lại.');
  const evKey=uuid();
  // Capture status under the same transaction as the event. An optional previousStatus prevents stale edits.
  const result=await env.DB.batch([
    env.DB.prepare('INSERT INTO inquiry_events(id,inquiry_id,status,note,author,created_at) SELECT ?,id,COALESCE(NULLIF(?,\'\'),status),?,?,? FROM inquiries WHERE id=? AND (?=\'\' OR status=?)').bind(evKey,desired,note,user.email,now(),id,before,statusName(before)),
    env.DB.prepare('UPDATE inquiries SET status=(SELECT status FROM inquiry_events WHERE id=?) WHERE id=? AND EXISTS(SELECT 1 FROM inquiry_events WHERE id=?)').bind(evKey,id,evKey)
  ]);
  if(!result[0].meta.changes)problem(409,'Yêu cầu vừa được cập nhật, vui lòng tải lại.');
  return json({id,status:target,note},201);
}

function staffDto(item) {return {id:item.id,email:item.email,name:item.name,role:item.role,active:!!item.active,createdAt:item.created_at};}
async function users(req,env,id) {
  const ownerEmail=clean(env.OWNER_EMAIL).toLowerCase();
  if(req.method==='GET' && !id){
    const records=await list(env.DB.prepare('SELECT * FROM staff ORDER BY name,email'));
    const items=records.map(staffDto).filter(item=>item.email!==ownerEmail);
    if(ownerEmail)items.unshift({id:'site-owner',name:'Chủ sở hữu',email:ownerEmail,role:'Admin',active:true,owner:true});
    return json({items});
  }
  const found=id?await env.DB.prepare('SELECT * FROM staff WHERE id=?').bind(id).first():null;
  if(id==='site-owner' || (found && found.email===ownerEmail))problem(403,'Tài khoản chủ sở hữu được quản lý ở cấp website.');
  if(id && !found)problem(404,'Không tìm thấy tài khoản.');
  if(req.method==='GET')return json(staffDto(found));
  if(req.method==='DELETE'){
    await env.DB.prepare('DELETE FROM staff WHERE id=?').bind(id).run();
    return json({id,deleted:true});
  }
  const b=await readJson(req);
  const email=clean(b.email??found?.email).toLowerCase(), name=clean(b.name??found?.name), role=roleName(b.role??found?.role);
  const active=typeof b.active==='boolean'?b.active:(found?!!found.active:true);
  if(!isEmail(email)||!name||name.length>150||!localRoles.includes(role))problem(400,'Kiểm tra tên, email và vai trò.');
  if(email===ownerEmail)problem(403,'Email này thuộc chủ sở hữu.');
  const stable=found?.id||uuid(), created=found?.created_at||now();
  try{
    if(found) await env.DB.prepare('UPDATE staff SET name=?,email=?,role=?,active=?,subject=CASE WHEN email=? THEN subject ELSE NULL END WHERE id=?').bind(name,email,role,+active,email,stable).run();
    else await env.DB.prepare('INSERT INTO staff(id,name,email,role,active,created_at) VALUES(?,?,?,?,?,?)').bind(stable,name,email,role,+active,created).run();
  }catch(e){if(String(e.message).includes('UNIQUE'))problem(409,'Email đã có trong danh sách.');throw e;}
  return json({id:stable,email,name,role,active,createdAt:created},found?200:201);
}

async function upload(req,env) {
  const data=await readBody(req,8*1024*1024), mime=clean(req.headers.get('Content-Type')).split(';')[0].toLowerCase();
  const magic=Array.from(data.slice(0,12)).map(n=>n.toString(16).padStart(2,'0')).join('');
  const ext= mime==='image/jpeg' && magic.startsWith('ffd8ff') ? 'jpg'
    : mime==='image/png' && magic.startsWith('89504e470d0a1a0a') ? 'png'
    : mime==='image/webp' && magic.startsWith('52494646') && magic.slice(16,24)==='57454250' ? 'webp' : null;
  if(!ext)problem(415,'Chọn ảnh JPEG, PNG hoặc WebP hợp lệ.');
  const key='images/'+uuid()+'.'+ext;
  await env.BUCKET.put(key,data,{httpMetadata:{contentType:mime,cacheControl:'public, max-age=31536000, immutable'}});
  return json({url:'/media/'+key},201);
}
async function media(req,env,path) {
  const key=path.slice('/media/'.length);
  if(!/^images\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key))problem(404,'Không tìm thấy ảnh.');
  const obj=await env.BUCKET.get(key);
  if(!obj)problem(404,'Không tìm thấy ảnh.');
  const headers=new Headers({'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"});
  obj.writeHttpMetadata(headers);headers.set('ETag',obj.httpEtag);
  return new Response(req.method==='HEAD'?null:obj.body,{headers});
}
const xmlEscape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
async function sitemap(env,url) {
  const records=await getContent(env);
  const routes=['/','/tours','/dich-vu','/cam-nang','/gioi-thieu','/lien-he','/tu-van','/doi-tac',
    ...records.tours.map(t=>'/tours/'+encodeURIComponent(t.slug)),...records.services.map(t=>'/dich-vu/'+encodeURIComponent(t.slug)),...records.posts.map(t=>'/cam-nang/'+encodeURIComponent(t.slug))];
  const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(path=>'<url><loc>'+xmlEscape(url.origin+path)+'</loc></url>').join('')+'</urlset>';
  return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store'}});
}

async function dispatch(req,env,ctx) {
  const url=new URL(req.url), path=url.pathname.replace(/\/+$/,'') || '/', method=req.method;
  if(!['GET','HEAD','POST','PUT','PATCH','DELETE'].includes(method))problem(405,'Phương thức không hỗ trợ.');
  if(!['GET','HEAD'].includes(method)){
    const origin=req.headers.get('origin');
    if(origin && origin!==url.origin)problem(403,'Nguồn yêu cầu không hợp lệ.');
  }
  if(method==='GET' && path==='/api/content')return json(await getContent(env));
  if(method==='GET' && path==='/api/session')return json(await session(req,env));
  if(method==='POST' && path==='/api/consultations')return createInquiry(req,env,ctx);
  if(method==='GET' && path==='/sitemap.xml')return sitemap(env,url);
  if(method==='GET' && path==='/robots.txt')return new Response('User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+url.origin+'/sitemap.xml\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}});
  if(['GET','HEAD'].includes(method) && path.startsWith('/media/'))return media(req,env,path);
  if(!path.startsWith('/api/admin/'))problem(404,'Không tìm thấy tài nguyên.');
  const u=await session(req,env);
  if(!u.authenticated)problem(401,'Vui lòng đăng nhập.');
  if(!u.role)problem(403,'Tài khoản chưa được cấp quyền.');
  const parts=path.slice('/api/admin/'.length).split('/').map(decodeURIComponent), [group,id,action]=parts;
  if(parts.length>3)problem(404,'Không tìm thấy tài nguyên.');
  if(group==='consultations'){
    if(!['Admin','CSKH'].includes(u.role))problem(403,'Tài khoản không có quyền xem yêu cầu tư vấn.');
    if(method==='GET' && !action){
      const items=await inquiries(env,id);
      if(id&&!items.length)problem(404,'Không tìm thấy yêu cầu.');
      return json(id?items[0]:{items});
    }
    if(method==='POST' && id && action==='events')return addEvent(req,env,u,id);
    if(method==='POST' && id && action==='retry-email' && u.role==='Admin'){
      if(!mailConfigured(env))problem(409,'Chưa cấu hình dịch vụ gửi email.');
      await deliverPending(env,id);return json({queued:true});
    }
  }
  if(group==='media' && !id && method==='POST'){
    if(!['Admin','TourManager'].includes(u.role))problem(403,'Thiếu quyền quản trị nội dung.');
    return upload(req,env);
  }
  if(group==='users' && !action){
    if(u.role!=='Admin')problem(403,'Thiếu quyền quản trị tài khoản.');
    if(method==='GET'||(!id&&method==='POST')||(id&&['PUT','PATCH','DELETE'].includes(method)))return users(req,env,id);
  }
  if(groups.includes(group) && !action){
    if(!['Admin','TourManager'].includes(u.role))problem(403,'Thiếu quyền quản trị nội dung.');
    if(method==='GET'){
      const items=(await content(env,true))[group];
      if(!id)return json({items});
      const record=items.find(r=>keyOf(r)===id||r.slug===id); if(!record)problem(404,'Không tìm thấy nội dung.'); return json(record);
    }
    if((!id&&method==='POST')||(id&&['PUT','PATCH','DELETE'].includes(method)))return editContent(req,env,group,id);
  }
  problem(404,'Không tìm thấy tài nguyên.');
}
export default {async fetch(req,env,ctx) {
  try{return await dispatch(req,env,ctx);}
  catch(e){return json({message:e.status?e.message:'Đã xảy ra lỗi khi xử lý yêu cầu.',...(e.errors?{errors:e.errors}:{})},e.status||500);}
}};
