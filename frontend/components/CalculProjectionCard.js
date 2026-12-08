'use client';

import { useEffect, useMemo, useState } from "react";
import { useProject, useAllTickets, useEtats, useGetTicketsCreateAndAddDuringSprint } from '../hooks/useApi';
import { getDebits, getTableauDebitsSujetsCrees } from '../services/DebitsService.js';
import { useConfig } from "@/app/context/ConfigContext";
import { getHowManyDayForDone } from '../services/MonteCarloSimulationService.js';
import _ from 'lodash';
import "../public/css/CalculProjection.css";

export default function CalculProjectionCard({ projectKey }) {
  const { configuration } = useConfig();
  const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
  const { data: etats } = useEtats();
  const { data: tickets, isLoading: allTicketsIsLoading, error, } = useAllTickets(project?.projectJiraKey, {
    filtreSupp: project?.filtreSupp,
    filtreAdd: configuration?.filtre?.filtreAdd,
    projectKey: projectKey,
    enabled: !!project?.projectJiraKey,
  });

  const { data: ticketsCreateAndAddDuringSprint, isLoading: ticketsCreateAndAddDuringSprintIsLoading, error:errorUseGetTicketsCreateAndAddDuringSprint } = useGetTicketsCreateAndAddDuringSprint(projectKey,
    {
      filtreSupp: project?.filtreSupp,
      filtreAdd:configuration?.filtre.filtreAdd,
      board: project?.board,
      days:configuration?.fluxConfig?.leadTimeForDay*2,
      ignoreSprints: project?.ignoreSprints,
      projectKey: projectKey,
      projectJiraKey:project?.projectJiraKey,
      enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
    });

    const debitSujetsCreesDansSprint = useMemo(() => {
      if (!ticketsCreateAndAddDuringSprint || !project) return [];
      const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 60);
      return getTableauDebitsSujetsCrees(ticketsCreateAndAddDuringSprint, project, leadTimeForDay);
    }, [ticketsCreateAndAddDuringSprint, project, configuration?.fluxConfig?.leadTimeForDay]);

  // ✅ calcul des debits
  const debits = useMemo(() => {
    if (!tickets || !project) return null;

    const leadTimeForDay = _.get(configuration, "fluxConfig.leadTimeForDay", 60);
    return getDebits(tickets, project, configuration, leadTimeForDay);
  }, [tickets, project, configuration?.fluxConfig?.leadTimeForDay, configuration?.fluxConfig?.withDivisionDEV,]);

  const [inputNumberTickets, setInputNumberTickets] = useState("");
  const [pourcent, setPourcent] = useState("");
  const [etatDebut, setEtatDebut] = useState("");
  const [etatFin, setEtatFin] = useState("");
  const [daysAnalyse, setDaysAnalyse] = useState("X");
  const [projectionWeekend, setProjectionWeekend] = useState(false);
  const [dateInput, setDateInput] = useState("");
  const [result, setResult] = useState("");
  const [withNewTickets, setWithNewTickets] = useState(false);

  // init date
  useEffect(() => {
    const today = new Date();
    setDateInput(today.toISOString().split("T")[0]);
  }, []);

  // recalcul
  useEffect(() => {
    if (!debits) return;
    updateResult();
  }, [inputNumberTickets, pourcent, etatDebut, etatFin, daysAnalyse, projectionWeekend, dateInput, withNewTickets, debits, debitSujetsCreesDansSprint]);

  function updateResult() {
    const numberValue = parseFloat(inputNumberTickets);
    const pourcentValue = parseFloat(pourcent);
    if (!numberValue || !pourcentValue || !etatDebut || !etatFin) {
      setResult("");
      return;
    }

    let selectedDebits;
    let selectedCalcDebit;
    let selectedDebitSujetsCreesDansSprint;
    if (daysAnalyse === "X") {
      selectedDebits = { ...debits.debitsX };
      selectedCalcDebit = { ...debits.debitsX };
      selectedDebitSujetsCreesDansSprint = { ...debitSujetsCreesDansSprint.debitsX };
    } else if (daysAnalyse === "Y") {
      selectedDebits = { ...debits.debitsY };
      selectedCalcDebit = { ...debits.debitsY };
      selectedDebitSujetsCreesDansSprint = { ...debitSujetsCreesDansSprint.debitsY };
    } else if (daysAnalyse === "Z") {
      selectedDebits = { ...debits.debitsZ };
      selectedCalcDebit = { ...debits.debitsZ };
      selectedDebitSujetsCreesDansSprint = { ...debitSujetsCreesDansSprint.debitsZ };
    }

    const debitMap = {
      "-2": "debitBacklogProduitDone",
      "-1": "debitAnalyseDone",
      "0": "debitAffinageDone",
      "1": "debitPretAFaireDone",
      "1.1": "debitEnCoursDone",
      "2": "debitLivraisonRecetteDone",
      "3": "debitBacklogRecetteDone",
      "4": "debitRecetteDone",
      "5": "debitDone",
    };

    let selectedDebit = selectedDebits?.[debitMap[etatFin]];

    if (!selectedDebit) {
      setResult("calcul impossible");
      return;
    }

    const debitOrder = [
      { code: "-2", key: "debitBacklogProduitDone" },
      { code: "-1", key: "debitAnalyseDone" },
      { code: "0", key: "debitAffinageDone" },
      { code: "1", key: "debitPretAFaireDone" },
      { code: "1.1", key: "debitEnCoursDone" },
      { code: "2", key: "debitLivraisonRecetteDone" },
      { code: "3", key: "debitBacklogRecetteDone" },
      { code: "4", key: "debitRecetteDone" },
      { code: "5", key: "debitDone" },
    ];

    // trouver les index
    const startIndex = debitOrder.findIndex(d => d.code === etatDebut) + 1;
    const endIndex = debitOrder.findIndex(d => d.code === etatFin);

    if (startIndex === -1 || endIndex === -1 || startIndex > endIndex) {
      setResult("calcul impossible");
      return;
    }

    // ✅ uniquement les étapes utiles
    const pathDebits = debitOrder.slice(startIndex, endIndex);

    // ✅ calcul du premier élément basé sur CE chemin uniquement
    let firstDebit = 0;

    pathDebits.forEach(({ key }) => {
      const debitsArray = selectedCalcDebit?.[key];
      if (!debitsArray) return;
      firstDebit += getHowManyDayForDone(1, debitsArray, withNewTickets ? selectedDebitSujetsCreesDansSprint : [], pourcentValue / 100);
    });

    let numberDay = getHowManyDayForDone(numberValue, selectedDebit, withNewTickets ? selectedDebitSujetsCreesDansSprint : [], pourcentValue / 100) + firstDebit;
    let numberDayInit = numberDay;

    if (!projectionWeekend) {
      let jourDepuisLundi = joursDepuisLundi(dateInput);
      numberDay += jourDepuisLundi;
      if (numberDay === 6) numberDay += 1;
      let nbWeek = Math.floor(numberDay / 5);
      numberDay = numberDay + nbWeek * 2 - jourDepuisLundi;
    }

    setResult(`${ajouterJoursEtFormater(numberDay, dateInput)} (${Math.round(numberDayInit)}j)`);
  }

  function joursDepuisLundi(date) {
    const d = new Date(date);
    const jour = d.getDay();
    return jour === 0 ? 6 : jour - 1;
  }

  function ajouterJoursEtFormater(jours, date) {
    const d = new Date(date);
    d.setDate(d.getDate() + jours);
    return d.toLocaleDateString("fr-FR");
  }

  // loading states
  if (projectIsLoading || allTicketsIsLoading || !etats) {
    return <div>Chargement...</div>;
  }

  if (error) {
    return <div>Erreur chargement tickets</div>;
  }

  return (
    <div className="projection-form">
      <div className="form-group">
        <label>Nombre de tickets</label>
        <input type="number" value={inputNumberTickets} onChange={(e) => setInputNumberTickets(e.target.value)}/>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>État initial des tickets</label>
          <select onChange={(e) => setEtatDebut(e.target.value)}>
            {etats.map((e) => (
              <option key={e.code} value={e.code}> {e.label} </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>État done des tickets</label>
          <select onChange={(e) => setEtatFin(e.target.value)}>
            {etats.map((e) => (
              <option key={e.code} value={e.code}> {e.label} </option>
            ))}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label>Nb de jours utilisés pour les données du débit</label>
        <select onChange={(e) => setDaysAnalyse(e.target.value)}>
          <option value="X">{configuration?.fluxConfig?.leadTimeForDay * 2}j</option>
          <option value="Y">{configuration?.fluxConfig?.leadTimeForDay}j</option>
          <option value="Z">{configuration?.fluxConfig?.leadTimeForDay}j - {configuration?.fluxConfig?.leadTimeForDay * 2}j</option>
        </select>
      </div>
      <div className="checkbox-group">
        <label className="checkbox-line">
          <input type="checkbox" checked={withNewTickets} onChange={(e) => setWithNewTickets(e.target.checked)}/>
          Simuler l’entrée d’élément dans le backlog
        </label>
        <label className="checkbox-line">
          <input type="checkbox" checked={projectionWeekend} onChange={(e) => setProjectionWeekend(e.target.checked)}/>
          Jour du week-end travaillé
        </label>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Pourcentage de réussite %</label>
          <input type="number" value={pourcent} onChange={(e) => setPourcent(e.target.value)}/>
        </div>
        <div className="form-group">
          <label>Date</label>
          <input type="date" value={dateInput} onChange={(e) => setDateInput(e.target.value)}/>
        </div>
      </div>
      <button className="calculate-btn"> Calculer </button>
      {result && (
        <div className="projection-result"> {result} </div>
      )}
    </div>
  );
}