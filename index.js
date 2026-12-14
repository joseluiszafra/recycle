import dotenv from "dotenv";
dotenv.config();
//--------------------------
import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import cors from "cors";
import {
    conectarDB,
    leerProductos,
    leerUnProducto,
    leerProductosDeUsuario,
    crearProducto,
    borrarProducto,
    actualizarProducto,
    leerUsuario,
    crearUsuario,
    borrarUsuario,
    actualizarUsuario,
    buscarUsuario
} from "./db.js";

function autorizar(peticion, respuesta, siguiente) {
    let { authorization } = peticion.headers;

    if (authorization == undefined) {
        return respuesta.status(401).json({ error: "No se proporcionó un token de autorización" });
    }

    let token = authorization.split(" ");

    if (token.length !== 2 || token[0] !== "Bearer") {
        return respuesta.status(401).json({ error: "El formato del token debe ser 'Bearer <token>'" });
    }

    jwt.verify(token[1], process.env.SECRET, (error, datos) => {
        if (error) {
            return respuesta.status(401).json({ error: "Token inválido o expirado" });
        }

        peticion.id = datos.id;
        siguiente();
    });
}

const servidor = express();

servidor.use(cors());
servidor.use(express.json());

servidor.post("/login", async (peticion, respuesta, siguiente) => {
    let { email, password } = peticion.body;

    if (email == undefined || password == undefined) {
        return siguiente("Debes introducir el email y la contraseña");
    }

    try {
        let usuario = await buscarUsuario(email);

        if (!usuario) {
            return respuesta.status(401).json({ error: "No existe ningún usuario registrado con ese email" });
        }

        let valido = await bcrypt.compare(password.toString(), usuario.password);
        if (!valido) {
            return respuesta.status(403).json({ error: "Contraseña incorrecta" });
        }

        let token = jwt.sign({ id: usuario._id }, process.env.SECRET);
        return respuesta.json({ token });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al iniciar sesión" });
    }
});

servidor.post("/usuarios/nuevo", async (peticion, respuesta, siguiente) => {
    let { nombre, apellido, email, password, avatar, rol } = peticion.body;

    if ([nombre, apellido, email, password, avatar, rol].some(n => n == undefined)) {
        return siguiente("Faltan campos obligatorios (nombre, apellido, email, password, avatar, rol)");
    }

    if (!/^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(nombre.trim())) {
        return siguiente("El nombre solo puede contener letras y un espacio opcional");
    }

    if (!/^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(apellido.trim())) {
        return siguiente("El apellido solo puede contener letras y un espacio opcional");
    }

    if (!/^[a-z0-9._%+-]+@(gmail|hotmail|outlook)\.com$/i.test(email)) {
        return siguiente("El email debe tener un formato válido de gmail.com, hotmail.com u outlook.com");
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(password)) {
        return siguiente("La contraseña debe tener al menos 6 caracteres, una mayúscula, una minúscula y un número");
    }

    try {
        password = await bcrypt.hash(password, 10);
        let createdAt = new Date().toISOString();
        let id = await crearUsuario({ nombre, apellido, email, password, avatar, rol, createdAt });
        respuesta.status(201).json({ id });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al registrar el usuario" });
    }
});

servidor.get("/productos", async (peticion, respuesta) => {
    try {
        let productos = await leerProductos();
        respuesta.json(productos);
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al obtener los productos" });
    }
});

servidor.get("/productos/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del producto no tiene un formato válido");
    }

    try {
        let producto = await leerUnProducto(id);
        if (!producto) {
            return respuesta.status(404).json({ error: "Producto no encontrado" });
        }
        respuesta.json(producto);
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al buscar el producto" });
    }
});

servidor.use(autorizar);

servidor.get("/productosDeUsuario", async (peticion, respuesta) => {
    try {
        let productos = await leerProductosDeUsuario(peticion.id);
        respuesta.json(productos);
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al obtener los productos del usuario" });
    }
});

servidor.get("/usuario", async (peticion, respuesta) => {
    try {
        let usuario = await leerUsuario(peticion.id);
        if (!usuario) {
            return respuesta.status(404).json({ error: "Usuario no encontrado" });
        }
        respuesta.json(usuario);
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al obtener los datos del usuario" });
    }
});

servidor.post("/productos/nuevo", async (peticion, respuesta, siguiente) => {
    let { titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible } = peticion.body;

    if ([titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible].some(n => n == undefined)) {
        return siguiente("Faltan campos obligatorios para crear el producto");
    }

    if (!/^[0-9]+(\.[0-9]{1,2})?$/.test(precio)) {
        return siguiente("El precio debe ser un número válido con un máximo de 2 decimales");
    }

    try {
        let createdAt = new Date().toISOString();
        let creadoPor = peticion.id;
        let id = await crearProducto({
            titulo,
            descripcion,
            precio,
            categoria,
            estado,
            imagenes,
            metodoEntrega,
            disponible,
            creadoPor,
            createdAt
        });
        respuesta.status(201).json({ id });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al crear el producto" });
    }
});

servidor.delete("/productos/borrar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del producto no tiene un formato válido");
    }

    try {
        let cantidad = await borrarProducto(id);

        if (cantidad) {
            return respuesta.sendStatus(204);
        }

        respuesta.status(404).json({ error: "No se encontró el producto que intentas borrar" });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al borrar el producto" });
    }
});

servidor.delete("/usuarios/borrar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del usuario no tiene un formato válido");
    }

    try {
        let cantidad = await borrarUsuario(id);

        if (cantidad) {
            return respuesta.sendStatus(204);
        }

        respuesta.status(404).json({ error: "No se encontró el usuario que intentas borrar" });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al borrar el usuario" });
    }
});

servidor.patch("/productos/actualizar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del producto no tiene un formato válido");
    }

    let { titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible } = peticion.body;
    let hayCambios =
        titulo != undefined ||
        descripcion != undefined ||
        precio != undefined ||
        categoria != undefined ||
        estado != undefined ||
        imagenes != undefined ||
        metodoEntrega != undefined ||
        disponible != undefined;

    if (!hayCambios) {
        return siguiente("Debes enviar al menos un campo para actualizar el producto");
    }

    if (precio != undefined && !/^[0-9]+(\.[0-9]{1,2})?$/.test(precio)) {
        return siguiente("El precio debe ser un número válido con un máximo de 2 decimales");
    }

    let objCambios = {};
    let claves = ["titulo", "descripcion", "precio", "categoria", "estado", "imagenes", "metodoEntrega", "disponible"];

    [titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible].forEach((n, i) => {
        if (n != undefined) {
            objCambios[claves[i]] = n;
        }
    });

    try {
        let { matchedCount } = await actualizarProducto(id, objCambios);

        if (matchedCount) {
            return respuesta.sendStatus(204);
        }
        respuesta.status(404).json({ error: "No se encontró el producto que intentas actualizar" });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al actualizar el producto" });
    }
});

servidor.patch("/usuarios/actualizar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del usuario no tiene un formato válido");
    }

    let { nombre, apellido, email, password, avatar } = peticion.body;
    let hayCambios =
        nombre != undefined ||
        apellido != undefined ||
        email != undefined ||
        password != undefined ||
        avatar != undefined;

    if (!hayCambios) {
        return siguiente("Debes enviar al menos un campo para actualizar el usuario");
    }

    if (nombre != undefined && !/^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(nombre.trim())) {
        return siguiente("El nombre solo puede contener letras y un espacio opcional");
    }

    if (apellido != undefined && !/^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(apellido.trim())) {
        return siguiente("El apellido solo puede contener letras y un espacio opcional");
    }

    if (email != undefined && !/^[a-z0-9._%+-]+@(gmail|hotmail|outlook)\.com$/i.test(email)) {
        return siguiente("El email debe tener un formato válido de gmail.com, hotmail.com u outlook.com");
    }

    if (password != undefined) {
        if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(password)) {
            return siguiente("La contraseña debe tener al menos 6 caracteres, una mayúscula, una minúscula y un número");
        }
        password = await bcrypt.hash(password, 10);
    }

    let objCambios = {};
    let claves = ["nombre", "apellido", "email", "password", "avatar"];

    [nombre, apellido, email, password, avatar].forEach((n, i) => {
        if (n != undefined) {
            objCambios[claves[i]] = n;
        }
    });

    try {
        let { matchedCount } = await actualizarUsuario(id, objCambios);

        if (matchedCount) {
            return respuesta.sendStatus(204);
        }
        respuesta.status(404).json({ error: "No se encontró el usuario que intentas actualizar" });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al actualizar el usuario" });
    }
});

servidor.use((error, peticion, respuesta, siguiente) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return respuesta.status(400).json({ error: "El JSON enviado en la petición está mal formado" });
    }
    respuesta.status(400).json({ error: typeof error === "string" ? error : "Petición incorrecta" });
});

servidor.use((peticion, respuesta) => {
    respuesta.status(404).json({ error: `La ruta ${peticion.method} ${peticion.originalUrl} no existe` });
});

conectarDB().then(() => {
    servidor.listen(process.env.PORT, () => {
        console.log(`Servidor escuchando en puerto ${process.env.PORT}`);
    });
});