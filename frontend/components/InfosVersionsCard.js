'use client';

import { useMemo, Fragment } from 'react';
import { useProject, useGetVersions } from '../hooks/useApi';
import { useConfig } from "@/app/context/ConfigContext";
import BurnUpVersionChart from './BurnUpVersionChart';
import SuiviEpicInVersionChart from './SuiviEpicInVersionChart';
import Image from 'next/image';
import _ from 'lodash';
import styles from "../public/css/Card.module.css";
import stylesGlobal from "../public/css/ProjectDetail.module.css";

export default function InfosVersionsCard({ projectKey, visible=true }) {
    const { configuration } = useConfig();
    const { data: project, isLoading: projectIsLoading } = useProject(projectKey);
    const { data: allVersions, isLoading: versionsIsLoading, error: errorUseGetVersions } = useGetVersions(projectKey,
    {
        filtreSupp: project?.filtreSupp,
        filtreAdd:configuration?.filtre.filtreAdd,
        projectJiraKey: project?.projectJiraKey,
        enabled: !!project?.projectJiraKey, // ✅ Ne charge que si sprint.id existe
    });

    const versions = useMemo(() => {
        if (!allVersions) return [];
        const showVersionMoreXTickets = _.get(configuration, "versionConfig.showVersionMoreXTickets", 10);
        return _.sortBy(_.filter(allVersions, version => {
            return _.get(version, "archived", false) === false
                && _.get(version, "released", false) === false
                && _.size(version.tickets) > showVersionMoreXTickets
        }), "releaseDate");
    }, [allVersions, project, configuration?.versionConfig.showVersionMoreXTickets]);

    if (projectIsLoading || versionsIsLoading || versions === null) {
        return (

        <div className={`${styles.module} ${styles.moduleFull}`} style={{ display: visible ? "block" : "none" }} id="burnUpVersion">
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Image src="/images/loading-component.svg" alt="Chargement..." width={100} height={100} priority/>
          </div>
        </div>
      );
    }
    if (errorUseGetVersions) {
      return (
        <div className={`${styles.module} ${styles.moduleFull}`} style={{ display: visible ? "block" : "none" }} id="burnUpVersion">
          <div className={styles.chart}>
            <div>Erreur : {errorUseGetVersions.message}</div>
          </div>
        </div>
      );
    }

    return (
      <>
        {versions && versions.map((version) => (
          <Fragment key={version.id}>
            <div className={`${stylesGlobal.dashboardSubSectionSeparator} ${styles.moduleFull}`} style={{display: visible ? "flex" : "none"}} >
              <div className={stylesGlobal.dashboardSubSectionTitle}> {version.name} </div>
            </div>
            <div className={`${styles.infosVersionConteneur} ${styles.moduleFull}`} style={{display: visible ? "block" : "none"}}>
              <BurnUpVersionChart key={version.id} projectKey={projectKey} version={version} module2tier={false}/>
              <SuiviEpicInVersionChart key={`e-${version.id}`} projectKey={projectKey} version={version} module1tier={false}/>
            </div>
          </Fragment>
        ))}
      </>
    )
}