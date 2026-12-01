import SessionRepository from "../repositories/session.repository.js";

class SessionService {
    constructor(repository = SessionRepository) {
        this.repository = repository;
    }

    async getUserByEmail(email) {
        return await this.repository.getUserByEmail(email);
    }

    async getUserById(id) {
        return await this.repository.getUserById(id);
    }

    async register(userData) {
        return await this.repository.register(userData);
    }

    // Devuelve el usuario o null si las credenciales no son válidas
    async login(userData) {
        return await this.repository.login(userData);
    }
}

export default new SessionService();
