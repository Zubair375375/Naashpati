import mongoose from "mongoose";

const newArrivalItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required"],
    },
    title: {
      type: String,
      trim: true,
      maxlength: [100, "Title cannot be more than 100 characters"],
      default: "New Arrival",
    },
    image: {
      type: String,
      required: [true, "Image is required"],
      trim: true,
    },
  },
  { timestamps: true },
);

const NewArrivalItem = mongoose.model("NewArrivalItem", newArrivalItemSchema);

export default NewArrivalItem;
