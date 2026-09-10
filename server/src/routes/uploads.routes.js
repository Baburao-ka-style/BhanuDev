import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { ApiError } from '../middleware/errors.js';

const router = Router();

router.post('/', requireAuth, requireAdmin, uploadImage.single('file'), (req, res, next) => {
  if (!req.file) return next(new ApiError(400, 'No file received under field "file"'));
  res.status(201).json({
    url: `/uploads/${req.file.filename}`,
    size: req.file.size,
    mimeType: req.file.mimetype,
  });
});

export default router;
