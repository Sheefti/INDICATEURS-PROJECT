import _ from 'lodash';
import moment from 'moment';

import { getCycleTimeColumnCodes, createCycleTimeCalculator, getConfiguredCycleTime } from "../services/CycleTimeService.js";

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
    let dateDone = getDateDone(changelogStatus, status, _.get(issue, "fields.created"));
    let dateMiseEnProd = getDateMiseEnProd(changelogStatus, dateDone);
    let dateRecette = getDateRecette(changelogStatus, dateMiseEnProd);
    let dateBacklogRecette = getDateBacklogRecette(changelogStatus, dateRecette);
    let dateLivraisonRecette = getDateLivraisonRecette(changelogStatus, dateBacklogRecette);
    let dateEnCours = getDateEnCours(changelogStatus, dateLivraisonRecette);
    let datePretAFaire = getDatePretAFaire(changelogStatus, dateEnCours);
    let dateAffinage = getDateAffinage(changelogStatus, datePretAFaire);
    let dateAnalyse = getDateAnalyse(changelogStatus, dateAffinage);
    let complexite = _.get(issue, `fields.${PJ_COMPLEXITE}`, 0);
    let ignoreDebit = _.get(status, "ignoreDebit", false);
    const cycleTimeColumnCodes = getCycleTimeColumnCodes(project);
    const cyclesTimes = getCyclesTimes(changelogStatus, _.get(issue, "fields.created"), status, ignoreDebit, {dateDone, dateMiseEnProd, dateRecette, dateBacklogRecette, dateLivraisonRecette, dateEnCours, datePretAFaire, dateAffinage, dateAnalyse}, cycleTimeColumnCodes);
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

function getDateStatus(changelogStatus, defaultDate, status){
    let changeLog = _.find(changelogStatus, changeLog => {
        return status.includes(_.get(changeLog, "etat"));
    });
    if(changeLog){
        let date = _.get(changeLog, "date");
        if(moment(date).isBefore(moment(defaultDate))){
            return date;
        }
    }
    return defaultDate;
}

function getDateAnalyse(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["-2"]);
}

function getDateAffinage(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["-1"]);
}

function getDatePretAFaire(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["0"]);
}

function getDateLivraisonRecette(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["1.1"]);
}

function getDateBacklogRecette(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["2"]);
}

function getDateRecette(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["3"]);
}

function getDateEnCours(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["1"]);
}

function getDateMiseEnProd(changelogStatus, defaultDate){
    return getDateStatus(changelogStatus, defaultDate, ["4"]);
}

function getDateDone(changelogStatus, status, created){
    if(_.get(status, "etat") === "5"){
        let changeLog = _.find(changelogStatus, changeLog => {
            return _.get(changeLog, "etat") === "5";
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
function getCyclesTimes(changelogStatus, dateCreation, status, ignoreDebit, dates, cycleTimeColumnCodes) {
    const calculateCycleTime = createCycleTimeCalculator(changelogStatus, dateCreation); // Mémorise les calculs déjà effectués pour éviter de reparcourir le changelog pour une même colonne.
    const cycleTimeBacklogProduit = calculateCycleTime("-3", dates.dateAnalyse);
    const cycleTimeAffinage = calculateCycleTime("-2", dates.dateAffinage);
    const cycleTimeEstimation = calculateCycleTime("-1", dates.datePretAFaire);
    const cycleTimeBacklogSprint = calculateCycleTime("0", dates.dateEnCours);
    const cycleTimeEnCours = calculateCycleTime("1", dates.dateLivraisonRecette);
    //const cycleTimeEnCoursDev = calculateCycleTime("1", undefined, 1);
    //const cycleTimeEnCoursRevueTest = calculateCycleTime("1", undefined, 2);
    const cycleTimeEnAttenteLivraison = calculateCycleTime("1.1", dates.dateBacklogRecette);
    const cycleTimeBacklogRecette = calculateCycleTime("2", dates.dateRecette);
    const cycleTimeRecette = calculateCycleTime("3", dates.dateMiseEnProd);
    const cycleTimeMEP = calculateCycleTime("4", dates.dateDone);
    const leadTime = ignoreDebit
        ? {time: 0, find: false, done: false}
        : {
            time: cycleTimeBacklogProduit.time + cycleTimeAffinage.time + cycleTimeEstimation.time + cycleTimeBacklogSprint.time + cycleTimeEnCours.time + cycleTimeEnAttenteLivraison.time + cycleTimeBacklogRecette.time + cycleTimeRecette.time + cycleTimeMEP.time,
            find: [cycleTimeBacklogProduit, cycleTimeAffinage, cycleTimeEstimation, cycleTimeBacklogSprint, cycleTimeEnCours, cycleTimeEnAttenteLivraison, cycleTimeBacklogRecette, cycleTimeRecette, cycleTimeMEP].some((cycleTime) => cycleTime.find),
            done: String(status?.etat) === "5"
        };
    const configuredCycleTime = getConfiguredCycleTime(cycleTimeColumnCodes, calculateCycleTime, ignoreDebit);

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
        cycleTimeCodes: cycleTimeColumnCodes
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
    const etatDoneDateMiseEnProd = ["4", "5"];
    const etatDoneDateBacklogRecette = ["2", "3", "4", "5"] ;
    const etatDoneDateDone = ["5"];
    const etatDone = ["2", "3", "4", "5"];
    const etatEnCours = ["-3", "-2", "-1", "0", "1"];
    const etatEnCoursDone = ["-3", "-2", "-1", "0", "1", "1.1", "2", "3"];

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
        if(etat !== lastEtat && etatDone.includes(lastEtat)  && etatEnCours.includes(etat) && !lastEtatIgnoreDebit){
            rework["key"] = key;
            if(rework.created === undefined) rework.created = new Date(_.get(changeLog, "date"));
            isOnError = true;
        }else if(etat !== lastEtat && etatEnCoursDone.includes(lastEtat) && etatDone.includes(etat) && isOnError){
            if(etatDoneDateMiseEnProd.includes(etat) && rework.dateMiseEnProd === undefined) rework.dateMiseEnProd = new Date(_.get(changeLog, "date"));
            if(etatDoneDateBacklogRecette.includes(etat) && rework.dateBacklogRecette === undefined) rework.dateBacklogRecette = new Date(_.get(changeLog, "date"));
            if(etatDoneDateDone.includes(etat) && rework.dateDone === undefined) rework.dateDone = new Date(_.get(changeLog, "date"));
        }

        if(isOnError){
            changelogStatus.push(changeLog);
        }
    });
    if(isOnError){
        rework["changelogStatus"] = changelogStatus;
        const dateDone = getDateDone(changelogStatus, status, _.get(rework, "created"));
        const dateMiseEnProd = getDateMiseEnProd(changelogStatus, dateDone);
        const dateRecette = getDateRecette(changelogStatus, dateMiseEnProd);
        const dateBacklogRecette = getDateBacklogRecette(changelogStatus, dateRecette);
        const dateLivraisonRecette = getDateLivraisonRecette(changelogStatus, dateBacklogRecette);
        const dateEnCours = getDateEnCours(changelogStatus, dateLivraisonRecette);
        const datePretAFaire = getDatePretAFaire(changelogStatus, dateEnCours);
        const dateAffinage = getDateAffinage(changelogStatus, datePretAFaire);
        const dateAnalyse = getDateAnalyse(changelogStatus, dateAffinage);
        const cycleTimeColumnCodes = getCycleTimeColumnCodes(project);
        const cyclesTimes = getCyclesTimes(changelogStatus, _.get(rework, "created"), status, false, {dateDone, dateMiseEnProd, dateRecette, dateBacklogRecette, dateLivraisonRecette, dateEnCours, datePretAFaire, dateAffinage, dateAnalyse}, cycleTimeColumnCodes);
        rework.cycleTimes = cyclesTimes;
        rework.cyclesTimes = cyclesTimes;
        return rework;
    }
    return undefined;
}

export {mapIssueToTicket};