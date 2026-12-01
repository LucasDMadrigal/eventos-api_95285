// Route: conecta cada URL + método HTTP con su controller (y los middlewares que corren antes).
import { Router } from "express";
import { register, login, getCurrentUser, getProfile, adminArea, logout } from "../controllers/sessions.controller.js";
import { passportCall, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// Rutas públicas: las estrategias de passport-local validan los datos antes del controller
router.post("/register", passportCall("register"), register);
router.post("/login", passportCall("login"), login);

// Rutas privadas: se protegen una por una (un router.use haría que las rutas inexistentes respondan 401 en vez de 404)
router.get("/current", passportCall("current"), getCurrentUser);
router.get("/profile", passportCall("current"), getProfile);
router.get("/admin", passportCall("current"), authorizeRoles("admin"), adminArea);

router.post("/logout", logout);

export default router;
