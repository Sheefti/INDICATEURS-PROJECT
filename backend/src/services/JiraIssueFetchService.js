import fetch from 'node-fetch';
import _ from 'lodash';
import { createJiraProxyAgent } from "../utils/ProxyUtils.js";
const { JIRA_BASE_URL, JIRA_API_TOKEN, PROXY_HOST, PROXY_PORT, DEFAULT_MAX_RESULTS, PJ_EPIC, PJ_COMPLEXITE, PJ_SPRINTS, PJ_EPIC_NAME, PJ_ETIQUETTES} = process.env;

var options;
class JiraIssueFetchService {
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
    async getIssues(keys) {
        var issues = [];

        var startAt = 0;
        var maxResults= 1;
        var total= 200;
        var url = `${JIRA_BASE_URL}/rest/api/latest/search?jql=key in (${keys})`
        let result = await fetch(`${url}&expand=changelog&maxResults=${maxResults}&startAt=${startAt}`, options)
            .then((response) => {return response.json()})
            .catch(error => {
                console.log("error", error);
            });

        total = _.get(result, "total", startAt);
        startAt += maxResults;
        issues = _.concat(issues, _.get(result, "issues", []));

        maxResults= Number(DEFAULT_MAX_RESULTS);
        var issuesPromise = [];
        while(startAt < total){
            issuesPromise.push(fetch(`${url}&expand=changelog&maxResults=${maxResults}&startAt=${startAt}`, options)
                .then((response) => {return response.json()})
                .catch(error => {
                    console.log("error", error);
                }));

            startAt += maxResults;
        }

        await Promise.all(issuesPromise).then((values) => {
            _.forEach(values, value => {
                issues = _.concat(issues, _.get(value, "issues", []));
            });
        });
        return issues;
    }
}

export default new JiraIssueFetchService();