import {DEFAULT_CYCLE_TIME_START, DEFAULT_CYCLE_TIME_END} from "../constants/WorkflowConstants.js";
import {getOrderedColumns} from "./WorkflowResolver.js";
import {getMillisecondsForOneDay, getNumberDayOffWorkBetweenTwoDates} from "../Utils/DateUtils.js";

// Retourne les codes des colonnes comprises entre les deux bornes configurées du Cycle Time.
export function getCycleTimeColumnCodes(project) {
    const cycleTimeStart = String(project?.cycleTimeStart ?? DEFAULT_CYCLE_TIME_START);
    const cycleTimeEnd = String(project?.cycleTimeEnd ?? DEFAULT_CYCLE_TIME_END);
    const orderedColumnCodes = getOrderedColumns(project).map((column) => column.code);
    const startIndex = orderedColumnCodes.indexOf(cycleTimeStart);
    const endIndex = orderedColumnCodes.indexOf(cycleTimeEnd);
    if (startIndex === -1 || endIndex === -1) {
        throw new Error(`Bornes du Cycle Time introuvables : ` + `${cycleTimeStart} -> ${cycleTimeEnd}`);
    }

    if (startIndex > endIndex) {
        throw new Error(`Ordre des bornes du Cycle Time invalide : ` + `${cycleTimeStart} -> ${cycleTimeEnd}`);
    }
    
    return orderedColumnCodes.slice(startIndex, endIndex + 1);
}

// Trie les transitions dans l'ordre chronologique afin de garantir un calcul cohérent des durées.
function sortStatusChanges(changelogStatus) {
    if (!Array.isArray(changelogStatus)) {return [];}
    return [...changelogStatus].sort((changeA, changeB) => new Date(changeA?.date).getTime() - new Date(changeB?.date).getTime());
}

// Calcule le nombre de jours ouvrés compris entre deux dates sans retourner de durée négative.
function getWorkingDuration(startValue, endValue) {
    const startDate = new Date(startValue);
    const endDate = new Date(endValue);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        return 0;
    }

    const nonWorkingDays = getNumberDayOffWorkBetweenTwoDates(startDate, endDate);
    return Math.max(0, (endDate.getTime() - startDate.getTime()) / getMillisecondsForOneDay() - nonWorkingDays);
}

// Calcule le temps passé dans une colonne ou une sous-étape à partir des transitions déjà triées.
function calculateCycleTimeByCode(changelogStatus, columnCode, dateCreation, dateDone, enumTime = 0) {
    const normalizedColumnCode = String(columnCode);
    const normalizedEnumTime = Number(enumTime);
    const events = [];

    changelogStatus.forEach((change) => {
        const previousColumn = String(change?.lastEtat ?? "");
        const currentColumn = String(change?.etat ?? "");
        const previousEnumTime = Number(change?.lastEnumTime ?? 0);
        const currentEnumTime = Number(change?.enumTime ?? 0);
        const leavesTarget = normalizedEnumTime === 0 ? (previousColumn === normalizedColumnCode && currentColumn !== normalizedColumnCode) : (previousColumn === normalizedColumnCode && previousEnumTime === normalizedEnumTime && (currentColumn !== normalizedColumnCode || currentEnumTime !== normalizedEnumTime));
        const entersTarget = normalizedEnumTime === 0 ? (currentColumn === normalizedColumnCode && previousColumn !== normalizedColumnCode) : (currentColumn === normalizedColumnCode && currentEnumTime === normalizedEnumTime && (previousColumn !== normalizedColumnCode || previousEnumTime !== normalizedEnumTime));
        if (leavesTarget) {
            // Reconstitue une entrée à la création si la première transition connue correspond à une sortie de la colonne.
            if (events.length === 0) {
                events.push({date: dateCreation, start: true});
            }
            events.push({date: change?.date, start: false});
            return;
        }
        if (entersTarget) {
            events.push({date: change?.date, start: true});
        }
    });
    let totalTimeSpent = 0;
    let startEvent;
    let found = false;
    events.forEach((event) => {
        if (event.start) {
            if (startEvent === undefined) {
                startEvent = event.date;
                found = true;
            }
            return;
        }
        const effectiveStart = startEvent ?? dateCreation;
        totalTimeSpent += getWorkingDuration(effectiveStart, event.date);
        startEvent = undefined;
    });
    // Continue le calcul jusqu'à la date courante lorsque le ticket se trouve encore dans la colonne.
    if (startEvent !== undefined) {
        totalTimeSpent += getWorkingDuration(startEvent, new Date());
    }

    const lastEvent = events.at(-1);
    return {time: totalTimeSpent, done: dateDone ? true : (events.length > 0 && lastEvent?.start === false), find: dateDone ? true : found};
}

// Crée un calculateur local et mémorise les résultats afin de ne pas reparcourir le changelog pour une même colonne.
export function createCycleTimeCalculator(changelogStatus, dateCreation) {
    const orderedStatusChanges = sortStatusChanges(changelogStatus);
    const cache = new Map();

    return (columnCode, dateDone) => {
        const cacheKey = String(columnCode);
        if (!cache.has(cacheKey)) {
            cache.set(cacheKey, calculateCycleTimeByCode(orderedStatusChanges, columnCode, dateCreation, dateDone));
        }

        return cache.get(cacheKey);
    };
}

// Additionne les durées des colonnes configurées et considère le Cycle Time terminé à la sortie de la borne finale.
export function getConfiguredCycleTime(cycleTimeColumnCodes, calculateCycleTime, ignoreDebit) {
    const columnCodes = Array.isArray(cycleTimeColumnCodes) ? cycleTimeColumnCodes.map(String) : [];
    if (ignoreDebit || columnCodes.length === 0) {
        return {time: 0, find: false, done: false, columnCodes, startColumnCode: columnCodes.at(0) ?? null, endColumnCode: columnCodes.at(-1) ?? null, details: []};
    }

    const details = columnCodes.map((columnCode) => ({columnCode, ...calculateCycleTime(columnCode)}));
    const finalColumnCycleTime =details.at(-1);

    return {
        time: details.reduce((total, cycleTime) => total + cycleTime.time, 0),
        find: details.some((cycleTime) => cycleTime.find),
        // la borne finale est incluse et le Cycle Time se termine lorsque le ticket quitte cette colonne.
        done: Boolean(finalColumnCycleTime?.done),
        columnCodes,
        startColumnCode: columnCodes.at(0) ?? null,
        endColumnCode: columnCodes.at(-1) ?? null, details
    };
}