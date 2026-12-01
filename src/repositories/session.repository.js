// Repository: arma las operaciones de sesión (hashear, comparar) sobre el DAO, que es quien habla con MongoDB.
import SessionDao from "../dao/session.dao.js";
import { hashPassword, verifyPassword } from "../utils/hash.utils.js";

class SessionRepository {
    constructor(dao = SessionDao) {
        this.dao = dao;
    }

    async getUserByEmail(email) {
        return await this.dao.find(email);
    }

    async getUserById(id) {
        return await this.dao.findById(id);
    }

    // Arma un objeto nuevo con solo los campos permitidos: no mutamos el recibido
    // y el rol lo fija el backend (nunca sale del body).
    async register({ first_name, last_name, email, password }) {
        const hashedPassword = await hashPassword(password);
        return await this.dao.create({
            first_name,
            last_name,
            email,
            password: hashedPassword,
            role: "user"
        });
    }

    // Devuelve el usuario si las credenciales son correctas, o null si no lo son.
    // Que no lance un error permite que la estrategia "login" informe un 401.
    async login(userData) {
        const user = await this.dao.find(userData.email);
        if (!user) return null;
        const isValid = await verifyPassword(userData.password, user.password);
        if (!isValid) return null;
        return user;
    }
}

export default new SessionRepository();
