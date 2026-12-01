import { config } from "../config/config.js";
import { generateToken } from "../utils/jwt.utils.js";
import { CurrentUserDTO } from "../dto/current-user.dto.js";

const COOKIE_NAME = "currentUser";

// Opciones de la cookie del token. Las reutilizamos en logout: para borrarla hay que usar las mismas.
const cookieOptions = {
    httpOnly: true, // el JavaScript del navegador no puede leerla: protege el token ante ataques XSS
    secure: config.nodeEnv === "production", // en producción solo viaja por HTTPS; en desarrollo usamos HTTP
    sameSite: "lax" // no se envía en requests originadas por otros sitios (POST cross-site): ayuda contra CSRF
};

// Llega acá solo si la estrategia "register" creó el usuario (queda en req.user)
export function register(req, res) {
    res.status(201).json({
        status: "success",
        message: "Usuario registrado correctamente",
        payload: new CurrentUserDTO(req.user)
    });
}

// Llega acá solo si la estrategia "login" validó las credenciales: generamos el token y lo guardamos en la cookie
export function login(req, res) {
    const token = generateToken({
        id: req.user._id.toString(),
        email: req.user.email,
        role: req.user.role
    });

    // maxAge debe coincidir con EXPIRATION_TIME (1h por defecto)
    res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 60 * 60 * 1000 });
    res.status(200).json({ status: "success", message: "Inicio de sesión exitoso" });
}

// Llega acá solo si passportCall("current") validó el token y encontró al usuario en la base
export function getCurrentUser(req, res) {
    res.status(200).json({ status: "success", payload: new CurrentUserDTO(req.user) });
}

// Ejemplo de ruta privada: cualquier ruta con passportCall("current") delante queda protegida
export function getProfile(req, res) {
    res.status(200).json({ status: "success", payload: new CurrentUserDTO(req.user) });
}

// Ruta solo para administradores (además de passportCall("current") pasa por authorizeRoles("admin"))
export function adminArea(req, res) {
    res.status(200).json({
        status: "success",
        message: `Hola ${req.user.first_name}, tenés acceso de administrador`
    });
}

// Para "cerrar sesión" borramos la cookie; hay que pasar las mismas opciones con que se creó
export function logout(req, res) {
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.status(200).json({ status: "success", message: "Cierre de sesión exitoso" });
}
