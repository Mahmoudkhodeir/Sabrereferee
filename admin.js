// admin.js - handles login and upload via API
const loginForm = document.getElementById('loginForm');
const uploadForm = document.getElementById('uploadForm');
const loginCard = document.getElementById('loginCard');
const adminCard = document.getElementById('adminCard');
const clipsList = document.getElementById('clipsList');
const logoutBtn = document.getElementById('logoutBtn');

loginForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const fd = new FormData(loginForm);
  const resp = await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body: JSON.stringify({email:fd.get('email'), password: fd.get('password')})});
  const j = await resp.json();
  if(j.ok){ loginCard.style.display='none'; adminCard.style.display='block'; loadClips(); } else { alert(j.error||'Login failed'); }
});

logoutBtn.addEventListener('click', async ()=>{ await fetch('/api/logout',{method:'POST'}); window.location.reload(); });

async function loadClips(){
  const resp = await fetch('/api/admin/videos'); const rows = await resp.json();
  clipsList.innerHTML = '';
  rows.forEach(r=>{ const d = document.createElement('div'); d.className='card'; d.innerHTML = `<strong>${r.title}</strong><div>File: ${r.filename}</div><div>Uploaded by: ${r.uploader||'unknown'}</div><video src="/videos/${r.filename}" controls style="max-width:320px;margin-top:8px"></video>`; clipsList.appendChild(d); });
}

uploadForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const form = new FormData(uploadForm);
  const resp = await fetch('/api/admin/upload', {method:'POST', body: form});
  const j = await resp.json();
  if(j.ok){ alert('Uploaded'); loadClips(); } else { alert(j.error||'Upload failed'); }
});
