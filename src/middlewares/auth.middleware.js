import passport from "passport";

// Traducimos los mensajes en inglés que generan passport-local y passport-jwt
const passportMessages = {
    "Missing credentials": "El email y la contraseña son obligatorios",
    "No auth token": "No se proporcionó un token de autenticación",
    "jwt expired": "La sesión expiró, volvé a iniciar sesión",
    "invalid signature": "Token de autenticación inválido",
    "jwt malformed": "Token de autenticación inválido"
};

// Ejecuta una estrategia y responde los fallos en JSON con el código correcto
export const passportCall = (strategy) => {
    return (req, res, next) => {
        passport.authenticate(strategy, { session: false }, (error, user, info, status) => {
            // 1. Error inesperado (done(error)) → al error handler de Express
            if (error) return next(error);

            // 2. Fallo de autenticación (done(null, false, info))
            if (!user) {
                const message = passportMessages[info?.message] || info?.message || "No autorizado";
                return res.status(info?.status || status || 401).json({ status: "error", message });
            }

            // 3. Éxito: con callback propio, req.user lo asignamos nosotros
            req.user = user;
            next();
        })(req, res, next);
    };
};

// Autorización: se usa DESPUÉS de passportCall("current"), que deja req.user
export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ status: "error", message: "No autenticado" });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ status: "error", message: "No tenés permisos para realizar esta acción" });
        }

        next();
    };
};
