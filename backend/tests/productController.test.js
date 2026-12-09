import { jest } from "@jest/globals";
import mongoose from "mongoose";

const Product = {
  find: jest.fn(),
  findById: jest.fn(),
};

const ProductMetric = {
  find: jest.fn(),
};

const getStockTotalsByProductIds = jest.fn().mockResolvedValue(new Map());
const attachComputedStock = jest.fn((product) => product);

jest.unstable_mockModule("../models/Product.js", () => ({
  default: Product,
}));

jest.unstable_mockModule("../models/ProductMetric.js", () => ({
  default: ProductMetric,
}));

jest.unstable_mockModule("../services/inventoryService.js", () => ({
  adjustStockToTarget: jest.fn(),
  attachComputedStock,
  createBatchRecord: jest.fn(),
  getStockTotalsByProductIds,
}));

const { createProductReview, getProduct, getCollectionBestsellerProductIds } =
  await import("../controllers/productController.js");

describe("product review submission", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("uses account details when the review form omits name and email", async () => {
    const userId = new mongoose.Types.ObjectId();
    const product = {
      reviews: [],
      calculateAverageRating: jest.fn(),
      save: jest.fn().mockResolvedValue(),
    };
    Product.findById.mockResolvedValue(product);

    const req = {
      params: { id: String(new mongoose.Types.ObjectId()) },
      user: {
        _id: userId,
        firstName: "Test",
        lastName: "Customer",
        email: "customer@example.com",
      },
      body: { rating: 5, title: "Great", comment: "A great product" },
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };

    await createProductReview(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(product.reviews).toEqual([
      expect.objectContaining({
        user: userId,
        displayName: "Test Customer",
        email: "customer@example.com",
      }),
    ]);
    expect(product.save).toHaveBeenCalled();
  });
});

describe("product review display", () => {
  test("loads only reviewer names for existing reviews", async () => {
    const productId = new mongoose.Types.ObjectId();
    const product = {
      _id: productId,
      isActive: true,
      reviews: [
        {
          displayName: "",
          user: { firstName: "Test", lastName: "Customer" },
        },
      ],
      populate: jest.fn().mockResolvedValue(),
    };
    Product.findById.mockResolvedValue(product);
    const res = { json: jest.fn() };

    await getProduct({ params: { id: String(productId) } }, res);

    expect(product.populate).toHaveBeenCalledWith(
      "reviews.user",
      "firstName lastName",
    );
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: expect.objectContaining({ reviews: product.reviews }),
    });
  });
});

describe("productController collection bestseller filtering", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("uses sales metrics to choose bestseller products in a collection", async () => {
    const idA = new mongoose.Types.ObjectId();
    const idB = new mongoose.Types.ObjectId();

    Product.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([{ _id: idA }, { _id: idB }]),
      }),
    });
    ProductMetric.find.mockReturnValue({
      distinct: jest.fn().mockResolvedValue([idA]),
    });

    const result = await getCollectionBestsellerProductIds({
      isActive: true,
      status: { $ne: "draft" },
      productCollection: "male",
    });

    expect(Product.find).toHaveBeenCalledWith({
      isActive: true,
      status: { $ne: "draft" },
      productCollection: "male",
    });

    expect(ProductMetric.find).toHaveBeenCalledWith({
      productId: { $in: [idA, idB] },
      totalSales: { $gte: 2 },
    });

    expect(result).toEqual([String(idA)]);
  });

  test("returns an empty result when a gender collection has no valid bestseller sales", async () => {
    const idA = new mongoose.Types.ObjectId();

    Product.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([{ _id: idA }]),
      }),
    });
    ProductMetric.find.mockReturnValue({
      distinct: jest.fn().mockResolvedValue([]),
    });

    const result = await getCollectionBestsellerProductIds({
      productCollection: "female",
    });

    expect(result).toEqual([]);
  });
});
