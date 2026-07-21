const { S3Client } = require('@aws-sdk/client-s3');
const multer = require('multer');
const multerS3 = require('multer-s3');
require('dotenv').config();

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const upload = multer({
  storage: multerS3({
    s3: s3,
    bucket: process.env.R2_BUCKET_NAME,
    // Use file.mimetype directly — AUTO_CONTENT_TYPE consumes the stream
    // and causes large video uploads to hang indefinitely
    contentType: (req, file, cb) => cb(null, file.mimetype),
    metadata: function (req, file, cb) {
      cb(null, { fieldName: file.fieldname });
    },
    key: function (req, file, cb) {
      const filename = Date.now() + '-' + file.originalname.replace(/\s+/g, '-');
      cb(null, filename);
    }
  }),
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB
});

module.exports = { s3, upload };
