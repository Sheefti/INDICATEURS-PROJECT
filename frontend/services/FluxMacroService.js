import { generateDistinctColors } from '../utils/ColorsUtils';
import _ from 'lodash';
import { format, addDays, getDayOfYear, getDay, getYear} from 'date-fns';
import { fr } from 'date-fns/locale/fr';

export const getFluxMacro = (tickets, project, etats, configuration) =>{
    const withWeekEnd = _.get(project, "withWeekEnd", false);
    const withDivisionDEV = _.get(configuration, "fluxConfig.withDivisionDEV", false);
    const fluxOverDay = _.get(configuration, "fluxConfig.fluxOverDay", 60);

    let date = new Date();
    let endDate = new Date(date);
    let startDate = new Date(date);
    startDate = addDays(startDate, -1 * fluxOverDay);
    var nbTicketByEtat = new Map();

    _.forEach(etats, etat => {
        let label = _.get(etat, "label");
        let code = _.get(etat, "code");
        if(code !== "1.1" || (code === "1.1" && withDivisionDEV)){
            nbTicketByEtat.set(code, {label:label, code:code, nb:0});
        }
    });

    _.forEach(tickets, ticket => {
        let created = _.get(ticket, "created");
        let changeLogs = _.filter(_.get(ticket, "changelogStatus", []), changeLog => {
            return getYear(new Date(_.get(changeLog, "date"))) < getYear(startDate)
                || (getDayOfYear(new Date(_.get(changeLog, "date"))) < getDayOfYear(startDate)
                && getYear(new Date(_.get(changeLog, "date"))) === getYear(startDate));
        });

        if(getYear(new Date(created)) < getYear(startDate)
            || (getDayOfYear(new Date(created)) < getDayOfYear(startDate)
            && getYear(new Date(created)) === getYear(startDate))){
            let firstChangeLog = _.first(_.get(ticket, "changelogStatus", []));
            let lastEtat = _.get(firstChangeLog, "lastEtat");
            if(nbTicketByEtat.has(lastEtat)){
                nbTicketByEtat.get(lastEtat).nb++;
            }
        }

        _.forEach(changeLogs, changeLog => {
            let etat = _.get(changeLog, "etat");
            let lastEtat = _.get(changeLog, "lastEtat");
            if(nbTicketByEtat.has(lastEtat)){
                nbTicketByEtat.get(lastEtat).nb--;
            }
            if(nbTicketByEtat.has(etat)){
                nbTicketByEtat.get(etat).nb++;
            }
        });
    });

    nbTicketByEtat.get("5").nb = 0;

    let colors = generateDistinctColors(_.size(etats));
    let labels= ["Before"];
    let flux = {};
    _.forEach(etats, (etat, index) => {
        let label = _.get(etat, "label");
        let field = _.get(etat, "field");
        let code = _.get(etat, "code");
        if(code !== "1.1" || (code === "1.1" && withDivisionDEV)){
            flux[field] = {
                label:label,
                code:code,
                value:[nbTicketByEtat.get(code).nb],
                color:colors[index]};
        }
    });

    while(startDate <= endDate){
        let day = getDay(startDate);
        let dayOfYear = getDayOfYear(startDate);
        let label = format(startDate, 'dd-MM');
        if(withWeekEnd || (day !== 0 && day !== 6)){
            labels.push(label);
        }
        _.forEach(tickets, ticket => {
            let changeLogs = _.filter(_.get(ticket, "changelogStatus", []), cl => {
                return getDayOfYear(new Date(_.get(cl, "date"))) === dayOfYear
                    && getYear(new Date(_.get(cl, "date"))) === getYear(startDate);
            });

            let created = _.get(ticket, "created");
            if(getYear(new Date(created)) === getYear(startDate)
                && getDayOfYear(new Date(created)) === dayOfYear){
                let firstChangeLog = _.first(_.get(ticket, "changelogStatus", []));
                let lastEtat = _.get(firstChangeLog, "lastEtat");
                if(nbTicketByEtat.has(lastEtat)){
                    nbTicketByEtat.get(lastEtat).nb++;
                }else{
                    let status = _.get(ticket, "status.etat");
                    if(nbTicketByEtat.has(status)){
                        nbTicketByEtat.get(status).nb++;
                    }else{
                        console.log("changeLog", firstChangeLog)
                        console.log("ERROR INIT CREATE!!!!!")
                    }
                }
            }

            _.forEach(changeLogs, changeLog => {
                if(changeLog){
                    let etat = _.get(changeLog, "etat");
                    let lastEtat = _.get(changeLog, "lastEtat");
                    if(nbTicketByEtat.has(lastEtat)){
                        nbTicketByEtat.get(lastEtat).nb--;
                    }
                    if(nbTicketByEtat.has(etat)){
                        nbTicketByEtat.get(etat).nb++;
                    }
                }
            });
        });

        if(withWeekEnd || (day !== 0 && day !== 6)){
            _.forEach(etats, etat => {
                let field = _.get(etat, "field");
                let code = _.get(etat, "code");
                if(code !== "1.1" || (code === "1.1" && withDivisionDEV)){
                    flux[field].value.push(nbTicketByEtat.get(code).nb);
                }
            });
        }
        startDate = addDays(startDate, 1);
    }
    return {labels:labels, flux:flux};
}