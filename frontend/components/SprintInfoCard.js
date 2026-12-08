'use client';

import { useEffect, useState, startTransition } from 'react';
import styles from "../public/css/ProjectDetail.module.css";
import { useConfig } from "@/app/context/ConfigContext";
import _ from 'lodash';
import Image from 'next/image';

export default function SprintInfoCard() {
  const { configuration, setConfiguration, setIsSaving } = useConfig();
  const [sprint, setSprint] = useState(null);

  const updateField = (section, key, value) => {
    setIsSaving(true);

    setConfiguration((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value, // ✅ IMPORTANT ✅
      },
    }));

    startTransition(() => {
      setIsSaving(false);
    });
  };

  useEffect(() => {
    const selectedSprintId = _.get(configuration, "sprintConfig.selectedSprintId");
    const lastSprints = _.get(configuration, "sprintConfig.lastSprints");
    if (selectedSprintId && lastSprints) { // ✅ Exécuté UNIQUEMENT si sprint ET ticketsSprint existent
      const aSprint = _.find(lastSprints, s => {
        return s.id === selectedSprintId;
      });
      setSprint(aSprint);
    } else {
      setSprint(null);
    }
  }, [configuration.sprintConfig.selectedSprintId]);

  if (sprint === null) {
    return (
      <>
        <div className={styles.sprintInfo}>
          <Image src="/images/loading-component.svg"  alt="Chargement..." width={100} height={100} priority/>
        </div>
      </>
    );
  }

  return (
    <div className={styles.sprintInfo}>
      <div className={styles.sprintBadge}>
        <span className={styles.sprintIcon}>⚡</span>
        <span className={styles.sprintName}>
          <Select
            label="Sprint sélectionné"
            value={configuration.sprintConfig.selectedSprintId}
            options={_.map(configuration.sprintConfig.lastSprints, aSprint => {return { value: aSprint.id, label: aSprint.name }})}
            onChange={(v) => updateField("sprintConfig", "selectedSprintId", Number(v))}/>
        </span>
      </div>
      <p className={styles.sprintGoal}>
        <span className={styles.goalPrefix}>Objectif du sprint :</span> {sprint?.goal}
      </p>
    </div>
  );
}

// ✅ SELECT
const Select = ({ label, value, options, onChange }) => (
  <div className="">
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </div>
);

const Input = ({ label, value, onChange }) => (
  <div className="form-group">
    <label>{label}</label>
    <input type="text" value={value} onChange={(e) => onChange(e.target.value)}/>
  </div>
);