import { getDebitsBetweenTwoDays } from './DebitsService';
import { getHowManyDayForDone } from './MonteCarloSimulationService';
import { generateDistinctColors } from '../utils/ColorsUtils';
import _ from 'lodash';
import { subDays, format} from 'date-fns';
import { fr } from 'date-fns/locale/fr';

export const getSimulationValeurWhenMonteCarlo = (tickets, withDivisionDEV, labelDivisionDev) => {
    const bornes = getBornesSimulation(180);
    const labels = [];

    let colors = generateDistinctColors(3);
    let simulations = {};
    simulations["encours85b90"] = {
        label:"Encours done 85% - 90j",
        code:"1",
        value:[],
        color:colors[0]
    };
    simulations["encours85b60"] = {
        label:"Encours done 85% - 60j",
        code:"1",
        value:[],
        color:colors[1]
    };
    simulations["encours85b30"] = {
        label:"Encours done 85% - 30j",
        code:"1",
        value:[],
        color:colors[2]
    };

    _.forEach(bornes, borne => {
        labels.push(borne.date)
        const debits90 = getDebitsBetweenTwoDays(tickets, borne.min, borne.max90, false, withDivisionDEV, labelDivisionDev);
        const simulationEncours85b90 = getHowManyDayForDone(100, debits90.debitEnCoursDone, [], 0.85);
        simulations["encours85b90"].value.push(simulationEncours85b90);
        const debits60 = getDebitsBetweenTwoDays(tickets, borne.min, borne.max60, false, withDivisionDEV, labelDivisionDev);
        const simulationEncours85b60 = getHowManyDayForDone(100, debits60.debitEnCoursDone, [], 0.85);
        simulations["encours85b60"].value.push(simulationEncours85b60);
        const debits30 = getDebitsBetweenTwoDays(tickets, borne.min, borne.max30, false, withDivisionDEV, labelDivisionDev);
        const simulationEncours85b30 = getHowManyDayForDone(100, debits30.debitEnCoursDone, [], 0.85);
        simulations["encours85b30"].value.push(simulationEncours85b30);
    });
    return {
        labels:labels,
        simulations:simulations
    };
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