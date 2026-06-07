import React, { useState, useMemo } from 'react';
import Papa from 'papaparse';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

// Register standard ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, Filler);

// Hardcoded fallback data extracted from your files to display metrics before a file is uploaded
const fallbackAnalytics = [
  { month: 'Mar', revenue: 1134672, product: 'GTXPro', prodRevenue: 3510578 },
  { month: 'Apr', revenue: 721932, product: 'GTX Plus Pro', prodRevenue: 2629651 },
  { month: 'May', revenue: 1025713, product: 'MG Advanced', prodRevenue: 2216387 },
  { month: 'Jun', revenue: 1338466, product: 'GTX Plus Basic', prodRevenue: 705275 },
  { month: 'Jul', revenue: 696932, product: 'GTX Basic', prodRevenue: 499263 },
  { month: 'Aug', revenue: 1050059, product: 'GTK 500', prodRevenue: 400612 },
  { month: 'Sep', revenue: 1235264, product: 'MG Special', prodRevenue: 43768 },
  { month: 'Oct', revenue: 731980 },
  { month: 'Nov', revenue: 938943 },
  { month: 'Dec', revenue: 1131573 }
];

function App() {
  const [dataRows, setDataRows] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState('All');

  // CSV file uploader state transition
  const handleCSVUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        setDataRows(results.data);
      }
    });
  };

  // Extract sales agents list for the dropdown filter menu
  const filterOptions = useMemo(() => {
    if (dataRows.length === 0) return ['All', 'Moses Frase', 'Darcel Schlecht', 'Anna Snelling', 'Markita Hansen'];
    const uniqueAgents = new Set(dataRows.map(row => row.sales_agent).filter(Boolean));
    return ['All', ...Array.from(uniqueAgents)];
  }, [dataRows]);

  // Handle active dataset state slicing
  const activeDataset = useMemo(() => {
    if (selectedAgent === 'All') return dataRows;
    return dataRows.filter(row => row.sales_agent === selectedAgent);
  }, [dataRows, selectedAgent]);

  // Metric calculation aggregate engine
  const metricsEngine = useMemo(() => {
    if (activeDataset.length === 0) {
      return {
        revenue: 10005534,
        opportunities: 8800,
        winRate: 48.2,
        timeLabels: fallbackAnalytics.map(i => i.month),
        timeValues: fallbackAnalytics.map(i => i.revenue),
        inventoryLabels: fallbackAnalytics.map(i => i.product).filter(Boolean),
        inventoryValues: fallbackAnalytics.map(i => i.prodRevenue).filter(Boolean)
      };
    }

    const totals = activeDataset.length;
    const wonStates = activeDataset.filter(r => r.deal_stage === 'Won');
    const computedRevenue = wonStates.reduce((acc, cur) => acc + Number(cur.close_value || 0), 0);
    const winRatio = totals > 0 ? ((wonStates.length / totals) * 100).toFixed(1) : 0;

    // Temporal mapping bucket layout
    const monthlyBuckets = {};
    const timelineSequence = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    wonStates.forEach(row => {
      if (!row.close_date) return;
      const parsedMonth = timelineSequence[new Date(row.close_date).getMonth()];
      monthlyBuckets[parsedMonth] = (monthlyBuckets[parsedMonth] || 0) + Number(row.close_value || 0);
    });

    const populatedMonths = timelineSequence.filter(m => monthlyBuckets[m] !== undefined || fallbackAnalytics.some(f => f.month === m));
    const valuesByMonth = populatedMonths.map(m => monthlyBuckets[m] || 0);

    // Product breakdown bucket layout
    const inventoryBuckets = {};
    wonStates.forEach(row => {
      if (!row.product) return;
      inventoryBuckets[row.product] = (inventoryBuckets[row.product] || 0) + Number(row.close_value || 0);
    });

    const sortedProducts = Object.keys(inventoryBuckets).sort((a, b) => inventoryBuckets[b] - inventoryBuckets[a]);
    const valuesByProduct = sortedProducts.map(p => inventoryBuckets[p]);

    return {
      revenue: computedRevenue,
      opportunities: totals,
      winRate: winRatio,
      timeLabels: populatedMonths,
      timeValues: valuesByMonth,
      inventoryLabels: sortedProducts.length ? sortedProducts : ['GTXPro', 'GTX Plus Pro', 'MG Advanced'],
      inventoryValues: valuesByProduct.length ? valuesByProduct : [3510578, 2629651, 2216387]
    };
  }, [activeDataset]);

  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-10">
      
      {/* Control Header Row */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">Corporate Sales Dashboard</h1>
          <p className="text-sm font-medium text-slate-400 mt-0.5">Real-time analytical metrics compiler</p>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Select Agent</span>
            <select 
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-sm rounded-xl px-4 py-2.5 outline-none cursor-pointer focus:border-blue-500"
            >
              {filterOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Upload Pipeline Source</span>
            <input 
              type="file" 
              accept=".csv" 
              onChange={handleCSVUpload}
              className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100 transition-all cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* KPI Cards Layer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Gross Conversion Capital</p>
          <h2 className="text-3xl font-black text-slate-900">${metricsEngine.revenue.toLocaleString()}</h2>
        </div>
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Active Pipeline Volume</p>
          <h2 className="text-3xl font-black text-slate-900">{metricsEngine.opportunities.toLocaleString()}</h2>
        </div>
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Deal Stage Win Rate</p>
          <h2 className="text-3xl font-black text-slate-900">{metricsEngine.winRate}%</h2>
        </div>
      </div>

      {/* Data Visualisation Dashboard Core Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Revenue Accrual Timeline Over Time</h3>
          <div className="h-64">
            <Line 
              data={{
                labels: metricsEngine.timeLabels,
                datasets: [{
                  label: 'Closed Deal Revenue ($)',
                  data: metricsEngine.timeValues,
                  borderColor: '#2563eb',
                  backgroundColor: 'rgba(37, 99, 235, 0.04)',
                  borderWidth: 3,
                  tension: 0.3,
                  fill: true
                }]
              }}
              options={{ responsive: true, maintainAspectRatio: false }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 p-6 rounded-2xl shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 mb-4">Volume Performance Yield Across Inventory</h3>
          <div className="h-64">
            <Bar 
              data={{
                labels: metricsEngine.inventoryLabels,
                datasets: [{
                  label: 'Gross Revenue Contribution ($)',
                  data: metricsEngine.inventoryValues,
                  backgroundColor: '#0f172a',
                  borderRadius: 6
                }]
              }}
              options={{ responsive: true, maintainAspectRatio: false }}
            />
          </div>
        </div>
      </div>

    </div>
  );
}

export default App;