import ratelimit from 'express-rate-limit';

export const loginLimiter = ratelimit({
    windowMs: 15 * 60 * 1000, 
    max: 5,
    message: 'Too many login attempts from this IP, please try again after a minute',
});