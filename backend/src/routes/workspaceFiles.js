import express from 'express';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const WORKSPACE_ROOT = path.resolve(process.env.WORKSPACE_DIR || 'E:\\XERIF-AI AGENT\\workspace');

router.get('/file', (req, res) => {
  const requestedPath = String(req.query.path || '');
  const download = req.query.download === '1';

  if (!requestedPath) {
    return res.status(400).json({ error: 'مسار الملف مطلوب.' });
  }

  const resolvedPath = path.resolve(requestedPath);

  // حماية أمنية: السماح فقط بالملفات الموجودة داخل مجلد المشروع أو مساحة العمل
  const allowedBase = path.resolve('E:\\XERIF-AI AGENT');
  if (!resolvedPath.startsWith(allowedBase) && !resolvedPath.startsWith(WORKSPACE_ROOT)) {
    return res.status(403).json({ error: 'غير مصرح بالوصول إلى هذا المسار.' });
  }

  if (!fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'الملف غير موجود.' });
  }

  if (download) {
    return res.download(resolvedPath);
  }
  return res.sendFile(resolvedPath);
});

export default router;