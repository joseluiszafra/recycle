# Backend de ReCycle

Este es el servidor (API) de **ReCycle**, una aplicación para comprar y vender artículos de segunda mano. Su trabajo es conectar el frontend con la base de datos: guardar usuarios, gestionar inicios de sesión y permitir crear, ver, editar o borrar productos de forma segura.

## ¿Qué herramientas usa?

* **Node.js y Express:** para crear el servidor y las rutas que atienden las peticiones.
* **MongoDB con Mongoose:** la base de datos (llamada `recycle`) y los modelos que indican qué datos tiene cada usuario y cada producto.
* **bcrypt:** para encriptar las contraseñas antes de guardarlas (nunca se guardan en texto normal).
* **jsonwebtoken (JWT):** para crear un "token" (una especie de llave digital) cuando inicias sesión, así el servidor sabe quién eres en cada petición.
* **cors:** para permitir que el frontend pueda comunicarse con el servidor aunque estén en puertos o dominios distintos.
* **dotenv:** para leer las claves y configuraciones secretas desde el archivo `.env`.

## ¿Cómo están organizados los archivos?

```text
├── models/
│   ├── Product.js   # Estructura de un producto en la base de datos
│   └── User.js      # Estructura de un usuario en la base de datos
├── db.js            # Conexión a MongoDB y funciones para leer/guardar/borrar
├── index.js         # Servidor principal, middlewares, validaciones y rutas
├── .env             # Variables secretas (no se sube a GitHub)
└── package.json     # Dependencias del proyecto
```

## ¿Cómo funciona por dentro?

1. **Arranque:** primero se conecta a MongoDB (`recycle`) y, solo si la conexión funciona, enciende el servidor en el puerto indicado.
2. **Rutas abiertas y rutas protegidas:** Express revisa el código en orden. Arriba están las rutas públicas (login, registro y ver productos). Justo en medio hay una función llamada `autorizar` que actúa como "portero": para acceder a todo lo que está debajo, tienes que enviar tu token en la cabecera `Authorization` con el formato `Bearer <tu_token>`.
3. **Control de sesiones y permisos:**
   * Al iniciar sesión, el token que te da el servidor dura **3 días**. Si caduca o está mal, devuelve un error `401`.
   * Cuando te registras, el rol siempre se guarda como `"user"` desde el servidor para que nadie pueda colarse como administrador modificando la petición.
   * No puedes editar ni borrar productos ni cuentas que no sean tuyas: el servidor comprueba que el ID del token coincida con el dueño antes de tocar la base de datos (si no coincide, responde con un `403`).
   * La fecha de creación (`createdAt`) se añade sola en los modelos de Mongoose.
4. **Si algo sale mal:** el servidor siempre responde con un mensaje claro en JSON indicando qué falló (por ejemplo: `400` si faltan datos o el JSON está mal escrito, `401` si falta/falla el token, `403` si no tienes permiso, `404` si el producto/usuario o la ruta no existen, y `500` si ocurre un fallo interno).

## Rutas disponibles (endpoints)

### Rutas públicas (no hace falta iniciar sesión)

| Método | Ruta | ¿Qué hace? |
| :--- | :--- | :--- |
| `POST` | `/login` | Comprueba email y contraseña. Si están bien, devuelve `{ token }` (válido por 3 días). |
| `POST` | `/usuarios/nuevo` | Crea un usuario nuevo con rol `"user"`, encripta su contraseña y devuelve su `id` (`201`). |
| `GET` | `/productos` | Devuelve la lista con todos los productos guardados. |
| `GET` | `/productos/:id` | Devuelve un solo producto buscando por su ID. |

### Rutas privadas (necesitan el token `Bearer`)

| Método | Ruta | ¿Qué hace? |
| :--- | :--- | :--- |
| `GET` | `/productosDeUsuario` | Devuelve solo los productos que ha creado el usuario que tiene sesión iniciada. |
| `GET` | `/usuario` | Devuelve los datos del usuario conectado (sin enviar nunca la contraseña). |
| `POST` | `/productos/nuevo` | Publica un producto nuevo asociado automáticamente al usuario del token y devuelve su `id` (`201`). |
| `PATCH` | `/productos/actualizar/:id` | Modifica solo los campos que mandes de un producto (si eres su dueño). Devuelve `204`. |
| `DELETE` | `/productos/borrar/:id` | Borra un producto (si eres su dueño). Devuelve `204`. |
| `PATCH` | `/usuarios/actualizar/:id` | Edita solo los datos que mandes de tu propia cuenta. Si cambias la contraseña, la vuelve a encriptar. Devuelve `204`. |
| `DELETE` | `/usuarios/borrar/:id` | Elimina tu propia cuenta. Devuelve `204`. |

## Reglas básicas de los datos

Para evitar guardar datos raros o mal escritos, el servidor revisa lo siguiente:

* **Nombre y apellido:** solo letras (con tildes, `ü` y `ñ`) y, si quieres, un espacio para nombres/apellidos compuestos.
* **Email:** solo se aceptan correos de `gmail.com`, `hotmail.com` u `outlook.com`.
* **Contraseña:** mínimo 6 caracteres, con al menos una mayúscula, una minúscula y un número.
* **Avatar al registrarse:** el campo `avatar` debe enviarse en la petición (puede ir como cadena vacía `""` si no se sube foto).
* **Precio:** número positivo (entero o con hasta 2 decimales usando punto).
* **IDs de la URL:** tienen que tener el formato de ObjectId de MongoDB (24 caracteres hexadecimales).

## Cómo arrancarlo en tu ordenador

1. Instala las dependencias:
   ```bash
   npm install
   ```

2. Crea un archivo llamado `.env` en la raíz del backend con estos tres valores (cámbialos por los tuyos):
   ```env
   MONGO_URL=tu_enlace_de_conexion_a_mongodb
   SECRET=una_clave_secreta_larga_para_los_tokens
   PORT=4000
   ```

3. Inicia el servidor:
   ```bash
   node index.js
   ```
   Si todo ha ido bien, verás en la consola:
   ```text
   Conectado a MongoDB con Mongoose
   Servidor escuchando en puerto 4000
   ```