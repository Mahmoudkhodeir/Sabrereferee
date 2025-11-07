// init_db.js - create DB tables and default admin user (admin@local / admin123)
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');
const db = new Database('./data.db');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT UNIQUE,
  password_hash TEXT,
  is_admin INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT,
  title TEXT,
  uploaded_by INTEGER,
  created_at DATETIME DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  video_id INTEGER,
  question TEXT,
  choices_json TEXT,
  correct_index INTEGER,
  time_start REAL DEFAULT 0,
  correct_side TEXT DEFAULT 'Neither'
);
CREATE TABLE IF NOT EXISTS results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  answers_json TEXT,
  score INTEGER,
  total INTEGER,
  created_at DATETIME
);
`);

(async ()=>{
  const hash = await bcrypt.hash('admin123',10);
  const exists = db.prepare('SELECT id FROM users WHERE email=?').get('admin@local');
  if(!exists){
    db.prepare('INSERT INTO users (name,email,password_hash,is_admin) VALUES (?,?,?,1)').run('Admin','admin@local',hash);
    console.log('Created default admin: admin@local / admin123');
  } else {
    console.log('Admin exists');
  }
  console.log('DB initialized');
  process.exit(0);
})();
