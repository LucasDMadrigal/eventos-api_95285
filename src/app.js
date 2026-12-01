// App: crea Express y registra middlewares globales y routers (no se conecta a la base ni escucha un puerto).
import express from "express";
import cookieParser from "cookie-parser";
import passport from "passport";
import sessionsRouter from "./routes/sessions.router.js";
import eventsRouter from "./routes/events.router.js";
import { startPassport } from "./config/passport.js";

const app = express();
app.use(express.json());
// cookie-parser lee el header Cookie y lo convierte en el objeto req.cookies (sin él, req.cookies es undefined)
app.use(cookieParser());

// Registramos las estrategias y inicializamos Passport (sin sesiones: usamos JWT en cookie)
startPassport();
app.use(passport.initialize());

app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok", message: "Servidor activo" });
});

app.use("/api/events", eventsRouter);
app.use("/api/sessions", sessionsRouter);

// 404: ninguna ruta anterior respondió
app.use((req, res) => {
    res.status(404).json({ status: "error", message: `Ruta ${req.method} ${req.originalUrl} no encontrada` });
});

// Error handler global: Express lo reconoce por tener 4 parámetros
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({ status: "error", message: "Error interno del servidor" });
});

export default app;
