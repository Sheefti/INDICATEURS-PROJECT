import JiraSprintService from "../services/JiraSprintService.js";
import JiraTicketsService from "../services/JiraTicketsService.js";
import JiraVersionService from "../services/JiraVersionService.js";
import _ from "lodash";

export const getAllSprints = async (req, res) => {
  try {
    const { board } = req.params;
    const body = req.body;
    let originBoardId = _.get(body, "originBoardId", []);
    let ignoreSprints = _.get(body, "ignoreSprints", []);
    let sprintName = _.get(body, "sprintName");
    const sprints = await JiraSprintService.getSprints(board, originBoardId, ignoreSprints);
    const sprint = JiraSprintService.extractSprintEnCours(sprints, sprintName);
    const next3Sprints = JiraSprintService.getNext3Sprints(sprints);
    res.json({
      sprints: sprints,
      sprint: sprint,
      next3Sprints: next3Sprints
    });
  } catch (err) {
    console.error("Erreur lors de la récupération de sprints :", err);
    res.status(500).json({ error: "Impossible de charger les sprints." });
  }
};

export const getCreatedAddedTicketsDuringSprint = async (req, res) => {
  try {
    const { board, projectKey} = req.params;
    const body = req.body;
    const originBoardId = _.get(body, "originBoardId", []);
    const ignoreSprints = _.get(body, "ignoreSprints", []);
    const days = _.get(body, "days", []);
    const filtreSupp = _.get(body, "filtreSupp", []);
    const projectJiraKey = _.get(body, "projectJiraKey", []);
    const sprints = await JiraSprintService.getSprints(board, originBoardId, ignoreSprints);
    const tickets = await JiraTicketsService.getCreatedAndAddedTicketsDuringSprints(board, projectKey, sprints, days, projectJiraKey, filtreSupp);
    res.json(tickets);
  } catch (err) {
    console.error("Erreur lors de la récupération des tickets créé et ajoutés pendant les sprints :", err);
    res.status(500).json({ error: "Impossible de charger les tickets créé et ajoutés pendant les sprints." });
  }
};

export const getTicketsForSprint = async (req, res) => {
  try {
    const { projectJiraKey, sprintId } = req.params;
    const body = req.body;
    let filtreSupp = _.get(body, "filtreSupp", "");
    let projectKey = _.get(body, "projectKey", "");
    const ticketsForSprint = await JiraTicketsService.getTicketsForSprint(projectJiraKey, sprintId, filtreSupp, projectKey);
    res.json(ticketsForSprint);
  } catch (err) {
    console.error("Erreur lors de la lecture du fichier :", err);
    res.status(500).json({ error: "Impossible de récupérer les tickets du sprint." });
  }
};

export const getAllTickets = async (req, res) => {
  try {
    const { projectJiraKey } = req.params;
    const body = req.body;
    let filtreSupp = _.get(body, "filtreSupp", "");
    let projectKey = _.get(body, "projectKey", "");
    const tickets = await JiraTicketsService.getAllTickets(projectJiraKey, filtreSupp, projectKey);
    res.json(tickets);
  } catch (err) {
    console.error("Erreur lors de la lecture du fichier :", err);
    res.status(500).json({ error: "Impossible de récupérer les tickets du projet." });
  }
};

export const getVersions = async (req, res) => {
  try {
    const { projectKey } = req.params;
    const body = req.body;
    let filtreSupp = _.get(body, "filtreSupp", "");
    let projectJiraKey = _.get(body, "projectJiraKey", "");
    const versions = await JiraVersionService.getVersions(projectKey, projectJiraKey, filtreSupp);
    res.json(versions);
  } catch (err) {
    console.error("Erreur lors de la lecture du fichier :", err);
    res.status(500).json({ error: "Impossible de récupérer les versions." });
  }
};

export const getLastVersions = async (req, res) => {
  try {
    const { projectKey } = req.params;
    const body = req.body;
    let filtreSupp = _.get(body, "filtreSupp", "");
    let projectJiraKey = _.get(body, "projectJiraKey", "");
    let nbVersions = _.get(body, "nbVersions", 30);
    const version = await JiraVersionService.getLastVersions(projectKey, projectJiraKey, filtreSupp, nbVersions);
    res.json(version);
  } catch (err) {
    console.error("Erreur lors de la lecture du fichier :", err);
    res.status(500).json({ error: "Impossible de récupérer les versions." });
  }
};