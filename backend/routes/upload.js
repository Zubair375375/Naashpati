import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { fileURLToPath } from "url";
import {
  uploadImage,
  uploadVideo,
  uploadAvatar,
  deleteImage,
} from "../controllers/uploadController.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MAX_GIF_UPLOAD_BYTES = 30 * 1024 * 1024;

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Save files to /uploads with unique names
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_GIF_UPLOAD_BYTES },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"), false);
    }
  },
});

const videoUpload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("video/")) {
      cb(null, true);
    } else {
      cb(new Error("Only video files are allowed"), false);
    }
  },
});

const reviewMediaExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
};

const guestReviewUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${reviewMediaExtensions[file.mimetype]}`;
      cb(null, uniqueName);
    },
  }),
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (
      Object.prototype.hasOwnProperty.call(reviewMediaExtensions, file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(new Error("Unsupported review media type"), false);
    }
  },
}).single("file");

const reviewUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many review uploads. Please try again in 15 minutes.",
  },
});

const matchesReviewMedia = (type, header) => {
  switch (type) {
    case "image/jpeg":
      return header.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    case "image/png":
      return header
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case "image/gif":
      return ["GIF87a", "GIF89a"].includes(
        header.subarray(0, 6).toString("ascii"),
      );
    case "image/webp":
      return (
        header.subarray(0, 4).toString("ascii") === "RIFF" &&
        header.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "video/mp4":
      return header.subarray(4, 8).toString("ascii") === "ftyp";
    case "video/quicktime":
      return ["ftyp", "moov", "mdat", "wide"].includes(
        header.subarray(4, 8).toString("ascii"),
      );
    case "video/webm":
      return header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    default:
      return false;
  }
};

router.post(
  "/review",
  reviewUploadLimiter,
  (req, res, next) => {
    guestReviewUpload(req, res, (error) => {
      if (error) {
        return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
          success: false,
          error:
            error.code === "LIMIT_FILE_SIZE"
              ? "Guest review uploads must be 30MB or less"
              : error.message,
        });
      }
      next();
    });
  },
  async (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file uploaded" });
    }

    try {
      const file = await fs.promises.open(req.file.path, "r");
      let header;
      try {
        const buffer = Buffer.alloc(16);
        const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
        header = buffer.subarray(0, bytesRead);
      } finally {
        await file.close();
      }

      if (!matchesReviewMedia(req.file.mimetype, header)) {
        await fs.promises.unlink(req.file.path);
        return res.status(400).json({
          success: false,
          error: "File content does not match the review media type",
        });
      }

      if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is required for guest review uploads");
      }

      const sendJson = res.json.bind(res);
      res.json = (body) => {
        if (body.success && body.data?.url && body.data?.public_id) {
          const mediaType = req.file.mimetype.startsWith("image/")
            ? "image"
            : "video";
          const uploadToken = jwt.sign(
            { url: body.data.url, public_id: body.data.public_id, mediaType },
            process.env.JWT_SECRET,
            { audience: "guest-review-media", expiresIn: "30m" },
          );
          body.data.uploadToken = uploadToken;
        }
        return sendJson(body);
      };

      return req.file.mimetype.startsWith("image/")
        ? uploadImage(req, res)
        : uploadVideo(req, res);
    } catch (error) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (cleanupError) {
        console.error("Failed to remove review upload:", cleanupError);
      }
      return next(error);
    }
  },
);

router.post("/", protect, upload.single("image"), uploadImage);
router.post("/avatar", protect, upload.single("image"), uploadAvatar);
router.post("/video", protect, videoUpload.single("video"), uploadVideo);
router.delete("/:filename", protect, authorize("admin"), deleteImage);

export default router;
