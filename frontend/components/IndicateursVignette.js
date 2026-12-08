'use client';

import "../public/css/Vignettes.css";

export default function IndicateursVignette({children}) {
    return (
        <div className="dashboardVignettes moduleFull"> {children} </div>
    );
}