import express from "express";
import mongoose from "mongoose";
import NewArrivalItem from "../models/NewArrivalItem.js";
import { protect, authorize } from "../middleware/auth.js";
import { invalidateCacheOnSuccess } from "../middleware/cache.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const items = await NewArrivalItem.find().sort({ createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

router.post(
  "/",
  protect,
  authorize("admin"),
  invalidateCacheOnSuccess(["home", "products"]),
  async (req, res) => {
    try {
      const { productId, title, image } = req.body;

      if (!mongoose.isValidObjectId(productId) || !image) {
        return res
          .status(400)
          .json({ success: false, error: "Product and image are required" });
      }

      const item = await NewArrivalItem.create({
        productId,
        title: String(title || "").trim() || "New Arrival",
        image,
      });
      res.status(201).json({ success: true, data: item });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  },
);

router.delete(
  "/:id",
  protect,
  authorize("admin"),
  invalidateCacheOnSuccess(["home", "products"]),
  async (req, res) => {
    try {
      const item = await NewArrivalItem.findByIdAndDelete(req.params.id);
      if (!item) {
        return res
          .status(404)
          .json({ success: false, error: "New arrival item not found" });
      }
      res.json({ success: true, data: {} });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, error: "Server error" });
    }
  },
);

export default router;
