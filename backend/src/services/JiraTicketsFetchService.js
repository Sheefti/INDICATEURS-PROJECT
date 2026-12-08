
import fetch from 'node-fetch';
import _ from 'lodash';
import { createJiraProxyAgent } from "../utils/ProxyUtils.js";
import { formatFiltreSupp } from '../utils/SecuriteUtils.js';
const { JIRA_BASE_URL, JIRA_API_TOKEN, PROXY_HOST, PROXY_PORT, DEFAULT_MAX_RESULTS, PJ_EPIC, PJ_COMPLEXITE, PJ_SPRINTS, PJ_LIEN_EPIC, PJ_ETIQUETTES} = process.env;

var options;
class JiraTicketsFetchService {
  constructor() {
    // Le proxy est optionnel : absent ou invalide, les appels Jira partent en direct.
        let proxyAgent = createJiraProxyAgent(PROXY_HOST, PROXY_PORT);

    options = {
        method: 'GET',
        agent: proxyAgent,
        headers: {
            // Nous n'accepterons que le JSON en résultat.
            'Accept': 'application/json',
            // Dans le cas d'une requête contenant un body,
            // par exemple une POST ou PUT, on définit le format du body.
            'Content-Type': 'application/json',
            // Cas d'usage courant pour gérer l'authentification avec une API REST.
            'Authorization': `Bearer ${JIRA_API_TOKEN}`
        }
    };
  }

  async getTicketsForSprint(projectJiraKey, sprintId, filtreSupp)  {
    const url = `${JIRA_BASE_URL}/rest/api/latest/search?jql=project in (${projectJiraKey}) ${formatFiltreSupp(filtreSupp)} AND issuetype != ${PJ_EPIC} AND Sprint = ${sprintId}`;
    return await execUrlToGetTickets(url);
  }

  async getAllTickets(projectJiraKey, filtreSupp)  {
    const url = `${JIRA_BASE_URL}/rest/api/latest/search?jql=project in (${projectJiraKey}) ${formatFiltreSupp(filtreSupp)} AND issuetype != ${PJ_EPIC}`;
    return await execUrlToGetTickets(url);
  }

  async getTicketsAddingInSprint(projectJiraKey, sprintId, filtreSupp, board)  {
    const url = `${JIRA_BASE_URL}/rest/api/latest/search?jql=project in (${projectJiraKey}) ${formatFiltreSupp(filtreSupp)} AND issuetype != ${PJ_EPIC} AND Sprint = ${sprintId} AND issueFunction in addedAfterSprintStart(${board}, "${sprintId}")`;
    return await execUrlToGetTickets(url);
  }

  async getTicketsRemoveInSprint(projectJiraKey, sprintId, filtreSupp, board)  {
    const url = `${JIRA_BASE_URL}/rest/api/latest/search?jql=project in (${projectJiraKey}) ${formatFiltreSupp(filtreSupp)} AND Sprint = ${sprintId} AND issuetype != ${PJ_EPIC} AND issueFunction in removedAfterSprintStart(${board}, "${sprintId}") `;
    return await execUrlToGetTickets(url);
  }

  async getTicketsAnoAndIncidentAddingInSprint(projectJiraKey, sprintId, filtreSupp, board, anomalieString, incidentString)  {
    const url = `${JIRA_BASE_URL}/rest/api/latest/search?jql=project in (${projectJiraKey}) ${formatFiltreSupp(filtreSupp)} AND Sprint = ${sprintId} AND issuetype in (${anomalieString}, ${incidentString}) AND issueFunction in addedAfterSprintStart(${board}, "${sprintId}")`;
    return await execUrlToGetTickets(url);
  }

}

const execUrlToGetTickets = async (url) => {
  var issues = [];

  var startAt = 0;
  var maxResults= 1;
  var total= 200;
  let tickets = await fetch(`${url}&expand=changelog&maxResults=${maxResults}&startAt=${startAt}&fields=status,issuetype,fixVersions,assignee,summary,created,${PJ_COMPLEXITE},${PJ_SPRINTS},${PJ_LIEN_EPIC},${PJ_ETIQUETTES}`, options)
      .then((response) => {return response.json()})
      .catch(error => {
          console.log("error", error);
      });

  total = _.get(tickets, "total", startAt);
  startAt += maxResults;
  issues = _.concat(issues, _.get(tickets, "issues", []));

  maxResults= Number(DEFAULT_MAX_RESULTS);
  var ticketsPromise = [];
  while(startAt < total){
    ticketsPromise.push(fetch(`${url}&expand=changelog&maxResults=${maxResults}&startAt=${startAt}&fields=status,issuetype,fixVersions,assignee,summary,created,${PJ_COMPLEXITE},${PJ_SPRINTS},${PJ_LIEN_EPIC},${PJ_ETIQUETTES}`, options)
        .then((response) => {return response.json()})
        .catch(error => {
            console.log("error", error);
        }));

    startAt += maxResults;
  }

  await Promise.all(ticketsPromise).then((values) => {
    _.forEach(values, value => {
      issues = _.concat(issues, _.get(value, "issues", []));
    });
  });
  return issues;
}


export default new JiraTicketsFetchService();