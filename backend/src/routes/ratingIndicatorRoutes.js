import express from "express";
import { createRatingEntry, createRatingIndicator, deleteRatingEntry, deleteRatingIndicator, getRatingIndicatorHistory, getRatingIndicatorsByProject, updateRatingEntry, updateRatingIndicator } from "../controllers/ratingIndicatorController.js";

const router = express.Router();

router.post('/projects/:projectKey', createRatingIndicator);
router.get('/projects/:projectKey', getRatingIndicatorsByProject);
router.patch('/projects/:projectKey/:indicatorId', updateRatingIndicator);
router.delete('/projects/:projectKey/:indicatorId', deleteRatingIndicator);
router.post('/projects/:projectKey/:indicatorId/entries', createRatingEntry);
router.patch('/projects/:projectKey/:indicatorId/entries/:entryDate', updateRatingEntry);
router.delete('/projects/:projectKey/:indicatorId/entries/:entryDate', deleteRatingEntry);
router.get('/projects/:projectKey/:indicatorId/history', getRatingIndicatorHistory);

export default router;