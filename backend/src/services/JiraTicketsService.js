import jiraTicketsFetchService from "./JiraTicketsFetchService.js";
import projectService from "./ProjectService.js";
import sprintService from "./JiraSprintService.js";
import {mapIssueToTicket} from "../mappers/TicketMapper.js";
import _ from 'lodash';
import moment from 'moment';
import { subDays, isBefore, isAfter } from 'date-fns';
import { getEpics } from './EpicService.js';

class JiraTicketsService {

    async getTicketsForSprint(projectJiraKey, sprintId, filtreSupp, projectKey) {
        const project = await projectService.getProjectByKey(projectKey);
        const sprint = await sprintService.getSprint(sprintId);
        const anomalieString = _.get(project, "anomalieString", "\"Anomalie - Recette\", \"Anomalie - PREX REC\"");
        const incidentString = _.get(project, "incidentString", "\"Incident - Production\", \"Anomalie - Production\"");
        var ticketsForSprintPromise = execGetTicketsForSprint(project, projectJiraKey, sprintId, filtreSupp);
        var ticketsAddingInSprintPromise = execGetTicketsAddingInSprint(project, projectJiraKey, sprintId, filtreSupp, sprint);
        var ticketsRemoveInSprintPromise = execGetTicketsRemoveInSprint(project, projectJiraKey, sprintId, filtreSupp, sprint);
        var ticketsAnoAndIncidentAddingInSprintPromise = execGetTicketsAnoAndIncidentAddingInSprint(project, projectJiraKey, sprintId, filtreSupp,
            anomalieString, incidentString);

        let [
            ticketsForSprint,
            ticketsAddingInSprint,
            ticketsRemoveInSprint,
            ticketsAnoAndIncidentAddingInSprint,
        ] = await Promise.all(
        [
            ticketsForSprintPromise,
            ticketsAddingInSprintPromise,
            ticketsRemoveInSprintPromise,
            ticketsAnoAndIncidentAddingInSprintPromise
        ]);

        ticketsForSprint = await setEpic(ticketsForSprint);
        ticketsAddingInSprint = await setEpic(ticketsAddingInSprint);
        ticketsRemoveInSprint = await setEpic(ticketsRemoveInSprint);
        ticketsAnoAndIncidentAddingInSprint = await setEpic(ticketsAnoAndIncidentAddingInSprint);

        return {
            ticketsForSprint:ticketsForSprint,
            ticketsAddingInSprint:ticketsAddingInSprint,
            ticketsRemoveInSprint:ticketsRemoveInSprint,
            ticketsAnoAndIncidentAddingInSprint:ticketsAnoAndIncidentAddingInSprint,
            sprintId:sprintId,
            sprint:sprint
        };
    }

    async getCreatedAndAddedTicketsDuringSprints(board, projectKey, sprints, days, projectJiraKey, filtreSupp){
        const project = await projectService.getProjectByKey(projectKey);
        const date = subDays(new Date(), days);
        const sprintsFilted = _.filter(sprints, sprint => {
            return isBefore(date, _.get(sprint, "endDate"));
        })
        const ticketsPromise = [];

        _.forEach(sprintsFilted, sprint => {
            ticketsPromise.push(execGetTicketsCreatedAndAddedDuringSprint(board, project, projectJiraKey, _.get(sprint, "id"), filtreSupp, sprint));
        });

        let ticketsAddingInSprint = [];
        await Promise.all(ticketsPromise).then((values) => {
            _.forEach(values, value => {
                ticketsAddingInSprint = _.concat(ticketsAddingInSprint, value);
            });
        });
        return await setEpic(ticketsAddingInSprint);
    }

    async getAllTickets(projectJiraKey, filtreSupp, projectKey) {
        const project = await projectService.getProjectByKey(projectKey);
        var issuesTickets = await jiraTicketsFetchService.getAllTickets(projectJiraKey, filtreSupp);
        var tickets = _.map(issuesTickets, issue => mapIssueToTicket(issue, project, undefined))
        tickets = await setEpic(tickets);
        return tickets;
    }

    async getTicketForVersion(version, projectJiraKey, projectKey, filtreSupp){
        const project = await projectService.getProjectByKey(projectKey);
        var filtreSuppVersion = ` AND fixVersion = "${_.get(version, "name", "")}" `;
        if(filtreSupp){
            filtreSuppVersion += filtreSupp;
        }
        var issuesTickets = await jiraTicketsFetchService.getAllTickets(projectJiraKey, filtreSuppVersion);
        var tickets = _.map(issuesTickets, issue => mapIssueToTicket(issue, project, undefined));
        tickets = await setEpic(tickets);
        return tickets;
    }
}

const execGetTicketsForSprint = async (project, projectJiraKey, sprintId, filtreSupp) => {
    var issuesTicketForSprint = await jiraTicketsFetchService.getTicketsForSprint(projectJiraKey, sprintId, filtreSupp);
    return _.map(issuesTicketForSprint, issue => mapIssueToTicket(issue, project, sprintId));
}

const execGetTicketsAddingInSprint = async (project, projectJiraKey, sprintId, filtreSupp, sprint) => {
    var issuesTicketForSprint = await jiraTicketsFetchService.getTicketsAddingInSprint(projectJiraKey, sprintId, filtreSupp, _.get(project, "board"));
    var tickets = _.map(issuesTicketForSprint, issue => mapIssueToTicket(issue, project, sprintId));
    return _.filter(tickets, ticket => {
        let dateToAddSprint = _.get(ticket, "dateToAddSprint");
        if(dateToAddSprint){
            let dateAdd = moment(dateToAddSprint);
            let dateSprint = moment(_.get(sprint, "startDate"));
            dateSprint.set("hour", 23).set("minute", 59);
            if(dateAdd.isBefore(dateSprint)){
                    return false;
            }
        }
        return true;
    });
}

const execGetTicketsCreatedAndAddedDuringSprint = async (board, project, projectJiraKey, sprintId, filtreSupp, sprint) => {
    var issuesTicketForSprint = await jiraTicketsFetchService.getTicketsAddingInSprint(projectJiraKey, sprintId, filtreSupp, board);
    var tickets = _.map(issuesTicketForSprint, issue => mapIssueToTicket(issue, project, sprintId));
    return _.filter(tickets, ticket => {
        let dateToAddSprint = _.get(ticket, "dateToAddSprint");
        if(dateToAddSprint){
            let dateAdd = moment(dateToAddSprint);
            let created = moment(_.get(ticket, "created"));
            let dateSprint = moment(_.get(sprint, "startDate"));
            dateSprint.set("hour", 23).set("minute", 59);
            if(dateAdd.isAfter(dateSprint) && created.isAfter(dateSprint)){
                return true;
            }
        }
        return false;
    });
}


const execGetTicketsRemoveInSprint = async (project, projectJiraKey, sprintId, filtreSupp, sprint) => {
    var issuesTicketForSprint = await jiraTicketsFetchService.getTicketsRemoveInSprint(projectJiraKey, sprintId, filtreSupp, _.get(project, "board"));
    var tickets = _.map(issuesTicketForSprint, issue => mapIssueToTicket(issue, project, sprintId));
    return _.filter(tickets, ticket => {
        let dateToDeleteSprint = _.get(ticket, "dateToDeleteSprint");
        if(dateToDeleteSprint){
            let dateDelete = moment(dateToDeleteSprint);
            let dateSprint = moment(_.get(sprint, "startDate"));
            dateSprint.set("hour", 23).set("minute", 59);
            if(dateDelete.isBefore(dateSprint)){
                    return false;
            }
        }
        return true;
    });
}

const execGetTicketsAnoAndIncidentAddingInSprint = async (project, projectJiraKey, sprintId, filtreSupp, anomalieString, incidentString) => {
    var issuesTicketForSprint = await jiraTicketsFetchService.getTicketsAnoAndIncidentAddingInSprint(projectJiraKey, sprintId, filtreSupp, _.get(project, "board"),
     anomalieString, incidentString);
    return _.map(issuesTicketForSprint, issue => mapIssueToTicket(issue, project, sprintId));
}

const setEpic = async (tickets) => {
    const epicsLink = [...new Set(
        tickets.map(t => t.epicLink)
    )];

    const epics = await getEpics(epicsLink);
    const epicMap = new Map(epics.map(e => [e.key, e]));

    return tickets.map(t => ({
        ...t,
        epic: epicMap.get(t.epicLink)
    }));

}

export default new JiraTicketsService();