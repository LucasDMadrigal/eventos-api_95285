import { userModel } from "../models/user.model.js";

class SessionDAO {
    async create(userData) {
        return await userModel.create(userData);
    }

    async find(email) {
        return await userModel.findOne({ email });
    }

    async findById(id) {
        return await userModel.findById(id);
    }
}

export default new SessionDAO();
