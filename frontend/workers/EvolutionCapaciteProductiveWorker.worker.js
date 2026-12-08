import { getSimulationValeurWhenMonteCarlo } from "../services/EvolutionCapaciteProductiveService";

self.onmessage = (e) => {
    const {tickets, withDivisionDev, labelDivisionDev} = e.data;
    const result = getSimulationValeurWhenMonteCarlo(tickets, withDivisionDev, labelDivisionDev);
    self.postMessage(result);
}