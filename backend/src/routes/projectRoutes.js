import express from "express";
import { getAllProjects, getProjectByKey, updateProject, updateGeneralSettings, updateMappingSettings, createProject, importProject, deleteProject } from "../controllers/projectController.js";
import { verifyAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get('/', getAllProjects);
router.put('/', verifyAdmin, createProject);
router.post('/import', verifyAdmin, importProject);
router.get('/:key', getProjectByKey);
router.patch('/:key/general-settings', updateGeneralSettings);
router.patch('/:key/mapping-settings', updateMappingSettings);
router.post('/:key', updateProject);
router.delete('/:key', verifyAdmin, deleteProject);

export default router;