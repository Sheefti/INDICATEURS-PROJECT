"use client";

import {useMemo, useState} from "react";

const INITIAL_CREATION_FORM = {
    title: "",
    type: "TEAM",
    axes: [{localId: 1, label: ""}]
};

const normalizeLabel = (value) => String(value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("fr-FR");

export default function useRatingIndicatorForm({selectedIndicator, historyEntries, historyLoading, indicatorSaving, pagePending}) {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [creationForm, setCreationForm] = useState(INITIAL_CREATION_FORM);
    const [nextAxisId, setNextAxisId] = useState(2);
    const [editingIndicatorId, setEditingIndicatorId] = useState(null);
    const [creationError, setCreationError] = useState("");
    const indicatorAxesLocked = Boolean(editingIndicatorId) && (historyLoading || historyEntries.length > 0);

    const creationValidationError = useMemo(() => {
        if (!creationForm.title.trim()) {
            return "Le nom de l’indicateur est obligatoire.";
        }

        if (!["TEAM", "USERS"].includes(creationForm.type)) {
            return "Le type de l’indicateur est invalide.";
        }

        if (!creationForm.axes.length) {
            return "Ajoutez au moins un axe de notation.";
        }

        const labels = creationForm.axes.map((axis) => axis.label.trim().replace(/\s+/g, " "));

        if (labels.some((label) => !label)) {
            return "Chaque axe doit avoir un nom.";
        }

        if (new Set(labels.map(normalizeLabel)).size !== labels.length) {
            return "Deux axes ne peuvent pas avoir le même nom.";
        }

        return "";
    }, [creationForm]);

    const resetCreationForm = () => {
        setCreationForm(INITIAL_CREATION_FORM);
        setEditingIndicatorId(null);
        setNextAxisId(2);
        setCreationError("");
    };

    const openDrawer = () => {
        resetCreationForm();
        setDrawerOpen(true);
    };

    const closeDrawer = () => {
        if (indicatorSaving) {return;}
        setDrawerOpen(false);
        setEditingIndicatorId(null);
        setCreationError("");
    };

    const startEditIndicator = () => {
        if (!selectedIndicator || pagePending) {return;}

        const axes = (selectedIndicator.axes || []).map(
            (axis, index) => ({
                id: axis.id,
                localId: axis.id,
                label: axis.label,
                position: axis.position ?? index
            })
        );

        const nextLocalId = axes.reduce((maximum, axis) => Math.max(maximum, Number(axis.localId) || 0), 0) + 1;
        setCreationForm({title: selectedIndicator.title, type: selectedIndicator.type, axes});
        setEditingIndicatorId(selectedIndicator.id);
        setNextAxisId(nextLocalId);
        setCreationError("");
        setDrawerOpen(true);
    };

    const addAxis = () => {
        if (indicatorAxesLocked) {return;}
        setCreationForm((current) => ({...current, axes: [...current.axes, {localId: nextAxisId, label: ""}]}));
        setNextAxisId((current) => current + 1);
        setCreationError("");
    };

    const removeAxis = (localId) => {
        if (indicatorAxesLocked || creationForm.axes.length === 1) {return;}
        setCreationForm((current) => ({...current, axes: current.axes.filter((axis) => axis.localId !== localId)}));
        setCreationError("");
    };

    const updateCreationField = (field, value) => {
        setCreationForm((current) => ({...current, [field]: value}));
        setCreationError("");
    };

    const updateCreationAxis = (localId, field, value) => {
        if (indicatorAxesLocked) {return;}
        setCreationForm((current) => ({...current, axes: current.axes.map((axis) => axis.localId === localId ? {...axis, [field]: value} : axis)}));
        setCreationError("");
    };

    const closeAndResetCreationForm = () => {
        setDrawerOpen(false);
        resetCreationForm();
    };

    return {
        drawerOpen,
        creationForm,
        editingIndicatorId,
        creationError,
        creationValidationError,
        indicatorAxesLocked,
        setCreationError,
        openDrawer,
        closeDrawer,
        closeAndResetCreationForm,
        resetCreationForm,
        startEditIndicator,
        addAxis,
        removeAxis,
        updateCreationField,
        updateCreationAxis
    };
}