import _ from 'lodash';
import { subDays } from 'date-fns';
import { isDateMoreRecent } from '../utils/DateUtils';

export const getAgingFlow = (tickets, etats, configuration) =>{
    const stages = [];
    const ticketsBO = [];
    const timeByStage = {};
    const withDivisionDEV = _.get(configuration, "fluxConfig.withDivisionDEV", false);
    _.forEach(etats, etat => {
        if((withDivisionDEV && _.get(etat, "code", "").startsWith("1"))
            || (!withDivisionDEV && _.get(etat, "code", "") === "1")
            || _.get(etat, "code", "").startsWith("2")
            || _.get(etat, "code", "").startsWith("3")){
            if(etat.code === "1.1"){
                etat.label = _.get(configuration, "fluxConfig.labelDivisionDev", "Code Revue");
            }
            stages.push(etat);
            timeByStage[etat.code] = [];
        }
    });

    const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 90);
    var dateActuelle = new Date();
    var dateParamMax = subDays(dateActuelle, leadTimeForDay);
    // Filtrer les tickets modifier depuis le "leadTimeForDay"
    // On exclu les modifications liés à la mise en prod
    let filteredTickets = _.filter(tickets, ticket => {
        return _.some(_.get(ticket, "changelogStatus", []), change => {
            if(!["4", "5"].includes(change.lastEtat))
                return isDateMoreRecent(change.date, dateParamMax) && isDateMoreRecent(dateActuelle, change.date);
            return false;
        });
    });

    _.forEach(filteredTickets, ticket => {
        let ticketBO = {
            key: ticket.key,
            titre: ticket.titre,
            epic: ticket.epic,
            labels: ticket.labels,
            isBlocked: ticket.isBlocked,
            rework: ticket.rework,
            blockingStates: ticket.blockingStates,
            status:ticket.status,
            age:0,
            isDone:true
        };

        if(!_.get(ticket, "ignoreDebit", false)){
            const configuredCycleTime = _.get(ticket, "cycleTimes.configuredCycleTime.details", []);
            if(configuredCycleTime){
                _.forEach(stages, stage => {
                    const stageCode = stage.code;
                    const data = _.find(configuredCycleTime, value => { return value.columnCode === stageCode });
                    if(data.find && data.done){
                        ticketBO[stage.code] = _.get(data, "time", 0) + ticketBO.age;
                        ticketBO[`cyclesTimes.${stage.fieldCycleTime}`]= _.get(data, "time", 0);
                        ticketBO.age = _.get(data, "time", 0) + ticketBO.age;
                        ticketBO.isDone = ticketBO.isDone && true;
                    }else if(data.find){
                        ticketBO.age = _.get(data, "time", 0) + ticketBO.age;
                        ticketBO[`cyclesTimes.${stage.fieldCycleTime}`]= _.get(data, "time", 0);
                        ticketBO.isDone = ticketBO.isDone && false;
                    }else{
                        ticketBO.isDone = ticketBO.isDone && false;
                    }
                });
            }

            ticketsBO.push(ticketBO);
        }

    });

    const p50 = [];
    const p70 = [];
    const p85 = [];
    _.forEach(stages, stage => {
        _.forEach(ticketsBO, ticketBO => {
            if(ticketBO.isDone){
                let value = ticketBO[stage.code];
                if(value !== undefined){
                    timeByStage[stage.code].push(value);
                }
            }
        });
    });

    _.forEach(stages, stage => {
        p50.push(getValueLeadTime(timeByStage[stage.code], 0.5));
        p70.push(getValueLeadTime(timeByStage[stage.code], 0.7));
        p85.push(getValueLeadTime(timeByStage[stage.code], 0.85));
    });

    return {
        stages:[...stages, stages[stages.length - 1]],
        percentil:{
            p50:[...p50, p50[p50.length - 1]],
            p70:[...p70, p70[p70.length - 1]],
            p85:[...p85, p85[p85.length - 1]],
        },
        tickets:_.filter(ticketsBO, t => {
            return _.get(t, "status.etat", "").startsWith("1")
            || _.get(t, "status.etat", "").startsWith("2")
            || _.get(t, "status.etat", "").startsWith("3")
        })
    }
}

export const getValueLeadTime = (list, percent) => {
    if(list === undefined || _.size(list) === 0){
        return 0;
    }

    let sortedList = _.sortBy(list);
    const length = sortedList.length;
    const lengthPercent = Math.ceil(length * percent);
    return _.last(_.take(sortedList, lengthPercent));
}