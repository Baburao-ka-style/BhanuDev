import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import { ApiError } from './errors.js';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/avif', '.avif'],
  ['image/gif', '.gif'],
  ['image/svg+xml', '.svg'],
]);

const DOCUMENTS = new Map([['application/pdf', '.pdf']]);

const diskStorage = (allowed) => multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Ignore the client-supplied filename entirely — it is attacker-controlled.
  // The extension comes from the mime type we accepted, never from the name.
  filename: (req, file, cb) => {
    const ext = allowed.get(file.mimetype) ?? '.bin';
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
  },
});

const uploader = (allowed, maxBytes, kind) => multer({
  storage: diskStorage(allowed),
  limits: { fileSize: maxBytes, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!allowed.has(file.mimetype)) {
      return cb(new ApiError(415, `Unsupported ${kind} type: ${file.mimetype}`));
    }
    cb(null, true);
  },
});

export const uploadImage = uploader(IMAGES, 5 * 1024 * 1024, 'image');

/* A brochure is a different kind of object from a hero photograph: PDFs only,
   and a higher ceiling, because a print-quality brochure does not fit in 5 MB.
   Kept as its own uploader so raising it never loosens what an image may be. */
export const uploadDocument = uploader(DOCUMENTS, 25 * 1024 * 1024, 'document');
