Sabre Referee Test — Admin-enabled Full Stack App
==================================================

Quick start:
1. Install Node.js (>=16)
2. npm install
3. npm run init-db   (creates SQLite DB and default admin: admin@local / admin123)
4. npm start
5. Open http://localhost:3000/intro.html

Notes:
- Test page is public (no login). Admin panel (admin.html) requires login (use admin@local / admin123).
- Admin can upload video clips and create questions (side + action).
- Uploaded videos are stored in public/videos and questions linked in the SQLite DB.
- For production: secure sessions, use HTTPS, and consider external storage for videos.
