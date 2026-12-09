import { jest } from "@jest/globals";
import express from "express";
import fs from "fs";
import jwt from "jsonwebtoken";
import request from "supertest";

const uploadFile = async (req, res) => {
  const filename = req.file.filename;
  await fs.promises.unlink(req.file.path);
  return res.json({
    success: true,
    data: { url: `/uploads/${filename}`, public_id: filename },
  });
};

jest.unstable_mockModule("../controllers/uploadController.js", () => ({
  uploadImage: uploadFile,
  uploadVideo: uploadFile,
  uploadAvatar: jest.fn(),
  deleteImage: jest.fn(),
}));

jest.unstable_mockModule("../middleware/auth.js", () => ({
  protect: (req, res) => res.status(401).json({ error: "Not authorized" }),
  authorize: () => (req, res, next) => next(),
}));

const { default: uploadRoutes } = await import("../routes/upload.js");
const app = express();
app.use("/api/upload", uploadRoutes);

describe("guest review uploads", () => {
  let previousSecret;

  beforeAll(() => {
    previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-review-secret";
  });

  afterAll(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  test.each([
    ["image/png", "image.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), "image"],
    ["video/mp4", "video.mp4", Buffer.from([0, 0, 0, 16, 0x66, 0x74, 0x79, 0x70]), "video"],
  ])("accepts %s and signs its media reference", async (type, filename, data, mediaType) => {
    const response = await request(app)
      .post("/api/upload/review")
      .attach("file", data, { filename, contentType: type });

    expect(response.status).toBe(200);
    expect(jwt.verify(response.body.data.uploadToken, process.env.JWT_SECRET, {
      audience: "guest-review-media",
    })).toEqual(expect.objectContaining({
      url: response.body.data.url,
      public_id: response.body.data.public_id,
      mediaType,
    }));
  });

  test("rejects content that does not match the advertised type", async () => {
    const response = await request(app)
      .post("/api/upload/review")
      .attach("file", Buffer.from("<html>not an image</html>"), {
        filename: "image.png",
        contentType: "image/png",
      });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/does not match/);
  });

  test("keeps the general upload route protected", async () => {
    const response = await request(app).post("/api/upload");
    expect(response.status).toBe(401);
  });
});
