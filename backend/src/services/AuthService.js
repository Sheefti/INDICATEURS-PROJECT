import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"

class AuthService {
    async login(password) {
        const isValid = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
        if (!isValid) {
            throw new Error("Mot de passe invalide");
        }
        return jwt.sign({role: "ADMIN"}, process.env.JWT_SECRET, {expiresIn: "8h"});
    }
}

export default new AuthService();