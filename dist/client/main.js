const root = document.getElementById('app');
const route = location.pathname.replace(/\/+$/,'') || '/';
async function mount() {
  if (route === '/admin' || route.startsWith('/admin/')) {
    const {renderAdmin} = await import('/admin.js');
    await renderAdmin(root,route);
  } else {
    const {renderGuest} = await import('/guest.js');
    await renderGuest(root,route);
  }
}
mount().catch(error=>{
  console.error('Defavico interface failed to load',error);
  const note=document.createElement('div');
  note.className='startup-error';
  note.innerHTML='<p>Trang chưa tải được đầy đủ. Vui lòng thử lại.</p><button type="button">Tải lại trang</button> <a href="/">Về trang chủ</a>';
  note.querySelector('button').onclick=()=>location.reload();
  root.append(note);
});
