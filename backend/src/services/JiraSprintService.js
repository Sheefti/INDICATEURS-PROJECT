import jiraSprintFetchService from "./JiraSprintFetchService.js";
import _ from 'lodash';
import moment from 'moment';

class JiraSprintService {
  /**
   * Récupère un projet depuis JIRA
   * @param {string} board - Clé du board JIRA
   * @returns {Promise<Object>} - Données brutes de JIRA
   */
  async getSprints(board, originBoardId, ignoreSprints) {
    var sprints = await jiraSprintFetchService.getSprints(board);
    sprints = _.sortBy(sprints, ['startDate', 'name']);
    _.remove(sprints, sprint => {
      if(originBoardId && _.size(originBoardId)>0){
        return _.includes(ignoreSprints, _.get(sprint, "name")) || !originBoardId.includes(_.get(sprint, "originBoardId"));
      }
      return _.includes(ignoreSprints, _.get(sprint, "name"));
    });
    this.adjustSprintDates(sprints);
    return sprints;
  }

  async getSprint(idSprint){
    return await jiraSprintFetchService.getSprint(idSprint);
  }

  /**
   * Ajuste les dates des sprints (exemple : conversion de format)
   * @param {Array} sprints - Liste des sprints
   * @returns {Array} - Sprints avec dates ajustées
   */
  adjustSprintDates(sprints) {
    for (let i = 0; i < sprints.length - 1; i++) {
      if (sprints[i].endDate < sprints[i + 1].startDate && sprints[i + 1].startDate) {
        sprints[i].endDate = sprints[i + 1].startDate;
      }
    }
    return sprints;
  }

  extractSprintEnCours(sprints, sprintName) {
    if(sprintName){
      return _.find(sprints, ['name', sprintName]);
    }
    let active = _.find(sprints, ['state', 'active']);
    if(active){
      return active;
    }
    return _.last(_.filter(sprints, ['state', 'closed']));
  }

  getNext3Sprints(sprints){
    let result = [];
    let compteur = 3;
    let now = new Date();
    let i = 0;
    while(compteur > 0 && i < _.size(sprints)){
      let s = sprints[i];

      let dateSprint = moment(_.get(s, "startDate"));
      dateSprint.set("hour", 23).set("minute", 59);
      if(moment(now).isBefore(dateSprint) && s && _.get(s, "state", "closed") === "future"){
        compteur--;
        result.push(s);
      }
      i++;
    }

    return result;
  }
}

export default new JiraSprintService();