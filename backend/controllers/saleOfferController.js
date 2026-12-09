import mongoose from "mongoose";
import SaleOffer from "../models/SaleOffer.js";
import Product from "../models/Product.js";

class SaleOfferValidationError extends Error {}

const slugify = (value = "") =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const buildUniqueSlug = async (name, currentId = null) => {
  const base = slugify(name) || "sale";
  let slug = base;
  let suffix = 1;

  while (
    await SaleOffer.exists({
      slug,
      ...(currentId ? { _id: { $ne: currentId } } : {}),
    })
  ) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }

  return slug;
};

const normalizeProductIds = (value) => {
  const ids = Array.isArray(value) ? value : [];
  return [...new Set(ids.map((id) => String(id || "").trim()).filter(Boolean))];
};

const normalizeHexColor = (value, fallback) => {
  const normalized = String(value || "")
    .trim()
    .toLowerCase();
  return /^#[0-9a-f]{6}$/.test(normalized) ? normalized : fallback;
};

const normalizeShadowOpacity = (value, fallback = 35) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.max(0, Math.min(100, Math.round(parsed)));
};

const validateExistingProducts = async (productIds) => {
  if (productIds.length === 0) {
    throw new SaleOfferValidationError("Please select at least one product for this sale");
  }

  const invalidId = productIds.find(
    (id) => !mongoose.Types.ObjectId.isValid(id),
  );
  if (invalidId) {
    throw new SaleOfferValidationError("One or more selected products are invalid");
  }

  const count = await Product.countDocuments({ _id: { $in: productIds } });
  if (count !== productIds.length) {
    throw new SaleOfferValidationError("Sales can only include existing products");
  }
};

export const getSaleOffers = async (req, res) => {
  try {
    const offers = await SaleOffer.find({ isActive: true })
      .sort({ displayOrder: 1, createdAt: -1 })
      .select(
        "saleName saleNameColor productName productNameColor productDescription productDescriptionColor name slug banner displayOrder enableShadow shadowColor shadowOpacity products createdAt",
      );

    res.json({ success: true, data: offers });
  } catch (error) {
    res.status(500).json({ success: false, error: "Server error" });
  }
};

export const getAllSaleOffers = async (req, res) => {
  try {
    const offers = await SaleOffer.find()
      .sort({ displayOrder: 1, createdAt: -1 })
      .populate(
        "products",
        "name image thumbnail price salePrice stock isActive",
      );

    res.json({ success: true, data: offers });
  } catch (error) {
    res.status(500).json({ success: false, error: "Server error" });
  }
};

export const getSaleOffer = async (req, res) => {
  try {
    const identifier = String(req.params.id || "").trim();
    const query = mongoose.Types.ObjectId.isValid(identifier)
      ? { $or: [{ _id: identifier }, { slug: identifier }] }
      : { slug: identifier };

    const offer = await SaleOffer.findOne({
      ...query,
      isActive: true,
    }).populate({
      path: "products",
      match: { isActive: true, status: "published" },
    });

    if (!offer) {
      return res
        .status(404)
        .json({ success: false, error: "Sale offer not found" });
    }

    res.json({ success: true, data: offer });
  } catch (error) {
    res.status(500).json({ success: false, error: "Server error" });
  }
};

const parseSaleOffer = async (body) => {
  const saleName = String(body.saleName || "").trim();
  const productName = String(body.productName || "").trim();
  const productDescription = String(body.productDescription || "").trim();
  const saleNameColor = normalizeHexColor(body.saleNameColor, "#000000");
  const productNameColor = normalizeHexColor(body.productNameColor, "#393939");
  const productDescriptionColor = normalizeHexColor(body.productDescriptionColor, "#383838");
  const banner = String(body.banner || "").trim();
  const displayOrder = Number(body.displayOrder || 0);
  const enableShadow = Boolean(body.enableShadow);
  const shadowColor = normalizeHexColor(body.shadowColor, "#000000");
  const shadowOpacity = normalizeShadowOpacity(body.shadowOpacity, 35);
  const products = normalizeProductIds(body.products);

  if (saleName.length < 2 || saleName.length > 100) {
    throw new SaleOfferValidationError("Sale name must be between 2 and 100 characters");
  }
  if (productName.length > 100) {
    throw new SaleOfferValidationError("Product name cannot be more than 100 characters");
  }
  if (productDescription.length > 500) {
    throw new SaleOfferValidationError("Product description cannot be more than 500 characters");
  }
  if (!banner) {
    throw new SaleOfferValidationError("Sale banner is required");
  }

  await validateExistingProducts(products);

  return {
    saleName,
    saleNameColor,
    productName,
    productNameColor,
    productDescription,
    productDescriptionColor,
    banner,
    products,
    displayOrder,
    enableShadow,
    shadowColor,
    shadowOpacity,
  };
};

export const createSaleOffer = async (req, res) => {
  try {
    const fields = await parseSaleOffer(req.body);
    const offer = await SaleOffer.create({
      ...fields,
      slug: await buildUniqueSlug(fields.saleName),
      isActive:
        req.body.isActive === undefined ? true : Boolean(req.body.isActive),
    });

    const populated = await offer.populate(
      "products",
      "name image thumbnail price salePrice stock isActive",
    );

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message || "Failed to create sale offer",
    });
  }
};

export const updateSaleOffer = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, error: "Invalid sale offer ID" });
  }

  try {
    const offer = await SaleOffer.findById(req.params.id);
    if (!offer) {
      return res.status(404).json({ success: false, error: "Sale offer not found" });
    }

    const fields = await parseSaleOffer(req.body);
    Object.assign(offer, fields);
    await offer.save();
    const populated = await offer.populate(
      "products",
      "name image thumbnail price salePrice stock isActive",
    );
    res.json({ success: true, data: populated });
  } catch (error) {
    if (error instanceof SaleOfferValidationError || error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ success: false, error: error.message });
    }
    console.error("[Sale offers] Update failed:", error);
    res.status(500).json({ success: false, error: "Failed to update sale offer" });
  }
};

export const deleteSaleOffer = async (req, res) => {
  try {
    const offer = await SaleOffer.findById(req.params.id);

    if (!offer) {
      return res
        .status(404)
        .json({ success: false, error: "Sale offer not found" });
    }

    await offer.deleteOne();

    res.json({ success: true, message: "Sale offer deleted" });
  } catch (error) {
    res.status(500).json({ success: false, error: "Server error" });
  }
};
