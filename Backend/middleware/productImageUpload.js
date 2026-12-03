import multer from 'multer';

const uploadProductImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, callback) => {
    if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) return callback(null, true);
    const error = new Error('Choose JPG, PNG, or WEBP product images');
    error.status = 400;
    callback(error);
  },
});

export default uploadProductImages;
