// Carga las variables de entorno del archivo .env en process.env antes de usarlas
import dotenv from "dotenv";
dotenv.config();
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

// Middleware de autenticación que protege las rutas privadas.
// Comprueba que la petición incluya una cabecera Authorization con formato "Bearer <token>" y verifica la firma del JWT con la clave secreta del servidor.
// Si es válido, guarda el ID del usuario en peticion.id y deja continuar la petición.
function autorizar(peticion, respuesta, siguiente) {
    let { authorization } = peticion.headers;

    if (authorization == undefined) {
        return respuesta.status(401).json({ error: "No se proporcionó un token de autorización" });
    }

    // Divide "Bearer <token>" en dos partes usando el espacio como separador
    let token = authorization.split(" ");

    if (token.length !== 2 || token[0] !== "Bearer") {
        return respuesta.status(401).json({ error: "El formato del token debe ser 'Bearer <token>'" });
    }

    // Verifica la autenticidad y la caducidad del token usando process.env.SECRET
    jwt.verify(token[1], process.env.SECRET, (error, datos) => {
        if (error) {
            return respuesta.status(401).json({ error: "Token inválido o expirado" });
        }

        peticion.id = datos.id;
        siguiente();
    });
}

const servidor = express();

// --- MIDDLEWARES GLOBALES ---

// Permite peticiones desde otros orígenes (por ejemplo, el frontend alojado en otro dominio o puerto)
servidor.use(cors());
// Convierte automáticamente el cuerpo JSON de las peticiones entrantes en peticion.body
servidor.use(express.json());

// --- RUTAS PÚBLICAS (no requieren token) ---

// POST /login
// Autentica a un usuario mediante email y contraseña.
// Devuelve un token JWT con el _id del usuario que expira en 3 días.
servidor.post("/login", async (peticion, respuesta, siguiente) => {
    let { email, password } = peticion.body;

    if (email == undefined || password == undefined) {
        // Al pasar un argumento a siguiente(), Express salta al middleware de gestión de errores (400)
        return siguiente("Debes introducir el email y la contraseña");
    }

    try {
        let usuario = await buscarUsuario(email);

        if (!usuario) {
            return respuesta.status(401).json({ error: "No existe ningún usuario registrado con ese email" });
        }

        // Compara la contraseña recibida (convertida a string) con el hash almacenado en la BBDD
        let valido = await bcrypt.compare(password.toString(), usuario.password);
        if (!valido) {
            return respuesta.status(403).json({ error: "Contraseña incorrecta" });
        }

        // Firma un JWT incluyendo el _id del usuario en el payload y caducidad de 3 días
        let token = jwt.sign({ id: usuario._id }, process.env.SECRET, { expiresIn: "3d" });
        return respuesta.json({ token });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al iniciar sesión" });
    }
});

// POST /usuarios/nuevo
// Registra un nuevo usuario validando campos obligatorios y formato con expresiones regulares.
// Asigna siempre el rol "user" desde el servidor y encripta la contraseña antes de guardarla.
servidor.post("/usuarios/nuevo", async (peticion, respuesta, siguiente) => {
    let { nombre, apellido, email, password, avatar } = peticion.body;

    // Comprueba que ninguno de los campos requeridos llegue como undefined o null
    if ([nombre, apellido, email, password, avatar].some(n => n == undefined)) {
        return siguiente("Faltan campos obligatorios (nombre, apellido, email, password, avatar)");
    }

    // Solo letras (incluye tildes, ü y ñ) y un segundo término opcional separado por un espacio
    if (!/^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(nombre.trim())) {
        return siguiente("El nombre solo puede contener letras y un espacio opcional");
    }

    if (!/^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(apellido.trim())) {
        return siguiente("El apellido solo puede contener letras y un espacio opcional");
    }

    // Restringe el registro a correos válidos de gmail.com, hotmail.com u outlook.com
    if (!/^[a-z0-9._%+-]+@(gmail|hotmail|outlook)\.com$/i.test(email)) {
        return siguiente("El email debe tener un formato válido de gmail.com, hotmail.com u outlook.com");
    }

    // Mínimo 6 caracteres, con al menos una minúscula, una mayúscula y un dígito
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(password)) {
        return siguiente("La contraseña debe tener al menos 6 caracteres, una mayúscula, una minúscula y un número");
    }

    try {
        // Genera un hash seguro con 10 rondas de salt antes de guardar la contraseña
        password = await bcrypt.hash(password, 10);
        // El rol se fija en "user" para impedir escalada de privilegios desde el cliente;
        // createdAt se genera automáticamente por defecto en el esquema de User.js
        let id = await crearUsuario({ nombre, apellido, email, password, avatar, rol: "user" });
        respuesta.status(201).json({ id });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al registrar el usuario" });
    }
});

// GET /productos
// Devuelve el listado completo de productos publicados.
servidor.get("/productos", async (peticion, respuesta) => {
    try {
        let productos = await leerProductos();
        respuesta.json(productos);
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al obtener los productos" });
    }
});

// GET /productos/:id
// Devuelve un único producto a partir de su ObjectId.
// Responde con 400 si el ID no tiene el formato correcto y con 404 si no existe.
servidor.get("/productos/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    // Los ObjectId de MongoDB son cadenas hexadecimales exactas de 24 caracteres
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

// --- BARRERA DE AUTENTICACIÓN ---
// Express ejecuta los middlewares en orden: todas las rutas declaradas debajo de esta línea
// pasarán primero por autorizar y exigirán un token JWT válido.
servidor.use(autorizar);

// --- RUTAS PROTEGIDAS (requieren token válido) ---

// GET /productosDeUsuario
// Obtiene únicamente los productos creados por el usuario autenticado (peticion.id).
servidor.get("/productosDeUsuario", async (peticion, respuesta) => {
    try {
        let productos = await leerProductosDeUsuario(peticion.id);
        respuesta.json(productos);
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al obtener los productos del usuario" });
    }
});

// GET /usuario
// Devuelve los datos del usuario autenticado (sin la contraseña, excluida en db.js).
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

// POST /productos/nuevo
// Crea un nuevo producto asociado al usuario autenticado (creadoPor = peticion.id).
// Devuelve el ID del producto creado con código 201.
servidor.post("/productos/nuevo", async (peticion, respuesta, siguiente) => {
    let { titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible } = peticion.body;

    if ([titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible].some(n => n == undefined)) {
        return siguiente("Faltan campos obligatorios para crear el producto");
    }

    // Acepta enteros o números con punto decimal y un máximo de 2 decimales
    if (!/^[0-9]+(\.[0-9]{1,2})?$/.test(precio)) {
        return siguiente("El precio debe ser un número válido con un máximo de 2 decimales");
    }

    try {
        // El propietario se toma siempre del token verificado, no del cuerpo de la petición;
        // createdAt se genera automáticamente por defecto en el esquema de Product.js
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
            creadoPor
        });
        respuesta.status(201).json({ id });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al crear el producto" });
    }
});

// DELETE /productos/borrar/:id
// Elimina un producto por su ID solo si pertenece al usuario autenticado.
// Responde con 204 si se borró, 403 si es de otro usuario o 404 si no existe.
servidor.delete("/productos/borrar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del producto no tiene un formato válido");
    }

    try {
        let producto = await leerUnProducto(id);

        if (!producto) {
            return respuesta.status(404).json({ error: "No se encontró el producto que intentas borrar" });
        }

        // Comprueba que el usuario autenticado sea el dueño del producto
        if (producto.creadoPor !== peticion.id) {
            return respuesta.status(403).json({ error: "No tienes permiso para borrar este producto" });
        }

        let cantidad = await borrarProducto(id);

        if (cantidad) {
            return respuesta.sendStatus(204);
        }

        respuesta.status(404).json({ error: "No se encontró el producto que intentas borrar" });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al borrar el producto" });
    }
});

// DELETE /usuarios/borrar/:id
// Elimina la cuenta del usuario si el ID coincide con el del token autenticado.
// Responde con 204 si se eliminó, 403 si intenta borrar otra cuenta o 404 si no existe.
servidor.delete("/usuarios/borrar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del usuario no tiene un formato válido");
    }

    // Comprueba que el usuario autenticado solo pueda borrar su propia cuenta
    if (id !== peticion.id) {
        return respuesta.status(403).json({ error: "No tienes permiso para borrar este usuario" });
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

// PATCH /productos/actualizar/:id
// Actualiza parcialmente un producto solo si pertenece al usuario autenticado.
// Responde con 204 si se actualizó, 403 si es de otro usuario o 404 si no existe.
servidor.patch("/productos/actualizar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del producto no tiene un formato válido");
    }

    let { titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible } = peticion.body;
    // Verifica que la petición traiga al menos un campo válido para actualizar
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

    // Solo valida el precio si fue incluido en la petición
    if (precio != undefined && !/^[0-9]+(\.[0-9]{1,2})?$/.test(precio)) {
        return siguiente("El precio debe ser un número válido con un máximo de 2 decimales");
    }

    // Construye dinámicamente el objeto con solo los campos definidos para no sobrescribir los demás
    let objCambios = {};
    let claves = ["titulo", "descripcion", "precio", "categoria", "estado", "imagenes", "metodoEntrega", "disponible"];

    [titulo, descripcion, precio, categoria, estado, imagenes, metodoEntrega, disponible].forEach((n, i) => {
        if (n != undefined) {
            objCambios[claves[i]] = n;
        }
    });

    try {
        let producto = await leerUnProducto(id);

        if (!producto) {
            return respuesta.status(404).json({ error: "No se encontró el producto que intentas actualizar" });
        }

        // Comprueba que el usuario autenticado sea el dueño del producto
        if (producto.creadoPor !== peticion.id) {
            return respuesta.status(403).json({ error: "No tienes permiso para actualizar este producto" });
        }

        let { matchedCount } = await actualizarProducto(id, objCambios);

        // Se usa matchedCount para confirmar que el documento existía (incluso si el valor no cambió)
        if (matchedCount) {
            return respuesta.sendStatus(204);
        }
        respuesta.status(404).json({ error: "No se encontró el producto que intentas actualizar" });
    } catch (e) {
        respuesta.status(500).json({ error: "Error en el servidor al actualizar el producto" });
    }
});

// PATCH /usuarios/actualizar/:id
// Actualiza parcialmente los datos del usuario si el ID coincide con el del token.
// Valida y encripta solo los campos enviados; responde con 204, 403 o 404.
servidor.patch("/usuarios/actualizar/:id", async (peticion, respuesta, siguiente) => {
    let { id } = peticion.params;

    if (!/^[a-f0-9]{24}$/.test(id)) {
        return siguiente("El ID del usuario no tiene un formato válido");
    }

    // Comprueba que el usuario autenticado solo pueda modificar su propia cuenta
    // (se valida antes de procesar el body o encriptar la contraseña)
    if (id !== peticion.id) {
        return respuesta.status(403).json({ error: "No tienes permiso para actualizar este usuario" });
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

    // Valida únicamente las propiedades que llegaron en el body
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
        // Si se actualiza la contraseña, se vuelve a encriptar antes de guardarla en MongoDB
        password = await bcrypt.hash(password, 10);
    }

    // Agrupa solo los campos enviados para actualizarlos con $set en db.js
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

// --- GESTIÓN DE ERRORES Y RUTAS INEXISTENTES ---

// Middleware de errores (Express lo identifica por tener 4 parámetros).
// Captura tanto errores de sintaxis al parsear JSON mal formado en express.json()
// como los mensajes de validación enviados mediante siguiente("mensaje").
servidor.use((error, peticion, respuesta, siguiente) => {
    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return respuesta.status(400).json({ error: "El JSON enviado en la petición está mal formado" });
    }
    respuesta.status(400).json({ error: typeof error === "string" ? error : "Petición incorrecta" });
});

// Middleware 404 (debe ir siempre al final de todas las rutas).
// Se ejecuta cuando ninguna ruta anterior coincide con el método y la URL solicitados.
servidor.use((peticion, respuesta) => {
    respuesta.status(404).json({ error: `La ruta ${peticion.method} ${peticion.originalUrl} no existe` });
});

// --- ARRANQUE DEL SERVIDOR ---

// Conecta primero a MongoDB y solo entonces abre el puerto para empezar a recibir peticiones
conectarDB().then(() => {
    servidor.listen(process.env.PORT, () => {
        console.log(`Servidor escuchando en puerto ${process.env.PORT}`);
    });
});