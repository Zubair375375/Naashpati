import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const userId = new mongoose.Types.ObjectId();
const Product = { findById: jest.fn() };

jest.unstable_mockModule("../models/Product.js", () => ({
  default: Product,
}));

const mockUser = {
  _id: userId,
  firstName: "Test",
  lastName: "Customer",
  email: "customer@example.com",
};

jest.unstable_mockModule("../middleware/auth.js", () => ({
  protect: (req, res, next) => {
    req.user = mockUser;
    next();
  },
  optionalProtect: (req, res, next) => {
    if (req.headers.authorization === "Bearer test-token") {
      req.user = mockUser;
    }
    next();
  },
  authorize: () => (req, res, next) => next(),
}));

const { default: productRoutes } = await import("../routes/products.js");
const app = express();
app.use(express.json());
app.use("/api/products", productRoutes);

describe("product review routes", () => {
  const productId = new mongoose.Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("accepts a review without a title", async () => {
    const product = {
      reviews: [],
      calculateAverageRating: jest.fn(),
      save: jest.fn().mockResolvedValue(),
    };
    Product.findById.mockResolvedValue(product);

    const response = await request(app)
      .post(`/api/products/${productId}/reviews`)
      .set("Authorization", "Bearer test-token")
      .send({ rating: 5, comment: "A great product" });

    expect(response.status).toBe(201);
    expect(product.reviews).toEqual([
      expect.objectContaining({
        title: "",
        comment: "A great product",
        user: userId,
      }),
    ]);
  });

  test("accepts an anonymous review without allowing a forged name", async () => {
    const product = {
      reviews: [],
      calculateAverageRating: jest.fn(),
      save: jest.fn().mockResolvedValue(),
    };
    Product.findById.mockResolvedValue(product);

    const response = await request(app)
      .post(`/api/products/${productId}/reviews`)
      .send({
        rating: 4,
        comment: "A good product",
        displayName: "Someone else",
      });

    expect(response.status).toBe(201);
    expect(product.reviews).toEqual([
      expect.objectContaining({ user: null, displayName: "", email: "" }),
    ]);
  });

  test("rejects guest media not matching its upload token", async () => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-review-secret";
    try {
      const uploadToken = jwt.sign(
        { url: "/uploads/real.png", public_id: "real.png", mediaType: "image" },
        process.env.JWT_SECRET,
        { audience: "guest-review-media", expiresIn: "30m" },
      );
      const response = await request(app)
        .post(`/api/products/${productId}/reviews`)
        .send({
          rating: 5,
          comment: "A great product",
          media: {
            url: "/uploads/other.png",
            public_id: "other.png",
            mediaType: "image",
            uploadToken,
          },
        });

      expect(response.status).toBe(400);
      expect(Product.findById).not.toHaveBeenCalled();
    } finally {
      if (previousSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = previousSecret;
    }
  });

  test("accepts a guest review with its signed media upload", async () => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-review-secret";
    try {
      const media = {
        url: "/uploads/review.png",
        public_id: "review.png",
        mediaType: "image",
      };
      const uploadToken = jwt.sign(media, process.env.JWT_SECRET, {
        audience: "guest-review-media",
        expiresIn: "30m",
      });
      const product = {
        reviews: [],
        calculateAverageRating: jest.fn(),
        save: jest.fn().mockResolvedValue(),
      };
      Product.findById.mockResolvedValue(product);

      const response = await request(app)
        .post(`/api/products/${productId}/reviews`)
        .send({
          rating: 5,
          comment: "A great product",
          media: { ...media, uploadToken },
        });

      expect(response.status).toBe(201);
      expect(product.reviews[0]).toEqual(
        expect.objectContaining({ user: null, media }),
      );
    } finally {
      if (previousSecret === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = previousSecret;
    }
  });

  test("keeps the one-review-per-account rule with guest reviews present", async () => {
    const product = {
      reviews: [{ user: null }, { user: userId }],
      save: jest.fn(),
    };
    Product.findById.mockResolvedValue(product);

    const response = await request(app)
      .post(`/api/products/${productId}/reviews`)
      .set("Authorization", "Bearer test-token")
      .send({ rating: 5, comment: "A great product" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Product already reviewed");
    expect(product.save).not.toHaveBeenCalled();
  });

  test("still rejects a title that is supplied but too short", async () => {
    const response = await request(app)
      .post(`/api/products/${productId}/reviews`)
      .send({ rating: 5, title: "Hi", comment: "A great product" });

    expect(response.status).toBe(400);
    expect(response.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ msg: "Review title must be between 3 and 100 characters" }),
      ]),
    );
    expect(Product.findById).not.toHaveBeenCalled();
  });
});
