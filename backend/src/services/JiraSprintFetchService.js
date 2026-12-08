import fetch from 'node-fetch';
import _ from'lodash';
import { createJiraProxyAgent } from "../utils/ProxyUtils.js";
const { JIRA_BASE_URL, JIRA_API_TOKEN, PROXY_HOST, PROXY_PORT, DEFAULT_MAX_RESULTS, PJ_EPIC, PJ_COMPLEXITE, PJ_SPRINTS, PJ_EPIC_NAME} = process.env;

var options;
class JiraSprintFetchService {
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

    /**
     * Récupère un projet depuis JIRA
     * @param {string} board - Clé du board JIRA
     * @returns {Promise<Object>} - Données brutes de JIRA
     */
    async getSprints(board) {
        var sprints = [];
        var startAt = 0;
        var maxResults= Number(DEFAULT_MAX_RESULTS);
        var isLast= false;

        try {
            while(!isLast){
                let result = await fetch(`${JIRA_BASE_URL}/rest/agile/latest/board/${board}/sprint?startAt=${startAt}`, options)
                    .then((response) => { return response.json()})
                    .catch(error => {
                        console.log("error", error);
                    }
                );
                isLast = _.get(result, "isLast", true);
                startAt += maxResults;
                sprints = _.concat(sprints, _.get(result, "values", []));
            }
            return sprints;
        } catch (error) {
            console.error('Erreur lors de la récupération des versions JIRA:', error.message);
            throw new Error(`Impossible de récupérer les versions JIRA du board : ${board}`);
        }
    }

    async getSprint(idSprint){
        return await fetch(`${JIRA_BASE_URL}/rest/agile/latest/sprint/${idSprint}`, options)
            .then((response) => { return response.json()})
            .catch(error => {
                console.log("error", error);
            }
        );
    }
}

export default new JiraSprintFetchService();