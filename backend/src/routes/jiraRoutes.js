import express from 'express';
import { getAllSprints, getTicketsForSprint, getAllTickets, getVersions, getLastVersions, getCreatedAddedTicketsDuringSprint } from "../controllers/jiraController.js";

const router = express.Router();

router.post('/sprints/:board', getAllSprints);
router.post('/sprints/:board/project/:projectKey/getCreatedAddedTicketsDuringSprint', getCreatedAddedTicketsDuringSprint);
router.post('/project/:projectJiraKey/sprint/:sprintId', getTicketsForSprint);
router.post('/project/:projectJiraKey', getAllTickets);
router.post('/versions/:projectKey', getVersions);
router.post('/versions/:projectKey/last', getLastVersions);

export default router;