const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json({limit: '2GB'}));
app.use(express.urlencoded({extended: true, limit: '2GB'}));
app.use(express.static(path.join(__dirname, 'public')));
let supabase = null;
try {
  const { createClient } = require('@supabase/supabase-js');
  if (process.env.SUPABASE_URL && process.env.SUPABASE_KEY) {
    supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
  }
} catch(e) { console.log('Supabase skipped'); }
const BUCKET = 'videos';
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.get('/api/health', (req, res) => {
  res.json({app: "ClikLook Server", status: "يعمل", maxUpload: "2GB"});
});
const BANNED = ['sex', 'porn', 'xxx', 'violence', 'kill', 'suicide', 'drug'];
function checkAI(text) {
  if (!text) return {ok: true};
  const t = text.toLowerCase();
  for (const w of BANNED) {
    if (t.includes(w)) return {ok: false, reason: 'محتوى ممنوع'};
  }
  return {ok: true};
}
const upload = multer({storage: multer.memoryStorage(), limits: {fileSize: 2 * 1024 * 1024 * 1024}});
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.json({ok: false, error: 'لا يوجد ملف'});
    const check = checkAI(req.body.title || '');
    if (!check.ok) return res.json({ok: false, error: check.reason});
    if (!supabase) return res.json({ok: false, error: 'Supabase غير متوفر'});
    const fileName = Date.now() + '-' + req.file.originalname;
    const { error } = await supabase.storage.from(BUCKET).upload(fileName, req.file.buffer, {contentType: req.file.mimetype});
    if (error) return res.json({ok: false, error: error.message});
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(fileName);
    res.json({ok: true, url: data.publicUrl});
  } catch(e) { res.json({ok: false, error: e.message}); }
});
app.listen(PORT, '0.0.0.0', () => {
  console.log('ClikLook running on ' + PORT);
});
