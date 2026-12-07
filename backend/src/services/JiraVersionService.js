import jiraVersionFetchService from "./JiraVersionFetchService.js";
import jiraTicketsService from "./JiraTicketsService.js";
import {mapIssueToVersion} from "../mappers/VersionMapper.js";
import _ from 'lodash';
import {
  isBefore,
  addDays
} from 'date-fns';

class JiraVersionService {

    async getVersions(projectKey, projectJiraKey, filtreSupp) {
        const versionsPromise = [];
        _.forEach(projectJiraKey, aKey => {
            versionsPromise.push(jiraVersionFetchService.getVersions(aKey));
        });

        const versions = [];
        const issuesPromise = await Promise.all(versionsPromise);

        _.forEach(issuesPromise, issues => {
            _.forEach(issues, issue => {
                versions.push(mapIssueToVersion(issue));
            });
        });

        const versionsFilted = _.filter(versions, version => {
            return _.get(version, "archived", false) === false
                && _.get(version, "released", false) === false
        });

        // Crée un tableau de promesses associées à chaque version
        const ticketsByVersionPromises = [];
        _.forEach(versionsFilted, version => {
            ticketsByVersionPromises.push(mapTicketForVersion(version, projectJiraKey, projectKey, filtreSupp));
        });

        // Attend que toutes les promesses se résolvent
        const results = await Promise.all(ticketsByVersionPromises);

        // Associe les tickets à chaque version
        const versionsWithTickets = results.map((result) => {
            return { ...result.version, tickets: result.tickets };
        });

        return versionsWithTickets;
    }

    async getLastVersions(projectKey, projectJiraKey, filtreSupp, nbVersion) {
        const versionsPromise = [];
        _.forEach(projectJiraKey, aKey => {
            versionsPromise.push(jiraVersionFetchService.getVersions(aKey));
        });

        const versions = [];
        const issuesPromise = await Promise.all(versionsPromise);

        _.forEach(issuesPromise, issues => {
            _.forEach(issues, issue => {
                versions.push(mapIssueToVersion(issue));
            });
        });

        const now = new Date();

        const lastVersion = _.takeRight(_.filter(versions, version => {
            const dateProd = _.get(version, "dateLivraisons.PROD.realisee") ? new Date(_.get(version, "dateLivraisons.PROD.realisee")) :
                             _.get(version, "dateLivraisons.PROD.prevue") ? new Date(_.get(version, "dateLivraisons.PROD.prevue")) :
                             _.get(version, "releaseDate") ? new Date(_.get(version, "releaseDate")) :
                             null;
            return dateProd !== null && isBefore(dateProd, now)
        }), nbVersion);

        // Crée un tableau de promesses associées à chaque version
        const ticketsByVersionPromises = [];
        _.forEach(lastVersion, version => {
            ticketsByVersionPromises.push(mapTicketForVersion(version, projectJiraKey, projectKey, filtreSupp));
        });

        // Attend que toutes les promesses se résolvent
        const results = await Promise.all(ticketsByVersionPromises);

        // Associe les tickets à chaque version
        const versionsWithTickets = results.map((result) => {
            return { ...result.version, tickets: result.tickets };
        });

        return versionsWithTickets;
    }
}

async function mapTicketForVersion(version, projectJiraKey, projectKey, filtreSupp){
    const tickets = await jiraTicketsService.getTicketForVersion(version, projectJiraKey, projectKey, filtreSupp);
    return { version, tickets };
}

export default new JiraVersionService();