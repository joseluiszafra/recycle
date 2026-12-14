import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    nombre: { type: String, required: true, trim: true },
    apellido: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    avatar: { type: String, default: "" },
    rol: { type: String, default: "user" },
    createdAt: { type: String, default: () => new Date().toISOString() }
});

export const User = mongoose.model("User", userSchema, "users");