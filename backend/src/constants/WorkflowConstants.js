// Étapes (colonnes racines) du workflow. Leur code porte la sémantique des métriques historiques :
// une sous-catégorie (ex. 2.1, 3.2) hérite toujours de l'étape de sa colonne parente.
export const WORKFLOW_STAGES = Object.freeze({
    BACKLOG_PRODUIT: "-3",
    AFFINAGE: "-2",
    ESTIMATION: "-1",
    BACKLOG_SPRINT: "0",
    EN_COURS: "1",
    ATTENTE_LIVRAISON: "1.1",
    BACKLOG_RECETTE: "2",
    RECETTE: "3",
    MEP: "4",
    TERMINE: "5"
});

// Ordre de référence des étapes. Il sert de workflow par défaut et de rang pour comparer deux étapes.
export const DEFAULT_WORKFLOW_COLUMN_ORDER = ["-3", "-2", "-1", "0", "1", "1.1", "2", "3", "4", "5"];
export const DEFAULT_CYCLE_TIME_START = WORKFLOW_STAGES.EN_COURS;
export const DEFAULT_CYCLE_TIME_END = WORKFLOW_STAGES.RECETTE;
export const DONE_COLUMN_ID = WORKFLOW_STAGES.TERMINE;
