import mongoose from "mongoose";

//  Esquema que define la estructura, tipos de datos y validaciones de cada documento en la colección de productos.
//  Los campos con required: true son obligatorios al crear un documento.

const productSchema = new mongoose.Schema({
    // trim elimina los espacios en blanco sobrantes al inicio y al final
    titulo: { type: String, required: true, trim: true },
    descripcion: { type: String, required: true },
    precio: { type: Number, required: true },
    categoria: { type: String, required: true },
    estado: { type: String, required: true },
    // Listas de texto; si no se envían al crear el producto, se guardan como arrays vacíos
    imagenes: { type: [String], default: [] },
    metodoEntrega: { type: [String], default: [] },
    // Indica si el producto sigue disponible (activo por defecto al publicarse)
    disponible: { type: Boolean, default: true },
    // ID del usuario creador del producto, almacenado como cadena de texto
    creadoPor: { type: String, required: true },
    // Se usa una función flecha para generar la fecha ISO al crear cada documento, no al iniciar el servidor
    createdAt: { type: String, default: () => new Date().toISOString() }
});

// Crea y exporta el modelo "Product" a partir de productSchema.
// El tercer parámetro ("products") fuerza el nombre exacto de la colección en MongoDB.
export const Product = mongoose.model("Product", productSchema, "products");