import { DEFAULT_CYCLE_TIME_START, DEFAULT_CYCLE_TIME_END } from "../constants/WorkflowConstants.js";
import { getMillisecondsForOneDay, getNumberDayOffWorkBetweenTwoDates } from "../utils/DateUtils.js";
import { getProjectWorkflow, normalizeColumnCode } from "./WorkflowResolver.js";

// Retourne les codes des colonnes comprises entre les deux bornes configurées du Cycle Time.
// Lorsque la borne de fin est une colonne divisée, ses sous-catégories sont incluses.
export function getCycleTimeColumnCodes(project) {
    const cycleTimeStart = normalizeColumnCode(project?.cycleTimeStart ?? DEFAULT_CYCLE_TIME_START);
    const cycleTimeEnd = normalizeColumnCode(project?.cycleTimeEnd ?? DEFAULT_CYCLE_TIME_END);
    const workflow = getProjectWorkflow(project);
    const orderedColumnCodes = workflow.codes;
    const startIndex = orderedColumnCodes.indexOf(cycleTimeStart);
    const endSubtreeCodes = workflow.getSubtreeCodes(cycleTimeEnd);
    const endIndex = Math.max(...endSubtreeCodes.map((code) => orderedColumnCodes.indexOf(code)));
    if (startIndex === -1 || orderedColumnCodes.indexOf(cycleTimeEnd) === -1) {
        throw new Error(`Bornes du Cycle Time introuvables : ${cycleTimeStart} -> ${cycleTimeEnd}`);
    }

    if (startIndex > orderedColumnCodes.indexOf(cycleTimeEnd)) {
        throw new Error(`Ordre des bornes du Cycle Time invalide : ${cycleTimeStart} -> ${cycleTimeEnd}`);
    }

    return orderedColumnCodes.slice(startIndex, endIndex + 1);
}

// Retourne les colonnes que le ticket doit quitter pour que le Cycle Time soit terminé (la borne de fin et ses sous-catégories).
export function getCycleTimeEndCodes(project) {
    const cycleTimeEnd = normalizeColumnCode(project?.cycleTimeEnd ?? DEFAULT_CYCLE_TIME_END);
    return getProjectWorkflow(project).getSubtreeCodes(cycleTimeEnd);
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

// Normalise une colonne ou un groupe de colonnes (étape et sous-catégories) en liste de codes.
function toColumnCodes(columnCodeOrCodes) {
    const codes = Array.isArray(columnCodeOrCodes) ? columnCodeOrCodes : [columnCodeOrCodes];
    return codes.map((code) => String(code));
}

// Calcule le temps passé dans un groupe de colonnes à partir des transitions déjà triées.
// Un passage d'une colonne du groupe à une autre (ex. 2.1 -> 2.2) n'est ni une sortie ni une entrée.
function calculateCycleTimeByCode(changelogStatus, columnCodeOrCodes, dateCreation, dateDone, enumTime = 0) {
    const targetCodes = new Set(toColumnCodes(columnCodeOrCodes));
    const normalizedEnumTime = Number(enumTime);
    const events = [];

    changelogStatus.forEach((change) => {
        const previousColumn = String(change?.lastEtat ?? "");
        const currentColumn = String(change?.etat ?? "");
        const previousEnumTime = Number(change?.lastEnumTime ?? 0);
        const currentEnumTime = Number(change?.enumTime ?? 0);
        const previousInTarget = targetCodes.has(previousColumn);
        const currentInTarget = targetCodes.has(currentColumn);
        const leavesTarget = normalizedEnumTime === 0 ? (previousInTarget && !currentInTarget) : (previousInTarget && previousEnumTime === normalizedEnumTime && (!currentInTarget || currentEnumTime !== normalizedEnumTime));
        const entersTarget = normalizedEnumTime === 0 ? (currentInTarget && !previousInTarget) : (currentInTarget && currentEnumTime === normalizedEnumTime && (!previousInTarget || previousEnumTime !== normalizedEnumTime));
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
    // Accepte un code ou une liste de codes ; la clé de cache d'un code seul reste identique à l'historique.
    return (columnCodeOrCodes, dateDone) => {
        const cacheKey = toColumnCodes(columnCodeOrCodes).join("|");
        if (!cache.has(cacheKey)) {
            cache.set(cacheKey, calculateCycleTimeByCode(orderedStatusChanges, columnCodeOrCodes, dateCreation, dateDone));
        }
        return cache.get(cacheKey);
    };
}

// Additionne les durées des colonnes configurées et considère le Cycle Time terminé à la sortie de la borne finale.
// Si la borne de fin est divisée, le Cycle Time se termine à la sortie de toutes ses sous-catégories (endColumnCodes).
export function getConfiguredCycleTime(cycleTimeColumnCodes, calculateCycleTime, ignoreDebit, endColumnCodes) {
    const columnCodes = Array.isArray(cycleTimeColumnCodes) ? cycleTimeColumnCodes.map(String) : [];
    if (ignoreDebit || columnCodes.length === 0) {
        return {time: 0, find: false, done: false, columnCodes, startColumnCode: columnCodes.at(0) ?? null, endColumnCode: columnCodes.at(-1) ?? null, details: []};
    }

    const details = columnCodes.map((columnCode) => ({columnCode, ...calculateCycleTime(columnCode)}));

    const hasDividedEnd = Array.isArray(endColumnCodes) && endColumnCodes.length > 1;
    const finalColumnCycleTime = hasDividedEnd ? calculateCycleTime(endColumnCodes) : details.at(-1);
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