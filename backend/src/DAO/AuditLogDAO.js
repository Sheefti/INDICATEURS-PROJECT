import db from "../config/database.js";

class AuditLogDAO {
    create(action, details = null) {
        return db.prepare(`INSERT INTO AUDIT_LOG(action, details) VALUES (?, ?)`).run(action, details);
    }
}

export default new AuditLogDAO();