import mongoose from "mongoose";

// Esquema que define la estructura, tipos de datos y validaciones de cada documento en la colección de usuarios.
// Los campos con required: true son obligatorios al crear un documento.

const userSchema = new mongoose.Schema({
    // trim elimina espacios innecesarios al inicio y al final del texto
    nombre: { type: String, required: true, trim: true },
    apellido: { type: String, required: true, trim: true },
    // unique crea un índice único en MongoDB para evitar correos duplicados;
    // lowercase lo convierte a minúsculas antes de guardarlo
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Almacena la contraseña encriptada (hash), nunca en texto plano
    password: { type: String, required: true },
    // Cadena vacía por defecto si el usuario no sube imagen de perfil
    avatar: { type: String, default: "" },
    // Rol asignado por defecto al registrarse
    rol: { type: String, default: "user" },
    // Se usa una función flecha para generar la fecha ISO en el momento de crear cada usuario
    createdAt: { type: String, default: () => new Date().toISOString() }
});

// Crea y exporta el modelo "User" a partir de userSchema.
// El tercer parámetro ("users") fuerza el nombre exacto de la colección en MongoDB.
export const User = mongoose.model("User", userSchema, "users");