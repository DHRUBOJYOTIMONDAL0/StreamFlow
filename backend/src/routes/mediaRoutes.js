import { Router } from 'express';
import { uploadVideo } from '../middleware/upload.js';
const router = Router();
router.post('/upload', uploadVideo.single('video'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a video file first.' });
  res.status(201).json({
    media: { type: 'local', kind: 'local', title: req.file.originalname, url: `/media/${encodeURIComponent(req.file.filename)}`, size: req.file.size, mimeType: req.file.mimetype }
  });
});
export default router;
