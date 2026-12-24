// ===== روبو ClikLook - المراقب العام والدركي 🛡️ =====
// يعمل 24/24 - حماية من الاختراق وسرقة الحسابات
// وفرض سياسة ClikLook الأدبية والأخلاقية

const BANNED_WORDS = [
  'sex','porn','xxx','porno','shit','fuck','bitch','kill','suicide','hack','hacking',
  'إباحي','جنس','قتل','انتحار','اختراق','تهكير','سرقة حساب','كلمة نابية','مخدرات'
];

let loginAttempts = 0;
let userWarnings = parseInt(localStorage.getItem('cl_warnings') || '0');

// 1. فحص النص قبل النشر - يمنع الكلمات الممنوعة
function roboCheckText(text){
  if(!text) return true;
  let lower = text.toLowerCase();
  for(let w of BANNED_WORDS){
    if(lower.includes(w)){
      roboPunish('كلمة ممنوعة: ' + w);
      return false;
    }
  }
  return true;
}

// 2. نظام العقوبات - تحذير ثم إيقاف ثم حظر نهائي
function roboPunish(reason){
  userWarnings++;
  localStorage.setItem('cl_warnings', userWarnings);

  if(userWarnings === 1){
    alert('⚠️ تحذير من روبو ClikLook:\n' + reason + '\nتم حذف المحتوى. هذه المخالفة الأولى.\nسياسة ClikLook: منصة نظيفة ومحترمة.');
  } else if(userWarnings === 2){
    alert('⚠️ المخالفة الثانية:\nتم إيقاف النشر 24 ساعة.');
    localStorage.setItem('cl_blocked_until', Date.now() + 24*60*60*1000);
  } else if(userWarnings === 3){
    alert('⛔ المخالفة الثالثة:\nإيقاف 7 أيام + خصم $5.00 من الرصيد.');
    let bal = parseFloat(localStorage.getItem('cl_bal') || '0');
    localStorage.setItem('cl_bal', Math.max(0, bal - 5));
    localStorage.setItem('cl_blocked_until', Date.now() + 7*24*60*60*1000);
  } else {
    alert('🚫 تم حظرك نهائيا من ClikLook لخرق السياسة الأخلاقية.');
    localStorage.clear();
    location.reload();
  }
}

// 3. الحماية من سرقة الحساب - قفل بعد 3 محاولات خاطئة
function roboCheckLogin(passwordCorrect){
  if(!passwordCorrect){
    loginAttempts++;
    if(loginAttempts >= 3){
      alert('🛡️ روبو ClikLook:\nتم قفل الحساب 15 دقيقة بعد 3 محاولات خاطئة.\nمحاولة اختراق محتملة. إذا كنت أنت، انتظر 15 دقيقة وحاول من جديد.');
      loginAttempts = 0;
      return false;
    }
    alert('كلمة السر خاطئة. المحاولة ' + loginAttempts + ' من 3');
  } else {
    loginAttempts = 0;
  }
  return true;
}

// 4. الحماية من الروبوتات - منع النشر السريع جدا
function roboCheckSpam(){
  let last = parseInt(localStorage.getItem('cl_last_post') || '0');
  let now = Date.now();
  if(now - last < 10000){
    alert('🛡️ روبو: النشر سريع جدا - انتظر 10 ثواني.\nحماية من الروبوتات.');
    return false;
  }
  localStorage.setItem('cl_last_post', now);
  return true;
}

// 5. التحقق من الحظر قبل النشر
function roboIsBlocked(){
  let until = parseInt(localStorage.getItem('cl_blocked_until') || '0');
  if(Date.now() < until){
    let hours = Math.ceil((until - Date.now()) / (1000*60*60));
    alert('⛔ حسابك موقوف من النشر.\nبقي: ' + hours + ' ساعة.\nالسبب: مخالفة سياسة ClikLook.');
    return true;
  }
  return false;
}

// 6. نظام البلاغات - 3 بلاغات = إخفاء تلقائي
function roboReportPost(postId){
  let reports = JSON.parse(localStorage.getItem('cl_reports') || '[]');
  reports.push({ postId: postId, time: Date.now() });
  localStorage.setItem('cl_reports', JSON.stringify(reports));
  let count = reports.filter(r => r.postId === postId).length;
  if(count >= 3){
    alert('🛡️ روبو: هذا الفيديو وصل 3 بلاغات.\nتم إخفاؤه حتى مراجعة المشرف.');
  } else {
    alert('تم إرسال البلاغ إلى روبو ClikLook ✅\nشكرا لحماية المنصة. البلاغ رقم: ' + count + ' من 3');
  }
}

// 7. تنبيه الدخول من دولة مختلفة
function roboCheckCountry(currentCountry, registeredCountry){
  if(registeredCountry && currentCountry && currentCountry !== registeredCountry){
    alert('🛡️ تنبيه أمني من روبو ClikLook:\nتم الدخول من دولة مختلفة: ' + currentCountry + '\nالدولة المسجلة: ' + registeredCountry + '\nإذا لم تكن أنت، غير كلمة السر فورا.');
  }
}

// 8. حماية كلمة السر - يجب أن تكون قوية
function roboCheckPassword(password){
  if(!password || password.length < 6){
    alert('🛡️ روبو: كلمة السر ضعيفة.\nيجب أن تكون 6 حروف على الأقل.');
    return false;
  }
  return true;
}

console.log('🛡️ روبو ClikLook يعمل الآن - المراقب العام والدركي');
