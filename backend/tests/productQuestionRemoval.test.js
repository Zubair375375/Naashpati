import express from "express";
import request from "supertest";
import Product from "../models/Product.js";
import productRoutes from "../routes/products.js";

const app = express();
app.use(express.json());
app.use("/api/products", productRoutes);

describe("product questions removal", () => {
  const productId = "507f1f77bcf86cd799439011";
  const questionId = "507f1f77bcf86cd799439012";

  test("does not define questions on the product schema", () => {
    expect(Product.schema.path("questions")).toBeUndefined();
  });

  test.each([
    ["post", `/${productId}/questions`],
    ["patch", `/${productId}/questions/${questionId}/answer`],
    ["delete", `/${productId}/questions/${questionId}/answer`],
    ["delete", `/${productId}/questions/${questionId}`],
  ])("returns 404 for the removed %s %s endpoint", async (method, path) => {
    const response = await request(app)[method](`/api/products${path}`);
    expect(response.status).toBe(404);
  });

  test.each([
    ["delete", `/${productId}/reviews/${questionId}`],
  ])("keeps the protected %s %s endpoint", async (method, path) => {
    const response = await request(app)[method](`/api/products${path}`);
    expect(response.status).toBe(401);
  });
});
