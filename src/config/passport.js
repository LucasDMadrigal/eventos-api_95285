import passport from "passport";
import { generateToken } from "../utils/jwt.utils.js";
import { Strategy as JWTStrategy, ExtractJwt } from "passport-jwt";
import { Strategy as LocalStrategy } from "passport-local";
import sessionsService from "../services/sessions.service.js";
import { config } from "./config.js";

function cookieExtractor(req) {
    if (req && req.cookies) {

        const token = req.cookies.currentUser;
        return token;
    }
}

const loginConfig = {
    session: false,
    usernameField: "email",
    passwordField: "password"
}

const registerConfig = {
    session: false,
    usernameField: "email",
    passwordField: "password",
    passReqToCallback: true
}


async function registerCallback(req, username, password, done) {
    try {
        const newUser = await sessionsService.register(req.body);
        done(null, newUser);
    } catch (error) {
        done(error, false);
    }
}

async function loginCallback(username, password, done) {
    try {
        if (!username || !password) {
            return done(new Error("Email y contraseña son obligatorios"), false);
        }
        const normalizedEmail = username.toLowerCase().trim();

        const user = await sessionsService.login({ email: normalizedEmail, password });

        if (!user) {
            return done(new Error("Credenciales inválidas"), false);
        }

        const tokenPayload = {
            id: user._id.toString(),
            email: user.email,
            role: user.role
        };

        const token = generateToken(tokenPayload);

        done(null, token);
    } catch (error) {
        done(error, false);
    }
}

export function startPassport() {
    passport.use("register", new LocalStrategy(registerConfig, registerCallback));
    passport.use("login", new LocalStrategy(loginConfig, loginCallback));
    passport.use("current", new JWTStrategy(
        {
            jwtFromRequest: cookieExtractor,
            secretOrKey: config.jwtSecret
        },
        async (jwt_payload, done) => {
            try {
                done(null, jwt_payload);
            } catch (error) {
                done(error, false);
            }
        }))
}

