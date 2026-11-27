const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

// مسار ملف سجلات الطلبات
const LOG_FILE = path.join(__dirname, 'access_logs.json');

// ذاكرة مؤقتة لـ Rate Limiting (في بيئة الإنتاج يفضل استخدام Redis)
const rateLimitStore = new Map();

// 1. دالة تسجيل الأحداث في ملف JSON
function logEvent(eventData) {
  let logs = [];
  try {
    if (fs.existsSync(LOG_FILE)) {
      const fileData = fs.readFileSync(LOG_FILE, 'utf8');
      logs = JSON.parse(fileData || '[]');
    }
  } catch (err) {
    console.error('خطأ في قراءة ملف السجلات:', err.message);
  }

  logs.push({
    timestamp: new Date().toISOString(),
    ...eventData
  });

  try {
    fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2), 'utf8');
  } catch (err) {
    console.error('خطأ في كتابة ملف السجلات:', err.message);
  }
}

// 2. Middleware للتحقق من JWT و Rate Limiting
function authenticateAndRateLimit(options = {}) {
  const {
    windowMs = 15 * 60 * 1000, // النافذة الزمنية (15 دقيقة)
    maxRequests = 100,         // الحد الأقصى للطلبات لكل مستخدم
    jwtSecret = process.env.JWT_SECRET || 'your_fallback_secret_key'
  } = options;

  return (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    if (!token) {
      logEvent({ status: 401, error: 'Unauthorized', ip: req.ip, path: req.originalUrl });
      return res.status(401).json({ error: 'لم يتم توفير رمز التوثيق (Token)' });
    }

    // التحقق من صحة JWT
    jwt.verify(token, jwtSecret, (err, decoded) => {
      if (err) {
        logEvent({ status: 403, error: 'Invalid Token', ip: req.ip, path: req.originalUrl });
        return res.status(403).json({ error: 'رمز التوثيق غير صالح أو منتهي الصلاحية' });
      }

      req.user = decoded;
      const userId = decoded.id || decoded.sub || req.ip;
      const currentTime = Date.now();

      // تطبيق نظام Rate Limiting المخصص لكل مستخدم
      let userData = rateLimitStore.get(userId);
      if (!userData || currentTime > userData.resetTime) {
        userData = {
          count: 0,
          resetTime: currentTime + windowMs
        };
      }

      userData.count += 1;
      rateLimitStore.set(userId, userData);

      // إضافة العناوين الهيدر الخاصة بالـ Rate Limit
      res.setHeader('X-RateLimit-Limit', maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - userData.count));
      res.setHeader('X-RateLimit-Reset', Math.ceil(userData.resetTime / 1000));

      if (userData.count > maxRequests) {
        logEvent({
          status: 429,
          error: 'Rate Limit Exceeded',
          userId,
          ip: req.ip,
          path: req.originalUrl
        });
        return res.status(429).json({
          error: 'تجاوزت الحد المسموح من الطلبات، يرجى المحاولة لاحقاً'
        });
      }

      // تسجيل طلب ناجح
      logEvent({
        status: 200,
        userId,
        ip: req.ip,
        method: req.method,
        path: req.originalUrl
      });

      next();
    });
  };
}

module.exports = authenticateAndRateLimit;
