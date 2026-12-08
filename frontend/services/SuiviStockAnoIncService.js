import _ from 'lodash';

export const getSuiviStockAnoInc = (tickets, project, sprints, reworkItems, configuration) => {
    const confIncident = _.get(project, "incident", []);
    const numberOfSprintForAnoInc = _.get(configuration, "anoIncConfig.numberOfSprintForAnoInc", 10);
    const anoIncIsDone = _.get(configuration, "anoIncConfig.anoIncIsDone", "dateMiseEnProd");
    tickets.push(...reworkItems);
    var bySprint = new Map();
    bySprint.set("Pre sprint", {backlog:0, backlogAno:0, backlogInc:0, backlogRework:0, doneAno:0, doneInc:0, doneRework:0, nouveauAno:0, nouveauInc:0, nouveauRework:0});
    var labels = [{"label":"Pre sprint", "date":0}];
    var debug = [];
    _.forEach(tickets, ticket => {
        let timeTicket = new Date(_.get(ticket, "created")).getTime();
        let sprintFind = _.find(sprints, sprint => {
            let startDate = new Date(_.get(sprint, "startDate")).getTime();
            let endDate = new Date(_.get(sprint, "endDate")).getTime();
            return timeTicket >= startDate && timeTicket <= endDate;
        });
        debug.push(_.get(ticket, "key"));
        if(sprintFind){
            let label = _.get(sprintFind, "name");
            if(bySprint.has(label)){
                bySprint.get(label).backlog++;
                if(confIncident.includes(_.get(ticket, "issuetype.name"))){
                    bySprint.get(label).nouveauInc++;
                    bySprint.get(label).backlogInc++;
                }else if("rework" === _.get(ticket, "issuetype.name")){
                    bySprint.get(label).nouveauRework++;
                    bySprint.get(label).backlogRework++;
                }else{
                    bySprint.get(label).nouveauAno++;
                    bySprint.get(label).backlogAno++;
                }
            }else{
                let date = new Date(_.get(sprintFind, "startDate")).getTime();
                labels.push({"label":label, "date":date});
                if(confIncident.includes(_.get(ticket, "issuetype.name"))){
                    bySprint.set(label, {backlog:1, backlogAno:0, backlogInc:1, doneAno:0, doneInc:0, nouveauAno:0, nouveauInc:1, backlogRework:0, doneRework:0, nouveauRework:0});
                }else if("rework" === _.get(ticket, "issuetype.name")){
                    bySprint.set(label, {backlog:1, backlogAno:0, backlogInc:0, doneAno:0, doneInc:0, nouveauAno:0, nouveauInc:0, backlogRework:1, doneRework:0, nouveauRework:1});
                }else{
                    bySprint.set(label, {backlog:1, backlogAno:1, backlogInc:0, doneAno:0, doneInc:0, nouveauAno:1, nouveauInc:0, backlogRework:0, doneRework:0, nouveauRework:0});
                }
            }
        }else{
            bySprint.get("Pre sprint").backlog++;
            if(confIncident.includes(_.get(ticket, "issuetype.name"))){
                bySprint.get("Pre sprint").nouveauInc++;
                bySprint.get("Pre sprint").backlogInc++;
            }else if("rework" === _.get(ticket, "issuetype.name")){
                bySprint.get("Pre sprint").nouveauRework++;
                bySprint.get("Pre sprint").backlogRework++;
            }else{
                bySprint.get("Pre sprint").nouveauAno++;
                bySprint.get("Pre sprint").backlogAno++;
            }
        }
    });

    _.forEach(tickets, ticket => {
        if(_.get(ticket, anoIncIsDone)){
            _.remove(debug, function(n) {
                return n === _.get(ticket, "key");
            });
            let timeTicket = new Date(_.get(ticket, anoIncIsDone)).getTime();
            let sprintFind = _.find(sprints, sprint => {
                let startDate = new Date(_.get(sprint, "startDate")).getTime();
                let endDate = new Date(_.get(sprint, "endDate")).getTime();
                return timeTicket >= startDate && timeTicket < endDate;
            });

            if(sprintFind){
                let label = _.get(sprintFind, "name");
                if(bySprint.has(label)){
                    if(confIncident.includes(_.get(ticket, "issuetype.name"))){
                        bySprint.get(label).doneInc++;
                        bySprint.get(label).backlogInc--;
                    }else if("rework" === _.get(ticket, "issuetype.name")){
                        bySprint.get(label).doneRework++;
                        bySprint.get(label).backlogRework--;
                    }else{
                        bySprint.get(label).doneAno++;
                        bySprint.get(label).backlogAno--;
                    }
                    bySprint.get(label).backlog--;
                }else{
                    let date = new Date(_.get(sprintFind, "startDate")).getTime();
                    labels.push({"label":label, "date":date});
                    if(confIncident.includes(_.get(ticket, "issuetype.name"))){
                        bySprint.set(label, {backlog:-1, backlogAno:0, backlogInc:-1, doneAno:0, doneInc:1, nouveauAno:0, nouveauInc:0, backlogRework:0, doneRework:0, nouveauRework:0});
                    }else if("rework" === _.get(ticket, "issuetype.name")){
                        bySprint.set(label, {backlog:-1, backlogAno:0, backlogInc:0, doneAno:0, doneInc:0, nouveauAno:0, nouveauInc:0, backlogRework:-1, doneRework:1, nouveauRework:0});
                    }else{
                        bySprint.set(label, {backlog:-1, backlogAno:-1, backlogInc:0, doneAno:1, doneInc:0, nouveauAno:0, nouveauInc:0, backlogRework:0, doneRework:0, nouveauRework:0});
                    }
                }
            }else{
                bySprint.get("Pre sprint").backlog--;
                if(confIncident.includes(_.get(ticket, "issuetype.name"))){
                    bySprint.get("Pre sprint").doneInc++;
                    bySprint.get("Pre sprint").backlogInc--;
                }else if("rework" === _.get(ticket, "issuetype.name")){
                    bySprint.get("Pre sprint").doneRework++;
                    bySprint.get("Pre sprint").backlogRework--;
                }else{
                    bySprint.get("Pre sprint").doneAno++;
                    bySprint.get("Pre sprint").backlogAno--;
                }
            }
        }
    });

    var result = {labels:[], data:[]};
    labels = _.sortBy(labels, ["date"]);
    let preSprintValue = bySprint.get("Pre sprint");
    if(_.size(tickets) > 0){
        let backlog = 0;
        let backlogInc = 0;
        let backlogAno = 0;
        let backlogRework = 0
        let doneAno = 0;
        let doneInc = 0;
        let doneRework = 0
        let nouveauAno = 0;
        let nouveauInc = 0;
        let nouveauRework = 0;
        _.forEach(labels, aLabel => {
            let value = bySprint.get(aLabel.label);
            backlog += _.get(value, "backlog", 0);
            backlogInc += _.get(value, "backlogInc", 0);
            backlogAno += _.get(value, "backlogAno", 0);
            backlogRework += _.get(value, "backlogRework", 0);
            doneAno = _.get(value, "doneAno", 0);
            doneInc = _.get(value, "doneInc", 0);
            doneRework = _.get(value, "doneRework", 0);
            nouveauAno = _.get(value, "nouveauAno", 0);
            nouveauInc = _.get(value, "nouveauInc", 0);
            nouveauRework = _.get(value, "nouveauRework", 0);
            result.labels.push(aLabel);
            result.data.push({
                backlog:backlog,
                backlogInc:backlogInc,
                backlogAno:backlogAno,
                backlogRework:backlogRework,
                doneAno:doneAno,
                doneInc:doneInc,
                doneRework:doneRework,
                nouveauAno:nouveauAno,
                nouveauInc:nouveauInc,
                nouveauRework:nouveauRework
            });
        });
    }

    return {
        labels:_.slice(result.labels, _.size(result.labels) - numberOfSprintForAnoInc, _.size(result.labels)),
        data:_.slice(result.data, _.size(result.data) - numberOfSprintForAnoInc, _.size(result.data))
    };
}