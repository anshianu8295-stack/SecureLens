import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'node:url';

const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDirectory,
    filename: (req, file, cb) =>
      cb(
        null,
        Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(file.originalname),
      ),
  }),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    if (/image\/(jpeg|png|webp)/.test(file.mimetype)) return cb(null, true);
    const err = new Error('Only jpg, png, webp images are allowed');
    err.status = 400;
    cb(err);
  },
});

export default upload;
