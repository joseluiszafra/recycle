import dotenv from "dotenv";
dotenv.config();//cargar las variables de entorno desde el .env
//--------------------------
import { MongoClient, ObjectId } from "mongodb";

function conectar(){
    return MongoClient.connect(process.env.MONGO_URL);
}

export function buscarUsuario(email){
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            
            conexion = conexionMongodb;
            let coleccion = conexion.db("recycle").collection("users");

            return coleccion.findOne({email});
        })
        .then( user => ok(user))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function leerProductos(){
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("products");

            return coleccion.find().toArray();
        })
        .then( products => ok(products))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function leerProductosDeUsuario(creadoPor){
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("products");

            return coleccion.find({creadoPor}).toArray();
        })
        .then( products => ok(products))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function leerUnProducto(id){
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("products");

            return coleccion.findOne({ _id : new ObjectId(id) });
        })
        .then( product => ok(product))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function crearProducto(objProducto){ //{titulo,descripcion,precio,categoria,estado,imagenes,metodoEntrega,disponible,creadoPor,createdAt}
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("products");

            return coleccion.insertOne(objProducto);
        })
        .then( ({insertedId}) => ok(insertedId))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function borrarProducto(id){ 
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("products");

            return coleccion.deleteOne({ _id : new ObjectId(id) });
        })
        .then( ({deletedCount}) => ok(deletedCount))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function actualizarProducto(id,objCambios){ 
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("products");

            return coleccion.updateOne({ _id : new ObjectId(id) }, { $set : objCambios });
        })
        .then( ({modifiedCount,matchedCount}) => ok({modifiedCount,matchedCount}))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function leerUsuarios(){
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("users");

            return coleccion.find().toArray();
        })
        .then( users => ok(users))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function crearUsuario(objUsuario){ //{nombre,apellido,email,password,avatar,rol,createdAt}
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("users");

            return coleccion.insertOne(objUsuario);
        })
        .then( ({insertedId}) => ok(insertedId))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function borrarUsuario(id){ 
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("users");

            return coleccion.deleteOne({ _id : new ObjectId(id) });
        })
        .then( ({deletedCount}) => ok(deletedCount))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}

export function actualizarUsuario(id,objCambios){ 
   return new Promise((ok,ko) => {
        let conexion = null;

        conectar()
        .then( conexionMongodb => {
            conexion = conexionMongodb;
            
            let coleccion = conexion.db("recycle").collection("users");

            return coleccion.updateOne({ _id : new ObjectId(id) }, { $set : objCambios });
        })
        .then( ({modifiedCount,matchedCount}) => ok({modifiedCount,matchedCount}))
        .catch( error => ko({ error : "error en la bbdd" }))
        .finally(() => {
            if(conexion){
                conexion.close();
            }
        });
   }); 
}