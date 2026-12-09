import Product from "../models/Product.js";

test("validates a guest review without an account", () => {
  const product = new Product({
    reviews: [{ rating: 5, comment: "A great product" }],
  });

  expect(product.validateSync("reviews")).toBeUndefined();
  expect(product.reviews[0].user).toBeNull();
});
