import express from "express";
import { getAllProjects, getProjectByKey, updateProject, updateGeneralSettings, updateMappingSettgings, createProject, importProject, deleteProject } from "../controllers/projectController.js";
import { verifyAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get('/', getAllProjects);
router.put('/', verifyAdmin, createProject);
router.post('/import', verifyAdmin, importProject);
router.get('/:key', getProjectByKey);
router.patch('/:key/general-settings', udateGeneralSettings);
router.patch('/:key/mapping-settings', updateMappingSettgings);
router.post('/:key', updateProject);
router.delete('/:key', verifyAdmin, deleteProject);

export default router;