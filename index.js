import dotenv from "dotenv";
dotenv.config();//cargar las variables de entorno desde el .env
//--------------------------
import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import cors from "cors";
import {leerProductos,leerUnProducto,leerProductosDeUsuario,crearProducto,borrarProducto,actualizarProducto,leerUsuarios,crearUsuario,borrarUsuario,actualizarUsuario,buscarUsuario} from "./db.js";

function autorizar(peticion,respuesta,siguiente){
    let {authorization} = peticion.headers;

    if (authorization == undefined){
        return siguiente(true);
    }

    let token = authorization.split(" ");

    if(token.length > 2 || token[0] != "Bearer"){
        return respuesta.sendStatus(401);
    }

    jwt.verify(token[1],process.env.SECRET, (error,datos) =>{
        if(error){
            return respuesta.sendStatus(401);
        }

        peticion.id = datos.id;

        siguiente();
    })
}

const servidor = express();

servidor.use(cors());

servidor.use(express.json());

servidor.post("/login", async (peticion,respuesta,siguiente) => {
    //Permite el inicio de sesion de usuario (regresa un token)
    let {email,password} = peticion.body;

    if(email == undefined || password == undefined){
        return siguiente(true);
    }

    try{

        let usuarios = await buscarUsuario(email);

        if(!usuarios){
            return respuesta.sendStatus(401);
        }
        
        let valido = await bcrypt.compare(password.toString(),usuarios.password);
        if(!valido){
            return respuesta.sendStatus(403);
        }

        let token = jwt.sign({id : usuarios._id},process.env.SECRET);
        return respuesta.json({token});

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }

});

servidor.post("/usuarios/nuevo", async (peticion,respuesta,siguiente) => {
    //Permite crear un nuevo usuario sin necesitad de iniciar sesión
    let {nombre,apellido,email,password,avatar,rol} = peticion.body;

    let valido = true;

    [nombre,apellido,email,password,avatar,rol].forEach( n => {
        valido = valido && n != undefined;
    });

    [nombre,apellido].forEach( n => {
        valido = valido && /^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(n.trim());
    });

    valido = valido && /^[a-z0-9._%+-]+@(gmail|hotmail|outlook)\.com$/i.test(email); 
    valido = valido && /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(password);  //minuscula, mayuscula, numero y simbolo

    if(!valido){
        return siguiente(true);
    }

    try{
        password = await bcrypt.hash(password,10);
        let createdAt = new Date().toISOString();
        let id = await crearUsuario({nombre,apellido,email,password,avatar,rol,createdAt});
        respuesta.status(201);
        respuesta.json({id});

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.get("/productos", async (peticion,respuesta) => {
    //Permite obtener todos los productos de la tienda, sin importar quien lo creó
    try{
        let productos = await leerProductos(peticion);

        respuesta.json(productos);

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.get("/productos/:id", async (peticion,respuesta,siguiente) => {
    // Permite obtener un producto en especifico de la tienda
    let {id} = peticion.params;

    if(!/^[a-f0-9]{24}$/.test(id)){
        return siguiente();
    }

    try{
        let producto = await leerUnProducto(id);

        respuesta.json(producto);

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.use(autorizar);

servidor.get("/productosDeUsuario", async (peticion,respuesta) => {
    // Permite obtener todos los productos que creo el usuario logeado
    try{
        let productos = await leerProductosDeUsuario(peticion.id);

        respuesta.json(productos);

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.get("/usuarios", async (peticion,respuesta) => {
    // Permitre obtener todos los usuarios
    try{

        let usuarios = await leerUsuarios(peticion);

        respuesta.json(usuarios);

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.post("/productos/nuevo", async (peticion,respuesta,siguiente) => {
    // Crea un nuevo producto con el id del usuario logeado
    let {titulo,descripcion,precio,categoria,estado,imagenes,metodoEntrega,disponible} = peticion.body;

    let valido = true;

    [titulo,descripcion,precio,categoria,estado,imagenes,metodoEntrega,disponible].forEach( n => {
        valido = valido && n != undefined;
    });

    valido = valido && /^[0-9]+(.[0-9]{1,2})?$/.test(precio); 

    if(!valido){
        return siguiente(true);
    }

    try{
        let createdAt = new Date().toISOString();
        let creadoPor = peticion.id;
        let id = await crearProducto({titulo,descripcion,precio,categoria,estado,imagenes,metodoEntrega,disponible,creadoPor,createdAt});
        respuesta.status(201);
        respuesta.json({id});

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.delete("/productos/borrar/:id", async (peticion,respuesta,siguiente) => {
    // Borra un producto en especifico con su id (solo productos pertenecientes al usuario logeado)
    let {id} = peticion.params;

    if(!/^[a-f0-9]{24}$/.test(id)){
        return siguiente();
    }

    try{

        let cantidad = await borrarProducto(id);
        
        if(cantidad){
            return respuesta.sendStatus(204);
        }
        
        siguiente();

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.delete("/usuarios/borrar/:id", async (peticion,respuesta,siguiente) => {
    // Borra un usuario en especifico
    let {id} = peticion.params;

    if(!/^[a-f0-9]{24}$/.test(id)){
        return siguiente();
    }

    try{

        let cantidad = await borrarUsuario(id);
        
        if(cantidad){
            return respuesta.sendStatus(204);
        }
        
        siguiente();

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.patch("/productos/actualizar/:id", async (peticion,respuesta,siguiente) => {
    
    let {id} = peticion.params;

    if(!/^[a-f0-9]{24}$/.test(id)){
        return siguiente();
    }
    
    let {titulo,descripcion,precio,categoria,estado,imagenes,metodoEntrega,disponible} = peticion.body;
    let valido = titulo != undefined || descripcion != undefined || precio != undefined || categoria != undefined || estado != undefined || imagenes != undefined || metodoEntrega != undefined || disponible != undefined;
    
    if(!valido){
        return siguiente(true);
    }
    
    let objCambios = {};
    let claves = ["titulo","descripcion","precio","categoria","estado","imagenes","metodoEntrega","disponible"];

    
    [titulo,descripcion,precio,categoria,estado,imagenes,metodoEntrega,disponible].forEach( (n,i) => {
        if(n != undefined){
            if (precio != undefined){
                valido = valido && /^[0-9]+(.[0-9]{1,2})?$/.test(precio);
            }

            if(valido){
                objCambios[claves[i]] = n;
            }
        }
    })


    if(!valido){
        return siguiente(true);
    }

    try{

        let {matchedCount} = await actualizarProducto(id,objCambios);

        if(matchedCount){
            return respuesta.sendStatus(204);
        }
        siguiente();

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.patch("/usuarios/actualizar/:id", async (peticion,respuesta,siguiente) => {
    
    let {id} = peticion.params;

    if(!/^[a-f0-9]{24}$/.test(id)){
        return siguiente();
    }
    
    let {nombre,apellido,email,password,avatar} = peticion.body;
    let valido = nombre != undefined || apellido != undefined || email != undefined || password != undefined || avatar != undefined;
    
    if(!valido){
        return siguiente(true);
    }
    
    let objCambios = {};
    let claves = ["nombre","apellido","email","password","avatar"];

    if (password != undefined){
        valido = valido && /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(password);       
        password = await bcrypt.hash(password,10);
    }
    
    [nombre,apellido,email,password,avatar].forEach( (n,i) => {
        if(n != undefined){
            if (nombre != undefined){
                valido = valido && /^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(nombre);
            }

            if (apellido != undefined){
                valido = valido && /^[a-záéíóúüñ]+( [a-záéíóúüñ]+)?$/i.test(apellido);
            }

            if (email != undefined){
                valido = valido && /^[a-z0-9._%+-]+@(gmail|hotmail|outlook)\.com$/i.test(email);
            }          

            if(valido){
                objCambios[claves[i]] = n;
            }
        }
    })

    if(!valido){
        return siguiente(true);
    }

    try{

        let {matchedCount} = await actualizarUsuario(id,objCambios);

        if(matchedCount){
            return respuesta.sendStatus(204);
        }
        siguiente();

    }catch(e){
        respuesta.status(500);
        respuesta.json({error : "error en el servidor"});
    }
});

servidor.use((error,peticion,respuesta,siguiente) => {
    respuesta.sendStatus(400);
})

servidor.use((peticion,respuesta) => {
    respuesta.sendStatus(404);
})

servidor.listen(process.env.PORT);