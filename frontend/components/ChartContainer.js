// components/ChartContainer.js
'use client';

import { useEffect, useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import zoomPlugin from 'chartjs-plugin-zoom';
import dynamic from 'next/dynamic';
import { useRef } from 'react';
import styles from "../public/css/Chart.module.css";

// ✅ Charge Line et Bar DYNAMIQUEMENT (après que Chart.js soit prêt)
const Line = dynamic(() => import('react-chartjs-2').then((mod) => mod.Line), { ssr: false });
const Bar = dynamic(() => import('react-chartjs-2').then((mod) => mod.Bar), { ssr: false });
const Scatter = dynamic(() => import('react-chartjs-2').then((mod) => mod.Scatter), { ssr: false });

export default function ChartContainer({ type = 'line', data, options, showFilter=false, plugins }) {
  const [isChartReady, setIsChartReady] = useState(false);
  const [nb, setNb] = useState("");
  const chartRef = useRef(null);
  const mergedOptions = {animation: true, ...options};

  // ✅ Enregistre Chart.js dans useEffect
  useEffect(() => {
    ChartJS.register(
      CategoryScale,
      LinearScale,
      PointElement,
      LineElement,
      BarElement,
      Filler,
      Title,
      Tooltip,
      Legend,
      zoomPlugin,
      annotationPlugin
    );
    setIsChartReady(true);
  }, []);

  if (!isChartReady) {
    return <div>Chargement du graphique...</div>;
  }

  return (
    <>
      {showFilter && (
      <div className={styles.rangeContainer}>
        <div className={styles.rangeControls}>
          <input type="number" min="1" placeholder="Nb jours" className={styles.rangeInput} id="customRangeInput" value={nb} onChange={(e) => setNb(e.target.value)} onKeyDown={(e) => {if (e.key === "Enter") {setRange(chartRef.current, data, nb);}}} onBlur={() =>setRange(chartRef.current, data, nb)}/>
          <button onClick={() => setRange(chartRef.current, data, 30)} className={styles.btn}>30j</button>
          <button onClick={() => setRange(chartRef.current, data, 60)} className={styles.btn}>60j</button>
          <button onClick={() => setRange(chartRef.current, data, 90)} className={styles.btn}>90j</button>
          <button onClick={() => resetZoom(chartRef.current, data)} className={`${styles.btn} ${styles.secondary}`}>Reset</button>
        </div>
      </div>
      )}
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '100%', height: 'auto', maxHeight: '90vh', textAlign:'center', overflow: 'auto' }}>
        {data && type === "line" && (<Line ref={chartRef} data={data} options={mergedOptions}/>)}
        {data && type === "bar" && (<Bar ref={chartRef} data={data} options={mergedOptions} plugins={plugins} />)}
        {data && type === "scatter" && (<Scatter ref={chartRef} data={data} options={mergedOptions} plugins={plugins} />)}
      </div>
    </>
  );
}

const resetZoom = (chart, data) => {
  if (!chart) return;
  const isScatter = !data.labels;
  if (isScatter) {
    chart.options.scales.x.min = undefined;
    chart.options.scales.x.max = undefined;
  } else {
    const total = data.labels.length;
    chart.options.scales.x.min = 0;
    chart.options.scales.x.max = total;
  }
  chart.update();
};

const setRange = (chart, data, nb) => {
  if (!chart) return;
  const isScatter = !data.labels;
  if (isScatter) {
    // ✅ SCATTER
    const dataset = data.datasets?.[0]?.data || [];
    if (!dataset.length) return;
    const sorted = [...dataset].sort((a, b) => a.x - b.x);
    const maxX = sorted[sorted.length - 1].x;
    const minIndex = Math.max(0, sorted.length - nb);
    const minX = sorted[minIndex].x;
    chart.options.scales.x.min = minX;
    chart.options.scales.x.max = maxX;
  } else {
    const total = data.labels.length;
    chart.options.scales.x.min = total-nb;
    chart.options.scales.x.max = total;
    chart.update();
  }
}