// Route: conecta cada URL + método HTTP con su controller (y los middlewares que corren antes).
import { Router } from "express";
import { register, login, getCurrentUser, logout, getProfile } from "../controllers/sessions.controller.js";
import { sessionErrorHandler } from "../middlewares/error.middlewares.js";
import passport from "passport";
const router = Router();

// Rutas públicas
// router.post("/register", register);
router.post("/register", passport.authenticate("register", { session: false }), register);
router.post("/login", passport.authenticate("login", { session: false }), login);
router.post("/logout", logout);

// Rutas privadas: authMiddleware corre primero y solo deja pasar si la cookie tiene un token válido
router.use(passport.authenticate("current", { session: false }));

router.get("/current", getCurrentUser);
router.get("/profile", getProfile);

router.use(sessionErrorHandler);
export default router;
