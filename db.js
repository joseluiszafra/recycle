import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { User } from "./models/User.js";
import { Product } from "./models/Product.js";

export async function conectarDB(){
    try {
        await mongoose.connect(process.env.MONGO_URL, {
            dbName: "recycle"
        });
        console.log("Conectado a MongoDB con Mongoose");
    } catch (error) {
        console.error("Error al conectar a MongoDB:", error);
        process.exit(1);
    }
}

// --- USUARIOS ---

export async function buscarUsuario(email){
    try {
        return await User.findOne({ email });
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function leerUsuario(id){
    try {
        return await User.findOne({ _id : id }).select("-password");
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function crearUsuario(objUsuario){
    try {
        const nuevoUsuario = await User.create(objUsuario);
        return nuevoUsuario._id;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function borrarUsuario(id){
    try {
        const { deletedCount } = await User.deleteOne({ _id : id });
        return deletedCount;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function actualizarUsuario(id,objCambios){
    try {
        const { modifiedCount, matchedCount } = await User.updateOne(
            { _id : id },
            { $set : objCambios }
        );
        return { modifiedCount, matchedCount };
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// --- PRODUCTOS ---

export async function leerProductos(){
    try {
        return await Product.find();
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function leerProductosDeUsuario(creadoPor){
    try {
        return await Product.find({ creadoPor });
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function leerUnProducto(id){
    try {
        return await Product.findById(id);
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function crearProducto(objProducto){
    try {
        const nuevoProducto = await Product.create(objProducto);
        return nuevoProducto._id;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function borrarProducto(id){
    try {
        const { deletedCount } = await Product.deleteOne({ _id : id });
        return deletedCount;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

export async function actualizarProducto(id,objCambios){
    try {
        const { modifiedCount, matchedCount } = await Product.updateOne(
            { _id : id },
            { $set : objCambios }
        );
        return { modifiedCount, matchedCount };
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}