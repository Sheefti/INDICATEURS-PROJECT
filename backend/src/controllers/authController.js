import AuthService from '../services/authService.js';
import AuditLogService from '../services/AuditLogService.js';

export const login = async (req, res) => {
    try {
        const { password }  = req.body;
        const token = await AuthService.login(password);
        AuditLogService.log('LOGIN_SUCCESS');
        res.json({ token });
    } catch (error) {
        AuditLogService.log('LOGIN_FAILED');
        res.status(401).json({ error: 'Invalid password' });
    }
};

export const verify = async (req, res) => {
    res.json({ valid: true });
};