import mongoose from "mongoose";
import { Product } from "@shared/schema";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI must be set");
}

// Connect to MongoDB
export async function connectMongoDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    throw error;
  }
}

// Define Product schema
const productSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, required: true },
  category: { type: String, required: true },
  imageUrl: { type: String },
  stock: { type: Number, required: true, default: 0 },
  updatedAt: { type: Date, default: Date.now },
});

productSchema.index({ category: 1 });
productSchema.index({ updatedAt: -1 });

export const ProductModel = mongoose.model<Product>("Product", productSchema);
