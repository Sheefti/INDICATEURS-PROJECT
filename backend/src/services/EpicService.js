import jiraIssueFetchService from "./JiraIssueFetchService.js";
import { mapIssueToEpic } from "../mappers/EpicMapper.js";
import _ from 'lodash';

const epicCache = new Map();

async function getEpics(keys) {
    const missingKeys = keys.filter(k => k && !epicCache.has(k));
    if (missingKeys.length) {
        const issues = await jiraIssueFetchService.getIssues(missingKeys);
        const epics = await Promise.all(_.map(issues, issue => mapIssueToEpic(issue)));

        epics.forEach(e => {
            let value = {name:e.name, color:e.color, backgroundColor:e.backgroundColor};
            epicCache.set(e.key, value);
        });
    }

    return keys.filter(k => k && epicCache.get(k))
        .map(k => ({
            key: k,
            name: epicCache.get(k).name,
            color: epicCache.get(k).color,
            backgroundColor: epicCache.get(k).backgroundColor
        }));

}

export { getEpics };