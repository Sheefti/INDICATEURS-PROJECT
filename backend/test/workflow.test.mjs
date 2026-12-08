// Tests des sous-catégories génériques (1.1, 2.1, 3.2...) : lancer avec `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorkflow } from "../src/services/WorkflowResolver.js";
import { mapIssueToTicket } from "../src/mappers/TicketMapper.js";
import ProjectServiceMappingSettings from "../src/services/ProjectServiceMappingSettings.js";

// Workflow où la colonne 1 est divisée en 1.1 / 1.2 et la colonne 2 en 2.1 / 2.2.
const columns = [
    ["-3", null], ["-2", null], ["-1", null], ["0", null],
    ["1", null], ["1.1", "1"], ["1.2", "1"],
    ["2", null], ["2.1", "2"], ["2.2", "2"],
    ["3", null], ["4", null], ["5", null]
].map(([id, parentCode], position) => ({id, label: `Colonne ${id}`, position, parentCode}));

const enumStatus = [
    {code: "Ouvert", etat: "-3"}, {code: "Prêt", etat: "0"},
    {code: "Dev", etat: "1.1"}, {code: "Revue", etat: "1.2"},
    {code: "A tester", etat: "2.1"}, {code: "Test intégration", etat: "2.2"},
    {code: "En recette", etat: "3"}, {code: "Fermé", etat: "5"}
].map((status) => ({...status, enumTime: 0, ignoreDebit: false}));

const project = {key: "TEST", enumStatus, columnLabels: columns, cycleTimeStart: "1", cycleTimeEnd: "2"};
const day = (n) => new Date(Date.UTC(2026, 10, 2 + n, 9)).toISOString(); // 2 nov. 2026 = lundi
const move = (n, from, to) => ({created: day(n), items: [{field: "status", fromString: from, toString: to}]});

// Parcours : Ouvert -> Dev -> Revue -> A tester -> Test intégration -> retour Dev -> A tester -> En recette -> Fermé.
const issue = {
    key: "T-1",
    fields: {status: {name: "Fermé"}, created: day(0), labels: []},
    changelog: {histories: [
        move(0, "Ouvert", "Dev"), move(2, "Dev", "Revue"), move(3, "Revue", "A tester"),
        move(7, "A tester", "Test intégration"), move(8, "Test intégration", "Dev"),
        move(9, "Dev", "A tester"), move(14, "A tester", "En recette"), move(16, "En recette", "Fermé")
    ]}
};

test("le resolver lit la hiérarchie dans parentCode, jamais dans le code", () => {
    const workflow = createWorkflow(columns);
    assert.equal(workflow.getStage("2.2"), "2");
    assert.deepEqual(workflow.getStageCodes("2"), ["2", "2.1", "2.2"]);
    assert.ok(workflow.isStageAtOrAfter("2.1", "2"));
    assert.ok(workflow.isStageAtOrBefore("1.2", "1"));
    // Sans parentCode, "3.2" est une colonne racine : rien n'est déduit de son nom.
    assert.equal(createWorkflow([{id: "3", position: 0}, {id: "3.2", position: 1}]).getStage("3.2"), "3.2");
});

test("sans configuration, le workflow historique à plat est utilisé", () => {
    assert.deepEqual(createWorkflow([]).codes, ["-3", "-2", "-1", "0", "1", "1.1", "2", "3", "4", "5"]);
});

test("les sous-catégories sont comptées dans leur étape, le lead time et le Cycle Time", () => {
    const ticket = mapIssueToTicket(structuredClone(issue), project, undefined);
    const times = ticket.cycleTimes;
    // Durées en jours ouvrés calculées par DateUtils (voir getNumberDayOffWorkBetweenTwoDates).
    assert.equal(Math.round(times.stageTimes["1"].time), 4);   // 1.1 (2 j) + 1.2 (1 j) + retour en 1.1 (1 j)
    assert.equal(Math.round(times.stageTimes["2"].time), 8);   // 2.1 (3 j) + 2.2 (1 j) + 2.1 (4 j)
    assert.equal(Math.round(times.cycleTimeBacklogRecette.time), 8);
    assert.equal(Math.round(times.columnTimes["2.1"].time), 7);
    assert.equal(times.columnTimes["2"].time, 0);               // la catégorie 2 ne reçoit aucun statut
    // Le lead time n'est plus plus court que le Cycle Time.
    assert.ok(times.leadTime.time >= times.configuredCycleTime.time);
    assert.deepEqual(times.configuredCycleTime.columnCodes, ["1", "1.1", "1.2", "2", "2.1", "2.2"]);
    assert.equal(Math.round(times.configuredCycleTime.time), 12);
    assert.equal(times.configuredCycleTime.done, true);
    assert.equal(ticket.dateBacklogRecette, day(3));
    assert.ok(ticket.dateDone);
});

test("1.1 rangée sous 1 n'est plus comptée comme l'étape Attente livraison (pas de double comptage)", () => {
    const times = mapIssueToTicket(structuredClone(issue), project, undefined).cycleTimes;
    assert.equal(times.cycleTimeEnAttenteLivraison.time, 0);
    const stagesSum = Object.values(times.stageTimes).reduce((total, stageTime) => total + stageTime.time, 0) - times.stageTimes["5"].time;
    assert.ok(Math.abs(times.leadTime.time - stagesSum) < 1e-9);
});

test("un retour de 2.2 vers 1.1 est un rework", () => {
    const ticket = mapIssueToTicket(structuredClone(issue), project, undefined);
    assert.ok(ticket.rework);
    assert.equal(ticket.rework.created.toISOString(), day(8));
});

test("un passage 2.1 -> 2.2 n'est ni un rework ni une sortie de l'étape 2", () => {
    const forward = structuredClone(issue);
    forward.changelog.histories = forward.changelog.histories.filter((history, index) => index !== 4 && index !== 5);
    const ticket = mapIssueToTicket(forward, project, undefined);
    assert.equal(ticket.rework, undefined);
});

test("le Cycle Time n'est pas terminé tant que le ticket reste dans une sous-catégorie de la borne de fin", () => {
    const ongoing = structuredClone(issue);
    ongoing.fields.status.name = "Test intégration";
    ongoing.changelog.histories = ongoing.changelog.histories.slice(0, 4);
    const ticket = mapIssueToTicket(ongoing, project, undefined);
    assert.equal(ticket.cycleTimes.configuredCycleTime.done, false);
});

// Les validations s'exécutent avant tout accès à la base : un projet inconnu retourne null si la configuration est valide.
const settings = (overrides = {}) => ({
    withDivisionDEV: true, cycleTimeStart: "1", cycleTimeEnd: "3", stopSprint: "1.2",
    columnLabels: columns, enumStatus, ...overrides
});
const save = (overrides) => ProjectServiceMappingSettings.updateMappingSettings("PROJET_INEXISTANT_TEST", settings(overrides));

test("une configuration avec sous-catégories est acceptée", async () => {
    assert.equal(await save(), null);
    assert.equal(await save({stopSprint: "2.1"}), null);
    assert.equal(await save({cycleTimeStart: "1.2", cycleTimeEnd: "2.1"}), null);
});

test("les règles de hiérarchie sont vérifiées", async () => {
    const withColumn = (code, parentCode) => columns.map((column) => column.id === code ? {...column, parentCode} : column);
    await assert.rejects(save({columnLabels: withColumn("2.1", "9")}), /parente inexistante/);
    await assert.rejects(save({columnLabels: withColumn("2.2", "2.1")}), /déjà une sous-catégorie/);
    await assert.rejects(save({columnLabels: withColumn("2.2", "1")}), /juste après sa colonne parente/);
    await assert.rejects(save({enumStatus: [...enumStatus, {code: "Direct", etat: "2", enumTime: 0}]}), /colonne 2, qui est divisée/);
});

test("une étape de référence ne peut être sous-catégorie que de l'étape qui la précède", async () => {
    const moved = columns.map((column) => column.id === "3" ? {...column, parentCode: "1"} : column);
    await assert.rejects(save({columnLabels: moved}), /L'étape 3 ne peut pas être une sous-catégorie de 1/);
});

test("une ancienne colonne racine hors référence (ex. 1.5) reste acceptée comme fin de sprint", async () => {
    const flat = ["-3", "-2", "-1", "0", "1", "1.5", "1.1", "2", "3", "4", "5"].map((id, position) => ({id, label: id, position, parentCode: null}));
    const flatStatuses = enumStatus.map((status) => ({...status, etat: status.etat.includes(".") ? "1.5" : status.etat}));
    assert.equal(await save({columnLabels: flat, enumStatus: flatStatuses, stopSprint: "1.5"}), null);
});

test("la fin de sprint et les bornes ne dépendent plus des codes 1.x", async () => {
    await assert.rejects(save({stopSprint: "1"}), /fin du sprint/);
    await assert.rejects(save({stopSprint: "0"}), /fin du sprint/);
    const doneDivided = [...columns.slice(0, -1), {id: "5", label: "Terminé", position: 12, parentCode: null}, {id: "5.1", label: "Abandonné", position: 13, parentCode: "5"}];
    const doneStatuses = enumStatus.map((status) => status.etat === "5" ? {...status, etat: "5.1"} : status);
    await assert.rejects(save({columnLabels: doneDivided, enumStatus: doneStatuses, cycleTimeEnd: "5.1"}), /Terminée/);
});
