import { useEffect, useState } from 'react';

function computeSizes() {
  const h = typeof window !== 'undefined' ? window.innerHeight : 720;
  const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const isMobile = w < 768;

  // Reserve space for header + tabbar + mobile bottom nav + KPI/filter/footer/pager rows
  const chromeOverhead = isMobile ? 250 : 210;
  const tableAvail = Math.max(150, h - chromeOverhead);
  const b2csRows = Math.max(4, Math.min(20, Math.floor((tableAvail - 72) / 31)));
  const hsnRows = Math.max(4, Math.min(20, Math.floor((tableAvail - 48) / 32)));
  const t32Rows = Math.max(3, Math.min(18, Math.floor((tableAvail - 125) / 30)));

  // Overview lower cards (after KPIs + tax splits + card headers + pagers)
  const overviewAvail = Math.max(140, h - (isMobile ? 390 : 325));
  const overviewStates = Math.max(3, Math.min(14, Math.floor(overviewAvail / 33)));
  const overviewAlerts = Math.max(2, Math.min(8, Math.floor((overviewAvail - 96) / 48)));

  return { b2csRows, hsnRows, t32Rows, overviewStates, overviewAlerts, isShort: h < 660 };
}

export function usePageSize() {
  const [sizes, setSizes] = useState(computeSizes);

  useEffect(() => {
    const onResize = () => setSizes(computeSizes());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return sizes;
}
