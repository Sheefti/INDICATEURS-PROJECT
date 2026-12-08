import { getDebitsBetweenTwoDays } from './DebitsService';
import { generateDistinctColors } from '../utils/ColorsUtils';
import _ from 'lodash';
import { subDays, format} from 'date-fns';

export const getSumDebits = (tickets, withDivisionDEV, labelDivisionDev) => {
    const bornes = getBornesSimulation(180);
    const labels = [];

    let colors = generateDistinctColors(3);
    let sums = {};
    sums["encours90j"] = {
        label:"Encours- 90j",
        code:"1",
        value:[],
        color:colors[0]
    };
    sums["encours60j"] = {
        label:"Encours - 60j",
        code:"1",
        value:[],
        color:colors[1]
    };
    sums["encours30j"] = {
        label:"Encours - 30j",
        code:"1",
        value:[],
        color:colors[2]
    };

    _.forEach(bornes, borne => {
        labels.push(borne.date)
        const debits90 = getDebitsBetweenTwoDays(tickets, borne.min, borne.max90, false, withDivisionDEV, labelDivisionDev);
        const encours90j = getSumGlisseDebit(debits90.debitEnCoursDone);
        sums["encours90j"].value.push(encours90j);
        const debits60 = getDebitsBetweenTwoDays(tickets, borne.min, borne.max60, false, withDivisionDEV, labelDivisionDev);
        const encours60j = getSumGlisseDebit(debits60.debitEnCoursDone);
        sums["encours60j"].value.push(encours60j);
        const debits30 = getDebitsBetweenTwoDays(tickets, borne.min, borne.max30, false, withDivisionDEV, labelDivisionDev);
        const encours30j = getSumGlisseDebit(debits30.debitEnCoursDone);
        sums["encours30j"].value.push(encours30j);
    });
    return {
        labels:labels,
        sums:sums
    };
}

function getSumGlisseDebit(debits){
    if(debits === undefined)
        return 0;
    const sumDebits = _.get(debits, "data.tableauDebits.debits", []).reduce((accumulateur, valeurCourante) => {
        return accumulateur + valeurCourante;
    }, 0);
    return sumDebits;
}

function getBornesSimulation(nbDaysSimulation){
    let now = 0;
    const date = new Date();
    const result = [];

    let iteration = 0;
    while( iteration !== nbDaysSimulation){
        iteration++;
        let d = subDays(date, now);
        result.push({
            min:now,
            max30:now+30,
            max60:now+60,
            max90:now+90,
            date: format(d, 'dd-MM')
        });
        now++;
    }
    return _.reverse(result);
}