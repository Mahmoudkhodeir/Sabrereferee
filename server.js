// server.js - Express app for Sabre Referee Test with Admin UI
const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const session = require('express-session');
const bcrypt = require('bcrypt');
const Database = require('better-sqlite3');
const { nanoid } = require('nanoid');

const app = express();
const db = new Database(path.join(__dirname,'data.db'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({extended:true}));
app.use('/videos', express.static(path.join(__dirname,'public','videos')));
app.use(express.static(path.join(__dirname,'public')));

app.use(session({
  secret: 'replace-with-secure-secret',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 1000*60*60 }
}));

function requireAuth(req,res,next){
  if(req.session && req.session.userId) return next();
  return res.status(401).json({error:'Unauthorized'});
}

// Multer storage for uploads
const storage = multer.diskStorage({
  destination: function(req,file,cb){
    cb(null, path.join(__dirname,'public','videos'));
  },
  filename: function(req,file,cb){
    const id = nanoid(8);
    const ext = path.extname(file.originalname);
    cb(null, `${id}${ext}`);
  }
});
const upload = multer({storage});

// Auth endpoints (login/logout)
app.post('/api/login', async (req,res)=>{
  const {email,password} = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if(!user) return res.status(400).json({error:'Invalid credentials'});
  const match = await bcrypt.compare(password, user.password_hash);
  if(!match) return res.status(400).json({error:'Invalid credentials'});
  req.session.userId = user.id;
  req.session.isAdmin = !!user.is_admin;
  req.session.userName = user.name;
  res.json({ok:true, id:user.id, name:user.name, isAdmin: !!user.is_admin});
});
app.post('/api/logout', (req,res)=>{ req.session.destroy(()=>{}); res.json({ok:true}); });

// Admin: upload video and create question in one step
app.post('/api/admin/upload', requireAuth, upload.single('video'), (req,res)=>{
  if(!req.session.isAdmin) return res.status(403).json({error:'Admin only'});
  const file = req.file;
  const {title, side, action, questionText} = req.body;
  const info = db.prepare('INSERT INTO videos (filename,title,uploaded_by) VALUES (?,?,?)').run(file.filename, title||file.originalname, req.session.userId);
  const vidId = info.lastInsertRowid;
  const choices = JSON.stringify(["Attack","Counter-attack","Riposte","Remise","Reprise","Simultaneous","Card"]);
  const correctIndex = ["Attack","Counter-attack","Riposte","Remise","Reprise","Simultaneous","Card"].indexOf(action);
  db.prepare('INSERT INTO questions (video_id, question, choices_json, correct_index, time_start, correct_side) VALUES (?,?,?,?,?,?)').run(vidId, questionText||'Identify the correct call', choices, correctIndex>=0?correctIndex:0, 0, side||'Neither');
  res.json({ok:true});
});

// Public: get questions (no auth for test)
app.get('/api/questions', (req,res)=>{
  const qs = db.prepare(`SELECT q.id,q.question,q.choices_json,q.correct_index,q.time_start,q.correct_side,v.filename,v.title
    FROM questions q JOIN videos v ON q.video_id = v.id ORDER BY q.id`).all();
  const out = qs.map(r=>({
    id:r.id, question:r.question, choices: JSON.parse(r.choices_json), correctIndex:r.correct_index, timeStart:r.time_start,
    video: `/videos/${r.filename}`, side: r.correct_side
  }));
  res.json(out);
});

// Admin list videos/questions
app.get('/api/admin/videos', requireAuth, (req,res)=>{
  if(!req.session.isAdmin) return res.status(403).json({error:'Admin only'});
  const rows = db.prepare('SELECT v.*, u.name as uploader FROM videos v LEFT JOIN users u ON v.uploaded_by=u.id ORDER BY v.id DESC').all();
  res.json(rows);
});
app.get('/api/admin/questions', requireAuth, (req,res)=>{
  if(!req.session.isAdmin) return res.status(403).json({error:'Admin only'});
  const rows = db.prepare('SELECT q.*, v.filename FROM questions q LEFT JOIN videos v ON q.video_id=v.id ORDER BY q.id DESC').all();
  res.json(rows);
});

// Save results (optional)
app.post('/api/result', (req,res)=>{
  const {answers, score, total} = req.body;
  // if logged in, store user_id else store null
  const uid = req.session && req.session.userId ? req.session.userId : null;
  db.prepare('INSERT INTO results (user_id,answers_json,score,total,created_at) VALUES (?,?,?,?,datetime("now"))').run(uid, JSON.stringify(answers||[]), score, total);
  res.json({ok:true});
});

// fallback
app.get('*', (req,res)=> res.sendFile(path.join(__dirname,'public','index.html')));

// start
const PORT = process.env.PORT||3000;
app.listen(PORT, ()=> console.log('Server started on',PORT));
