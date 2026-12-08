import _ from 'lodash';
import moment from 'moment';

import { getCycleTimeColumnCodes, getCycleTimeEndCodes, createCycleTimeCalculator, getConfiguredCycleTime } from "../services/CycleTimeService.js";
import { getProjectWorkflow } from "../services/WorkflowResolver.js";
import { WORKFLOW_STAGES } from "../constants/WorkflowConstants.js";

const { PJ_EPIC, PJ_COMPLEXITE, PJ_SPRINTS, PJ_EPIC_NAME, PJ_ETIQUETTES, PJ_LIEN_EPIC} = process.env;

/**
 * Transforme les données brutes de JIRA en un objet Ticket (ton modèle)
 * @param {Object} issues - Données brutes de l'API JIRA
 * @returns {Ticket} - Objet Project normalisé
 */
function mapIssueToTicket(issue, project, sprintId) {
    var enumStatus = _.get(project, "enumStatus", []);
    var labelSLEOK = _.get(project, "labelSLEOK", "SLE-OK");
    var labelSLEKO = _.get(project, "labelSLEKO", "SLE-KO");
    const workflow = getProjectWorkflow(project);
    let result = getChangeLogStatus(_.get(issue, "changelog", []), enumStatus);
    let changelogStatus = result.changelogStatus;
    let errorMappingStatus = result.errorMappingStatus;
    const currentStatusCode = _.trim(_.get(issue, "fields.status.name", ""));
    const currentEnumStatus = _.find(enumStatus, status => _.trim(_.get(status, "code", "")) === currentStatusCode);
    if (currentStatusCode && !currentEnumStatus) {
        errorMappingStatus.push(currentStatusCode);
    }
    errorMappingStatus = [...new Set(errorMappingStatus)];
    let visionSLE = _.first(_.filter(_.get(issue, `fields.${PJ_ETIQUETTES}`, []), label => label === labelSLEOK || label === labelSLEKO));
    let blockingStates = getBlockingStates(_.get(issue, "changelog", []));
    let dateToAddSprint = getDateToAddSprint(_.get(issue, "changelog", []), sprintId, _.get(issue, "fields.created"));
    let dateToDeleteSprint = getDateToDeleteSprint(_.get(issue, "changelog", []), sprintId);
    let status = {code: currentStatusCode, etat: _.get(currentEnumStatus, "etat"), ignoreDebit: _.get(currentEnumStatus, "ignoreDebit", false),};
    let dateDone = getDateDone(changelogStatus, status, _.get(issue, "fields.created"), workflow);
    let dateMiseEnProd = getDateMiseEnProd(changelogStatus, dateDone, workflow);
    let dateRecette = getDateRecette(changelogStatus, dateMiseEnProd, workflow);
    let dateBacklogRecette = getDateBacklogRecette(changelogStatus, dateRecette, workflow);
    let dateLivraisonRecette = getDateLivraisonRecette(changelogStatus, dateBacklogRecette, workflow);
    let dateEnCours = getDateEnCours(changelogStatus, dateLivraisonRecette, workflow);
    let datePretAFaire = getDatePretAFaire(changelogStatus, dateEnCours, workflow);
    let dateAffinage = getDateAffinage(changelogStatus, datePretAFaire, workflow);
    let dateAnalyse = getDateAnalyse(changelogStatus, dateAffinage, workflow);
    let complexite = _.get(issue, `fields.${PJ_COMPLEXITE}`, 0);
    let ignoreDebit = _.get(status, "ignoreDebit", false);
    const cycleTimeColumnCodes = getCycleTimeColumnCodes(project);
    const cyclesTimes = getCyclesTimes(changelogStatus, _.get(issue, "fields.created"), status, ignoreDebit, {dateDone, dateMiseEnProd, dateRecette, dateBacklogRecette, dateLivraisonRecette, dateEnCours, datePretAFaire, dateAffinage, dateAnalyse}, cycleTimeColumnCodes, workflow, getCycleTimeEndCodes(project));
    let sprints = extractListSprint(_.get(issue, `fields.${PJ_SPRINTS}`, []));
    let labels = _.get(issue, "fields.labels", []);
    let epicLink = _.get(issue, `fields.${PJ_LIEN_EPIC}`);
    let rework = getReworkItems(_.get(issue, "key"), changelogStatus, status, epicLink, labels, project);
    let assignee = {
        person:_.get(issue, "fields.assignee.displayName"),
        avatarUrls:_.get(issue, "fields.assignee.avatarUrls.48x48"),
        dataProtected:true
    }
    return {
        "key": _.get(issue, "key"),
        "titre": { value:_.get(issue, "fields.summary"), dataProtected:true},
        "versions": _.get(issue, "fields.fixVersions"),
        "assignee":assignee,
        "issuetype": _.get(issue, "fields.issuetype"),
        "created": _.get(issue, "fields.created"),
        "status": status,
        "changelogStatus": changelogStatus,
        "blockingStates":blockingStates,
        "isBlocked":_.get(_.last(blockingStates), "blocked", false),
        "dateDone": dateDone,
        "dateMiseEnProd":dateMiseEnProd,
        "dateRecette":dateRecette,
        "dateBacklogRecette":dateBacklogRecette,
        "dateLivraisonRecette":dateLivraisonRecette,
        "dateEnCours":dateEnCours,
        "datePretAFaire":datePretAFaire,
        "dateAffinage":dateAffinage,
        "dateAnalyse":dateAnalyse,
        "complexite":complexite,
        "dateToAddSprint":dateToAddSprint,
        "dateToDeleteSprint":dateToDeleteSprint,
        "cycleTimes": cyclesTimes,
        "cyclesTimes": cyclesTimes,
        "ignoreDebit": ignoreDebit,
        "errorMappingStatus":errorMappingStatus,
        "sprints":sprints,
        "visionSLE":visionSLE,
        "labels":labels,
        "epicLink":epicLink,
        "rework":rework
    };
}

function extractListSprint(sprintStringTab){
    const sprints = [];
    _.forEach(sprintStringTab, sprintString => {
        // Extraire la partie entre le premier [ et le dernier ]
        const startIndex = sprintString.indexOf('[');
        const endIndex = sprintString.lastIndexOf(']');
        if (startIndex === -1 || endIndex === -1) return null;

        const propertiesString = sprintString.slice(startIndex + 1, endIndex);

        // Split manuel pour gérer les valeurs avec des virgules ou des =
        const properties = {};
        let currentKey = '';
        let currentValue = '';
        let inBrackets = 0;
        let i = 0;

        while (i < propertiesString.length) {
            const char = propertiesString[i];

            if (char === '[') {
                inBrackets++;
                currentValue += char;
            } else if (char === ']') {
                inBrackets--;
                currentValue += char;
            } else if (char === '=' && inBrackets === 0) {
                currentKey = currentValue;
                currentValue = '';
            } else if (char === ',' && inBrackets === 0) {
                properties[currentKey] = currentValue;
                currentKey = '';
                currentValue = '';
            } else {
                currentValue += char;
            }
            i++;
        }

        // Ajouter la dernière paire
        if (currentKey) {
            properties[currentKey] = currentValue;
        }

        // Nettoyer les valeurs avec Lodash
        const cleanedProperties = _.mapValues(properties, (value, key) => {
            if (value === '<null>') return null;
            if (value === 'false') return false;
            if (value === 'true') return true;
            if (key === 'id' || key === 'rapidViewId' || key === 'sequence') {
                return _.toNumber(value); // Convertir en nombre
            }
            return _.trim(value);
        });

        sprints.push(cleanedProperties);
    });
    return sprints;
}

// Retourne la première date d'entrée dans une étape (colonne racine ou l'une de ses sous-catégories),
// si elle précède la date par défaut.
function getDateStatus(changelogStatus, defaultDate, stage, workflow){
    const stageCodes = workflow.getStageCodes(stage);
    let changeLog = _.find(changelogStatus, changeLog => {
        return stageCodes.includes(_.get(changeLog, "etat"));
    });
    if(changeLog){
        let date = _.get(changeLog, "date");
        if(moment(date).isBefore(moment(defaultDate))){
            return date;
        }
    }
    return defaultDate;
}

function getDateAnalyse(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.AFFINAGE, workflow);
}

function getDateAffinage(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.ESTIMATION, workflow);
}

function getDatePretAFaire(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.BACKLOG_SPRINT, workflow);
}

function getDateLivraisonRecette(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.ATTENTE_LIVRAISON, workflow);
}

function getDateBacklogRecette(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.BACKLOG_RECETTE, workflow);
}

function getDateRecette(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.RECETTE, workflow);
}

function getDateEnCours(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.EN_COURS, workflow);
}

function getDateMiseEnProd(changelogStatus, defaultDate, workflow){
    return getDateStatus(changelogStatus, defaultDate, WORKFLOW_STAGES.MEP, workflow);
}

// Date de passage à l'étape Terminée, quelle que soit la sous-catégorie de cette étape.
function getDateDone(changelogStatus, status, created, workflow){
    if(workflow.isInStage(_.get(status, "etat"), WORKFLOW_STAGES.TERMINE)){
        let changeLog = _.find(changelogStatus, changeLog => {
            return workflow.isInStage(_.get(changeLog, "etat"), WORKFLOW_STAGES.TERMINE);
        });
        if(changeLog === undefined){
            console.log("incoherente data")
            return created;
        }
        return _.get(changeLog, "date");
    }
    return undefined;
}

function getDateToAddSprint(changesLog, sprintId, created){
    if(sprintId){
        let changesSprint = _.filter(_.get(changesLog, "histories", []), change => {
            let itemSprint = _.first(_.get(change, "items", []));
            if(itemSprint && _.get(itemSprint, "field") === "Sprint"
                && _.get(itemSprint, "to") === sprintId.toString()) {
                return true;
            }
            return false;
        });
        if(_.get(_.last(changesSprint), "created")){
            return _.get(_.last(changesSprint), "created");
        }else{
            return created;
        }
    }
    return undefined;
}

function getBlockingStates(changelog){
    var blockingStates = [];
    _.forEach(_.get(changelog, "histories", []), history => {
        _.forEach(_.get(history, "items", []), item => {
            if(_.get(item, "field") === "indicateur"){
                let status = _.get(item, "toString", "");
                let blocked = false;
                if(status === "Bloquée"){
                    blocked = true;
                }
                blockingStates.push({
                    "blocked":blocked,
                    "date":_.get(history, "created")
                });
            }
        });
    });
    return blockingStates;
}

function getDateToDeleteSprint(changesLog, sprintId){
    if(sprintId){
        let changesSprint = _.filter(_.get(changesLog, "histories", []), change => {
            let itemSprint = _.first(_.get(change, "items", []));
            if(itemSprint && _.get(itemSprint, "field") === "Sprint"
                && _.get(itemSprint, "from") === sprintId.toString()) {
                return true;
            }
            return false;
        });
        return _.get(_.last(changesSprint), "created");
    }
    return undefined;
}

function getChangeLogStatus(changelog, enumStatus) {
    const errorMappingStatus = new Set();
    const changelogStatus = [];
    _.forEach(_.get(changelog, "histories", []), history => {
        _.forEach(_.get(history, "items", []), item => {
            if (_.get(item, "field") !== "status") {return;}

            const status = _.trim(_.get(item, "toString", ""));
            const lastStatus = _.trim(_.get(item, "fromString", ""));
            const aEnumStatus = _.find(enumStatus, enumValue => _.trim(_.get(enumValue, "code", "")) === status);
            const aEnumLastStatus = _.find(enumStatus, enumValue => _.trim(_.get(enumValue, "code", "")) === lastStatus);
            if (status && !aEnumStatus) {
                errorMappingStatus.add(status);
            }

            if (lastStatus && !aEnumLastStatus) {
                errorMappingStatus.add(lastStatus);
            }

            if (!aEnumStatus) {return;}

            changelogStatus.push({
                status: status,
                etat: _.get(aEnumStatus, "etat"),
                label: _.get(aEnumStatus, "code"),
                date: _.get(history, "created"),
                lastStatus: lastStatus,
                lastEtat: _.get(aEnumLastStatus, "etat"),
                lastLabel: _.get(aEnumLastStatus, "code"),
                enumTime: _.get(aEnumStatus, "enumTime", 0),
                lastEnumTime: _.get(aEnumLastStatus, "enumTime", 0),
                etatIgnoreDebit: _.get(aEnumStatus, "ignoreDebit", false),
                lastEtatIgnoreDebit: _.get(aEnumLastStatus, "ignoreDebit", false),
            });
        });
    });
    return {changelogStatus: changelogStatus, errorMappingStatus: [...errorMappingStatus]};
}

// Calcule les durées historiques du workflow et le Cycle Time défini par les colonnes configurées du projet.
// Chaque durée historique couvre une étape entière : la colonne racine et ses sous-catégories (ex. 2, 2.1, 2.2).
function getCyclesTimes(changelogStatus, dateCreation, status, ignoreDebit, dates, cycleTimeColumnCodes, workflow, cycleTimeEndCodes) {
    const calculateCycleTime = createCycleTimeCalculator(changelogStatus, dateCreation); // Mémorise les calculs déjà effectués pour éviter de reparcourir le changelog pour une même colonne.
    const calculateStageTime = (stage, dateDone) => calculateCycleTime(workflow.getStageCodes(stage), dateDone);
    const cycleTimeBacklogProduit = calculateStageTime(WORKFLOW_STAGES.BACKLOG_PRODUIT, dates.dateAnalyse);
    const cycleTimeAffinage = calculateStageTime(WORKFLOW_STAGES.AFFINAGE, dates.dateAffinage);
    const cycleTimeEstimation = calculateStageTime(WORKFLOW_STAGES.ESTIMATION, dates.datePretAFaire);
    const cycleTimeBacklogSprint = calculateStageTime(WORKFLOW_STAGES.BACKLOG_SPRINT, dates.dateEnCours);
    const cycleTimeEnCours = calculateStageTime(WORKFLOW_STAGES.EN_COURS, dates.dateLivraisonRecette);
    const cycleTimeEnAttenteLivraison = calculateStageTime(WORKFLOW_STAGES.ATTENTE_LIVRAISON, dates.dateBacklogRecette);
    const cycleTimeBacklogRecette = calculateStageTime(WORKFLOW_STAGES.BACKLOG_RECETTE, dates.dateRecette);
    const cycleTimeRecette = calculateStageTime(WORKFLOW_STAGES.RECETTE, dates.dateMiseEnProd);
    const cycleTimeMEP = calculateStageTime(WORKFLOW_STAGES.MEP, dates.dateDone);
    const leadTime = ignoreDebit
        ? {time: 0, find: false, done: false}
        : {
            time: cycleTimeBacklogProduit.time + cycleTimeAffinage.time + cycleTimeEstimation.time + cycleTimeBacklogSprint.time + cycleTimeEnCours.time + cycleTimeEnAttenteLivraison.time + cycleTimeBacklogRecette.time + cycleTimeRecette.time + cycleTimeMEP.time,
            find: [cycleTimeBacklogProduit, cycleTimeAffinage, cycleTimeEstimation, cycleTimeBacklogSprint, cycleTimeEnCours, cycleTimeEnAttenteLivraison, cycleTimeBacklogRecette, cycleTimeRecette, cycleTimeMEP].some((cycleTime) => cycleTime.find),
            done: workflow.isInStage(status?.etat, WORKFLOW_STAGES.TERMINE)
        };
    const configuredCycleTime = getConfiguredCycleTime(cycleTimeColumnCodes, calculateCycleTime, ignoreDebit, cycleTimeEndCodes);
    // Nouvelles mesures génériques : temps exact par colonne et temps par étape (sous-catégories comprises).
    const columnTimes = Object.fromEntries(workflow.codes.map((code) => [code, calculateCycleTime(code)]));
    const stageTimes = Object.fromEntries(workflow.getRootCodes().map((stage) => [stage, calculateStageTime(stage)]));

    return {
        cycleTimeBacklogProduit,
        cycleTimeAffinage,
        cycleTimeEstimation,
        cycleTimeBacklogSprint,
        cycleTimeEnCours,
        cycleTimeEnAttenteLivraison,
        cycleTimeBacklogRecette,
        cycleTimeRecette,
        cycleTimeMEP,
        leadTime,
        configuredCycleTime,
        sle: configuredCycleTime,
        cycleTimeCodes: cycleTimeColumnCodes,
        columnTimes,
        stageTimes
    };
}

/**
 * Ajuste détections des tickets en rework et retour d'object rework
 * @param {Array} tickets - Liste des tickets
 * @param {Configuration} configuration
 * @returns {Array} - Reworks.
 */
export const getReworkItems = (key, changeLogs, status, epicLink, labels, project) => {
    let ignoreDebit = _.get(status, "ignoreDebit", false);
    if(ignoreDebit) return undefined;
    // Les règles s'appliquent par étape : une sous-catégorie (ex. 2.1, 3.2) suit la règle de sa colonne parente.
    const workflow = getProjectWorkflow(project);
    const etatDoneDateMiseEnProd = (etat) => workflow.isStageAtOrAfter(etat, WORKFLOW_STAGES.MEP);
    const etatDoneDateBacklogRecette = (etat) => workflow.isStageAtOrAfter(etat, WORKFLOW_STAGES.BACKLOG_RECETTE);
    const etatDoneDateDone = (etat) => workflow.isInStage(etat, WORKFLOW_STAGES.TERMINE);
    const etatDone = (etat) => workflow.isStageAtOrAfter(etat, WORKFLOW_STAGES.BACKLOG_RECETTE);
    const etatEnCours = (etat) => workflow.isStageAtOrBefore(etat, WORKFLOW_STAGES.EN_COURS);
    const etatEnCoursDone = (etat) => workflow.isStageAtOrBefore(etat, WORKFLOW_STAGES.RECETTE);

    let isOnError = false;
    const changelogStatus = []
    const rework = {
        "issuetype":{name:"rework"},
        "status":status,
        "created":undefined,
        "dateMiseEnProd":undefined,
        "dateBacklogRecette":undefined,
        "dateDone":undefined,
        "cycleTimes": undefined,
        "cyclesTimes": undefined,
        "labels":labels,
        "epicLink":epicLink
    };
    _.forEach(changeLogs, changeLog => {
        const etat = _.get(changeLog, "etat");
        const lastEtat = _.get(changeLog, "lastEtat");
        const lastEtatIgnoreDebit = _.get(changeLog, "lastEtatIgnoreDebit");
        if(etat !== lastEtat && etatDone(lastEtat)  && etatEnCours(etat) && !lastEtatIgnoreDebit){
            rework["key"] = key;
            if(rework.created === undefined) rework.created = new Date(_.get(changeLog, "date"));
            isOnError = true;
        }else if(etat !== lastEtat && etatEnCoursDone(lastEtat) && etatDone(etat) && isOnError){
            if(etatDoneDateMiseEnProd(etat) && rework.dateMiseEnProd === undefined) rework.dateMiseEnProd = new Date(_.get(changeLog, "date"));
            if(etatDoneDateBacklogRecette(etat) && rework.dateBacklogRecette === undefined) rework.dateBacklogRecette = new Date(_.get(changeLog, "date"));
            if(etatDoneDateDone(etat) && rework.dateDone === undefined) rework.dateDone = new Date(_.get(changeLog, "date"));
        }

        if(isOnError){
            changelogStatus.push(changeLog);
        }
    });
    if(isOnError){
        rework["changelogStatus"] = changelogStatus;
        const dateDone = getDateDone(changelogStatus, status, _.get(rework, "created"), workflow);
        const dateMiseEnProd = getDateMiseEnProd(changelogStatus, dateDone, workflow);
        const dateRecette = getDateRecette(changelogStatus, dateMiseEnProd, workflow);
        const dateBacklogRecette = getDateBacklogRecette(changelogStatus, dateRecette, workflow);
        const dateLivraisonRecette = getDateLivraisonRecette(changelogStatus, dateBacklogRecette, workflow);
        const dateEnCours = getDateEnCours(changelogStatus, dateLivraisonRecette, workflow);
        const datePretAFaire = getDatePretAFaire(changelogStatus, dateEnCours, workflow);
        const dateAffinage = getDateAffinage(changelogStatus, datePretAFaire, workflow);
        const dateAnalyse = getDateAnalyse(changelogStatus, dateAffinage, workflow);
        const cycleTimeColumnCodes = getCycleTimeColumnCodes(project);
        const cyclesTimes = getCyclesTimes(changelogStatus, _.get(rework, "created"), status, false, {dateDone, dateMiseEnProd, dateRecette, dateBacklogRecette, dateLivraisonRecette, dateEnCours, datePretAFaire, dateAffinage, dateAnalyse}, cycleTimeColumnCodes, workflow, getCycleTimeEndCodes(project));
        rework.cycleTimes = cyclesTimes;
        rework.cyclesTimes = cyclesTimes;
        return rework;
    }
    return undefined;
}

export {mapIssueToTicket};