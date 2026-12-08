import { getSumDebits } from "../services/EvolutionDebitService";

self.onmessage = (e) => {
    const {tickets, withDivisionDev, labelDivisionDev} = e.data;
    const result = getSumDebits(tickets, withDivisionDev, labelDivisionDev);
    self.postMessage(result);
}