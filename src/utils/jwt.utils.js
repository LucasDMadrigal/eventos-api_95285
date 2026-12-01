// Util: función para crear tokens JWT. No conoce Express (ni req ni res).
// La verificación del token la hace passport-jwt en la estrategia "current".
import jwt from "jsonwebtoken";
import { config } from "../config/config.js";

// expiresIn limita el daño si un token se filtra: pasado ese tiempo deja de servir.
export const generateToken = (payload) => {
    return jwt.sign(payload, config.jwtSecret, { expiresIn: config.expirationTime });
};
