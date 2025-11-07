// app.js - Test frontend (no login)
let questions = [];
let order = [];
let current = 0;
let selectedSide = null;
let selectedAction = null;
let score = 0;
let timerInterval = null;
const TIME_PER_Q = 15;

async function loadQuestions(){
  const resp = await fetch('/api/questions');
  questions = await resp.json();
  document.getElementById('qTotal').textContent = questions.length;
}

function startTest(){
  order = [...Array(questions.length).keys()];
  for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
  current = 0; score = 0;
  document.getElementById('result').style.display='none';
  showQuestion();
}

function showQuestion(){
  selectedSide = null; selectedAction = null;
  document.getElementById('submitBtn').disabled = true; document.getElementById('nextBtn').disabled = true;
  const q = questions[order[current]];
  document.getElementById('qIndex').textContent = current+1;
  const clip = document.getElementById('clip');
  clip.pause();
  clip.src = q.video;
  clip.currentTime = q.timeStart || 0;
  clip.play().catch(()=>{});
  // side buttons
  document.querySelectorAll('.sideBtn').forEach(b=>{ b.style.outline='none'; b.onclick = ()=>{ document.querySelectorAll('.sideBtn').forEach(x=>x.style.outline=''); b.style.outline='3px solid #f59e0b'; selectedSide = b.dataset.side || b.getAttribute('data-side'); enableSubmit(); }; });
  // actions grid
  const ag = document.getElementById('actionsGrid'); ag.innerHTML='';
  q.choices.forEach((c,i)=>{ const btn = document.createElement('button'); btn.textContent = c; btn.className='actionBtn'; btn.onclick = ()=>{ document.querySelectorAll('.actionBtn').forEach(x=>x.style.outline=''); btn.style.outline='3px solid #f59e0b'; selectedAction = c; enableSubmit(); }; ag.appendChild(btn); });
  startTimer(TIME_PER_Q);
}

function enableSubmit(){ if(selectedSide && selectedAction) document.getElementById('submitBtn').disabled = false; }

function startTimer(seconds){
  clearInterval(timerInterval);
  const el = document.getElementById('timer'); let t = seconds; el.textContent = `00:${String(t).padStart(2,'0')}`;
  timerInterval = setInterval(()=>{ t--; el.textContent = `00:${String(t).padStart(2,'0')}`; if(t<=0){ clearInterval(timerInterval); onTimeout(); } },1000);
}

function onTimeout(){ revealAnswer(null,true); }

function revealAnswer(userChoice,timedOut=false){
  clearInterval(timerInterval);
  const q = questions[order[current]];
  // mark correct? we have q.correctIndex and q.side maybe
  const correctAction = q.choices[q.correctIndex];
  const correctSide = q.side || 'Neither';
  // simple feedback display
  const wrap = document.getElementById('testCard');
  const fb = document.createElement('div'); fb.className='card'; fb.innerHTML = `<strong>Correct:</strong> ${correctSide} - ${correctAction}<p>${q.explanation||''}</p>`;
  wrap.appendChild(fb);
  if(selectedAction === correctAction && selectedSide === correctSide) score++;
  document.getElementById('submitBtn').disabled = true; document.getElementById('nextBtn').disabled = false;
  if(current === questions.length -1) document.getElementById('nextBtn').textContent = 'Finish'; else document.getElementById('nextBtn').textContent = 'Next';
  // save attempt? optionally POST to /api/result
}

document.getElementById('submitBtn').addEventListener('click', ()=>{ revealAnswer({side:selectedSide,action:selectedAction}, false); });
document.getElementById('nextBtn').addEventListener('click', ()=>{ document.querySelectorAll('#testCard > .card').forEach((el,i)=>{ if(i>1) el.remove(); }); if(current < questions.length -1){ current++; showQuestion(); } else { showResults(); } });
document.getElementById('restartBtn').addEventListener('click', ()=>{ startTest(); });

function showResults(){ document.getElementById('result').style.display='block'; document.getElementById('score').innerHTML = `<p>Score: <strong>${score}</strong> / ${questions.length}</p>`; fetch('/api/result',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answers:[],score,total:questions.length})}); }

window.addEventListener('load', async ()=>{ await loadQuestions(); document.getElementById('qTotal').textContent = questions.length; // auto start
 startTest(); });
