"use client";

import {useMemo, useState} from "react";
import {useCreateRatingEntry, useDeleteRatingEntry, useUpdateRatingEntry} from "./useApi";

const getLocalDate = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60 * 1000;
    return new Date(now.getTime() - offset).toISOString().split("T")[0];
};

const formatDateInput = (date) => {
    if (!date) return "";
    const [year, month, day] = date.split("-");
    if (!year || !month || !day) {return "";}
    return `${day}/${month}/${year}`;
};

const parseDateInput = (date) => {
    if (typeof date !== "string") {return null;}
    const match = date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) {return null;}
    const [, dayText, monthText, yearText] = match;
    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const parsedDate = new Date(Date.UTC(year, month - 1, day));
    const isValidDate = parsedDate.getUTCFullYear() === year && parsedDate.getUTCMonth() === month - 1 && parsedDate.getUTCDate() === day;
    if (!isValidDate) {return null;}
    return `${yearText}-${monthText}-${dayText}`;
};

const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });

const createDefaultValues = (axes = []) => Object.fromEntries(axes.map((axis) => [axis.id, 0]));
const createEmptyEntryForm = () => ({date: formatDateInput(getLocalDate()), values: {}});
const createEntryForm = (indicator) => ({date: formatDateInput(getLocalDate()), values: createDefaultValues(indicator?.axes || [])});
const getIndicatorIdentity = (indicator) => indicator ? String(indicator.id) : "";

export default function useRatingEntryForm({projectKey, selectedIndicator, indicatorSaving, indicatorDeleting, setActiveTab, setToast}) {
    const createEntry = useCreateRatingEntry();
    const updateEntry = useUpdateRatingEntry();
    const deleteEntry = useDeleteRatingEntry();

    const selectedIndicatorIdentity =getIndicatorIdentity(selectedIndicator);
    const initialEntryForm = selectedIndicator ? createEntryForm(selectedIndicator) : createEmptyEntryForm();

    const [formState, setFormState] = useState(() => ({
        indicatorIdentity: selectedIndicatorIdentity,
        initialForm: selectedIndicator ? initialEntryForm : null,
        entryForm: initialEntryForm,
        editingEntryDate: null,
        saveError: null
    }));

    if (formState.indicatorIdentity !== selectedIndicatorIdentity) {
        const nextForm = selectedIndicator ? createEntryForm(selectedIndicator) : createEmptyEntryForm();
        setFormState({
            indicatorIdentity: selectedIndicatorIdentity,
            initialForm: selectedIndicator ? nextForm : null,
            entryForm: nextForm,
            editingEntryDate: null,
            saveError: null
        });
    }

    const {initialForm, entryForm, editingEntryDate, saveError} = formState;

    const entryValidationError = useMemo(() => {
        if (!selectedIndicator) {
            return "Sélectionnez un indicateur.";
        }

        if (!entryForm.date.trim()) {
            return "La date du relevé est obligatoire.";
        }

        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(entryForm.date)) {
            return ("La date doit respecter le format " + "JJ/MM/AAAA.");
        }

        if (!parseDateInput(entryForm.date)) {
            return "La date du relevé est invalide.";
        }

        for (const axis of selectedIndicator.axes || []) {
            const rawValue = entryForm.values[axis.id];
            if (rawValue === "" || rawValue === null || rawValue === undefined) {
                return `La valeur de l’axe « ${axis.label} » est obligatoire.`;
            }

            const value = Number(rawValue);
            if (!Number.isFinite(value)) {
                return (`La valeur de l’axe « ${axis.label} » ` + "doit être un nombre.");
            }

            const normalizedValue = Math.round(value * 100) / 100;
            const decimalDifference = Math.abs(value - normalizedValue);
            if (decimalDifference > 1e-10) {
                return (`La valeur de l’axe « ${axis.label} » ` + "ne peut pas contenir plus de deux décimales.");
            }

            if (normalizedValue < 0) {
                return (`La valeur de l’axe « ${axis.label} » ` + "doit être supérieure ou égale à 0.");
            }
        }

        return "";
    }, [selectedIndicator, entryForm]);

    const dirty = useMemo(() => {
        if (!initialForm) {
            return false;
        }

        return (JSON.stringify(entryForm) !== JSON.stringify(initialForm));
    }, [entryForm, initialForm]);

    const saving = createEntry.isPending || updateEntry.isPending;
    const deleting = deleteEntry.isPending;
    const pagePending = saving || deleting || indicatorSaving || indicatorDeleting;
    const isValid = Boolean(selectedIndicator) && !entryValidationError;

    const updateEntryDate = (value) => {
        const digits = value.replace(/\D/g, "").slice(0, 8);
        let formattedDate = digits;
        if (digits.length > 2) {
            formattedDate = `${digits.slice(0, 2)}/` + `${digits.slice(2)}`;
        }

        if (digits.length > 4) {
            formattedDate = `${digits.slice(0, 2)}/` + `${digits.slice(2, 4)}/` +`${digits.slice(4)}`;
        }

        setFormState((current) => ({...current, entryForm: {...current.entryForm, date: formattedDate}, saveError: null}));
    };

    const updateEntryValue = (axisId, value) => {
        setFormState((current) => ({...current, entryForm: {...current.entryForm, values: {...current.entryForm.values, [axisId]: value}}, saveError: null}));
    };

    const startEditEntry = (entry) => {
        if (!selectedIndicator || pagePending) {return;}

        const values = Object.fromEntries(
            selectedIndicator.axes.map((axis) => {
                const entryValue = entry.values.find((item) => item.axisId === axis.id);
                return [axis.id, entryValue?.value ?? ""];
            })
        );

        const nextForm = {date: formatDateInput(entry.date), values};
        setFormState((current) => ({
            ...current,
            initialForm: nextForm,
            entryForm: {date: nextForm.date, values: {...nextForm.values}},
            editingEntryDate: entry.date,
            saveError: null
        }));
        setActiveTab("entry");
    };

    const resetToNewEntry = () => {
        const nextForm = selectedIndicator ? createEntryForm(selectedIndicator) : createEmptyEntryForm();
        setFormState((current) => ({
            ...current,
            initialForm: selectedIndicator ? nextForm : null,
            entryForm: nextForm,
            editingEntryDate: null,
            saveError: null
        }));
    };

    const resetToEmptyEntry = () => {
        const nextForm = createEmptyEntryForm();
        setFormState({
            indicatorIdentity: "",
            initialForm: null,
            entryForm: nextForm,
            editingEntryDate: null,
            saveError: null
        });
    };

    const resetEntryForm = () => {
        if (pagePending) {return;}
        if (editingEntryDate) {
            resetToNewEntry();
            setActiveTab("history");
            return;
        }
        if (!initialForm) {return;}

        setFormState((current) => ({
            ...current,
            entryForm: {...initialForm, values: {...initialForm.values}},
            saveError: null
        }));
    };

    const saveEntry = async () => {
        if (!selectedIndicator || !dirty || !isValid || pagePending) {return;}

        const entryDate = parseDateInput(entryForm.date);
        if (!entryDate) {
            setFormState((current) => ({...current, saveError: "La date du relevé est invalide."}));
            return;
        }

        const entryData = {
            date: entryDate,
            values: selectedIndicator.axes.map((axis) => {
                const value = Number(entryForm.values[axis.id]);
                return {
                    axisId: axis.id,
                    value: Math.round(value * 100) / 100
                };
            })
        };
        setFormState((current) => ({...current, saveError: null}));
        try {
            if (editingEntryDate) {
                await updateEntry.mutateAsync({projectKey, indicatorId: selectedIndicator.id, originalEntryDate: editingEntryDate, entryData});
                setToast(`Relevé du ` + `${formatDate(editingEntryDate)} ` + "modifié");
            } else {
                await createEntry.mutateAsync({projectKey, indicatorId: selectedIndicator.id, entryData});
                setToast(`Relevé enregistré pour le ` + `${formatDate(entryData.date)}`);
            }

            resetToNewEntry();
            setActiveTab("history");
        } catch (error) {
            setFormState((current) => ({...current, saveError: error.message || (editingEntryDate ? "Erreur lors de la modification du relevé." : "Erreur lors de la création du relevé.")}));
        }
    };

    const deleteEntryByDate = async (entry) => {
        if (!selectedIndicator || pagePending) {return;}
        const confirmed = window.confirm(`Supprimer définitivement le relevé du ` + `${formatDate(entry.date)} ?`);

        if (!confirmed) {return;}
        setFormState((current) => ({...current, saveError: null}));
        try {
            await deleteEntry.mutateAsync({projectKey, indicatorId: selectedIndicator.id, entryDate: entry.date});
            if (editingEntryDate === entry.date) {
                resetToNewEntry();
            }

            setToast(`Relevé du ${formatDate(entry.date)} ` + "supprimé");
        } catch (error) {
            setFormState((current) => ({...current, saveError: error.message || "Impossible de supprimer le relevé."}));
        }
    };

    const clearSaveError = () => {setFormState((current) => ({...current, saveError: null}));};
    const setEntryError = (message) => {setFormState((current) => ({...current, saveError: message}));};

    return {
        entryForm,
        editingEntryDate,
        saveError,
        entryValidationError,
        dirty,
        isValid,
        saving,
        deleting,
        pagePending,
        updateEntryDate,
        updateEntryValue,
        startEditEntry,
        resetEntryForm,
        resetToEmptyEntry,
        clearSaveError,
        setEntryError,
        saveEntry,
        deleteEntry: deleteEntryByDate
    };
}