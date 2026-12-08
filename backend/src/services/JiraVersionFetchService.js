import fetch from 'node-fetch';
import _ from 'lodash';
import { createJiraProxyAgent } from "../utils/ProxyUtils.js";
import { isBefore, addDays } from 'date-fns';
const { JIRA_BASE_URL, JIRA_API_TOKEN, PROXY_HOST, PROXY_PORT, DEFAULT_MAX_RESULTS, PJ_EPIC, PJ_COMPLEXITE, PJ_SPRINTS, PJ_EPIC_NAME } = process.env;

var options;
class JiraVersionFetchService {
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
    async getVersions(project) {
        var versions = [];
        var startAt = 0;
        var maxResults = 1;
        var total = 200;
        let result = await fetch(`${JIRA_BASE_URL}/rest/api/latest/project/${project}/version?maxResults=${maxResults}&startAt=${startAt}`, options)
            .then((response) => { return response.json() })
            .catch(error => {console.log("error", error);});

        versions = _.concat(versions, _.get(result, "values", []));
        total = _.get(result, "total", startAt);
        startAt += maxResults;
        maxResults = Number(DEFAULT_MAX_RESULTS);
        var versionsPromise = [];

        while (startAt < total) {
            versionsPromise.push(fetch(`${JIRA_BASE_URL}/rest/api/latest/project/${project}/version?maxResults=${maxResults}&startAt=${startAt}`, options)
                .then((response) => { return response.json() })
                .catch(error => {console.log("error", error);}));
            startAt += maxResults;
        }

        await Promise.all(versionsPromise).then((values) => {
            _.forEach(values, value => {
                versions = _.concat(versions, _.get(value, "values", []));
            });
        });

        return _.filter(versions, version => {
            const releaseDate = _.get(version, "releaseDate");
            const limitePassee = addDays(new Date(), -400);
            return _.get(version, "archived", false) === false || _.get(version, "released", false) === false || isBefore(limitePassee, new Date(releaseDate))
        });
    }
}

export default new JiraVersionFetchService();