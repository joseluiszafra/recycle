// Carga las variables de entorno definidas en el archivo .env en process.env
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import { User } from "./models/User.js";
import { Product } from "./models/Product.js";

// Establece la conexión persistente con MongoDB mediante Mongoose.
// A diferencia del driver nativo, Mongoose gestiona un pool de conexiones reutilizable, por lo que no hace falta abrir y cerrar en cada consulta.

export async function conectarDB(){
    try {
        // Fuerza el uso de la base de datos "recycle" aunque no figure en la URL de MONGO_URL
        await mongoose.connect(process.env.MONGO_URL, {
            dbName: "recycle"
        });
        console.log("Conectado a MongoDB con Mongoose");
    } catch (error) {
        console.error("Error al conectar a MongoDB:", error);
        // Detiene el proceso de Node con código de error si no hay conexión a la BBDD
        process.exit(1);
    }
}

// --- USUARIOS ---

// Busca un usuario por su email y devuelve el documento completo (incluida la contraseña).
export async function buscarUsuario(email){
    try {
        return await User.findOne({ email });
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Obtiene un usuario por su ID excluyendo el campo password de la respuesta.
export async function leerUsuario(id){
    try {
        // .select("-password") evita exponer el hash de la contraseña
        return await User.findOne({ _id : id }).select("-password");
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Crea un nuevo usuario en la colección y devuelve el _id generado por MongoDB.
export async function crearUsuario(objUsuario){
    try {
        const nuevoUsuario = await User.create(objUsuario);
        return nuevoUsuario._id;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Elimina un usuario por su ID y devuelve cuántos documentos se borraron (0 o 1).
export async function borrarUsuario(id){
    try {
        const { deletedCount } = await User.deleteOne({ _id : id });
        return deletedCount;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Actualiza únicamente los campos indicados en objCambios para el usuario con ese ID.
// Devuelve modifiedCount (si cambió algún valor) y matchedCount (si el documento existía).
export async function actualizarUsuario(id,objCambios){
    try {
        // $set modifica solo las propiedades recibidas sin sobrescribir el resto del documento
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

// Recupera todos los documentos de la colección de productos.
export async function leerProductos(){
    try {
        return await Product.find();
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Recupera todos los productos cuyo campo creadoPor coincida con el ID del usuario indicado.
export async function leerProductosDeUsuario(creadoPor){
    try {
        return await Product.find({ creadoPor });
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Busca un único producto por su _id y devuelve el documento o null si no existe.
export async function leerUnProducto(id){
    try {
        return await Product.findOne({ _id : id });
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Inserta un nuevo producto en la colección y devuelve el _id generado.
export async function crearProducto(objProducto){
    try {
        const nuevoProducto = await Product.create(objProducto);
        return nuevoProducto._id;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Elimina un producto por su ID y devuelve el número de documentos eliminados (0 o 1).
export async function borrarProducto(id){
    try {
        const { deletedCount } = await Product.deleteOne({ _id : id });
        return deletedCount;
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}

// Actualiza solo los campos presentes en objCambios del producto especificado.
// Devuelve modifiedCount (campos alterados) y matchedCount (si se encontró el producto).
export async function actualizarProducto(id,objCambios){
    try {
        // $set preserva intactos los campos del producto que no vengan en objCambios
        const { modifiedCount, matchedCount } = await Product.updateOne(
            { _id : id },
            { $set : objCambios }
        );
        return { modifiedCount, matchedCount };
    } catch (error) {
        throw { error: "error en la bbdd" };
    }
}