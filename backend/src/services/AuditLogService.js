import AuditLogDAO from "../DAO/AuditLogDAO.js"

class AuditLogService {
    log(action, details = null) {
        AuditLogDAO.create(action, details);
    }
}

export default new AuditLogService();