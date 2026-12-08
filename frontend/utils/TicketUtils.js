import _ from 'lodash';

export const getNbTickets = (tickets, modeComplexite) => {
    if(modeComplexite){
        let complexite = 0;
        _.forEach(tickets, ticket => {
            complexite += _.get(ticket, "complexite", 0);
        });
        return complexite;
    }
    return _.size(tickets);
}

export const valueComplexiteTicket = (ticket, modeComplexite) => {
    if(modeComplexite){
        return _.get(ticket, "complexite", 0);
    }
    return 1;
}

export const getEtatEnCoursSprint = (stopSprint) => {
    if(stopSprint === "1.1"){
        return ["1"];
    }else if(stopSprint === "2"){
        return ["1", "1.1"];
    }else if(stopSprint === "3"){
        return ["1", "1.1", "2"];
    }if(stopSprint === "4"){
        return ["1", "1.1", "2", "3"];
    }if(stopSprint === "5"){
        return ["1", "1.1", "2", "3", "4"];
    }
    return [];
}

export const getEtatDoneSprint = (stopSprint) => {
    if(stopSprint === "1.1"){
        return ["1.1", "2", "3", "4", "5"];
    }else if(stopSprint === "2"){
        return ["2", "3", "4", "5"];
    }else if(stopSprint === "3"){
        return ["3", "4", "5"];
    }if(stopSprint === "4"){
        return ["4", "5"];
    }if(stopSprint === "4"){
        return ["5"];
    }
    return [];
}

export const getEtatInSprint = (stopSprint) => {
    if(stopSprint === "1.1"){
        return ["-3", "-2", "-1", "0", "1"];
    }else if(stopSprint === "2"){
        return ["-3", "-2", "-1", "0", "1", "1.1"];
    }else if(stopSprint === "3"){
        return ["-3", "-2", "-1", "0", "1", "1.1", "2"];
    }if(stopSprint === "4"){
        return ["-3", "-2", "-1", "0", "1", "1.1", "2", "3"];
    }if(stopSprint === "5"){
        return ["-3", "-2", "-1", "0", "1", "1.1", "2", "3", "4"];
    }
    return [];
}