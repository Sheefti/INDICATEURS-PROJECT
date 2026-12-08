export const GENERAL_AND_CREATE_DEFAULTS = {
    stopSprint: "4",
    modeComplexite: false,
    offsetTicketBySprint: 0,
    nbWeekInSprint: 3,

    fluxOverDay: 60,
    leadTimeForDay: 90,
    dayForDureeByComplexite: 180,
    percentageExclusion: 10,

    maxDayInVersion: 147,
    showVersionMoreXTickets: 10,
    nbLastVersionLoad: 40,

    numberOfSprintForAnoInc: 10,
    anoIncIsDone: "dateMiseEnProd",

    objectifSLE70: "",
    objectifSLE85: "",

    delaiVaProd: 9
};

export const createGeneralAndCreateInitialForm = () => ({
    // Informations générales
    projectName: "",
    projectKey: "",
    projectJiraKey: "",
    board: "",
    originBoardId: "",
    mode: "scrumban",
    localisation: "",

    // Équipe
    productOwner: "",
    scrumMaster: "",
    deliveryLead: "",
    responsableSolution: "",
    chefProjet: "",

    // Sprints
    nbWeekInSprint: GENERAL_AND_CREATE_DEFAULTS.nbWeekInSprint,
    dayInSprint: 10,
    stopSprint: GENERAL_AND_CREATE_DEFAULTS.stopSprint,
    offsetTicketBySprint: GENERAL_AND_CREATE_DEFAULTS.offsetTicketBySprint,
    withWeekEnd: false,
    ignoredSprint: [],

    // Flux, lead time et complexité
    fluxOverDay: GENERAL_AND_CREATE_DEFAULTS.fluxOverDay,
    leadTimeForDay: GENERAL_AND_CREATE_DEFAULTS.leadTimeForDay,
    dayForDureeByComplexite: GENERAL_AND_CREATE_DEFAULTS.dayForDureeByComplexite,
    percentageExclusion: GENERAL_AND_CREATE_DEFAULTS.percentageExclusion,
    modeComplexite: GENERAL_AND_CREATE_DEFAULTS.modeComplexite,

    // Objectifs SLE
    objectifSLE70: GENERAL_AND_CREATE_DEFAULTS.objectifSLE70,
    objectifSLE85: GENERAL_AND_CREATE_DEFAULTS.objectifSLE85,
    labelSLEOK: "SLE-OK",
    labelSLEKO: "SLE-KO",

    // Versions, anomalies et mise en production
    maxDayInVersion: GENERAL_AND_CREATE_DEFAULTS.maxDayInVersion,
    showVersionMoreXTickets: GENERAL_AND_CREATE_DEFAULTS.showVersionMoreXTickets,
    nbLastVersionLoad: GENERAL_AND_CREATE_DEFAULTS.nbLastVersionLoad,
    numberOfSprintForAnoInc: GENERAL_AND_CREATE_DEFAULTS.numberOfSprintForAnoInc,
    delaiVaProd: GENERAL_AND_CREATE_DEFAULTS.delaiVaProd,
    anoIncIsDone: GENERAL_AND_CREATE_DEFAULTS.anoIncIsDone,

    // Jira avancé
    filtreSupp: "",
    fieldsSupp: "",

    // Anomalies et incidents
    anomalies: [
        {
            id: "anomalie-recette",
            label: "Anomalie - Recette",
            selected: false
        },
        {
            id: "anomalie-prex-rec",
            label: "Anomalie - PREX REC",
            selected: false
        },
        {
            id: "anomalie-production",
            label: "Anomalie - Production",
            selected: false
        }
    ],

    incidents: [
        {
            id: "incident-production",
            label: "Incident - Production",
            selected: false
        },
        {
            id: "anomalie-production",
            label: "Anomalie - Production",
            selected: false
        }
    ],

    // Statuts
    ticketStatus: [
        {
            id: "ticket-status-creation",
            code: "A1_Creation",
            etat: "-3",
            enumTime: 2,
            ignoreDebit: false
        }
    ],

    actionStatus: [
        {
            id: "action-status-idee",
            code: "1_Idée",
            etat: "0"
        }
    ],

    epicStatus: [
        {
            id: "epic-status-preparation",
            code: "1_PRÉPARATION",
            etat: "0"
        }
    ],

    // Options
    withActions: false,
    projectActions: "",
    filtreSuppActions: "",

    withDivisionDev: false,
    labelDivisionDev: "Code Revue"
});

const toNullableNumber = value => {
    if (value === "" || value === null || value === undefined) {
        return null;
    }

    const number = Number(value);
    return Number.isNaN(number) ? null : number;
};

const splitCommaSeparatedValues = value => {
    if (Array.isArray(value)) {
        return value.map(item => String(item).trim()).filter(Boolean);
    }

    if (typeof value !== "string") {return [];}
    return value.split(",").map(item => item.trim()).filter(Boolean);
};

const getSelectedLabels = items => {
    if (!Array.isArray(items)) return [];
    return items.filter(item => item.selected).map(item => item.label);
};

const removeFrontendId = item => {
    const { id, ...data } = item;
    return data;
};

export const isGeneralAndCreateFormValid = form => {
    const projectJiraKeys = splitCommaSeparatedValues(form.projectJiraKey);
    return (form.projectName.trim() !== "" && form.projectKey.trim() !== "" && projectJiraKeys.length > 0);
};

export const generalAndCreateFormToCreatePayload = form => ({
    key: form.projectKey.trim(),
    projectName: form.projectName.trim(),
    projectJiraKey: splitCommaSeparatedValues(form.projectJiraKey),
    localisation: form.localisation,
    board: toNullableNumber(form.board),
    originBoardId: toNullableNumber(form.originBoardId),
    mode: form.mode,
    productowner: form.productOwner,
    scrummaster: form.scrumMaster,
    deliverylead: form.deliveryLead,
    responsablesolution: form.responsableSolution,
    chefprojet: form.chefProjet,
    stopSprint: form.stopSprint,
    withWeekEnd: form.withWeekEnd,
    offsetTicketBySprint: toNullableNumber(form.offsetTicketBySprint),
    nbWeekInSprint: toNullableNumber(form.nbWeekInSprint),
    dayInSprint: toNullableNumber(form.dayInSprint),
    fluxOverDay: toNullableNumber(form.fluxOverDay),
    leadTimeForDay: toNullableNumber(form.leadTimeForDay),
    dayForDureeByComplexite: toNullableNumber(form.dayForDureeByComplexite),
    percentageExclusion: toNullableNumber(form.percentageExclusion),
    modeComplexite: form.modeComplexite,
    objectifSLE70: toNullableNumber(form.objectifSLE70),
    objectifSLE85: toNullableNumber(form.objectifSLE85),
    labelSLEOK: form.labelSLEOK,
    labelSLEKO: form.labelSLEKO,
    maxDayInVersion: toNullableNumber(form.maxDayInVersion),
    showVersionMoreXTickets: toNullableNumber(form.showVersionMoreXTickets),
    nbLastVersionLoad: toNullableNumber(form.nbLastVersionLoad),
    numberOfSprintForAnoInc: toNullableNumber(form.numberOfSprintForAnoInc),
    delaiVAPROD: toNullableNumber(form.delaiVaProd),
    anoIncIsDone: form.anoIncIsDone,
    filtreSupp: form.filtreSupp,
    fieldsSupp: form.fieldsSupp,
    withActions: form.withActions,
    projectActions: form.projectActions,
    filtreSuppActions: form.filtreSuppActions,
    withDivisionDEV: form.withDivisionDev,
    labelDivisionDev: form.labelDivisionDev,
    ignoreSprints: splitCommaSeparatedValues(form.ignoredSprint),
    anomalie: getSelectedLabels(form.anomalies),
    incident: getSelectedLabels(form.incidents),
    enumStatus: form.ticketStatus.map(status => {
        const statusData = removeFrontendId(status);
        return {...statusData, enumTime: toNullableNumber(statusData.enumTime)};
    }),
    enumActionStatus: form.actionStatus.map(removeFrontendId),
    enumEpicStatus: form.epicStatus.map(removeFrontendId)
});


const valueOrDefault = (value, defaultValue) => {
    return value ?? defaultValue;
};

const addFrontendIds = (items, prefix) => {
    if (!Array.isArray(items)) {
        return [];
    }
    return items.map((item, index) => ({id: `${prefix}-${index}-${item.code ?? "item"}`, ...item}));
};

const buildSelectableItems = (defaultItems, selectedLabels, prefix) => {
    const selectedValues = Array.isArray(selectedLabels) ? selectedLabels : [];
    const itemsByLabel = new Map();
    defaultItems.forEach((item, index) => {itemsByLabel.set(item.label, {...item, id: item.id ?? `${prefix}-default-${index}`, selected: selectedValues.includes(item.label)});});
    selectedValues.forEach((label, index) => {
        if (!itemsByLabel.has(label)) {
            itemsByLabel.set(label, {id: `${prefix}-project-${index}`, label, selected: true});
        }
    });
    return Array.from(itemsByLabel.values());
};

export const projectToGeneralAndCreateForm = project => {
    const defaults = createGeneralAndCreateInitialForm();
    return {
        ...defaults,
        projectName: project?.projectName ?? "",
        projectKey: project?.key ?? "",
        projectJiraKey: Array.isArray(project?.projectJiraKey) ? project.projectJiraKey.join(", ") : "",
        board: valueOrDefault(project?.board, defaults.board),
        originBoardId: valueOrDefault(project?.originBoardId, defaults.originBoardId),
        mode: valueOrDefault(project?.mode, defaults.mode),
        localisation: valueOrDefault(project?.localisation, defaults.localisation),
        productOwner: valueOrDefault(project?.productowner, defaults.productOwner),
        scrumMaster: valueOrDefault(project?.scrummaster, defaults.scrumMaster),
        deliveryLead: valueOrDefault(project?.deliverylead, defaults.deliveryLead),
        responsableSolution: valueOrDefault(project?.responsablesolution, defaults.responsableSolution),
        chefProjet: valueOrDefault(project?.chefprojet, defaults.chefProjet),
        nbWeekInSprint: valueOrDefault(project?.nbWeekInSprint, defaults.nbWeekInSprint),
        stopSprint: valueOrDefault(project?.stopSprint, defaults.stopSprint),
        offsetTicketBySprint: valueOrDefault(project?.offsetTicketBySprint, defaults.offsetTicketBySprint),
        ignoredSprint: splitCommaSeparatedValues(project?.ignoreSprints),
        fluxOverDay: valueOrDefault(project?.fluxOverDay, defaults.fluxOverDay),
        leadTimeForDay: valueOrDefault(project?.leadTimeForDay, defaults.leadTimeForDay),
        dayForDureeByComplexite: valueOrDefault(project?.dayForDureeByComplexite, defaults.dayForDureeByComplexite),
        percentageExclusion: valueOrDefault(project?.percentageExclusion, defaults.percentageExclusion),
        modeComplexite: valueOrDefault(project?.modeComplexite, defaults.modeComplexite),
        objectifSLE70: valueOrDefault(project?.objectifSLE70, defaults.objectifSLE70),
        objectifSLE85: valueOrDefault(project?.objectifSLE85, defaults.objectifSLE85),
        labelSLEOK: valueOrDefault(project?.labelSLEOK, defaults.labelSLEOK),
        labelSLEKO: valueOrDefault(project?.labelSLEKO, defaults.labelSLEKO),
        maxDayInVersion: valueOrDefault(project?.maxDayInVersion, defaults.maxDayInVersion),
        showVersionMoreXTickets: valueOrDefault(project?.showVersionMoreXTickets, defaults.showVersionMoreXTickets),
        nbLastVersionLoad: valueOrDefault(project?.nbLastVersionLoad, defaults.nbLastVersionLoad),
        numberOfSprintForAnoInc: valueOrDefault(project?.numberOfSprintForAnoInc, defaults.numberOfSprintForAnoInc),
        delaiVaProd: valueOrDefault(project?.delaiVAPROD, defaults.delaiVaProd),
        anoIncIsDone: valueOrDefault(project?.anoIncIsDone, defaults.anoIncIsDone),
        filtreSupp: valueOrDefault(project?.filtreSupp, defaults.filtreSupp),
        anomalies: buildSelectableItems(defaults.anomalies, project?.anomalie, "anomalie"),
        incidents: buildSelectableItems(defaults.incidents, project?.incident, "incident"),
        ticketStatus: Array.isArray(project?.enumStatus) ? addFrontendIds(project.enumStatus, "ticket-status") : defaults.ticketStatus,
        actionStatus: Array.isArray(project?.enumActionStatus) ? addFrontendIds(project.enumActionStatus, "action-status") : defaults.actionStatus,
        epicStatus: Array.isArray(project?.enumEpicStatus) ? addFrontendIds(project.enumEpicStatus, "epic-status") : defaults.epicStatus
    };
};

export const generalAndCreateFormToSettingsPayload = form => ({
    projectName: form.projectName.trim(),
    projectJiraKey: splitCommaSeparatedValues(form.projectJiraKey),
    localisation: form.localisation,
    board: toNullableNumber(form.board),
    originBoardId: toNullableNumber(form.originBoardId),
    mode: form.mode,
    productowner: form.productOwner,
    scrummaster: form.scrumMaster,
    deliverylead: form.deliveryLead,
    responsablesolution: form.responsableSolution,
    chefprojet: form.chefProjet,
    stopSprint: form.stopSprint,
    offsetTicketBySprint: toNullableNumber(form.offsetTicketBySprint),
    nbWeekInSprint: toNullableNumber(form.nbWeekInSprint),
    fluxOverDay: toNullableNumber(form.fluxOverDay),
    leadTimeForDay: toNullableNumber(form.leadTimeForDay),
    dayForDureeByComplexite: toNullableNumber(form.dayForDureeByComplexite),
    percentageExclusion: toNullableNumber(form.percentageExclusion),
    modeComplexite: form.modeComplexite,
    objectifSLE70: toNullableNumber(form.objectifSLE70),
    objectifSLE85: toNullableNumber(form.objectifSLE85),
    labelSLEOK: form.labelSLEOK,
    labelSLEKO: form.labelSLEKO,
    maxDayInVersion: toNullableNumber(form.maxDayInVersion),
    showVersionMoreXTickets: toNullableNumber(form.showVersionMoreXTickets),
    nbLastVersionLoad: toNullableNumber(form.nbLastVersionLoad),
    numberOfSprintForAnoInc: toNullableNumber(form.numberOfSprintForAnoInc),
    delaiVAPROD: toNullableNumber(form.delaiVaProd),
    anoIncIsDone: form.anoIncIsDone,
    filtreSupp: form.filtreSupp,
    ignoreSprints: splitCommaSeparatedValues(form.ignoredSprint),
    enumStatus: form.ticketStatus.map(status => {
        const statusData = removeFrontendId(status);
        return {...statusData, enumTime: toNullableNumber(statusData.enumTime)};
    }),
    enumActionStatus: form.actionStatus.map(removeFrontendId),
    enumEpicStatus: form.epicStatus.map(removeFrontendId),
    anomalie: getSelectedLabels(form.anomalies),
    incident: getSelectedLabels(form.incidents)
});

export const isGeneralAndCreateSettingsValid = form => {
    const projectJiraKeys = splitCommaSeparatedValues(form.projectJiraKey);
    return (form.projectName.trim() !== "" && projectJiraKeys.length > 0);
};