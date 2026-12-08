import { useCallback, useState } from "react";
import { createGeneralAndCreateInitialForm } from "../utils/generalAndCreateForm";

export function useGeneralAndCreateForm(initialForm) {
    const [form, setForm] = useState(() => ({...createGeneralAndCreateInitialForm(), ...initialForm}));
    const updateField = useCallback((field, value) => {setForm(currentForm => ({...currentForm, [field]: value}));}, []);
    const updateList = useCallback((field, updater) => {setForm(currentForm => ({...currentForm, [field]: typeof updater === "function" ? updater(currentForm[field]) : updater}));}, []);
    const resetForm = useCallback(nextForm => {setForm({...createGeneralAndCreateInitialForm(), ...nextForm});}, []);
    const resetToInitialForm = useCallback(() => {setForm(createGeneralAndCreateInitialForm());}, []);
    return {form, updateField, updateList, resetForm, resetToInitialForm};
}