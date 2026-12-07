import 'dotenv/config.js';

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import authRoutes from './routes/authRoutes.js';
import confRoutes from './routes/confRoutes.js';
import jiraRoutes from './routes/jiraRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import ratingIndicatorRoutes from './routes/ratingIndicatorRoutes.js';

const app = express();

const corsOptions = {
    origin: (origin, callback) => {
        callback(null, true);
    },
    credentials: true,
};

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({limit: '5mb'}));
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/conf', confRoutes);
app.use('/api/jira', jiraRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/rating-indicators', ratingIndicatorRoutes);

app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && error.status === 400) {
        return res.status(400).json({ error: 'Invalid JSON' });
    }
    return next(error);
});

app.use((error, req, res, next) => {
    console.error("Erreur serveur non gérée:", error);
    return res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
});

