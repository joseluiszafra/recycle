import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    titulo: { type: String, required: true, trim: true },
    descripcion: { type: String, required: true },
    precio: { type: Number, required: true },
    categoria: { type: String, required: true },
    estado: { type: String, required: true },
    imagenes: { type: [String], default: [] },
    metodoEntrega: { type: [String], default: [] },
    disponible: { type: Boolean, default: true },
    creadoPor: { type: String, required: true },
    createdAt: { type: String, default: () => new Date().toISOString() }
});

export const Product = mongoose.model("Product", productSchema, "products");