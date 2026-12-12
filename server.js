
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json({ limit: '50mb' }));

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
const BUCKET = 'videos';

app.get('/', (req, res) => { res.json({ app: 'ClikLook Server', status: 'يعمل ✅ + Supabase', maxUpload: '2GB' }); });

const BANNED = ['sex','porn','xxx','kill','suicide','hate','racist','قتل','انتحار','جنس','كراهية','سب','شتم'];
function checkAI(title, desc, hashtag){
  const text = `${title||''} ${desc||''} ${hashtag||''}`.toLowerCase();
  for(let w of BANNED){ if(text.includes(w)) return { status:'rejected', reason:'كلمة ممنوعة: '+w }; }
  if(text.length > 500) return { status:'review', reason:'نص طويل - مراجعة' };
  return { status:'approved' };
}
app.post('/moderate', (req,res)=>{
  const { title, description, hashtag } = req.body;
  res.json(checkAI(title, description, hashtag));
});

const LIMITS = { free: 100*1024*1024, promo: 500*1024*1024, pro: 2*1024*1024*1024 };
function getLimit(plan){ return LIMITS[plan] || LIMITS.free; }

let chunks = {};
const uploadChunk = multer({ storage: multer.memoryStorage() });
app.post('/upload-chunk', uploadChunk.single('chunk'), (req, res) => {
  try{
    const { fileId, chunkIndex, totalChunks, plan } = req.body;
    const totalSize = parseInt(req.body.totalSize || 0);
    if (totalSize > getLimit(plan)) return res.status(413).json({ success: false, message: 'الفيديو أكبر من حد خطتك' });
    if(!chunks[fileId]) chunks[fileId] = [];
    chunks[fileId][parseInt(chunkIndex)] = req.file.buffer;
    res.json({ success: true, message: `تم رفع الجزء ${parseInt(chunkIndex)+1} من ${totalChunks}`, progress: Math.round(((parseInt(chunkIndex)+1)/parseInt(totalChunks))*100) });
  }catch(err){ res.status(500).json({ success: false, message: err.message }); }
});

app.post('/merge-chunks', async (req, res) => {
  try{
    const { fileId, fileName, totalChunks, title, description, hashtag } = req.body;
    const ai = checkAI(title, description, hashtag);
    if(ai.status === 'rejected'){ delete chunks[fileId]; return res.status(403).json({ success:false, message:'⛔ AI حبس النشر: '+ai.reason }); }
    const safeName = Date.now() + '-' + fileName.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const fullBuffer = Buffer.concat(chunks[fileId].filter(Boolean));
    const { error } = await supabase.storage.from(BUCKET).upload(safeName, fullBuffer, { contentType: 'video/mp4', upsert: true });
    delete chunks[fileId];
    if(error) return res.status(500).json({ success:false, message: error.message });
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(safeName);
    res.json({ success: true, message: 'تم رفع الفيديو كاملا ✅', url: data.publicUrl, fullUrl: data.publicUrl, ai: ai.status });
  }catch(err){ res.status(500).json({ success: false, message: err.message }); }
});

app.get('/videos', async (req,res)=>{
  try{
    const { data } = await supabase.storage.from(BUCKET).list('', { sortBy: { column: 'created_at', order: 'desc' } });
    const videos = (data||[]).map(f=>{
      const { data: u } = supabase.storage.from(BUCKET).getPublicUrl(f.name);
      return { fileName: f.name, url: u.publicUrl, fullUrl: u.publicUrl, size: f.metadata?.size || 0, createdAt: f.created_at };
    });
    res.json({ success:true, count:videos.length, videos });
  }catch(e){ res.json({ success:true, count:0, videos:[] }); }
});

app.get('/health', (req,res)=>{ res.json({ status:'ok', supabase: !!process.env.SUPABASE_URL }); });
app.listen(PORT, ()=>{ console.log(`🚀 ClikLook Server يعمل على ${PORT}`); });
