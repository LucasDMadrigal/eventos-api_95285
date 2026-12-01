# Eventos API

API REST para gestionar **eventos e inscripciones**. Los organizadores publican eventos (charlas, talleres, meetups) y los usuarios se inscriben obteniendo un ticket.

Proyecto de **Programación Backend II: Diseño y Arquitectura Backend** — Coderhouse.

> 🚧 **Proyecto en desarrollo.** Se construye clase a clase; cada clase vive en su propia rama (`clase_1`, `clase_2`, …, `clase_N`) y se integra a `main` al final de la clase. La sección [Roadmap](#roadmap) muestra qué está hecho y qué falta.

---

## Temática

Plataforma de eventos con tres tipos de usuario:

- **Usuarios** que buscan eventos y se inscriben.
- **Organizadores** que crean y administran sus propios eventos.
- **Administradores** que gestionan usuarios y tienen control total del sistema.

El sistema aplica reglas de negocio propias del dominio: no se permiten inscripciones a eventos sin cupo, cancelados o con fecha pasada, y un organizador solo puede editar los eventos que creó.

---

## Tecnologías

- **Node.js** 22+ (ES Modules)
- **Express**: servidor HTTP, rutas y middlewares
- **MongoDB** + **Mongoose**: persistencia y modelos
- **bcrypt**: hash de contraseñas
- **jsonwebtoken** + **cookie-parser**: JWT guardado en una cookie HTTP Only
- **Passport** (`passport-local` y `passport-jwt`): estrategias de autenticación

Próximamente: Nodemailer.

---

## Instalación

**Requisitos:** Node.js 22 o superior y una base MongoDB (Atlas o local).

```bash
git clone <url-del-repo>
cd eventos-api
npm install
cp .env.example .env    # en Windows: copy .env.example .env
```

Completar el `.env` (ver [Variables de entorno](#variables-de-entorno)) y levantar el servidor:

```bash
npm run dev
```

El servidor queda en `http://localhost:3000`. Para verificar que responde: `GET /api/health`.

---

## Variables de entorno

El archivo `.env` **no se sube al repositorio**. Usar `.env.example` como guía.

| Variable | Descripción | Default | Requerida |
|---|---|---|---|
| `PORT` | Puerto del servidor | `3000` | No |
| `NODE_ENV` | `production` activa cookies `secure` (solo HTTPS) | `development` | No |
| `MONGO_URL` | Connection string de MongoDB, incluyendo el nombre de la base | `mongodb://localhost:27017/eventos-api-95285` | No |
| `JWT_SECRET` | Clave para firmar los tokens JWT. Si falta, la app no arranca | — | **Sí** |
| `EXPIRATION_TIME` | Duración del JWT (formato de jsonwebtoken: `1h`, `30m`, `7d`) | `1h` | No |

> Si cambiás `EXPIRATION_TIME`, ajustá también el `maxAge` de la cookie en `sessions.controller.js` para que coincidan.

Ejemplo de `MONGO_URL`:

```
mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/eventos
```

---

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Levanta `server.js` con recarga automática (`node --watch`) usando `.env` |
| `npm start` | Levanta `server.js` usando `.env.production` |
| `npm test` | Corre los tests con el runner nativo de Node |

---

## Estructura del proyecto

```
eventos-api/
├── server.js             # Punto de entrada: conecta MongoDB y levanta el servidor
├── .env.example          # Variables de entorno necesarias (sin valores)
├── package.json
└── src/
    ├── app.js            # Crea y configura la app de Express (middlewares, Passport, rutas, 404 y errores)
    ├── config/           # Variables de entorno, conexión a MongoDB y estrategias de Passport
    ├── routes/           # Endpoints: conectan URL → middlewares → controller
    ├── controllers/      # Reciben la request y devuelven la response
    ├── services/         # Lógica de negocio
    ├── repositories/     # Operaciones de dominio (hash, comparar contraseñas) sobre el DAO
    ├── dao/              # Acceso a datos: único lugar que habla con los modelos de Mongoose
    ├── dto/              # Qué datos se exponen hacia afuera (nunca la contraseña)
    ├── models/           # Schemas de Mongoose
    ├── middlewares/      # passportCall (autenticación) y authorizeRoles (autorización)
    └── utils/            # Funciones reutilizables (hash y JWT)
```

`server.js` y `app.js` están separados a propósito: `app.js` solo configura Express, sin conectarse a la base ni escuchar un puerto. Así se puede importar la app en tests sin levantar el servidor. `server.js` es el único que conecta MongoDB y llama a `listen`.

Flujo de una petición:

```
Cliente → Ruta → Middleware (Passport) → Controller → Service → Repository → DAO → Model → MongoDB
```

---

## Autenticación con Passport

Las estrategias se registran en `src/config/passport.js` (`startPassport()`) y se ejecutan desde las rutas con el middleware `passportCall(estrategia)`, que responde los fallos en JSON con el código HTTP correcto.

| Estrategia | Tipo | Qué hace |
|---|---|---|
| `register` | `passport-local` | Valida que vengan `first_name`, `last_name`, `email` y `password`, normaliza el email, rechaza emails repetidos (409) y crea el usuario con la contraseña hasheada y rol `user` (el rol nunca sale del body). |
| `login` | `passport-local` | Normaliza el email y valida las credenciales (401 si no son correctas). El token lo genera el controller y lo guarda en la cookie HTTP Only `currentUser`. |
| `current` | `passport-jwt` | Lee el JWT de la cookie `currentUser`, verifica firma y vencimiento, y **busca el usuario en la base** por el id del token (así el rol siempre está actualizado). |

La autorización por rol se hace con `authorizeRoles(...roles)`, siempre **después** de `passportCall("current")`.

Hacia afuera, el usuario siempre se expone con `CurrentUserDTO`: `{ id, first_name, last_name, email, role }`.

---

## Roles

| Rol | Permisos |
|---|---|
| `user` | Ver eventos e inscribirse |
| `organizer` | Crear, editar y eliminar **sus** eventos |
| `admin` | Gestionar usuarios y todos los eventos |

Todo usuario nuevo se registra como `user`. Para tener otro rol hay que cambiarlo en la base.

---

## Endpoints

### Health

| Método | Ruta | Protección | Descripción |
|---|---|---|---|
| GET | `/api/health` | Pública | Verifica que el servidor responde |

### Sessions

| Método | Ruta | Protección | Descripción |
|---|---|---|---|
| POST | `/api/sessions/register` | Pública (`passportCall("register")`) | Registra un usuario con rol `user`. Responde 201 con el DTO |
| POST | `/api/sessions/login` | Pública (`passportCall("login")`) | Valida credenciales y guarda el JWT en la cookie `currentUser` |
| GET | `/api/sessions/current` | `passportCall("current")` | Devuelve el usuario autenticado (DTO) |
| GET | `/api/sessions/profile` | `passportCall("current")` | Ejemplo de ruta privada: devuelve el usuario autenticado (DTO) |
| GET | `/api/sessions/admin` | `passportCall("current")` + `authorizeRoles("admin")` | Solo administradores |
| POST | `/api/sessions/logout` | Pública | Borra la cookie `currentUser` |

### Eventos

El router `/api/events` está montado pero todavía no tiene endpoints: se completa en la clase 5.

---

## Ejemplos de uso

### Registrar un usuario

`POST /api/sessions/register`

```json
{
  "first_name": "Ana",
  "last_name": "Pérez",
  "email": "ana@email.com",
  "password": "123456"
}
```

Respuesta `201` (la contraseña nunca se devuelve):

```json
{
  "status": "success",
  "message": "Usuario registrado correctamente",
  "payload": {
    "id": "6650f0f0f0f0f0f0f0f0f0f1",
    "first_name": "Ana",
    "last_name": "Pérez",
    "email": "ana@email.com",
    "role": "user"
  }
}
```

### Iniciar sesión

`POST /api/sessions/login` con `{ "email", "password" }`. Responde `200` y setea la cookie HTTP Only `currentUser` con el JWT (el token no viaja en el body):

```json
{ "status": "success", "message": "Inicio de sesión exitoso" }
```

### Formato de errores

Todos los errores responden con la misma forma:

```json
{
  "status": "error",
  "message": "Credenciales inválidas"
}
```

| Código | Cuándo |
|---|---|
| `400` | Faltan campos obligatorios |
| `401` | No autenticado: credenciales inválidas, sin token, token inválido o vencido, usuario inexistente |
| `403` | Autenticado pero sin el rol necesario |
| `404` | Ruta inexistente |
| `409` | Conflicto (email ya registrado) |
| `500` | Error interno del servidor |

---

## Roadmap

- [x] **Clase 1:** estructura por capas y conexión a MongoDB.
- [x] **Clase 2:** registro de usuarios con contraseña hasheada (bcrypt) y capas Service, Repository y DAO.
- [x] **Clase 3:** login con JWT en cookie HTTP Only, rutas privadas y logout.
- [x] **Clase 4:** Passport con estrategias `register`, `login` y `current`; autorización por rol; DTO de usuario; 404 y error handler global.
- [ ] **Clase 5:** CRUD de eventos.
- [ ] Reglas de negocio de inscripción: cupo, eventos cancelados y fechas pasadas
- [ ] Notificaciones por mail con Nodemailer
- [ ] Recuperación de contraseña

---

## Autor

Lucas Madrigal — Programación Backend II, Coderhouse.
