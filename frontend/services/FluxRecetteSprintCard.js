import _ from 'lodash';
import { format, getDay, getDayOfYear, getYear, isBefore, addDays, setHours, setMinutes, } from 'date-fns';

export const getFluxRecetteSprint = (tickets, sprint, project) =>{
    const withWeekEnd = _.get(project, "withWeekEnd", false);
    let startDate = new Date(_.get(sprint, "startDate"));
    startDate = setHours(setMinutes(startDate, 0), 0);
    let nbTicketsBacklog = 0;
    let nbTicketsBacklogCumulee = 0;
    let nbTicketsEnCours = 0;
    let nbTicketsTermine = 0;
    let nbTicketsBlocked = 0;

    _.forEach(tickets, ticket => {
        let changeLog = _.last(_.filter(_.get(ticket, "changelogStatus", []), changeLog => {
            return getYear(new Date(_.get(changeLog, "date"))) < getYear(startDate)
                || (getDayOfYear(new Date(_.get(changeLog, "date"))) < getDayOfYear(startDate)
                && getYear(new Date(_.get(changeLog, "date"))) === getYear(startDate));
        }));
        if((_.get(changeLog, "etat") === "4" || _.get(changeLog, "etat") === "5")){//} && (_.get(changeLog, "lastEtat") === "4" || _.get(changeLog, "lastEtat")  === "5")){
            nbTicketsTermine++;
        }else if(_.get(changeLog, "etat") === "3"){
            nbTicketsEnCours++;
        }else if(_.get(changeLog, "etat") === "2"){
            nbTicketsBacklog++;
            nbTicketsBacklogCumulee++;
        }
    });

    const endDate = new Date(_.get(sprint, "endDate"));
    const now = new Date().getTime() < endDate.getTime() ? new Date() : endDate;
    const mapBacklog = new Map();
    const mapEnCours = new Map();
    const mapTermine = new Map();
    const mapBlocked = new Map();
    const mapBacklogCumulee = new Map();
    const labels= [];

    while(startDate <= endDate){
        const day = getDay(startDate);
        const dayOfYear = getDayOfYear(startDate);

        if(withWeekEnd || (day !== 0 && day !== 6)){
            const label = format(startDate, 'dd-MM');
            labels.push(label);
        }

        if(isBefore(startDate, now)){
        //if(startDate.getTime() <= now.getTime()){
            _.forEach(tickets, ticket => {
                let changeLogs = _.filter(_.get(ticket, "changelogStatus", []), changeLog => {
                    return getDayOfYear(new Date(_.get(changeLog, "date"))) === dayOfYear
                    && getYear(new Date(_.get(changeLog, "date"))) === getYear(startDate);
                });

                _.forEach(changeLogs, changeLog => {
                    let etat = _.get(changeLog, "etat");
                    let lastEtat = _.get(changeLog, "lastEtat");
                    if(etat !== lastEtat &&
                        ( etat !== "4" && lastEtat != "5"
                        || etat !== "5" && lastEtat != "4")){
                        switch (etat) {
                            case "2":
                                if(!["2", "3", "4", "5"].includes(lastEtat)) nbTicketsBacklogCumulee++;
                                nbTicketsBacklog++;
                                break;
                            case "3":
                                if(!["2", "3", "4", "5"].includes(lastEtat)) nbTicketsBacklogCumulee++;
                                nbTicketsEnCours++;
                                break;
                            case "4":
                                if(!["2", "3", "4", "5"].includes(lastEtat)) nbTicketsBacklogCumulee++;
                                nbTicketsTermine++;
                                break;
                            case "5":
                                if(!["2", "3", "4", "5"].includes(lastEtat)) nbTicketsBacklogCumulee++;
                                nbTicketsTermine++;
                                break;
                            default:
                        }

                        switch (lastEtat) {
                            case "2":
                                nbTicketsBacklog--;
                                if(!["2", "3", "4", "5"].includes(etat)) nbTicketsBacklogCumulee--;
                                break;
                            case "3":
                                nbTicketsEnCours--;
                                if(!["2", "3", "4", "5"].includes(etat)) nbTicketsBacklogCumulee--;
                                break;
                            case "4":
                                nbTicketsTermine--;
                                if(!["2", "3", "4", "5"].includes(etat)) nbTicketsBacklogCumulee--;
                                break;
                            case "5":
                                nbTicketsTermine--;
                                if(!["2", "3", "4", "5"].includes(etat)) nbTicketsBacklogCumulee--;
                                break;
                            default:
                        }
                    }
                });
            });

            if(withWeekEnd || (day !== 0 && day !== 6)){
                mapBacklog.set(dayOfYear, nbTicketsBacklog);
                mapEnCours.set(dayOfYear, nbTicketsEnCours);
                mapTermine.set(dayOfYear, nbTicketsTermine);
                mapBacklogCumulee.set(dayOfYear, nbTicketsBacklogCumulee);
                mapBlocked.set(dayOfYear, nbTicketsBlocked);
            }
        }else{
            if(withWeekEnd || (day !== 0 && day !== 6)){
                mapBacklog.set(dayOfYear, NaN);
                mapEnCours.set(dayOfYear, NaN);
                mapTermine.set(dayOfYear, NaN);
                mapBacklogCumulee.set(dayOfYear, NaN);
                mapBlocked.set(dayOfYear, NaN);
            }
        }
        startDate = addDays(startDate, 1);
    }

    return {
        labels:labels,
        backlog:Array.from(mapBacklog.values()),
        encours:Array.from(mapEnCours.values()),
        termine:Array.from(mapTermine.values()),
        backlogCumulee:Array.from(mapBacklogCumulee.values()),
        blocked:Array.from(mapBlocked.values())
    };
}