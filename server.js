const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const UPLOAD_DIR = path.join(__dirname, 'uploads');
const CHUNK_DIR = path.join(__dirname, 'chunks');
const VIDEO_DIR = path.join(__dirname, 'uploads', 'videos');
const IMAGE_DIR = path.join(__dirname, 'uploads', 'images');
[UPLOAD_DIR, CHUNK_DIR, VIDEO_DIR, IMAGE_DIR].forEach(dir => { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); });
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/', (req, res) => { res.json({ app: 'ClikLook Server', status: 'يعمل ✅', maxUpload: '2GB' }); });

// ===== الحماية ديال AI - ClikLook =====
const BANNED = ['sex','porn','xxx','kill','suicide','hate','racist','قتل','انتحار','جنس','كراهية','سب','شتم'];
function checkAI(title, desc, hashtag){
  const text = `${title||''} ${desc||''} ${hashtag||''}`.toLowerCase();
  for(let w of BANNED){
    if(text.includes(w)) return { status:'rejected', reason:'كلمة ممنوعة: '+w };
  }
  if(text.length > 500) return { status:'review', reason:'نص طويل - مراجعة' };
  return { status:'approved' };
}
app.post('/moderate', (req,res)=>{
  const { title, description, hashtag } = req.body;
  res.json(checkAI(title, description, hashtag));
});

const LIMITS = { free: 100*1024*1024, promo: 500*1024*1024, pro: 2*1024*1024*1024 };
function getLimit(plan){ return LIMITS[plan] || LIMITS.free; }

const uploadChunk = multer({ storage: multer.memoryStorage() });
app.post('/upload-chunk', uploadChunk.single('chunk'), (req, res) => {
  try{
    const { fileId, chunkIndex, totalChunks, plan } = req.body;
    const totalSize = parseInt(req.body.totalSize || 0);
    if (totalSize > getLimit(plan)) return res.status(413).json({ success: false, message: 'الفيديو أكبر من حد خطتك' });
    const fileDir = path.join(CHUNK_DIR, fileId);
    if (!fs.existsSync(fileDir)) fs.mkdirSync(fileDir, { recursive: true });
    fs.writeFileSync(path.join(fileDir, `chunk-${chunkIndex}`), req.file.buffer);
    res.json({ success: true, message: `تم رفع الجزء ${parseInt(chunkIndex)+1} من ${totalChunks}`, progress: Math.round(((parseInt(chunkIndex)+1)/parseInt(totalChunks))*100) });
  }catch(err){ res.status(500).json({ success: false, message: err.message }); }
});

app.post('/merge-chunks', (req, res) => {
  try{
    const { fileId, fileName, totalChunks, title, description, hashtag } = req.body;
    // 1. الحماية AI قبل ما نجمع الفيديو
    const ai = checkAI(title, description, hashtag);
    if(ai.status === 'rejected'){
      const fileDir = path.join(CHUNK_DIR, fileId);
      if(fs.existsSync(fileDir)) fs.rmSync(fileDir, { recursive: true, force: true });
      return res.status(403).json({ success:false, message:'⛔ AI حبس النشر: '+ai.reason });
    }
    const fileDir = path.join(CHUNK_DIR, fileId);
    const safeName = Date.now() + '-' + fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const finalPath = path.join(VIDEO_DIR, safeName);
    const writeStream = fs.createWriteStream(finalPath);
    for (let i = 0; i < parseInt(totalChunks); i++) {
      const chunkPath = path.join(fileDir, `chunk-${i}`);
      writeStream.write(fs.readFileSync(chunkPath));
    }
    writeStream.end();
    writeStream.on('finish', () => {
      fs.rmSync(fileDir, { recursive: true, force: true });
      const videoUrl = `/uploads/videos/${safeName}`;
      res.json({ success: true, message: 'تم رفع الفيديو كاملا ✅', url: videoUrl, fullUrl: req.protocol + '://' + req.get('host') + videoUrl, ai: ai.status });
    });
  }catch(err){ res.status(500).json({ success: false, message: err.message }); }
});

app.get('/videos', (req,res)=>{
  try{
    const files = fs.readdirSync(VIDEO_DIR).map(f=>{ const stat=fs.statSync(path.join(VIDEO_DIR,f)); return { fileName:f, url:`/uploads/videos/${f}`, fullUrl:req.protocol+'://'+req.get('host')+`/uploads/videos/${f}`, size:stat.size, createdAt:stat.birthtime }; }).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    res.json({ success:true, count:files.length, videos:files });
  }catch(e){ res.json({ success:true, count:0, videos:[] }); }
});

app.get('/health', (req,res)=>{ res.json({ status:'ok' }); });
app.listen(PORT, ()=>{ console.log(`🚀 ClikLook Server يعمل على ${PORT}`); });
