import { config } from "../config/config.js";

// Opciones de la cookie del token. Las reutilizamos en logout: para borrarla hay que usar las mismas.
const cookieOptions = {
    httpOnly: true, // el JavaScript del navegador no puede leerla: protege el token ante ataques XSS
    secure: config.nodeEnv === "production", // en producción solo viaja por HTTPS; en desarrollo usamos HTTP
    sameSite: "lax" // no se envía en requests originadas por otros sitios (POST cross-site): ayuda contra CSRF
};

export async function register(req, res, next) {
    try {
        res.status(201).json({
            status: "success",
            payload: req.user
        });
    } catch (error) {
        next(error);
    }
}

export async function login(req, res, next) {
    try {
        return res.status(200)
            .cookie("currentUser", req.user, { ...cookieOptions, maxAge: 60 * 60 * 1000 })
            .json({ status: "success", message: "Login correcto" });
    } catch (error) {
        next(error);
    }
}

// Llega acá solo si authMiddleware validó el token: req.user ya tiene el payload decodificado
export function getCurrentUser(req, res) {
    res.status(200).json({ status: "success", payload: req.user });
}

// Para "cerrar sesión" borramos la cookie; hay que pasar las mismas opciones con que se creó
export function logout(req, res) {
    res.clearCookie("currentUser", cookieOptions);
    res.status(200).json({ status: "success", message: "Logout correcto" });
}

// Práctica M3: ejemplo de ruta privada. Cualquier ruta con authMiddleware delante queda protegida
export function getProfile(req, res) {
    res.status(200).json({ status: "success", message: "Ruta privada OK", payload: req.user });
}
