// Passport: define las estrategias de autenticación (register, login y current).
// Convención: un fallo de autenticación se informa con done(null, false, { message, status })
// y un error inesperado con done(error), que termina en el error handler de Express.
import passport from "passport";
import { Strategy as JWTStrategy } from "passport-jwt";
import { Strategy as LocalStrategy } from "passport-local";
import sessionsService from "../services/sessions.service.js";
import { config } from "./config.js";

// Lee el JWT de la cookie HTTP Only "currentUser" (req.cookies existe gracias a cookie-parser)
function cookieExtractor(req) {
    return req?.cookies?.currentUser || null;
}

const normalizeEmail = (email) => email.trim().toLowerCase();

const registerConfig = {
    session: false,
    usernameField: "email",
    passwordField: "password",
    passReqToCallback: true
};

const loginConfig = {
    session: false,
    usernameField: "email",
    passwordField: "password"
};

const jwtConfig = {
    jwtFromRequest: cookieExtractor,
    secretOrKey: config.jwtSecret
};

async function registerCallback(req, username, password, done) {
    try {
        const { first_name, last_name } = req.body;
        if (!first_name || !last_name || !username || !password) {
            return done(null, false, { message: "Todos los campos son obligatorios", status: 400 });
        }

        const email = normalizeEmail(username);

        // Chequeamos el email antes de hashear: no tiene sentido gastar bcrypt si no se va a crear
        const existingUser = await sessionsService.getUserByEmail(email);
        if (existingUser) {
            return done(null, false, { message: "Ya existe un usuario registrado con ese email", status: 409 });
        }

        const newUser = await sessionsService.register({ first_name, last_name, email, password });
        return done(null, newUser);
    } catch (error) {
        return done(error);
    }
}

async function loginCallback(username, password, done) {
    try {
        const email = normalizeEmail(username);
        const user = await sessionsService.login({ email, password });

        if (!user) {
            return done(null, false, { message: "Credenciales inválidas", status: 401 });
        }

        // La estrategia solo autentica: el token lo genera el controller
        return done(null, user);
    } catch (error) {
        return done(error);
    }
}

async function currentCallback(jwt_payload, done) {
    try {
        // Buscamos el usuario en la base: así tenemos datos actualizados (por ejemplo, el rol)
        const user = await sessionsService.getUserById(jwt_payload.id);
        if (!user) {
            return done(null, false, { message: "Usuario no encontrado", status: 401 });
        }
        return done(null, user);
    } catch (error) {
        return done(error);
    }
}

export function startPassport() {
    passport.use("register", new LocalStrategy(registerConfig, registerCallback));
    passport.use("login", new LocalStrategy(loginConfig, loginCallback));
    passport.use("current", new JWTStrategy(jwtConfig, currentCallback));
}
