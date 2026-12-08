// frontend/services/jira.js
'use client';

import { daysInWeek } from "date-fns/constants";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const getSprintInformations = async (board, sprintName, originBoardId, ignoreSprints) => {
  const responseSprints = await fetch(`${API_BASE_URL}/jira/sprints/${board}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', // ✅ OBLIGATOIRE
      },
      body:JSON.stringify({
        sprintName:sprintName,
        originBoardId:originBoardId,
        ignoreSprints:ignoreSprints
      })
    }
  );
  if (!responseSprints.ok) {
    throw new Error('Sprints non trouvés.');
  }
  return await responseSprints.json();
}

export const getTicketsForSprint = async (projectJiraKey, sprintId, filtreSupp, projectKey) => {
  try {
    const data = await fetch(`${API_BASE_URL}/jira/project/${projectJiraKey}/sprint/${sprintId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // ✅ OBLIGATOIRE
        },
        body:JSON.stringify({
          filtreSupp:filtreSupp,
          projectKey:projectKey
        })
      }
    );
    return await data.json();
  } catch (error) {
    console.error('Erreur lors de la récupération des tickets JIRA par sprint:', error);
    throw error;
  }
};

export const getTicketsCreateAndAddDuringSprint = async(board, projectKey, filtreSupp, days, originBoardId, ignoreSprints, projectJiraKey) => {
  const responseSprints = await fetch(`${API_BASE_URL}/jira/sprints/${board}/project/${projectKey}/getCreatedAddedTicketsDuringSprint`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', // ✅ OBLIGATOIRE
      },
      body:JSON.stringify({
        filtreSupp:filtreSupp,
        originBoardId:originBoardId,
        ignoreSprints:ignoreSprints,
        days:days,
        projectJiraKey:projectJiraKey
      })
    }
  );
  if (!responseSprints.ok) {
    throw new Error('Projet non trouvé.');
  }
  return await responseSprints.json();
}

export const getAllTickets = async (projectJiraKey, filtreSupp, projectKey) => {
  try {
    const data = await fetch(`${API_BASE_URL}/jira/project/${projectJiraKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // ✅ OBLIGATOIRE
        },
        body:JSON.stringify({
          filtreSupp:filtreSupp,
          projectKey:projectKey
        })
      }
    );
    return await data.json();
  } catch (error) {
    console.error('Erreur lors de la récupération des tickets JIRA :', error);
    throw error;
  }
};

export const getVersions = async (projectKey, filtreSupp, projectJiraKey) => {
  try {
    const data = await fetch(`${API_BASE_URL}/jira/versions/${projectKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // ✅ OBLIGATOIRE
        },
        body:JSON.stringify({
          filtreSupp:filtreSupp,
          projectJiraKey:projectJiraKey
        })
      }
    );
    return await data.json();
  } catch (error) {
    console.error('Erreur lors de la récupération des versions JIRA :', error);
    throw error;
  }
};

export const getLastVersions = async (projectKey, filtreSupp, projectJiraKey, nbVersions) => {
  try {
    const data = await fetch(`${API_BASE_URL}/jira/versions/${projectKey}/last`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // ✅ OBLIGATOIRE
        },
        body:JSON.stringify({
          filtreSupp:filtreSupp,
          projectJiraKey:projectJiraKey,
          nbVersions:nbVersions
        })
      }
    );
    return await data.json();
  } catch (error) {
    console.error('Erreur lors de la récupération des versions JIRA :', error);
    throw error;
  }
};