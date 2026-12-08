// hooks/useApi.js
'use client';
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createRatingEntry, createRatingIndicator, deleteRatingEntry, deleteRatingIndicator, getEtats, getProjectInformations, getRatingIndicatorHistory, getRatingIndicators, updateRatingEntry, updateRatingIndicator } from "../services/api";
import { getSprintInformations, getTicketsForSprint, getAllTickets, getVersions, getLastVersions, getTicketsCreateAndAddDuringSprint } from '../services/jira';
import _ from 'lodash';

// ✅ Hook pour un projet
export const useProject = (key, options = {}) => {
  return useQuery({
    queryKey: ['project', key],
    queryFn: async () => {
      return await getProjectInformations(key);
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options
  });
};

export const useEtats = () => {
  return useQuery({
    queryKey: ['etats'],
    queryFn: async () => {
      return await getEtats();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};


const refreshRatingIndicatorQueries = async (queryClient, projectKey, indicatorId) => {
    const queries = [queryClient.invalidateQueries({queryKey: ["ratingIndicators", projectKey], refetchType: "active"})];
    if (indicatorId !== undefined && indicatorId !== null) {
        queries.push(queryClient.invalidateQueries({queryKey: ["ratingIndicatorHistory", projectKey, String(indicatorId)], refetchType: "active"}));
    }
    await Promise.all(queries);
};


const refreshRatingEntryQueries = async (queryClient, projectKey, indicatorId) => {
    const normalizedIndicatorId = String(indicatorId);
    await Promise.all([
        queryClient.invalidateQueries({queryKey: ["ratingIndicatorHistory", projectKey, normalizedIndicatorId], refetchType: "active"}),
        queryClient.invalidateQueries({queryKey: ["ratingIndicators", projectKey], refetchType: "active"})
    ]);
};

export const useRatingIndicators = (projectKey, options = {}) => {
    const {enabled = true, ...queryOptions} = options;
    return useQuery({
        queryKey: ["ratingIndicators", projectKey],
        queryFn: () => getRatingIndicators(projectKey),
        enabled: Boolean(projectKey) && enabled,
        staleTime: 5 * 60 * 1000,
        ...queryOptions
    });
};

export const useCreateRatingIndicator = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({projectKey, indicatorData}) => createRatingIndicator(projectKey, indicatorData),
        onSuccess: (_result, {projectKey}) => refreshRatingIndicatorQueries(queryClient, projectKey)
    });
};

export const useUpdateRatingIndicator = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({projectKey, indicatorId, indicatorData}) => updateRatingIndicator(projectKey, indicatorId, indicatorData),
        onSuccess: (_result, {projectKey, indicatorId}) => refreshRatingIndicatorQueries(queryClient, projectKey, indicatorId)
    });
};

export const useDeleteRatingIndicator = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({projectKey, indicatorId}) => deleteRatingIndicator(projectKey, indicatorId),
        onSuccess: async (_result, {projectKey, indicatorId}) => {
            queryClient.removeQueries({queryKey: ["ratingIndicatorHistory", projectKey, String(indicatorId)],exact: true});
            await queryClient.invalidateQueries({queryKey: ["ratingIndicators", projectKey], refetchType: "active"});
        }
    });
};

export const useRatingIndicatorHistory = (projectKey, indicatorId, options = {}) => {
    const {enabled = true, ...queryOptions} = options;
    const normalizedIndicatorId = indicatorId ? String(indicatorId) : "";
    return useQuery({
        queryKey: ["ratingIndicatorHistory", projectKey, normalizedIndicatorId],
        queryFn: () => getRatingIndicatorHistory(projectKey, normalizedIndicatorId),
        enabled: Boolean(projectKey) && Boolean(normalizedIndicatorId) && enabled,
        staleTime: 5 * 60 * 1000,
        ...queryOptions
    });
};

export const useCreateRatingEntry = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({projectKey, indicatorId, entryData}) => createRatingEntry(projectKey, indicatorId, entryData),
        onSuccess: (_result, {projectKey, indicatorId}) => refreshRatingEntryQueries(queryClient, projectKey, indicatorId)
    });
};

export const useUpdateRatingEntry = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({projectKey, indicatorId, originalEntryDate, entryData}) =>
            updateRatingEntry(projectKey, indicatorId, originalEntryDate, entryData),
        onSuccess: (_result, {projectKey, indicatorId}) => refreshRatingEntryQueries(queryClient, projectKey, indicatorId)
    });
};


export const useDeleteRatingEntry = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({projectKey, indicatorId, entryDate}) =>
            deleteRatingEntry(projectKey, indicatorId, entryDate),
        onSuccess: (_result, {projectKey, indicatorId}) => refreshRatingEntryQueries(queryClient, projectKey, indicatorId)
    });
};


// ✅ Hook pour les sprints
export const useSprints = (project, options = {}) => {
  return useQuery({
    queryKey: ['sprints', project, options],
    queryFn: async () => {
      const board = _.get(options, "board");
      const sprintName = _.get(options, "sprintName");
      const originBoardId = _.get(options, "originBoardId", []);
      const ignoreSprints = _.get(options, "ignoreSprints", []);

      const dataSprints = await getSprintInformations(board, sprintName, originBoardId, ignoreSprints);
      const sprints = _.get(dataSprints, "sprints", []);
      const sprint = _.get(dataSprints, "sprint");
      const next3Sprints = _.get(sprints, "next3Sprints", []);

      return {
        sprints: sprints,
        sprint: sprint,
        next3Sprints: next3Sprints
      };
    },
    staleTime: 60 * 60 * 1000,
    ...options
  });
};

// ✅ Hook pour les sprints
export const useTicketsSprint = (projectJiraKey, options = {}) => {
    return useQuery({
        queryKey: ['ticketsSprint', projectJiraKey, options],
        queryFn: async () => {
            const sprintId = _.get(options, "sprintId");
            const filtreSupp = _.get(options, "filtreSupp", "") + " " + _.get(options, "filtreAdd", []);
            const projectKey = _.get(options, "projectKey");

            return await getTicketsForSprint(projectJiraKey, sprintId, filtreSupp, projectKey);
        },
        staleTime: 60 * 60 * 1000, // 60 minutes
        ...options,
    });
};

export const useGetVersions = (projectKey, options = {}) => {
    return useQuery({
        queryKey: ['getVerions', projectKey, options],
        queryFn: async () => {
            const filtreSupp = _.get(options, "filtreSupp", "") + " " + _.get(options, "filtreAdd", []);
            const projectJiraKey = _.get(options, "projectJiraKey");

            return await getVersions(projectKey, filtreSupp, projectJiraKey);
        },
        staleTime: 60 * 60 * 1000, // 60 minutes
        ...options,
    });
};

export const useGetTicketsCreateAndAddDuringSprint = (projectKey, options = {}) => {
    return useQuery({
        queryKey: ['getTicketsCreateAndAddDuringSprint', projectKey, options],
        queryFn: async () => {
            const filtreSupp = _.get(options, "filtreSupp", "") + " " + _.get(options, "filtreAdd", []);
            const board = _.get(options, "board");
            const days = _.get(options, "days");
            const originBoardId = _.get(options, "originBoardId", []);
            const projectJiraKey = _.get(options, "projectJiraKey", []);
            const ignoreSprints = _.get(options, "ignoreSprints", []);

            return await getTicketsCreateAndAddDuringSprint(board, projectKey, filtreSupp, days, originBoardId, ignoreSprints, projectJiraKey);
        },
        staleTime: 60 * 60 * 1000, // 60 minutes
        ...options,
    });
};

export const useGetLastVersions = (projectKey, options = {}) => {
    return useQuery({
        queryKey: ['getLastVerions', projectKey, options],
        queryFn: async () => {
            const filtreSupp = _.get(options, "filtreSupp", "") + " " + _.get(options, "filtreAdd", []);
            const projectJiraKey = _.get(options, "projectJiraKey");
            const nbVersions = _.get(options, "nbVersions", 40);

            return await getLastVersions(projectKey, filtreSupp, projectJiraKey, nbVersions);
        },
        staleTime: 60 * 60 * 1000, // 60 minutes
        ...options,
    });
};

// ✅ Hook pour les sprints
export const useAllTickets = (projectJiraKey, options = {}) => {
    return useQuery({
        queryKey: ['allTickets', projectJiraKey, options],
        queryFn: async () => {
            const filtreSupp = _.get(options, "filtreSupp", "") + " " + _.get(options, "filtreAdd", []);
            const projectKey = _.get(options, "projectKey");

            return await getAllTickets(projectJiraKey, filtreSupp, projectKey);
        },
        staleTime: 60 * 60 * 1000, // 60 minutes
        ...options,
    });
};

// ✅ Hook pour les sprints
export const useTicketsBySprint = (projectJiraKey, options = {}) => {
    return useQuery({
        queryKey: ['ticketsBySprint', projectJiraKey, options],
        queryFn: async () => {
            const sprints = _.get(options, "sprints");
            const filtreSupp = _.get(options, "filtreSupp", "") + " " + _.get(options, "filtreAdd", []);
            const projectKey = _.get(options, "projectKey");

            const promises = [];
            _.forEach(sprints, sprint => {
                const sprintId = _.get(sprint, "id");
                promises.push(getTicketsForSprint(projectJiraKey, sprintId, filtreSupp, projectKey));
            });

            return await Promise.all(promises);
        },
        staleTime: 60 * 60 * 1000, // 60 minutes
        ...options,
    });
};