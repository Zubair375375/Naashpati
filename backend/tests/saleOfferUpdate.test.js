import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";
import mongoose from "mongoose";

const SaleOffer = { findById: jest.fn(), exists: jest.fn(), create: jest.fn() };
const Product = { countDocuments: jest.fn() };

jest.unstable_mockModule("../models/SaleOffer.js", () => ({ default: SaleOffer }));
jest.unstable_mockModule("../models/Product.js", () => ({ default: Product }));
jest.unstable_mockModule("../middleware/auth.js", () => ({
  protect: (req, res, next) => {
    if (!req.headers.authorization) {
      return res.status(401).json({ success: false });
    }
    req.user = { role: req.headers.authorization === "Bearer admin" ? "admin" : "customer" };
    next();
  },
  authorize: (...roles) => (req, res, next) =>
    roles.includes(req.user.role) ? next() : res.status(403).json({ success: false }),
}));
jest.unstable_mockModule("../middleware/cache.js", () => ({
  invalidateCacheOnSuccess: () => (req, res, next) => next(),
}));

const { default: routes } = await import("../routes/saleOffers.js");
const app = express();
app.use(express.json());
app.use("/api/sale-offers", routes);

const id = new mongoose.Types.ObjectId().toString();
const productId = new mongoose.Types.ObjectId().toString();
const payload = {
  saleName: "Updated Sale",
  saleNameColor: "#123456",
  productName: "Glasses",
  productDescription: "New description",
  banner: "/uploads/banner.jpg",
  products: [productId],
  displayOrder: 2,
  enableShadow: true,
  shadowColor: "#abcdef",
  shadowOpacity: 0,
};

describe("sale offer update", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("requires authentication", async () => {
    const response = await request(app).put(`/api/sale-offers/${id}`).send(payload);
    expect(response.status).toBe(401);
    expect(SaleOffer.findById).not.toHaveBeenCalled();
  });

  test("requires an admin", async () => {
    const response = await request(app)
      .put(`/api/sale-offers/${id}`)
      .set("Authorization", "Bearer customer")
      .send(payload);
    expect(response.status).toBe(403);
    expect(SaleOffer.findById).not.toHaveBeenCalled();
  });

  test("updates fields while preserving the original slug and active status", async () => {
    const offer = {
      _id: id,
      slug: "original-sale",
      isActive: false,
      banner: "/uploads/previous.jpg",
      save: jest.fn().mockResolvedValue(),
      populate: jest.fn().mockImplementation(function () { return this; }),
    };
    SaleOffer.findById.mockResolvedValue(offer);
    Product.countDocuments.mockResolvedValue(1);

    const response = await request(app)
      .put(`/api/sale-offers/${id}`)
      .set("Authorization", "Bearer admin")
      .send({ ...payload, isActive: true, slug: "changed" });

    expect(response.status).toBe(200);
    expect(offer.save).toHaveBeenCalledTimes(1);
    expect(response.body.data).toMatchObject({
      ...payload,
      slug: "original-sale",
      isActive: false,
      productNameColor: "#393939",
      productDescriptionColor: "#383838",
    });
  });

  test("rejects a nonexistent product without saving", async () => {
    const offer = { save: jest.fn() };
    SaleOffer.findById.mockResolvedValue(offer);
    Product.countDocuments.mockResolvedValue(0);

    const response = await request(app)
      .put(`/api/sale-offers/${id}`)
      .set("Authorization", "Bearer admin")
      .send(payload);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Sales can only include existing products");
    expect(offer.save).not.toHaveBeenCalled();
  });

  test("returns 404 for an offer that no longer exists", async () => {
    SaleOffer.findById.mockResolvedValue(null);
    const response = await request(app)
      .put(`/api/sale-offers/${id}`)
      .set("Authorization", "Bearer admin")
      .send(payload);
    expect(response.status).toBe(404);
  });

  test("still creates offers with the shared validation", async () => {
    const offer = { populate: jest.fn().mockResolvedValue({ ...payload }) };
    SaleOffer.exists.mockResolvedValue(false);
    SaleOffer.create.mockResolvedValue(offer);
    Product.countDocuments.mockResolvedValue(1);

    const response = await request(app)
      .post("/api/sale-offers")
      .set("Authorization", "Bearer admin")
      .send(payload);

    expect(response.status).toBe(201);
    expect(SaleOffer.create).toHaveBeenCalledWith(
      expect.objectContaining({ ...payload, slug: "updated-sale", isActive: true }),
    );
  });
});
