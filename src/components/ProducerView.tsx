/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Animal, GeneticParameters, SelectionIndexConfig, Species, WeightStandardizationSettings } from '../types';
import { AnalysisScopeConfig } from './AnalysisScopeBar';
import { calculateSelectionIndex } from '../utils/math';
import { getDisplayWeight, DEFAULT_WEIGHT_STANDARDIZATION } from '../utils/weightStandardization';

import { Activity, Star, Sliders, ShieldAlert, Award, FileText, Sparkles, TrendingUp, HelpCircle, Flag, ActivitySquare, AlertTriangle, ArrowUp, ArrowDown, Target, Download, SlidersHorizontal, Check, Dna, Scale, Minus, Plus, Eye, EyeOff, Layers, BarChart3, Search } from 'lucide-react';
import { ScatterChart, Scatter, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';
import PedigreeGraph from './PedigreeGraph';
import * as XLSX from 'xlsx';

// Standard normal PDF and inverse CDF for selection intensity i(p)
function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

function normPinv(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  const q = p < 0.5 ? p : 1 - p;
  const t = Math.sqrt(-2 * Math.log(q));
  const c0 = 2.515517, c1 = 0.802853, c2 = 0.010328;
  const d1 = 1.432788, d2 = 0.189269, d3 = 0.001308;
  const x = t - ((c2 * t + c1) * t + c0) / (((d3 * t + d2) * t + d1) * t + 1);
  return p < 0.5 ? -x : x;
}

function calculateSelectionIntensity(pPercent: number): number {
  const p = Math.max(0.001, Math.min(0.999, pPercent / 100));
  const z = normPinv(1 - p);
  const phiZ = normPdf(z);
  return phiZ / p;
}

export const PROGRESS_TRAIT_OPTIONS = [
  { key: 'index', label: 'Índice Geral de Seleção', shortLabel: 'Índice Geral', unit: 'pts', icon: '⭐', color: '#6366f1' },
  { key: 'pesoDesmame', label: 'Peso ao Desmame (PD)', shortLabel: 'PD (Desmame)', unit: 'kg', icon: '⚖️', color: '#10b981' },
  { key: 'pesoSobreano', label: 'Peso ao Sobreano (PS)', shortLabel: 'PS (Sobreano)', unit: 'kg', icon: '📈', color: '#3b82f6' },
  { key: 'ganhoPeso', label: 'Ganho de Peso Pós-Desmame (GPD)', shortLabel: 'GPD', unit: 'g/dia', icon: '⚡', color: '#06b6d4' },
  { key: 'pe', label: 'Perímetro Escrotal (PE)', shortLabel: 'PE (Escrotal)', unit: 'cm', icon: '📐', color: '#f59e0b' },
  { key: 'aol', label: 'Área de Olho de Lombo (AOL)', shortLabel: 'AOL (Carcaça)', unit: 'cm²', icon: '🥩', color: '#8b5cf6' },
  { key: 'egs', label: 'Espessura de Gordura (EGS)', shortLabel: 'EGS (Acabamento)', unit: 'mm', icon: '🥓', color: '#ec4899' },
  { key: 'marmoreio', label: 'Marmoreio Intramuscular (MARM)', shortLabel: 'Marmoreio', unit: '%', icon: '🍖', color: '#f43f5e' },
  { key: 'musculatura', label: 'Musculatura (MUSC)', shortLabel: 'Musculatura', unit: 'pts', icon: '💪', color: '#14b8a6' },
  { key: 'habilidadeMaterna', label: 'Habilidade Materna (HM)', shortLabel: 'Hab. Materna', unit: 'kg', icon: '🥛', color: '#a855f7' },
  { key: 'resistenciaCarrapato', label: 'Resistência a Carrapatos (RC)', shortLabel: 'Resist. Carrapatos', unit: 'escore', icon: '🛡️', color: '#84cc16' }
];

export const TREND_TRAIT_OPTIONS = [
  {
    key: 'pesoDesmame' as const,
    code: 'PD',
    name: 'Peso ao Desmame',
    sub: 'Desmame 205d',
    unit: 'kg',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    activeClass: 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-950/60 ring-2 ring-indigo-400/40 font-bold',
    inactiveClass: 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-indigo-950/40 hover:border-indigo-700/50 hover:text-indigo-200',
    color: 'text-indigo-400'
  },
  {
    key: 'pesoSobreano' as const,
    code: 'PS',
    name: 'Peso ao Sobreano',
    sub: 'Sobreano 550d',
    unit: 'kg',
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    activeClass: 'bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-950/60 ring-2 ring-purple-400/40 font-bold',
    inactiveClass: 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-purple-950/40 hover:border-purple-700/50 hover:text-purple-200',
    color: 'text-purple-400'
  },
  {
    key: 'pe' as const,
    code: 'PE',
    name: 'Perímetro Escrotal',
    sub: 'Fertilidade Precoce',
    unit: 'cm',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    activeClass: 'bg-emerald-600 text-white border-emerald-400 shadow-md shadow-emerald-950/60 ring-2 ring-emerald-400/40 font-bold',
    inactiveClass: 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-emerald-950/40 hover:border-emerald-700/50 hover:text-emerald-200',
    color: 'text-emerald-400'
  },
  {
    key: 'aol' as const,
    code: 'AOL',
    name: 'Área de Olho de Lombo',
    sub: 'Musculosidade Carcaça',
    unit: 'cm²',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    activeClass: 'bg-cyan-600 text-white border-cyan-400 shadow-md shadow-cyan-950/60 ring-2 ring-cyan-400/40 font-bold',
    inactiveClass: 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-cyan-950/40 hover:border-cyan-700/50 hover:text-cyan-200',
    color: 'text-cyan-400'
  },
  {
    key: 'egs' as const,
    code: 'EGS',
    name: 'Espessura de Gordura',
    sub: 'Acabamento & Precocidade',
    unit: 'mm',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    activeClass: 'bg-amber-600 text-white border-amber-400 shadow-md shadow-amber-950/60 ring-2 ring-amber-400/40 font-bold',
    inactiveClass: 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:bg-amber-950/40 hover:border-amber-700/50 hover:text-amber-200',
    color: 'text-amber-400'
  }
];

interface ProducerViewProps {
  animals: Animal[];
  indexConfig: SelectionIndexConfig;
  onUpdateIndexConfig: (config: SelectionIndexConfig) => void;
  evaluationEstimates: { [trait: string]: { [id: string]: { dep: number; acc: number } } };
  selectedSpecies?: Species;
  onSelectedSpeciesChange?: (species: Species) => void;
  scopeConfig?: AnalysisScopeConfig;
  onUpdateScope?: (config: AnalysisScopeConfig) => void;
  allAnimals?: Animal[];
  geneticParams?: GeneticParameters;
  onUpdateGeneticParams?: (params: GeneticParameters) => void;
  weightConfig?: WeightStandardizationSettings;
  onUpdateWeightConfig?: (config: Partial<WeightStandardizationSettings>) => void;
}

interface InfoTooltipProps {
  title: string;
  content: React.ReactNode;
  theory?: string;
  practice?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}

function InfoTooltip({ title, content, theory, practice, position = 'top', className = '' }: InfoTooltipProps) {
  const [active, setActive] = useState(false);

  let posClass = 'bottom-full left-1/2 -translate-x-1/2 mb-2';
  let arrowClass = 'top-full left-1/2 -translate-x-1/2 -mt-1 border-t-slate-900 border-x-transparent border-b-transparent';
  
  if (position === 'bottom') {
    posClass = 'top-full left-1/2 -translate-x-1/2 mt-2';
    arrowClass = 'bottom-full left-1/2 -translate-x-1/2 -mb-1 border-b-slate-900 border-x-transparent border-t-transparent';
  } else if (position === 'left') {
    posClass = 'right-full top-1/2 -translate-y-1/2 mr-2';
    arrowClass = 'left-full top-1/2 -translate-y-1/2 -ml-1 border-l-slate-900 border-y-transparent border-r-transparent';
  } else if (position === 'right') {
    posClass = 'left-full top-1/2 -translate-y-1/2 ml-2';
    arrowClass = 'right-full top-1/2 -translate-y-1/2 -mr-1 border-r-slate-900 border-y-transparent border-l-transparent';
  }

  return (
    <div 
      className={`relative inline-block ${className}`}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
    >
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setActive(!active); }}
        className="text-slate-400 hover:text-indigo-600 transition-colors cursor-help inline-flex items-center justify-center p-0.5 ml-1"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {active && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-slate-900 text-slate-100 rounded-xl p-3 text-xs font-normal leading-relaxed shadow-xl z-[100] border border-slate-800 text-left normal-case tracking-normal">
          <div className="border-b border-slate-800 pb-1.5 mb-2">
            <h5 className="font-bold text-indigo-400 text-[11px] uppercase tracking-wider">{title}</h5>
          </div>
          <div className="text-[10px] text-slate-300 space-y-2">
            <div>{content}</div>
            {theory && (
              <div className="pt-1.5 border-t border-slate-800/65">
                <span className="font-bold text-indigo-300 uppercase tracking-wider text-[8px] block">Teoria Científica</span>
                <p className="text-slate-400 text-[9px] leading-snug">{theory}</p>
              </div>
            )}
            {practice && (
              <div className="pt-1.5 border-t border-slate-800/65">
                <span className="font-bold text-emerald-400 uppercase tracking-wider text-[8px] block">Prática Zootécnica</span>
                <p className="text-emerald-300 text-[9px] leading-snug">{practice}</p>
              </div>
            )}
          </div>
          <div className={`absolute w-0 h-0 border-4 border-solid ${arrowClass}`}></div>
        </div>
      )}
    </div>
  );
}

export default function ProducerView({
  animals,
  indexConfig,
  onUpdateIndexConfig,
  evaluationEstimates,
  selectedSpecies: propSelectedSpecies,
  onSelectedSpeciesChange,
  scopeConfig,
  onUpdateScope,
  allAnimals = [],
  geneticParams,
  onUpdateGeneticParams,
  weightConfig = DEFAULT_WEIGHT_STANDARDIZATION,
  onUpdateWeightConfig
}: ProducerViewProps) {
  const [localSpecies, setLocalSpecies] = useState<Species>('bovino');
  const selectedSpecies = propSelectedSpecies !== undefined ? propSelectedSpecies : localSpecies;
  const setSelectedSpecies = onSelectedSpeciesChange !== undefined ? onSelectedSpeciesChange : setLocalSpecies;
  const [showTooltip, setShowTooltip] = useState<string | null>(null);
  const [selectedPedigreeAnimal, setSelectedPedigreeAnimal] = useState<Animal | null>(null);

  const [filterTop, setFilterTop] = useState<'all' | 'top5' | 'top10' | 'top20'>('all');
  const [filterSex, setFilterSex] = useState<'all' | 'M' | 'F' | 'F_repro'>('all');
  const [filterSire, setFilterSire] = useState<string>('');
  const [trendTrait, setTrendTrait] = useState<'pesoDesmame' | 'pesoSobreano' | 'pe' | 'aol' | 'egs'>('pesoDesmame');
  const currentTrendTrait = useMemo(() => {
    return TREND_TRAIT_OPTIONS.find(t => t.key === trendTrait) || TREND_TRAIT_OPTIONS[0];
  }, [trendTrait]);

  // Advanced Strategic Discard and Combined Culling Filters (Zootecnia de Precisão)
  const [advFilterMode, setAdvFilterMode] = useState<'or' | 'and'>('or'); // 'or' = Qualquer Gatilho (Rigoroso), 'and' = Todos os Gatilhos (Conservador)
  const [advFilterBottomEnabled, setAdvFilterBottomEnabled] = useState<boolean>(true);
  const [advFilterBottomPct, setAdvFilterBottomPct] = useState<number>(20); // 5% to 50%
  const [advFilterInbreedingEnabled, setAdvFilterInbreedingEnabled] = useState<boolean>(false);
  const [advFilterInbreeding, setAdvFilterInbreeding] = useState<number>(6.25); // e.g. 6.25%
  const [advFilterSex, setAdvFilterSex] = useState<'all' | 'M' | 'F'>('all');
  const [advFilterTraits, setAdvFilterTraits] = useState<Record<string, { enabled: boolean; operator: 'less_than' | 'greater_than'; val: number }>>({
    pesoDesmame: { enabled: false, operator: 'less_than', val: 0.0 },
    pesoSobreano: { enabled: false, operator: 'less_than', val: 0.0 },
    pe: { enabled: false, operator: 'less_than', val: 0.0 },
    aol: { enabled: false, operator: 'less_than', val: 0.0 },
    egs: { enabled: false, operator: 'less_than', val: 0.0 }
  });
  const [advFilterOnlyCullList, setAdvFilterOnlyCullList] = useState<boolean>(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);
  const [card2SubTab, setCard2SubTab] = useState<'triggers' | 'diagnostic' | 'safety'>('triggers');
  const [showApartacaoDetails, setShowApartacaoDetails] = useState<boolean>(false);

  // Precision Breeding Controls (Academics, Producers, Technicians)
  const [accuracyThreshold, setAccuracyThreshold] = useState<number>(0); // 0% to 100%
  const [showPhenotypeAjustado, setShowPhenotypeAjustado] = useState<boolean>(false);
  const [kgValue, setKgValue] = useState<number>(12.0); // R$ per kg of live weight
  const [cullingWeight, setCullingWeight] = useState<number>(180); // average weight of calf for culling
  const [cowCullingValue, setCowCullingValue] = useState<number>(3200); // average price per culled adult cow
  const [inbreedingAlertLimit, setInbreedingAlertLimit] = useState<number>(6.25); // e.g. 6.25%


  // Genetic Gain (ΔG) parameters
  const [progressTargetTrait, setProgressTargetTrait] = useState<string>('index'); // 'index' or trait key (e.g. 'pesoDesmame', 'pesoSobreano', etc.)
  const [customL, setCustomL] = useState<number>(5.0); // Generation interval in years
  const [lOption, setLOption] = useState<'custom' | 'calculated'>('custom'); // Option 1 (custom) vs Option 2 (calculated)
  const [card4Tab, setCard4Tab] = useState<'chart' | 'formula' | 'traits' | 'models'>('chart');

  // Selection Intensity (i) parameters for ΔG
  const [selectionProportion, setSelectionProportion] = useState<number>(20); // Default Top 20%

  const currentI = useMemo(() => {
    return calculateSelectionIntensity(selectionProportion);
  }, [selectionProportion]);

  // Interactive Curve Selection Ruler (Régua de Seleção)
  const [curveSelectionPercent, setCurveSelectionPercent] = useState<number>(30); // Default Top 30% area
  const [curveSelectionDir, setCurveSelectionDir] = useState<'top' | 'bottom'>('top'); // Default positive selection


  // Dynamic user traits selection for the selection index
  const [enabledTraits, setEnabledTraits] = useState<Record<string, boolean>>({
    pesoDesmame: true,
    pesoSobreano: true,
    pe: true,
    aol: true,
    egs: true
  });

  // Selector for enabling/disabling the display of specific DEP and Accuracies
  const [visibleTraits, setVisibleTraits] = useState<Record<string, boolean>>({
    pesoDesmame: true,
    pesoSobreano: true,
    pe: true,
    aol: true,
    egs: true
  });

  // Streamlined Decision Panel Tabs: 'deps' (default) | 'progress' | 'economic' | 'filters' | 'all'
  const [decisionTab, setDecisionTab] = useState<'deps' | 'progress' | 'economic' | 'filters' | 'all'>('deps');

  // Streamlined Charts Navigator Tabs: 'all' | 'trend' | 'scatter' | 'histogram' | 'accuracy'
  const [activeChartCategory, setActiveChartCategory] = useState<'all' | 'trend' | 'scatter' | 'histogram' | 'accuracy'>('all');

  // Fluid Pagination / View Limit for Animal Ranking
  const [visibleAnimalsCount, setVisibleAnimalsCount] = useState<number>(25);
  const [animalSearchQuery, setAnimalSearchQuery] = useState<string>('');

  // Calculate customized weights where deselected traits are zeroed out (excluded)
  const activeIndexConfig = useMemo(() => {
    return {
      ...indexConfig,
      weight_pesoDesmame: enabledTraits.pesoDesmame ? indexConfig.weight_pesoDesmame : 0,
      weight_pesoSobreano: enabledTraits.pesoSobreano ? indexConfig.weight_pesoSobreano : 0,
      weight_pe: enabledTraits.pe ? indexConfig.weight_pe : 0,
      weight_aol: enabledTraits.aol ? indexConfig.weight_aol : 0,
      weight_egs: enabledTraits.egs ? indexConfig.weight_egs : 0,
    };
  }, [indexConfig, enabledTraits]);

  // Dynamic weights modifications
  const handleWeightChange = (trait: keyof SelectionIndexConfig, val: number) => {
    if (trait === 'name') return;
    onUpdateIndexConfig({
      ...indexConfig,
      [trait]: Number(val.toFixed(1))
    });
  };

  // Dynamic Heritability (h²) modifications
  const handleH2Change = (traitKey: 'pesoDesmame' | 'pesoSobreano' | 'pe' | 'aol' | 'egs', val: number) => {
    if (!geneticParams || !onUpdateGeneticParams) return;
    const clampedVal = Math.max(0.01, Math.min(0.95, Number(val)));
    const currentVarG = (geneticParams as any)[`var_g_${traitKey}`] || 15.0;
    const var_e = (currentVarG * (1 - clampedVal)) / clampedVal;
    onUpdateGeneticParams({
      ...geneticParams,
      [`h2_${traitKey}`]: Number(clampedVal.toFixed(2)),
      [`var_e_${traitKey}`]: Number(var_e.toFixed(2))
    });
  };

  // Filter animals of species
  const activeAnimals = useMemo(() => {
    return animals.filter(a => a.species === selectedSpecies);
  }, [animals, selectedSpecies]);

  const siresList = useMemo(() => {
    const list = new Set<string>();
    activeAnimals.forEach(a => {
      if (a.sireId && a.sireId !== '0') list.add(a.sireId);
    });
    return Array.from(list).sort();
  }, [activeAnimals]);

  // Summary statistics for each DEP across active animals for Genetic Analysis & DEP card
  const depSummaryStats = useMemo(() => {
    const traits = [
      { 
        key: 'pesoDesmame', 
        code: 'PD', 
        name: 'Peso ao Desmame', 
        sub: 'Desmame 205d',
        unit: 'kg', 
        color: 'indigo', 
        borderClass: 'border-indigo-800/60', 
        bgClass: 'bg-indigo-950/30', 
        badgeClass: 'bg-indigo-950/80 border-indigo-700/60 text-indigo-300',
        activeRing: 'ring-1 ring-indigo-500/50 border-indigo-500/60',
        text: 'text-indigo-400'
      },
      { 
        key: 'pesoSobreano', 
        code: 'PS', 
        name: 'Peso ao Sobreano', 
        sub: 'Sobreano 550d',
        unit: 'kg', 
        color: 'purple', 
        borderClass: 'border-purple-800/60', 
        bgClass: 'bg-purple-950/30', 
        badgeClass: 'bg-purple-950/80 border-purple-700/60 text-purple-300',
        activeRing: 'ring-1 ring-purple-500/50 border-purple-500/60',
        text: 'text-purple-400'
      },
      { 
        key: 'pe', 
        code: 'PE', 
        name: 'Perímetro Escrotal', 
        sub: 'Fertilidade',
        unit: 'cm', 
        color: 'emerald', 
        borderClass: 'border-emerald-800/60', 
        bgClass: 'bg-emerald-950/30', 
        badgeClass: 'bg-emerald-950/80 border-emerald-700/60 text-emerald-300',
        activeRing: 'ring-1 ring-emerald-500/50 border-emerald-500/60',
        text: 'text-emerald-400'
      },
      { 
        key: 'aol', 
        code: 'AOL', 
        name: 'Área Olho de Lombo', 
        sub: 'Musculosidade',
        unit: 'cm²', 
        color: 'cyan', 
        borderClass: 'border-cyan-800/60', 
        bgClass: 'bg-cyan-950/30', 
        badgeClass: 'bg-cyan-950/80 border-cyan-700/60 text-cyan-300',
        activeRing: 'ring-1 ring-cyan-500/50 border-cyan-500/60',
        text: 'text-cyan-400'
      },
      { 
        key: 'egs', 
        code: 'EGS', 
        name: 'Espessura Gordura', 
        sub: 'Acabamento',
        unit: 'mm', 
        color: 'amber', 
        borderClass: 'border-amber-800/60', 
        bgClass: 'bg-amber-950/30', 
        badgeClass: 'bg-amber-950/80 border-amber-700/60 text-amber-300',
        activeRing: 'ring-1 ring-amber-500/50 border-amber-500/60',
        text: 'text-amber-400'
      },
    ];

    return traits.map(t => {
      const vals = activeAnimals.map(a => evaluationEstimates[t.key]?.[a.id]?.dep).filter(v => v !== undefined && !isNaN(v)) as number[];
      const accs = activeAnimals.map(a => evaluationEstimates[t.key]?.[a.id]?.acc).filter(v => v !== undefined && !isNaN(v)) as number[];
      
      const count = vals.length;
      const avgDep = count > 0 ? vals.reduce((a, b) => a + b, 0) / count : 0;
      const minDep = count > 0 ? Math.min(...vals) : 0;
      const maxDep = count > 0 ? Math.max(...vals) : 0;
      const avgAcc = accs.length > 0 ? accs.reduce((a, b) => a + b, 0) / accs.length : 0;
      const positiveCount = vals.filter(v => v > 0).length;
      const positivePct = count > 0 ? Math.round((positiveCount / count) * 100) : 0;

      return {
        ...t,
        avgDep,
        minDep,
        maxDep,
        avgAcc,
        positivePct,
        count
      };
    });
  }, [activeAnimals, evaluationEstimates]);

  // Compute calculated indices for active animals with base config (all 1.0x) for real-time visualization
  const baseRankMap = useMemo(() => {
    const baseConfig: SelectionIndexConfig = {
      name: 'Base',
      weight_pesoDesmame: 1.0,
      weight_pesoSobreano: 1.0,
      weight_pe: 1.0,
      weight_aol: 1.0,
      weight_egs: 1.0
    };
    const scored = activeAnimals.map(anim => {
      return { id: anim.id, score: calculateSelectionIndex(anim, baseConfig, evaluationEstimates) };
    }).sort((a, b) => b.score - a.score);

    const map: Record<string, number> = {};
    scored.forEach((anim, idx) => {
      map[anim.id] = idx;
    });
    return map;
  }, [activeAnimals, evaluationEstimates]);

  // Compute calculated indices for active animals
  const rankedAnimals = useMemo(() => {
    return activeAnimals.map(anim => {
      const idxScore = calculateSelectionIndex(anim, activeIndexConfig, evaluationEstimates);
      return {
        ...anim,
        idxScore
      };
    }).sort((a, b) => b.idxScore - a.idxScore);
  }, [activeAnimals, activeIndexConfig, evaluationEstimates]);

  // Selected animals inside the interactive selection curve area
  const curveSelectionStats = useMemo(() => {
    if (rankedAnimals.length === 0) {
      return { 
        selectedIds: new Set<string>(), 
        selectedCount: 0, 
        cutoffScore: 0, 
        selectedAvg: 0, 
        generalAvg: 0, 
        diffSelection: 0 
      };
    }
    
    const count = Math.max(1, Math.round(rankedAnimals.length * (curveSelectionPercent / 100)));
    
    let selectedList: typeof rankedAnimals = [];
    if (curveSelectionDir === 'top') {
      selectedList = rankedAnimals.slice(0, count);
    } else {
      selectedList = rankedAnimals.slice(rankedAnimals.length - count);
    }
    
    const selectedIds = new Set(selectedList.map(a => a.id));
    
    const cutoffScore = selectedList.length > 0 
      ? (curveSelectionDir === 'top' ? selectedList[selectedList.length - 1].idxScore : selectedList[0].idxScore)
      : 0;
      
    const generalAvg = rankedAnimals.reduce((acc, a) => acc + a.idxScore, 0) / rankedAnimals.length;
    const selectedAvg = selectedList.reduce((acc, a) => acc + a.idxScore, 0) / selectedList.length;
    const diffSelection = selectedAvg - generalAvg;
    
    return {
      selectedIds,
      selectedCount: count,
      cutoffScore: Number(cutoffScore.toFixed(2)),
      selectedAvg: Number(selectedAvg.toFixed(2)),
      generalAvg: Number(generalAvg.toFixed(2)),
      diffSelection: Number(diffSelection.toFixed(2))
    };
  }, [rankedAnimals, curveSelectionPercent, curveSelectionDir]);

  // Zootecnia de Precisão: Avaliação Multicritério de Descarte Estratégico
  const strategicCullEvaluation = useMemo(() => {
    if (rankedAnimals.length === 0) {
      return {
        culledAnimals: [] as { animal: Animal; reasons: string[]; rankIdx: number; percentile: number }[],
        culledSet: new Set<string>(),
        reasonsMap: new Map<string, string[]>(),
        stats: {
          totalCount: 0,
          totalHerd: 0,
          pct: 0,
          countMales: 0,
          countFemales: 0,
          avgIndexCull: 0,
          avgIndexRetained: 0,
          maleRevenue: 0,
          femaleRevenue: 0,
          totalRevenue: 0,
          semenDoses: 0,
          iatfProtocols: 0,
          reasonsBreakdown: { bottomIndex: 0, inbreeding: 0, traitPD: 0, traitPS: 0, traitPE: 0, traitAOL: 0, traitEGS: 0 }
        }
      };
    }

    const totalCount = rankedAnimals.length;
    const discardThresholdPct = (100 - advFilterBottomPct) / 100;
    const reasonsMap = new Map<string, string[]>();
    const culledAnimals: { animal: Animal & { idxScore?: number }; reasons: string[]; rankIdx: number; percentile: number }[] = [];

    let activeCriteriaCount = 0;
    if (advFilterBottomEnabled) activeCriteriaCount++;
    if (advFilterInbreedingEnabled) activeCriteriaCount++;
    (Object.values(advFilterTraits) as { enabled: boolean; operator: string; val: number }[]).forEach(t => {
      if (t.enabled) activeCriteriaCount++;
    });

    const reasonsBreakdown = {
      bottomIndex: 0,
      inbreeding: 0,
      traitPD: 0,
      traitPS: 0,
      traitPE: 0,
      traitAOL: 0,
      traitEGS: 0
    };

    rankedAnimals.forEach((anim, idx) => {
      if (advFilterSex !== 'all' && anim.sex !== advFilterSex) {
        return;
      }

      const percentile = (idx + 1) / totalCount;
      const reasons: string[] = [];

      // 1. Bottom % do Índice
      if (advFilterBottomEnabled && percentile >= discardThresholdPct) {
        reasons.push(`Índice no Bottom ${advFilterBottomPct}% (Score: ${(anim.idxScore || 0).toFixed(1)})`);
        reasonsBreakdown.bottomIndex++;
      }

      // 2. Limiar de Consanguinidade F
      const fPct = Number(((anim.f_inbreeding || 0) * 100).toFixed(2));
      if (advFilterInbreedingEnabled && fPct >= advFilterInbreeding) {
        reasons.push(`Endogamia Crítica F ≥ ${advFilterInbreeding}% (F real: ${fPct}%)`);
        reasonsBreakdown.inbreeding++;
      }

      // 3. Trava de DEPs Críticas
      const traitCodes: Record<string, { code: string; unit: string; keyBreakdown: keyof typeof reasonsBreakdown }> = {
        pesoDesmame: { code: 'PD', unit: 'kg', keyBreakdown: 'traitPD' },
        pesoSobreano: { code: 'PS', unit: 'kg', keyBreakdown: 'traitPS' },
        pe: { code: 'PE', unit: 'cm', keyBreakdown: 'traitPE' },
        aol: { code: 'AOL', unit: 'cm²', keyBreakdown: 'traitAOL' },
        egs: { code: 'EGS', unit: 'mm', keyBreakdown: 'traitEGS' },
      };

      (Object.entries(advFilterTraits) as [string, { enabled: boolean; operator: 'less_than' | 'greater_than'; val: number }][]).forEach(([traitKey, rule]) => {
        if (!rule.enabled) return;
        const dep = evaluationEstimates[traitKey]?.[anim.id]?.dep || 0;
        const info = traitCodes[traitKey] || { code: traitKey, unit: '', keyBreakdown: 'traitPD' };
        
        if (rule.operator === 'less_than' && dep < rule.val) {
          reasons.push(`DEP ${info.code} < ${rule.val} ${info.unit} (${dep > 0 ? '+' : ''}${dep.toFixed(2)})`);
          reasonsBreakdown[info.keyBreakdown]++;
        } else if (rule.operator === 'greater_than' && dep > rule.val) {
          reasons.push(`DEP ${info.code} > ${rule.val} ${info.unit} (${dep > 0 ? '+' : ''}${dep.toFixed(2)})`);
          reasonsBreakdown[info.keyBreakdown]++;
        }
      });

      let isCulled = false;
      if (activeCriteriaCount === 0) {
        isCulled = percentile >= discardThresholdPct;
      } else if (advFilterMode === 'or') {
        isCulled = reasons.length > 0;
      } else {
        isCulled = reasons.length >= activeCriteriaCount;
      }

      if (isCulled) {
        const effectiveReasons = reasons.length > 0 ? reasons : [`Percentil Inferior (Score: ${(anim.idxScore || 0).toFixed(1)})`];
        reasonsMap.set(anim.id, effectiveReasons);
        culledAnimals.push({
          animal: anim,
          reasons: effectiveReasons,
          rankIdx: idx,
          percentile
        });
      }
    });

    const culledSet = new Set(culledAnimals.map(c => c.animal.id));
    const countMales = culledAnimals.filter(c => c.animal.sex === 'M').length;
    const countFemales = culledAnimals.filter(c => c.animal.sex === 'F').length;

    const maleRevenue = countMales * cullingWeight * kgValue;
    const femaleRevenue = countFemales * cowCullingValue;
    const totalRevenue = maleRevenue + femaleRevenue;

    const semenDoses = Math.floor(totalRevenue / 50);
    const iatfProtocols = Math.floor(totalRevenue / 90);

    const culledScores = culledAnimals.map(c => c.animal.idxScore || 0);
    const avgIndexCull = culledScores.length > 0 ? culledScores.reduce((a, b) => a + b, 0) / culledScores.length : 0;
    
    const retainedAnimals = rankedAnimals.filter(a => !culledSet.has(a.id));
    const retainedScores = retainedAnimals.map(a => a.idxScore || 0);
    const avgIndexRetained = retainedScores.length > 0 ? retainedScores.reduce((a, b) => a + b, 0) / retainedScores.length : 0;

    return {
      culledAnimals,
      culledSet,
      reasonsMap,
      stats: {
        totalCount: culledAnimals.length,
        totalHerd: totalCount,
        pct: Number(((culledAnimals.length / totalCount) * 100).toFixed(1)),
        countMales,
        countFemales,
        avgIndexCull: Number(avgIndexCull.toFixed(1)),
        avgIndexRetained: Number(avgIndexRetained.toFixed(1)),
        maleRevenue,
        femaleRevenue,
        totalRevenue,
        semenDoses,
        iatfProtocols,
        reasonsBreakdown
      }
    };
  }, [rankedAnimals, advFilterBottomEnabled, advFilterBottomPct, advFilterInbreedingEnabled, advFilterInbreeding, advFilterSex, advFilterTraits, advFilterMode, evaluationEstimates, cullingWeight, kgValue, cowCullingValue]);

  const filteredRankedAnimals = useMemo(() => {
    let list = rankedAnimals;
    
    // Sire filter
    if (filterSire) {
      list = list.filter(a => a.sireId === filterSire);
    }
    
    // Sex filter
    if (filterSex === 'M') {
      list = list.filter(a => a.sex === 'M');
    } else if (filterSex === 'F') {
      list = list.filter(a => a.sex === 'F');
    } else if (filterSex === 'F_repro') {
      const currentYear = new Date().getFullYear();
      list = list.filter(a => a.sex === 'F' && (currentYear - a.birthYear) >= 2);
    }
    
    // Top % filter (rank bounds)
    if (filterTop !== 'all' && rankedAnimals.length > 0) {
      const pct = filterTop === 'top5' ? 0.05 : filterTop === 'top10' ? 0.1 : 0.2;
      const count = Math.max(1, Math.ceil(rankedAnimals.length * pct));
      // Ranked list is already sorted by index
      const topSet = new Set(rankedAnimals.slice(0, count).map(a => a.id));
      list = list.filter(a => topSet.has(a.id));
    }

    // Only Culling List Isolation Filter
    if (advFilterOnlyCullList) {
      list = list.filter(a => strategicCullEvaluation.culledSet.has(a.id));
    }

    // Accuracy Threshold Filter (Zootecnista de Campo)
    if (accuracyThreshold > 0) {
      list = list.filter(a => {
        const enabledTraitKeys = Object.keys(enabledTraits).filter(k => enabledTraits[k]);
        if (enabledTraitKeys.length === 0) return true;
        let sumAcc = 0;
        enabledTraitKeys.forEach(t => {
          sumAcc += evaluationEstimates[t]?.[a.id]?.acc || 0;
        });
        const avgAcc = sumAcc / enabledTraitKeys.length;
        return (avgAcc * 100) >= accuracyThreshold;
      });
    }

    // Live Instant Search by Animal ID or Name
    if (animalSearchQuery.trim()) {
      const q = animalSearchQuery.toLowerCase().trim();
      list = list.filter(a => a.id.toLowerCase().includes(q) || a.name.toLowerCase().includes(q));
    }
    
    return list;
  }, [rankedAnimals, filterTop, filterSex, filterSire, advFilterOnlyCullList, strategicCullEvaluation, evaluationEstimates, accuracyThreshold, enabledTraits, animalSearchQuery]);

  // Calculate average generation interval L from parent-offspring links in the active database
  const calculatedL = useMemo(() => {
    let totalYears = 0;
    let sampleCount = 0;
    
    // Map animals by ID for fast lookup
    const animalMap = new Map<string, Animal>();
    rankedAnimals.forEach(a => {
      animalMap.set(a.id, a);
    });
    
    rankedAnimals.forEach(offspring => {
      if (!offspring.birthDate) return;
      const offspringDate = new Date(offspring.birthDate);
      if (isNaN(offspringDate.getTime())) return;
      
      const checkParent = (parentId: string | null) => {
        if (!parentId) return;
        const parent = animalMap.get(parentId);
        if (parent && parent.birthDate) {
          const parentDate = new Date(parent.birthDate);
          if (!isNaN(parentDate.getTime())) {
            const ageInYears = (offspringDate.getTime() - parentDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
            if (ageInYears > 0.5 && ageInYears < 25) { // Reasonable biological limits
              totalYears += ageInYears;
              sampleCount++;
            }
          }
        }
      };
      
      checkParent(offspring.sireId);
      checkParent(offspring.damId);
    });
    
    if (sampleCount > 0) {
      return Number((totalYears / sampleCount).toFixed(2));
    }
    return 5.2; // Robust biological default fallback if no parent-offspring links exist
  }, [rankedAnimals]);

  const currentL = lOption === 'custom' ? customL : calculatedL;

  // Dynamic Calculation of Genetic Gain (ΔG)
  const geneticGainData = useMemo(() => {
    if (rankedAnimals.length === 0) {
      return {
        sigmaG: 0,
        avgAcc: 0,
        deltaGSelection: 0,
        deltaGCulling: 0,
        targetKey: progressTargetTrait,
        unit: 'pts',
        label: 'Índice Geral de Seleção'
      };
    }
    
    // Read custom culling percent and map culling intensity (i) dynamically
    const cullingPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
    const intensityMap: Record<number, number> = {
      5: 0.10,
      10: 0.19,
      15: 0.27,
      20: 0.35,
      25: 0.42,
      30: 0.50,
      35: 0.57,
      40: 0.64
    };
    const cullingIntensity = intensityMap[cullingPercent] || 0.35;

    if (progressTargetTrait === 'index') {
      // 1. Calculate standard deviation of selection index scores (σ_g)
      const scores = rankedAnimals.map(a => a.idxScore);
      const avgScore = scores.reduce((sum, s) => sum + s, 0) / scores.length;
      const variance = scores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / scores.length;
      const sigmaG = Math.sqrt(variance) || 12.5;
      
      // 2. Calculate average accuracy (r_gg) of currently enabled traits
      const enabledTraitKeys = Object.keys(enabledTraits).filter(k => enabledTraits[k]);
      let totalAcc = 0;
      let accCount = 0;
      rankedAnimals.forEach(a => {
        enabledTraitKeys.forEach(t => {
          const acc = evaluationEstimates[t]?.[a.id]?.acc || 0.0;
          totalAcc += acc;
          accCount++;
        });
      });
      const avgAcc = accCount > 0 ? (totalAcc / accCount) : 0.75;
      
      // 3. Formula: ΔG = (i * σg * r_gg) / L
      const deltaGSelection = (currentI * sigmaG * avgAcc) / currentL;
      const deltaGCulling = (cullingIntensity * sigmaG * avgAcc) / currentL;
      
      return {
        sigmaG: Number(sigmaG.toFixed(2)),
        avgAcc: Number(avgAcc.toFixed(3)),
        deltaGSelection: Number(deltaGSelection.toFixed(3)),
        deltaGCulling: Number(deltaGCulling.toFixed(3)),
        targetKey: 'index',
        unit: 'pts',
        label: 'Índice Geral de Seleção'
      };
    } else {
      // Individual trait calculation
      const traitKey = progressTargetTrait;
      const deps = rankedAnimals.map(a => evaluationEstimates[traitKey]?.[a.id]?.dep || 0);
      const avgDep = deps.length > 0 ? deps.reduce((sum, val) => sum + val, 0) / deps.length : 0;
      const variance = deps.length > 0 ? deps.reduce((sum, val) => sum + Math.pow(val - avgDep, 2), 0) / deps.length : 0;
      
      const defaultSigmas: Record<string, number> = {
        pesoDesmame: 5.5,
        pesoSobreano: 8.5,
        ganhoPeso: 45.0,
        pe: 0.85,
        aol: 2.2,
        egs: 0.55,
        marmoreio: 0.35,
        musculatura: 0.8,
        habilidadeMaterna: 2.5,
        resistenciaCarrapato: 0.4
      };

      const sigmaTrait = Math.sqrt(variance) || defaultSigmas[traitKey] || 1.0;

      const accs = rankedAnimals.map(a => evaluationEstimates[traitKey]?.[a.id]?.acc || 0);
      const avgAccTrait = accs.length > 0 ? accs.reduce((sum, val) => sum + val, 0) / accs.length : 0.75;

      const deltaGSelection = (currentI * sigmaTrait * avgAccTrait) / currentL;
      const deltaGCulling = (cullingIntensity * sigmaTrait * avgAccTrait) / currentL;

      const opt = PROGRESS_TRAIT_OPTIONS.find(o => o.key === traitKey);

      return {
        sigmaG: Number(sigmaTrait.toFixed(2)),
        avgAcc: Number(avgAccTrait.toFixed(3)),
        deltaGSelection: Number(deltaGSelection.toFixed(3)),
        deltaGCulling: Number(deltaGCulling.toFixed(3)),
        targetKey: traitKey,
        unit: opt?.unit || '',
        label: opt?.label || traitKey
      };
    }
  }, [rankedAnimals, enabledTraits, evaluationEstimates, currentL, currentI, progressTargetTrait]);

  // Expected progress per individual trait dynamically estimated
  const traitProgressData = useMemo(() => {
    const enabledTraitKeys = Object.keys(enabledTraits).filter(k => enabledTraits[k]);
    if (rankedAnimals.length === 0 || enabledTraitKeys.length === 0) return [];

    const cullingPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
    const intensityMap: Record<number, number> = {
      5: 0.10,
      10: 0.19,
      15: 0.27,
      20: 0.35,
      25: 0.42,
      30: 0.50,
      35: 0.57,
      40: 0.64
    };
    const cullingIntensity = intensityMap[cullingPercent] || 0.35;

    return enabledTraitKeys.map(traitKey => {
      // Get DEPs for this trait
      const deps = rankedAnimals.map(a => evaluationEstimates[traitKey]?.[a.id]?.dep || 0);
      const avgDep = deps.length > 0 ? deps.reduce((sum, val) => sum + val, 0) / deps.length : 0;
      const variance = deps.length > 0 ? deps.reduce((sum, val) => sum + Math.pow(val - avgDep, 2), 0) / deps.length : 0;
      const sigmaTrait = Math.sqrt(variance) || 1.0;

      // Get accuracies
      const accs = rankedAnimals.map(a => evaluationEstimates[traitKey]?.[a.id]?.acc || 0);
      const avgAccTrait = accs.length > 0 ? accs.reduce((sum, val) => sum + val, 0) / accs.length : 0.75;

      // Response to selection: R = (i * sigma_g * r) / L
      const progressSelection = (currentI * sigmaTrait * avgAccTrait) / currentL;
      const progressCulling = (cullingIntensity * sigmaTrait * avgAccTrait) / currentL;

      const labels: Record<string, string> = {
        pesoDesmame: 'Peso ao Desmame (PD)',
        pesoSobreano: 'Peso ao Sobreano (PS)',
        ganhoPeso: 'Ganho de Peso Pós-Desmame (GPD)',
        pe: 'Perímetro Escrotal (PE)',
        aol: 'Área de Olho de Lombo (AOL)',
        egs: 'Espessura de Gordura (EGS)',
        marmoreio: 'Marmoreio (MARM)',
        musculatura: 'Musculatura (MUSC)',
        habilidadeMaterna: 'Habilidade Materna (HM)',
        resistenciaCarrapato: 'Resistência Carrapatos (RC)'
      };

      const unit: Record<string, string> = {
        pesoDesmame: 'kg',
        pesoSobreano: 'kg',
        ganhoPeso: 'g/dia',
        pe: 'cm',
        aol: 'cm²',
        egs: 'mm',
        marmoreio: '%',
        musculatura: 'pts',
        habilidadeMaterna: 'kg',
        resistenciaCarrapato: 'escore'
      };

      return {
        key: traitKey,
        label: labels[traitKey] || traitKey,
        unit: unit[traitKey] || '',
        sigma: Number(sigmaTrait.toFixed(2)),
        acc: Number(avgAccTrait.toFixed(3)),
        progressSelection: Number(progressSelection.toFixed(3)),
        progressCulling: Number(progressCulling.toFixed(3))
      };
    });
  }, [rankedAnimals, enabledTraits, evaluationEstimates, currentL]);

  // Data for Genetic Progress Evolution Chart (ΔG Chart)
  const geneticEvolutionChartData = useMemo(() => {
    if (rankedAnimals.length === 0) return [];

    // Group animals by birth year
    const yearMap = new Map<number, { sumVal: number; count: number }>();
    rankedAnimals.forEach(a => {
      let yr = a.birthYear;
      if (!yr && a.birthDate) {
        const d = new Date(a.birthDate);
        if (!isNaN(d.getTime())) yr = d.getFullYear();
      }
      if (yr && yr >= 2010 && yr <= 2030) {
        const curr = yearMap.get(yr) || { sumVal: 0, count: 0 };
        const val = progressTargetTrait === 'index' 
          ? a.idxScore 
          : (evaluationEstimates[progressTargetTrait]?.[a.id]?.dep || 0);
        curr.sumVal += val;
        curr.count += 1;
        yearMap.set(yr, curr);
      }
    });

    const sortedYears = Array.from(yearMap.keys()).sort((a, b) => a - b);
    const overallValues = rankedAnimals.map(a => 
      progressTargetTrait === 'index' 
        ? a.idxScore 
        : (evaluationEstimates[progressTargetTrait]?.[a.id]?.dep || 0)
    );
    const avgOverall = overallValues.reduce((sum, v) => sum + v, 0) / (overallValues.length || 1);

    const deltaSel = geneticGainData.deltaGSelection;
    const deltaCull = geneticGainData.deltaGCulling;

    interface ChartPoint {
      period: string;
      historico?: number;
      projElite?: number;
      projDescarte?: number;
      acumuladoElite?: number;
      acumuladoDescarte?: number;
      isProjection: boolean;
    }

    const points: ChartPoint[] = [];

    if (sortedYears.length >= 2) {
      // Historical safra points
      sortedYears.forEach(yr => {
        const item = yearMap.get(yr)!;
        const avg = Number((item.sumVal / item.count).toFixed(2));
        points.push({
          period: `Safra ${yr}`,
          historico: avg,
          isProjection: false,
        });
      });

      const lastYr = sortedYears[sortedYears.length - 1];
      const lastAvg = points[points.length - 1].historico!;

      // Anchor last historical point to projections
      points[points.length - 1].projElite = lastAvg;
      points[points.length - 1].projDescarte = lastAvg;
      points[points.length - 1].acumuladoElite = 0;
      points[points.length - 1].acumuladoDescarte = 0;

      // Project 5 future years
      for (let i = 1; i <= 5; i++) {
        const yr = lastYr + i;
        points.push({
          period: `Safra ${yr} (Proj)`,
          projElite: Number((lastAvg + i * deltaSel).toFixed(2)),
          projDescarte: Number((lastAvg + i * deltaCull).toFixed(2)),
          acumuladoElite: Number((i * deltaSel).toFixed(2)),
          acumuladoDescarte: Number((i * deltaCull).toFixed(2)),
          isProjection: true,
        });
      }
    } else {
      // Direct projection over 6 periods (Ano 0 to Ano +5) based on current flock base
      const baseVal = Number(avgOverall.toFixed(2));
      for (let t = 0; t <= 5; t++) {
        points.push({
          period: t === 0 ? 'Ano 0 (Atual)' : `Ano +${t}`,
          projElite: Number((baseVal + t * deltaSel).toFixed(2)),
          projDescarte: Number((baseVal + t * deltaCull).toFixed(2)),
          acumuladoElite: Number((t * deltaSel).toFixed(2)),
          acumuladoDescarte: Number((t * deltaCull).toFixed(2)),
          isProjection: t > 0,
        });
      }
    }

    return points;
  }, [rankedAnimals, geneticGainData, progressTargetTrait, evaluationEstimates]);

  // Tamanho Efetivo da População (Ne) - Acadêmicos & Pesquisadores
  const effectivePopulationSize = useMemo(() => {
    const sires = new Set<string>();
    const dams = new Set<string>();
    activeAnimals.forEach(a => {
      if (a.sireId && a.sireId !== '0') sires.add(a.sireId);
      if (a.damId && a.damId !== '0') dams.add(a.damId);
    });
    
    const Nm = sires.size || 1; // Safeguard
    const Nf = dams.size || 1; // Safeguard
    
    // Classic Wright's formula for effective population size
    const Ne = Math.round((4 * Nm * Nf) / (Nm + Nf));
    
    // FAO warning statuses: Ne < 50 is critical, Ne < 100 is warning, Ne >= 100 is healthy
    let status = 'Excelente';
    let color = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (Ne < 50) {
      status = 'Crítico (Alta Deriva Gênica)';
      color = 'text-rose-700 bg-rose-50 border-rose-200';
    } else if (Ne < 100) {
      status = 'Alerta de Afunilamento';
      color = 'text-amber-700 bg-amber-50 border-amber-200';
    }
    
    return { Ne, Nm, Nf, status, color };
  }, [activeAnimals]);

  // Helper to export arrays of arrays to a real .xlsx file
  const exportToXLSX = (headers: string[], rows: any[][], fileName: string, sheetName: string = "Dados") => {
    const wsData = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Exporter for full ranking (Academics / Researchers)
  const exportFullRankingCSV = () => {
    if (filteredRankedAnimals.length === 0) {
      alert("Nenhum animal listado para exportação.");
      return;
    }
    
    const cullingPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
    const discardThresholdPct = (100 - cullingPercent) / 100;
    
    const headers = [
      "Posicao_Ranking",
      "Brinco_ID",
      "Nome",
      "Sexo",
      "Ano_Nascimento",
      "Pai_ID",
      "Mae_ID",
      "Grau_Sangue",
      "Heterozigose_Pct",
      "Consanguinidade_F_Pct",
      "Indice_Produtivo",
      "Classificacao",
      "Desmame_DEP_kg",
      "Desmame_Acc_Pct",
      "Sobreano_DEP_kg",
      "Sobreano_Acc_Pct",
      "PE_DEP_cm",
      "PE_Acc_Pct",
      "AOL_DEP_cm2",
      "AOL_Acc_Pct",
      "EGS_DEP_mm",
      "EGS_Acc_Pct"
    ];
    
    const rows = filteredRankedAnimals.map((anim) => {
      const rankIdx = rankedAnimals.findIndex(a => a.id === anim.id);
      const percentile = (rankIdx + 1) / Math.max(1, rankedAnimals.length);
      
      let classification = "Regular";
      if (percentile <= 0.05) classification = "Elite (Top 5%)";
      else if (percentile <= 0.20) classification = "Superior (Top 20%)";
      else if (percentile >= discardThresholdPct) classification = `Descarte (Bottom ${cullingPercent}%)`;

      const breedCompStr = Object.entries(anim.breedComp).map(([b, p]) => `${(Number(p) * 100).toFixed(0)}%${b}`).join('/');
      const inbreedingPercent = ((anim.f_inbreeding || 0) * 100).toFixed(1);
      const heterozygosityPercent = ((anim.heterozygosity || 0) * 100).toFixed(1);

      return [
        rankIdx + 1,
        anim.id,
        anim.name,
        anim.sex,
        anim.birthYear,
        anim.sireId || 'Fundador',
        anim.damId || 'Fundadora',
        breedCompStr,
        `${heterozygosityPercent}%`,
        `${inbreedingPercent}%`,
        Number(anim.idxScore.toFixed(2)),
        classification,
        Number(evaluationEstimates['pesoDesmame']?.[anim.id]?.dep || 0),
        Number(((evaluationEstimates['pesoDesmame']?.[anim.id]?.acc || 0) * 100).toFixed(0)),
        Number(evaluationEstimates['pesoSobreano']?.[anim.id]?.dep || 0),
        Number(((evaluationEstimates['pesoSobreano']?.[anim.id]?.acc || 0) * 100).toFixed(0)),
        Number(evaluationEstimates['pe']?.[anim.id]?.dep || 0),
        Number(((evaluationEstimates['pe']?.[anim.id]?.acc || 0) * 100).toFixed(0)),
        Number(evaluationEstimates['aol']?.[anim.id]?.dep || 0),
        Number(((evaluationEstimates['aol']?.[anim.id]?.acc || 0) * 100).toFixed(0)),
        Number(evaluationEstimates['egs']?.[anim.id]?.dep || 0),
        Number(((evaluationEstimates['egs']?.[anim.id]?.acc || 0) * 100).toFixed(0))
      ];
    });
    
    exportToXLSX(headers, rows, `gene_corte_ranking_completo_${selectedSpecies}.xlsx`, "Ranking Completo");
  };

  // Excel Exporter for field management culling order (Producers)
  const exportFieldCullingOrderCSV = (manejoOption: 'abate' | 'castracao' | 'venda_leilao') => {
    if (strategicCullEvaluation.culledAnimals.length === 0) {
      alert("Nenhum animal selecionado pelos critérios de descarte estratégico ativos.");
      return;
    }
    
    const headers = [
      "Ordem_Apartacao",
      "Brinco_ID",
      "Nome",
      "Sexo",
      "Ano_Nascimento",
      "Rebanho_Origem",
      "Manejo_Lote",
      "Indice_Produtivo",
      "Consanguinidade_F_Pct",
      "Motivos_Descarte_Zootecnico",
      "Acao_Manejo_Recomendada",
      "Instrucoes_Curral"
    ];
    
    let actionLabel = "Abate Estratégico";
    let instructLabel = "Destinar ao lote de engorda final para descarte no frigorífico.";
    if (manejoOption === 'castracao') {
      actionLabel = "Castração Zootécnica";
      instructLabel = "Realizar castração imediata no curral para evitar reprodução indesejada e promover terminação.";
    } else if (manejoOption === 'venda_leilao') {
      actionLabel = "Venda / Apartação Comercial";
      instructLabel = "Apartar no curral de embarque para destinação ao leilão de descarte/cria comercial.";
    }
    
    const rows = strategicCullEvaluation.culledAnimals.map((item, idx) => {
      const anim = item.animal;
      const inbreedingPercent = ((anim.f_inbreeding || 0) * 100).toFixed(1);
      return [
        idx + 1,
        anim.id,
        anim.name,
        anim.sex,
        anim.birthYear,
        anim.rebanho || 'Principal',
        anim.manejo || 'Padrão',
        Number(anim.idxScore.toFixed(2)),
        `${inbreedingPercent}%`,
        item.reasons.join(' | '),
        actionLabel,
        instructLabel
      ];
    });
    
    exportToXLSX(headers, rows, `gene_corte_romaneio_descarte_${manejoOption}_${selectedSpecies}.xlsx`, "Descarte Zootécnico");
  };

  // Excel Exporter for bottom culling percent discard list
  const exportDiscardReportCSV = () => {
    const totalCount = rankedAnimals.length;
    if (totalCount === 0) {
      alert("Nenhum animal cadastrado para exportação.");
      return;
    }
    
    const cullingPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
    const discardThresholdPct = (100 - cullingPercent) / 100;
    
    // Bottom group of the entire herd
    const discardThresholdIdx = Math.floor(totalCount * discardThresholdPct);
    const discardList = rankedAnimals.slice(discardThresholdIdx);
    
    if (discardList.length === 0) {
      alert(`Nenhum animal no grupo de Descarte (Bottom ${cullingPercent}%) encontrado.`);
      return;
    }
    
    // Create Excel content
    const headers = [
      "Posicao_Ranking",
      "Brinco_ID",
      "Nome",
      "Sexo",
      "Ano_Nascimento",
      "Indice_Produtivo",
      "F_Inbreeding_Pct",
      "Fraquezas_Detectadas"
    ];
    
    const rows = discardList.map((anim) => {
      const rankIdx = rankedAnimals.findIndex(a => a.id === anim.id);
      const inbreedingPercent = ((anim.f_inbreeding || 0) * 100).toFixed(1);
      
      const weaknesses: string[] = [];
      const traits = [
        { key: 'pesoDesmame', label: 'Peso Desmame' },
        { key: 'pesoSobreano', label: 'Peso Sobreano' },
        { key: 'pe', label: 'PE' },
        { key: 'aol', label: 'AOL' },
        { key: 'egs', label: 'EGS' }
      ];
      traits.forEach(t => {
        const dep = evaluationEstimates[t.key]?.[anim.id]?.dep || 0;
        if (dep < 0) {
          weaknesses.push(`Baixo ${t.label} (DEP: ${dep.toFixed(2)})`);
        }
      });
      if (anim.f_inbreeding && anim.f_inbreeding >= 0.0625) {
        weaknesses.push(`Endogamia (F: ${inbreedingPercent}%)`);
      }
      const weaknessesStr = weaknesses.length > 0 ? weaknesses.join(' | ') : 'Desempenho Geral Limítrofe';
      
      return [
        rankIdx + 1,
        anim.id,
        anim.name,
        anim.sex,
        anim.birthYear,
        Number(anim.idxScore.toFixed(2)),
        `${inbreedingPercent}%`,
        weaknessesStr
      ];
    });
    
    exportToXLSX(headers, rows, `gene_corte_relatorio_descarte_${selectedSpecies}.xlsx`, "Relatório de Descarte");
  };

  // General KPIs and Analytics
  const kpis = useMemo(() => {
    if (rankedAnimals.length === 0) return { avgIndex: 100, inbredCount: 0, elitesCount: 0 };
    const sum = rankedAnimals.reduce((acc, curr) => acc + curr.idxScore, 0);
    const avgIndex = Number((sum / rankedAnimals.length).toFixed(1));

    // Inbred animals (F >= 6.25% or 0.0625)
    const inbredCount = activeAnimals.filter(a => (a.f_inbreeding || 0) >= 0.0625).length;

    // Elite animals (Index score is greater than 110.0)
    const elitesCount = rankedAnimals.filter(a => a.idxScore >= 110).length;

    return { avgIndex, inbredCount, elitesCount };
  }, [rankedAnimals, animals]);

  // NATIVE INLINE SVG GENERATION - GENETIC & INBREEDING TRENDS
  // Group animals by birth year and compute average DEP of Desmame and Inbreeding
  const trendData = useMemo(() => {
    const yearsMap: { [year: number]: { count: number; sumDep: number; sumF: number } } = {};
    activeAnimals.forEach(a => {
      const year = a.birthYear;
      const dep = evaluationEstimates[trendTrait]?.[a.id]?.dep || 0.0;
      const f = a.f_inbreeding || 0.0;
      if (!yearsMap[year]) {
        yearsMap[year] = { count: 0, sumDep: 0, sumF: 0 };
      }
      yearsMap[year].count += 1;
      yearsMap[year].sumDep += dep;
      yearsMap[year].sumF += f;
    });

    const years = Object.keys(yearsMap).map(Number).sort();
    return years.map(y => ({
      year: y,
      avgDep: Number((yearsMap[y].sumDep / yearsMap[y].count).toFixed(2)),
      avgF: Number(((yearsMap[y].sumF / yearsMap[y].count) * 100).toFixed(2)) // express F as percentage
    }));
  }, [activeAnimals, evaluationEstimates, trendTrait]);

  // Calculate coordinates for SVG trends plot
  const svgDimensions = { width: 440, height: 160, padding: 30 };
  const chartsElements = useMemo(() => {
    if (trendData.length < 2) return null;
    const years = trendData.map(d => d.year);
    const deps = trendData.map(d => d.avgDep);
    const fs = trendData.map(d => d.avgF);

    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    const yearDiff = maxYear - minYear || 1;

    // Dep scales
    const minDep = Math.min(...deps) - 0.5;
    const maxDep = Math.max(...deps) + 0.5;
    const depDiff = maxDep - minDep || 1;

    // F scales
    const minF = Math.min(...fs) - 0.2;
    const maxF = Math.max(...fs) + 1.0;
    const fDiff = maxF - minF || 1;

    const computeCoords = (xVal: number, yVal: number, isF: boolean) => {
      const xPct = (xVal - minYear) / yearDiff;
      const x = svgDimensions.padding + xPct * (svgDimensions.width - 2 * svgDimensions.padding);

      const yMin = isF ? minF : minDep;
      const yMax = isF ? maxF : maxDep;
      const yDiff = isF ? fDiff : depDiff;

      const yPct = (yVal - yMin) / yDiff;
      // Invert Y direction
      const y = svgDimensions.height - svgDimensions.padding - yPct * (svgDimensions.height - 2 * svgDimensions.padding);
      return { x, y };
    };

    // Draw Dep Path
    let depPath = '';
    const depPoints: { x: number; y: number; year: number; val: number }[] = [];
    trendData.forEach((d, i) => {
      const pt = computeCoords(d.year, d.avgDep, false);
      depPoints.push({ ...pt, year: d.year, val: d.avgDep });
      if (i === 0) depPath += `M ${pt.x} ${pt.y}`;
      else depPath += ` L ${pt.x} ${pt.y}`;
    });

    // Draw F Path
    let fPath = '';
    const fPoints: { x: number; y: number; year: number; val: number }[] = [];
    trendData.forEach((d, i) => {
      const pt = computeCoords(d.year, d.avgF, true);
      fPoints.push({ ...pt, year: d.year, val: d.avgF });
      if (i === 0) fPath += `M ${pt.x} ${pt.y}`;
      else fPath += ` L ${pt.x} ${pt.y}`;
    });

    return { depPath, depPoints, fPath, fPoints, minYear, maxYear, minDep, maxDep, minF, maxF, computeCoords };
  }, [trendData]);

  const scatterData = useMemo(() => {
    return rankedAnimals.map(anim => ({
      id: anim.id,
      name: anim.name || anim.id,
      index: Number(anim.idxScore.toFixed(1)),
      inbreeding: Number(((anim.f_inbreeding || 0) * 100).toFixed(2)),
      isAlert: (anim.f_inbreeding || 0) >= 0.0625
    }));
  }, [rankedAnimals]);

  const genoPhenoCorrelationData = useMemo(() => {
    return activeAnimals
      .filter(anim => anim.phenotypes && anim.phenotypes[trendTrait] !== undefined)
      .map(anim => ({
        id: anim.id,
        name: anim.name || anim.id,
        phenotype: Number(anim.phenotypes[trendTrait]),
        dep: Number((evaluationEstimates[trendTrait]?.[anim.id]?.dep || 0).toFixed(2)),
      }));
  }, [activeAnimals, evaluationEstimates, trendTrait]);

  const accDepData = useMemo(() => {
    return rankedAnimals.map(anim => {
      const dep = evaluationEstimates[trendTrait]?.[anim.id]?.dep || 0;
      const acc = evaluationEstimates[trendTrait]?.[anim.id]?.acc || 0;
      return {
        id: anim.id,
        name: anim.name || anim.id,
        dep: Number(dep.toFixed(2)),
        acc: Number((acc * 100).toFixed(1)),
        isElite: anim.idxScore >= 110
      };
    });
  }, [rankedAnimals, evaluationEstimates, trendTrait]);

  const histogramData = useMemo(() => {
    if (rankedAnimals.length === 0) return [];
    const min = Math.floor(Math.min(...rankedAnimals.map(a => a.idxScore)));
    const max = Math.ceil(Math.max(...rankedAnimals.map(a => a.idxScore)));
    
    // Create ~10 buckets
    const bucketCount = 10;
    const bucketSize = Math.max(1, (max - min) / bucketCount);
    
    const buckets: { 
      rangeStr: string; 
      minVal: number; 
      count: number; 
      countSelected: number; 
      countUnselected: number; 
    }[] = [];
    for (let i = 0; i < bucketCount; i++) {
      const bMin = min + (i * bucketSize);
      const bMax = bMin + bucketSize;
      buckets.push({
        rangeStr: `${bMin.toFixed(0)} - ${bMax.toFixed(0)}`,
        minVal: bMin,
        count: 0,
        countSelected: 0,
        countUnselected: 0
      });
    }

    const selectedIds = curveSelectionStats.selectedIds;

    rankedAnimals.forEach(a => {
      const idx = Math.min(bucketCount - 1, Math.floor((a.idxScore - min) / bucketSize));
      if (buckets[idx]) {
        buckets[idx].count += 1;
        if (selectedIds.has(a.id)) {
          buckets[idx].countSelected += 1;
        } else {
          buckets[idx].countUnselected += 1;
        }
      }
    });

    return buckets;
  }, [rankedAnimals, curveSelectionStats]);

  return (
    <div className="space-y-6">
      {/* KPI Cards section */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        {/* Total Animals card */}
        <div className="bg-[#0F172A]/90 rounded-xl shadow-2xl border border-slate-800/90 p-4 shrink-0 hover:border-slate-700 transition group backdrop-blur-md">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                <span>Animais Ativos</span>
                <InfoTooltip 
                  title="Animais Ativos" 
                  content="A quantidade total de cabeças sob avaliação ativa e monitoramento zootécnico no rebanho."
                  theory="Grupos de contemporâneos representativos ajudam a isolar fatores climáticos e de manejo, melhorando a precisão estatística do modelo BLUP."
                  practice="Identifique se o número de animais ativos é representativo da safra para assegurar um diferencial de seleção eficiente."
                />
              </span>
              <span className="text-2xl font-black text-slate-100 leading-tight mt-1 block">
                {activeAnimals.length}
              </span>
            </div>
            <div className="bg-indigo-950/80 border border-indigo-800/50 p-2 rounded-lg text-indigo-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-[10px] text-slate-400 font-medium">
            Registrados sob monitoramento zootécnico ativo.
          </div>
        </div>

        {/* Average index score */}
        <div className="bg-[#0F172A]/90 rounded-xl shadow-2xl border border-slate-800/90 p-4 shrink-0 hover:border-slate-700 transition group backdrop-blur-md">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                <span>Índice Médio</span>
                <InfoTooltip 
                  title="Índice de Produtividade Médio" 
                  content="Média aritmética das avaliações genéticas dos animais do lote, ponderada pelos pesos econômicos configurados."
                  theory="O índice ponderado consolida o valor aditivo de múltiplos caracteres em uma única métrica alinhada ao objetivo bioeconômico da propriedade."
                  practice="O ideal é manter a média populacional acima de 100 pontos, indicando progresso genético superior em relação à base de referência histórica."
                />
              </span>
              <span className="text-2xl font-black text-indigo-400 leading-tight mt-1 block">
                {kpis.avgIndex}
              </span>
            </div>
            <div className="bg-amber-950/80 border border-amber-800/50 p-2 rounded-lg text-amber-400">
              <Star className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-[10px] text-emerald-400 font-semibold flex items-center gap-0.5">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            Base ideal superior a 100 pontos.
          </div>
        </div>

        {/* Consanguinity warning indicator */}
        <div className="bg-[#0F172A]/90 rounded-xl shadow-2xl border border-slate-800/90 p-4 shrink-0 hover:border-slate-700 transition group backdrop-blur-md">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                <span>Inbreeding Crítico</span>
                <InfoTooltip 
                  title="Consanguinidade Crítica" 
                  content="Contagem de animais com coeficiente de consanguinidade F ≥ 6.25% (limiar zootécnico internacional)."
                  theory="Valores de F acima do limite geram depressão por endogamia, afetando a taxa de concepção, fertilidade, peso de descarte e sobrevivência."
                  practice="Evite utilizar touros aparentados com as matrizes ativas. Considere animais críticos na hora de projetar os acasalamentos."
                />
              </span>
              <span className={`text-2xl font-black leading-tight mt-1 block ${kpis.inbredCount > 0 ? 'text-rose-400' : 'text-slate-100'}`}>
                {kpis.inbredCount}
              </span>
            </div>
            <div className={`p-2 rounded-lg ${kpis.inbredCount > 0 ? 'bg-rose-950/80 border border-rose-800/50 text-rose-400' : 'bg-emerald-950/80 border border-emerald-800/50 text-emerald-400'}`}>
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-[10px] text-slate-400 font-medium">
            Casos com endogamia perigosa (F ≥ 6.25%).
          </div>
        </div>

        {/* Elites selection card */}
        <div className="bg-[#0F172A]/90 rounded-xl shadow-2xl border border-slate-800/90 p-4 shrink-0 hover:border-slate-700 transition group backdrop-blur-md">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                <span>Animais Elite</span>
                <InfoTooltip 
                  title="Animais Elite" 
                  content="Cabeças com desempenho excepcional que se situam no estrato superior do rebanho (Índice Geral ≥ 110)."
                  theory="Representam os principais condutores do diferencial de seleção, capazes de herdar e fixar mutações e combinações benéficas nas futuras gerações."
                  practice="Reserve e priorize estes animais como matrizes de reposição e doadoras de óvulos (fêmeas) ou touros centrais (machos) para acelerar o progresso genético."
                />
              </span>
              <span className="text-2xl font-black text-amber-400 leading-tight mt-1 block">
                {kpis.elitesCount}
              </span>
            </div>
            <div className="bg-amber-950/80 border border-amber-800/50 p-2 rounded-lg text-amber-400">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-[10px] text-slate-400 font-medium">
            Reprodutores com índice acima de 110pts.
          </div>
        </div>
      </div>


      {/* Main content body grid: index configurator + actual rank */}
      <div className="flex flex-col gap-6">
        
        {/* Index Sliders and settings column */}
        <div className="bg-[#0F172A]/90 rounded-xl border border-slate-800/90 p-5 space-y-5 w-full shadow-2xl backdrop-blur-md">
          {/* Header Bar */}
          <div className="border-b border-slate-800/80 pb-4 flex flex-wrap items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Configuração de Pesos e Ponderações</h3>
                  <InfoTooltip 
                    title="Pesos Econômicos do Índice"
                    content="Permite configurar a importância relativa (multiplicador) de cada característica zootécnica no cálculo do Índice de Produtividade."
                    theory="Índices de Seleção Multicaracterísticos (Hazel, 1943) combinam o mérito genético de vários traços com base na herdabilidade, correlações genéticas e valores econômicos marginais."
                    practice="Ajuste os multiplicadores para focar na meta de produção da fazenda (ex: priorizar peso à desmama se vende bezerros, ou espessura de gordura se vende carcaças de qualidade)."
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">Defina o foco seletivo da propriedade ajustando a importância relativa (multiplicador) de cada característica.</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-indigo-950/80 border border-indigo-800/80 text-indigo-300 font-mono text-[10.5px] font-bold flex items-center gap-1.5 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                {Object.values(enabledTraits).filter(Boolean).length} / 5 Características Ativas
              </span>
            </div>
          </div>
          
          {/* Painel Compacto e Fluido de Padronização de Pesos para Idade Padrão (Zootecnia) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
            {/* Header com Toggle e Status Instantâneo */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shrink-0">
                  <Scale className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-slate-100 text-xs tracking-tight">
                      Padronização de Pesos por Idade Padrão (Zootecnia)
                    </span>
                    {weightConfig.enabled ? (
                      <span className="text-[9px] font-mono font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        P{weightConfig.desmameAge} / P{weightConfig.sobreanoAge} Ativo
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-full border border-slate-700">
                        Pesos Brutos (Desativado)
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Nivelamento de idades reais para comparar animais nascidos em épocas distintas da estação de monta.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateWeightConfig?.({ enabled: !weightConfig.enabled })}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                    weightConfig.enabled
                      ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm shadow-indigo-950'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${weightConfig.enabled ? 'bg-white border-white text-indigo-700' : 'border-slate-500 bg-slate-900'}`}>
                    {weightConfig.enabled && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span>{weightConfig.enabled ? 'Padronização Ativa' : 'Ativar Nivelamento'}</span>
                </button>
              </div>
            </div>

            {weightConfig.enabled && (
              <div className="space-y-3 pt-0.5">
                {/* 3 Blocos Rápidos de Configuração Zootécnica */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
                  
                  {/* Bloco 1: Desmame Alvo */}
                  <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                        <span>🥛</span> Desmame Alvo:
                      </span>
                      <span className="text-[10px] font-mono font-black text-indigo-300 bg-indigo-950/60 px-1.5 py-0.2 rounded border border-indigo-800/50">
                        P{weightConfig.desmameAge} ({weightConfig.desmameAge}d)
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { age: 205, label: 'P205', desc: 'Padrão' },
                        { age: 120, label: 'P120', desc: 'Precoce' },
                        { age: 240, label: 'P240', desc: 'Tardio' }
                      ].map(opt => {
                        const isSelected = weightConfig.desmameAge === opt.age;
                        return (
                          <button
                            key={opt.age}
                            type="button"
                            onClick={() => onUpdateWeightConfig?.({ desmameAge: opt.age as any })}
                            className={`py-1 px-1.5 rounded-md text-[9.5px] font-bold border transition text-center cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm shadow-indigo-950 font-black'
                                : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                            }`}
                          >
                            <span className="block">{opt.label}</span>
                            <span className={`text-[7.5px] block -mt-0.5 ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>{opt.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bloco 2: Sobreano Alvo */}
                  <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                        <span>📈</span> Sobreano Alvo:
                      </span>
                      <span className="text-[10px] font-mono font-black text-indigo-300 bg-indigo-950/60 px-1.5 py-0.2 rounded border border-indigo-800/50">
                        P{weightConfig.sobreanoAge} ({weightConfig.sobreanoAge}d)
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { age: 550, label: 'P550', desc: 'Padrão' },
                        { age: 365, label: 'P365', desc: '1 Ano' },
                        { age: 450, label: 'P450', desc: '15 Meses' }
                      ].map(opt => {
                        const isSelected = weightConfig.sobreanoAge === opt.age;
                        return (
                          <button
                            key={opt.age}
                            type="button"
                            onClick={() => onUpdateWeightConfig?.({ sobreanoAge: opt.age as any })}
                            className={`py-1 px-1.5 rounded-md text-[9.5px] font-bold border transition text-center cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm shadow-indigo-950 font-black'
                                : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                            }`}
                          >
                            <span className="block">{opt.label}</span>
                            <span className={`text-[7.5px] block -mt-0.5 ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>{opt.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bloco 3: Tratamento de PN */}
                  <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                        <span>⚖️</span> Ajuste de Peso Nasc. (PN):
                      </span>
                      {weightConfig.usePN !== false && weightConfig.useDefaultPN !== false && (
                        <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 px-1.5 py-0.5 rounded font-mono text-[9px]">
                          <button
                            type="button"
                            onClick={() => onUpdateWeightConfig?.({ defaultPN: Math.max(20, Number((weightConfig.defaultPN - 0.5).toFixed(1))) })}
                            className="text-slate-400 hover:text-white px-0.5 cursor-pointer font-black"
                            title="Diminuir 0.5kg"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <span className="font-extrabold text-indigo-300">{weightConfig.defaultPN} kg</span>
                          <button
                            type="button"
                            onClick={() => onUpdateWeightConfig?.({ defaultPN: Math.min(50, Number((weightConfig.defaultPN + 0.5).toFixed(1))) })}
                            className="text-slate-400 hover:text-white px-0.5 cursor-pointer font-black"
                            title="Aumentar 0.5kg"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { 
                          id: 'default_pn', 
                          label: 'PN + Padrão', 
                          desc: `${weightConfig.defaultPN} kg`,
                          active: weightConfig.usePN !== false && weightConfig.useDefaultPN !== false,
                          action: () => onUpdateWeightConfig?.({ usePN: true, useDefaultPN: true })
                        },
                        { 
                          id: 'real_pn_only', 
                          label: 'Só PN Real', 
                          desc: 'Se anotado',
                          active: weightConfig.usePN !== false && weightConfig.useDefaultPN === false,
                          action: () => onUpdateWeightConfig?.({ usePN: true, useDefaultPN: false })
                        },
                        { 
                          id: 'no_pn', 
                          label: 'Sem PN', 
                          desc: 'Ganho direto',
                          active: weightConfig.usePN === false,
                          action: () => onUpdateWeightConfig?.({ usePN: false, useDefaultPN: false })
                        }
                      ].map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={opt.action}
                          className={`py-1 px-1 rounded-md text-[9.5px] font-bold border transition text-center cursor-pointer ${
                            opt.active
                              ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm shadow-indigo-950 font-black'
                              : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          <span className="block truncate">{opt.label}</span>
                          <span className={`text-[7.5px] block -mt-0.5 ${opt.active ? 'text-indigo-100' : 'text-slate-500'}`}>{opt.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                {/* Barra de Fórmula Zootécnica Concisa */}
                <div className="flex items-center justify-between bg-slate-950/50 px-3 py-1.5 rounded-lg border border-slate-800/60 text-[9px] text-slate-400 font-mono flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <span className="text-indigo-400 font-bold">Fórmula Zootécnica:</span>
                    <span>P_pad = ((P_real - PN) / Idade_dias) × Idade_alvo + PN</span>
                  </div>
                  <div className="text-emerald-400 font-bold">
                    Nivelando Desmame → P{weightConfig.desmameAge} | Sobreano → P{weightConfig.sobreanoAge}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Como interpretar */}
            <div className="bg-indigo-950/30 p-4 rounded-xl border border-indigo-900/40 flex gap-3">
              <HelpCircle className="w-4.5 h-4.5 text-indigo-400 shrink-0 mt-0.5" />
              <div className="text-[10px] text-slate-300 leading-relaxed">
                <strong className="text-indigo-300 block text-xs mb-1">Como interpretar o multiplicador (ex: 1.2x)?</strong>
                O multiplicador indica a <strong>importância relativa</strong> de cada característica na formulação do Índice de Produtividade (a nota final do animal).
                <ul className="list-disc ml-4 mt-2 space-y-1.5 opacity-90 text-[9.5px]">
                  <li><strong className="text-slate-200 font-mono bg-slate-900 px-1 py-0.5 rounded border border-slate-700">1.0x (neutro):</strong> Peso base (importância normal).</li>
                  <li><strong className="text-emerald-400 font-mono bg-emerald-950/60 px-1 py-0.5 rounded border border-emerald-800/60">1.2x:</strong> Dá 20% <strong>mais valor</strong> ao traço, puxando rankings a favor desta DEP.</li>
                  <li><strong className="text-rose-400 font-mono bg-rose-950/60 px-1 py-0.5 rounded border border-rose-800/60">0.5x:</strong> A característica terá <strong>metade do impacto</strong> na nota final.</li>
                </ul>
              </div>
            </div>

            {/* Presets de Mercado */}
            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <Target className="w-4 h-4 text-slate-300" />
                  <h4 className="text-[11px] font-bold text-slate-200 uppercase tracking-wider">Presets de Mercado</h4>
                </div>
                <p className="text-[9.5px] text-slate-400 mb-3">Auto-ajuste estratégico dos pesos baseado no foco comercial da fazenda.</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                 <button 
                   onClick={() => {
                     setEnabledTraits({pesoDesmame: false, pesoSobreano: true, pe: false, aol: true, egs: true});
                     onUpdateIndexConfig({...indexConfig, weight_pesoSobreano: 1.5, weight_aol: 1.5, weight_egs: 1.0});
                   }}
                   className={`p-2 border rounded-lg text-center transition duration-150 cursor-pointer active:scale-[0.98] ${!enabledTraits.pesoDesmame && enabledTraits.pesoSobreano && !enabledTraits.pe && enabledTraits.aol && enabledTraits.egs ? 'bg-indigo-900/60 border-indigo-500 ring-1 ring-indigo-500' : 'bg-slate-800/90 border-slate-700 hover:bg-slate-700/80'}`}
                 >
                   <span className="block text-[10px] font-bold text-slate-100 flex items-center justify-center gap-1">
                     <TrendingUp className="w-3 h-3 text-indigo-400" /> Ciclo Curto
                   </span>
                   <span className="block text-[8px] text-slate-400 mt-0.5">Engorda rápida (PS, AOL)</span>
                 </button>
                 <button 
                   onClick={() => {
                     setEnabledTraits({pesoDesmame: true, pesoSobreano: false, pe: true, aol: false, egs: true});
                     onUpdateIndexConfig({...indexConfig, weight_pesoDesmame: 1.2, weight_pe: 2.0, weight_egs: 1.2});
                   }}
                   className={`p-2 border rounded-lg text-center transition duration-150 cursor-pointer active:scale-[0.98] ${enabledTraits.pesoDesmame && !enabledTraits.pesoSobreano && enabledTraits.pe && !enabledTraits.aol && enabledTraits.egs ? 'bg-indigo-900/60 border-indigo-500 ring-1 ring-indigo-500' : 'bg-slate-800/90 border-slate-700 hover:bg-slate-700/80'}`}
                 >
                   <span className="block text-[10px] font-bold text-slate-100 flex items-center justify-center gap-1">
                     <Dna className="w-3 h-3 text-emerald-400" /> Reposição
                   </span>
                   <span className="block text-[8px] text-slate-400 mt-0.5">Matrizes (PD, PE, EGS)</span>
                 </button>
                 <button 
                   onClick={() => {
                     setEnabledTraits({pesoDesmame: false, pesoSobreano: false, pe: false, aol: true, egs: true});
                     onUpdateIndexConfig({...indexConfig, weight_aol: 1.5, weight_egs: 2.0});
                   }}
                   className={`p-2 border rounded-lg text-center transition duration-150 cursor-pointer active:scale-[0.98] ${!enabledTraits.pesoDesmame && !enabledTraits.pesoSobreano && !enabledTraits.pe && enabledTraits.aol && enabledTraits.egs ? 'bg-indigo-900/60 border-indigo-500 ring-1 ring-indigo-500' : 'bg-slate-800/90 border-slate-700 hover:bg-slate-700/80'}`}
                 >
                   <span className="block text-[10px] font-bold text-slate-100 flex items-center justify-center gap-1">
                     <Sparkles className="w-3 h-3 text-amber-400" /> Qualidade
                   </span>
                   <span className="block text-[8px] text-slate-400 mt-0.5">Carnes Especiais (AOL, EGS)</span>
                 </button>
                 <button 
                   onClick={() => {
                     setEnabledTraits({pesoDesmame: true, pesoSobreano: true, pe: true, aol: true, egs: true});
                     onUpdateIndexConfig({...indexConfig, weight_pesoDesmame: 1, weight_pesoSobreano: 1, weight_pe: 1, weight_aol: 1, weight_egs: 1});
                   }}
                   className={`p-2 border rounded-lg text-center transition duration-150 cursor-pointer active:scale-[0.98] ${enabledTraits.pesoDesmame && enabledTraits.pesoSobreano && enabledTraits.pe && enabledTraits.aol && enabledTraits.egs && indexConfig.weight_pesoDesmame === 1 && indexConfig.weight_pesoSobreano === 1 && indexConfig.weight_pe === 1 && indexConfig.weight_aol === 1 && indexConfig.weight_egs === 1 ? 'bg-indigo-900/60 border-indigo-500 ring-1 ring-indigo-500' : 'bg-slate-800/90 border-slate-700 hover:bg-slate-700/80'}`}
                 >
                   <span className="block text-[10px] font-bold text-slate-100 flex items-center justify-center gap-1">
                     <Target className="w-3 h-3 text-cyan-400" /> Equilíbrio
                   </span>
                   <span className="block text-[8px] text-slate-400 mt-0.5">Índice Base (1.0x geral)</span>
                 </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
            {[
              {
                key: 'pesoDesmame' as const,
                code: 'PD',
                name: 'Peso Desmame',
                sub: 'Desmame (205d)',
                desc: 'Mede ganho próprio e habilidade materna.',
                color: 'indigo',
                accentClass: 'accent-indigo-500',
                badgeClass: 'bg-indigo-950/80 border-indigo-700/60 text-indigo-300',
                activeBg: 'bg-indigo-950/20 border-indigo-800/60 shadow-lg shadow-indigo-950/20',
                tooltip: {
                  title: 'DEP Peso ao Desmame',
                  content: 'Diferença Esperada na Progênie para peso à desmama. Mede o potencial de ganho de peso do filhote até a desmama (205 dias) e o leite produzido pela mãe.',
                  theory: 'A herdabilidade é de média magnitude (0.20 a 0.25). Selecionar para peso de desmame acelera a velocidade inicial de crescimento aditivo.',
                  practice: 'Aumente o peso se a meta comercial da fazenda for maximizar a rentabilidade na venda de bezerros comerciais desmamados.'
                },
                weightKey: 'weight_pesoDesmame' as const,
                defaultH2: 0.24,
              },
              {
                key: 'pesoSobreano' as const,
                code: 'PS',
                name: 'Peso Sobreano',
                sub: 'Sobreano (550d)',
                desc: 'Régua de crescimento corporal pós-desmame.',
                color: 'purple',
                accentClass: 'accent-purple-500',
                badgeClass: 'bg-purple-950/80 border-purple-700/60 text-purple-300',
                activeBg: 'bg-purple-950/20 border-purple-800/60 shadow-lg shadow-purple-950/20',
                tooltip: {
                  title: 'DEP Peso ao Sobreano',
                  content: 'Diferença Esperada na Progênie para peso aos 550 dias. Representa o vigor de crescimento absoluto do animal na recria/engorda.',
                  theory: 'Apresenta herdabilidade moderada a alta (0.30 a 0.45). É o principal indicador genético de potencial de carcaça total pós-desmame.',
                  practice: 'Crucial para sistemas de ciclo completo, engorda intensiva e terminação precoce de novilhos de corte.'
                },
                weightKey: 'weight_pesoSobreano' as const,
                defaultH2: 0.32,
              },
              {
                key: 'pe' as const,
                code: 'PE',
                name: 'Perímetro Escrotal',
                sub: 'Fertilidade (cm)',
                desc: 'Precocidade sexual e fertilidade das filhas.',
                color: 'emerald',
                accentClass: 'accent-emerald-500',
                badgeClass: 'bg-emerald-950/80 border-emerald-700/60 text-emerald-300',
                activeBg: 'bg-emerald-950/20 border-emerald-800/60 shadow-lg shadow-emerald-950/20',
                tooltip: {
                  title: 'DEP Perímetro Escrotal',
                  content: 'Diferença Esperada na Progênie para perímetro escrotal (cm) medido ao sobreano. Indicador indireto de fertilidade global.',
                  theory: 'Apresenta forte correlação genética negativa com a idade de puberdade sexual nas filhas fêmeas e irmãs. Touros com alto PE produzem descendentes muito férteis e precoces.',
                  practice: 'Eleve o peso de PE ao selecionar reprodutores destinados a produzir fêmeas de reposição de altíssima eficiência reprodutiva.'
                },
                weightKey: 'weight_pe' as const,
                defaultH2: 0.41,
              },
              {
                key: 'aol' as const,
                code: 'AOL',
                name: 'Área Olho Lombo',
                sub: 'Musculosidade (cm²)',
                desc: 'Musculosidade global e desossa de carcaça.',
                color: 'cyan',
                accentClass: 'accent-cyan-500',
                badgeClass: 'bg-cyan-950/80 border-cyan-700/60 text-cyan-300',
                activeBg: 'bg-cyan-950/20 border-cyan-800/60 shadow-lg shadow-cyan-950/20',
                tooltip: {
                  title: 'DEP Área de Olho de Lombo',
                  content: 'Diferença Esperada na Progênie para a área do Longissimus dorsi (cm²). Avalia a musculosidade do esqueleto.',
                  theory: 'Apresenta herdabilidade moderada (0.25 a 0.35). Correlaciona-se com rendimento de carne limpa na carcaça e conformação física dos novilhos.',
                  practice: 'Fundamental para produtores que buscam bonificações por carcaça pesada e rendimento de desossa superior no frigorífico.'
                },
                weightKey: 'weight_aol' as const,
                defaultH2: 0.35,
              },
              {
                key: 'egs' as const,
                code: 'EGS',
                name: 'Espessura Gordura',
                sub: 'Acabamento (mm)',
                desc: 'Acabamento e proteção térmica da carcaça.',
                color: 'amber',
                accentClass: 'accent-amber-500',
                badgeClass: 'bg-amber-950/80 border-amber-700/60 text-amber-300',
                activeBg: 'bg-amber-950/20 border-amber-800/60 shadow-lg shadow-amber-950/20',
                tooltip: {
                  title: 'DEP Espessura de Gordura',
                  content: 'Diferença Esperada na Progênie para a camada de gordura subcutânea (mm). Mede o potencial de acabamento do animal.',
                  theory: 'Herdabilidade moderada (0.30). A gordura subcutânea protege a carcaça do resfriamento rápido pós-abate (cold shortening) e preserva as reservas energéticas reprodutivas da fêmea.',
                  practice: 'Eleve o peso de EGS se as fêmeas sofrem sob restrições alimentares ou se os bezerros são desvalorizados por carcaça sem acabamento no gancho.'
                },
                weightKey: 'weight_egs' as const,
                defaultH2: 0.28,
              }
            ].map(t => {
              const isEnabled = enabledTraits[t.key];
              const curWeight = (indexConfig as any)[t.weightKey] || 1.0;
              const curH2 = geneticParams ? ((geneticParams as any)[`h2_${t.key}`] ?? t.defaultH2) : t.defaultH2;

              return (
                <div 
                  key={t.key} 
                  className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${isEnabled ? t.activeBg : 'bg-slate-900/40 border-slate-800/60 opacity-50'}`}
                >
                  <div className="space-y-3">
                    {/* Header: Checkbox + Trait Identity */}
                    <div className="flex justify-between items-start">
                      <label className="flex items-start gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={e => setEnabledTraits(prev => ({ ...prev, [t.key]: e.target.checked }))}
                          className="rounded text-indigo-500 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer bg-slate-900 border-slate-700 mt-0.5"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className={`px-1.5 py-0.2 text-[9px] font-mono font-black rounded border ${t.badgeClass}`}>
                              {t.code}
                            </span>
                            <span className="text-xs font-bold text-slate-100">{t.name}</span>
                            <InfoTooltip 
                              title={t.tooltip.title}
                              content={t.tooltip.content}
                              theory={t.tooltip.theory}
                              practice={t.tooltip.practice}
                            />
                          </div>
                          <span className="text-[9.5px] text-slate-400 block font-medium mt-0.5">{t.sub}</span>
                        </div>
                      </label>
                    </div>

                    {/* Multiplicador: Direto & Fluido */}
                    <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400 font-semibold">Multiplicador:</span>
                        <div className="flex items-center gap-1 font-mono">
                          {isEnabled ? (
                            <span className={`font-bold px-1.5 py-0.5 rounded text-[10.5px] border ${
                              curWeight > 1 
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-800' 
                                : curWeight < 1 
                                ? 'bg-amber-950 text-amber-300 border-amber-800' 
                                : 'bg-indigo-950 text-indigo-300 border-indigo-800'
                            }`}>
                              {curWeight.toFixed(1)}x
                            </span>
                          ) : (
                            <span className="text-slate-500 font-bold text-[9px]">Excluído</span>
                          )}
                        </div>
                      </div>

                      {/* Slider + Stepper de Multiplicador */}
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          disabled={!isEnabled}
                          onClick={() => handleWeightChange(t.weightKey, Math.max(0.1, Number((curWeight - 0.1).toFixed(1))))}
                          className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Diminuir 0.1x"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <input
                          type="range"
                          min="0.1"
                          max="3.0"
                          step="0.1"
                          disabled={!isEnabled}
                          value={curWeight}
                          onChange={e => handleWeightChange(t.weightKey, Number(e.target.value))}
                          className={`w-full h-1.5 bg-slate-800 rounded-lg appearance-none ${isEnabled ? `cursor-pointer ${t.accentClass}` : 'cursor-not-allowed opacity-30'}`}
                        />
                        <button
                          type="button"
                          disabled={!isEnabled}
                          onClick={() => handleWeightChange(t.weightKey, Math.min(5.0, Number((curWeight + 0.1).toFixed(1))))}
                          className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Aumentar 0.1x"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>

                    {/* Herdabilidade (h²): Direto & Limpo */}
                    <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-300 flex items-center gap-1">
                          <Dna className="w-3 h-3 text-slate-400" />
                          <span>Herdabilidade (<span className="font-serif italic font-bold">h²</span>):</span>
                        </span>
                        <div className="flex items-center gap-1 font-mono">
                          <span className="font-bold text-slate-100 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700 text-[10px]">
                            {curH2.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Slider + Stepper de Herdabilidade */}
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleH2Change(t.key, Math.max(0.05, Number((curH2 - 0.01).toFixed(2))))}
                          className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0"
                          title="Diminuir h² em 0.01"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <input
                          type="range"
                          min="0.05"
                          max="0.85"
                          step="0.01"
                          value={curH2}
                          onChange={e => handleH2Change(t.key, Number(e.target.value))}
                          className={`w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer ${t.accentClass}`}
                          title={`Arraste para ajustar h² = ${curH2.toFixed(2)}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleH2Change(t.key, Math.min(0.85, Number((curH2 + 0.01).toFixed(2))))}
                          className="w-5 h-5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0"
                          title="Aumentar h² em 0.01"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Resumo Zootécnico */}
                  <span className="text-[9px] text-slate-400 block mt-2.5 leading-tight">{t.desc}</span>
                </div>
              );
            })}
          </div>

          {/* Visual Participation Breakdown Bar - POSICIONADO NO FINAL DO CARD */}
          {(() => {
            const totalSum = 
              (enabledTraits.pesoDesmame ? indexConfig.weight_pesoDesmame : 0) +
              (enabledTraits.pesoSobreano ? indexConfig.weight_pesoSobreano : 0) +
              (enabledTraits.pe ? indexConfig.weight_pe : 0) +
              (enabledTraits.aol ? indexConfig.weight_aol : 0) +
              (enabledTraits.egs ? indexConfig.weight_egs : 0);

            const pPD = totalSum > 0 && enabledTraits.pesoDesmame ? (indexConfig.weight_pesoDesmame / totalSum) * 100 : 0;
            const pPS = totalSum > 0 && enabledTraits.pesoSobreano ? (indexConfig.weight_pesoSobreano / totalSum) * 100 : 0;
            const pPE = totalSum > 0 && enabledTraits.pe ? (indexConfig.weight_pe / totalSum) * 100 : 0;
            const pAOL = totalSum > 0 && enabledTraits.aol ? (indexConfig.weight_aol / totalSum) * 100 : 0;
            const pEGS = totalSum > 0 && enabledTraits.egs ? (indexConfig.weight_egs / totalSum) * 100 : 0;

            return (
              <div className="bg-slate-900/90 border border-slate-800/80 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-indigo-400" />
                    Composição do Índice de Seleção (Participação Relativa %)
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">Soma dos Pesos: {totalSum.toFixed(1)}x</span>
                </div>

                {/* Multi-segment progress bar */}
                <div className="h-3 w-full bg-slate-950 rounded-full overflow-hidden flex border border-slate-800/80 p-0.5 gap-0.5">
                  {pPD > 0 && <div style={{ width: `${pPD}%` }} className="h-full bg-indigo-500 rounded-xs transition-all duration-300" title={`Peso Desmame: ${pPD.toFixed(1)}%`} />}
                  {pPS > 0 && <div style={{ width: `${pPS}%` }} className="h-full bg-purple-500 rounded-xs transition-all duration-300" title={`Peso Sobreano: ${pPS.toFixed(1)}%`} />}
                  {pPE > 0 && <div style={{ width: `${pPE}%` }} className="h-full bg-emerald-500 rounded-xs transition-all duration-300" title={`Perímetro Escrotal: ${pPE.toFixed(1)}%`} />}
                  {pAOL > 0 && <div style={{ width: `${pAOL}%` }} className="h-full bg-cyan-500 rounded-xs transition-all duration-300" title={`AOL: ${pAOL.toFixed(1)}%`} />}
                  {pEGS > 0 && <div style={{ width: `${pEGS}%` }} className="h-full bg-amber-500 rounded-xs transition-all duration-300" title={`EGS: ${pEGS.toFixed(1)}%`} />}
                </div>

                {/* Micro legend */}
                <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[10px] font-mono">
                  {enabledTraits.pesoDesmame && (
                    <span className="flex items-center gap-1 text-indigo-300">
                      <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                      PD: <strong className="text-white">{pPD.toFixed(0)}%</strong> ({indexConfig.weight_pesoDesmame}x)
                    </span>
                  )}
                  {enabledTraits.pesoSobreano && (
                    <span className="flex items-center gap-1 text-purple-300">
                      <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                      PS: <strong className="text-white">{pPS.toFixed(0)}%</strong> ({indexConfig.weight_pesoSobreano}x)
                    </span>
                  )}
                  {enabledTraits.pe && (
                    <span className="flex items-center gap-1 text-emerald-300">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      PE: <strong className="text-white">{pPE.toFixed(0)}%</strong> ({indexConfig.weight_pe}x)
                    </span>
                  )}
                  {enabledTraits.aol && (
                    <span className="flex items-center gap-1 text-cyan-300">
                      <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                      AOL: <strong className="text-white">{pAOL.toFixed(0)}%</strong> ({indexConfig.weight_aol}x)
                    </span>
                  )}
                  {enabledTraits.egs && (
                    <span className="flex items-center gap-1 text-amber-300">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      EGS: <strong className="text-white">{pEGS.toFixed(0)}%</strong> ({indexConfig.weight_egs}x)
                    </span>
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Animal Ranking Column */}
        <div className="bg-[#0F172A]/90 rounded-xl border border-slate-800/90 p-5 space-y-4 w-full shadow-2xl backdrop-blur-md">
          <div className="border-b border-slate-800/80 pb-3 flex justify-between items-center">
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-4 h-4 text-indigo-400" />
              <span>Ranking de Classificação do Rebanho</span>
              <InfoTooltip 
                title="Ranking de Classificação"
                content="Lista ordenada decrescentemente pelo Índice de Produtividade customizado, classificando o rebanho em estratos de mérito genético aditivo."
                theory="A ordenação utiliza o algoritmo BLUP (Melhor Preditor Linear Não-Viesado) integrando matrizes de parentesco e dados genômicos para separar o efeito ambiental do valor genético real."
                practice="Utilize a classificação para separar lotes homogêneos no curral, apartar fêmeas de reposição e escolher animais doadores (Elite) ou para descarte seletivo."
              />
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-950/60 text-indigo-300 border border-indigo-800/60 rounded-full flex gap-2">
              <span className="opacity-75">Ordenação por Índice Produtivo</span>
              <span className="border-l border-indigo-800/80 pl-2">Exibindo {filteredRankedAnimals.length} animais</span>
            </span>
          </div>

          {/* Classification Legend Box */}
          {(() => {
            const cPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
            const regMaxPct = 100 - cPercent;
            return (
              <div className="bg-slate-900/60 border border-slate-800/80 p-3 rounded-lg flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-300 uppercase tracking-wide">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Entenda os Critérios de Classificação do Rebanho:</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div 
                    className="bg-slate-900/90 border border-amber-900/40 p-2 rounded-md hover:border-amber-700/60 transition cursor-help"
                    title="Elite (Top 5%): Animais que estão entre os 5% melhores do rebanho com base no Índice de Produtividade customizado. Indicados como potenciais doadores e reprodutores de alto impacto zootécnico."
                  >
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wide border text-amber-300 bg-amber-950/60 border-amber-800/60">
                      <Award className="w-2.5 h-2.5" /> Elite (Top 5%)
                    </span>
                    <p className="text-[9px] text-slate-400 mt-1 leading-tight">Recomendados para reprodutores e doadoras.</p>
                  </div>
                  <div 
                    className="bg-slate-900/90 border border-emerald-900/40 p-2 rounded-md hover:border-emerald-700/60 transition cursor-help"
                    title="Superior (Top 20%): Animais no percentil superior de 5% a 20%. Apresentam desempenho acima da média geral e devem ser prioritariamente mantidos e multiplicados no plantel."
                  >
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wide border text-emerald-300 bg-emerald-950/60 border-emerald-800/60">
                      Superior (Top 20%)
                    </span>
                    <p className="text-[9px] text-slate-400 mt-1 leading-tight">Animais com desempenho acima da média do rebanho.</p>
                  </div>
                  <div 
                    className="bg-slate-900/90 border border-slate-800 p-2 rounded-md hover:border-slate-700 transition cursor-help"
                    title={`Regular: Representa o grupo intermediário (percentil 20% a ${regMaxPct}%). Animais equilibrados com desempenho padrão para as metas de produção estabelecidas.`}
                  >
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wide border text-slate-300 bg-slate-800/60 border-slate-700">
                      Regular (Média)
                    </span>
                    <p className="text-[9px] text-slate-400 mt-1 leading-tight">Desempenho mediano condizente com a média comercial.</p>
                  </div>
                  <div 
                    className="bg-slate-900/90 border border-rose-900/40 p-2 rounded-md hover:border-rose-700/60 transition cursor-help"
                    title={`Descarte (Bottom ${cPercent}%): Representa os ${cPercent}% animais de menor desempenho produtivo agregado pelo índice. O descarte sistemático desses animais previne a transmissão de DEPs desfavoráveis, reduz custos desnecessários com manutenção e acelera expressivamente o ganho genético médio do rebanho comercial.`}
                  >
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wide border text-rose-300 bg-rose-950/60 border-rose-800/60">
                      Descarte (Bottom {cPercent}%)
                    </span>
                    <p className="text-[9px] text-rose-400 mt-1 leading-tight font-medium">Indicados para remoção ou abate estratégico.</p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* PAINEL DE DECISÃO MULTICRITÉRIO E ZOOTECNIA DE PRECISÃO */}
          <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800/80 space-y-4">
            {/* Segmented Controller Tab Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/80 p-2 rounded-xl border border-slate-800/80">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDecisionTab('deps')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    decisionTab === 'deps'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <Dna className="w-3.5 h-3.5" />
                  <span>1. Visualização das DEPs</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                    decisionTab === 'deps' ? 'bg-indigo-800/80 text-white' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {Object.values(visibleTraits).filter(Boolean).length}/5
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDecisionTab('progress')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    decisionTab === 'progress'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>2. Progresso Genético (ΔG)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDecisionTab('economic')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    decisionTab === 'economic'
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>3. Impacto Econômico</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDecisionTab('filters')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                    decisionTab === 'filters'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>4. Filtros & Acurácia</span>
                </button>
              </div>

              {/* Toggle to view all cards in a grid */}
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setDecisionTab(decisionTab === 'all' ? 'deps' : 'all')}
                  className={`px-2.5 py-1 text-[10.5px] font-bold rounded-lg border transition-all cursor-pointer flex items-center gap-1.5 ${
                    decisionTab === 'all'
                      ? 'bg-slate-800 border-indigo-500 text-indigo-300 font-extrabold ring-1 ring-indigo-500/40'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                  title="Alternar entre visualização em aba única ou todos os 4 painéis simultâneos"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{decisionTab === 'all' ? 'Modo Abas Enxutas' : 'Exibir Todos os 4 Painéis'}</span>
                </button>
              </div>
            </div>

            <div className={decisionTab === 'all' ? 'grid grid-cols-1 xl:grid-cols-2 gap-5' : 'space-y-4'}>
              {/* CARD 1: Impacto Econômico e Métrica Financeira */}
              {(decisionTab === 'all' || decisionTab === 'economic') && (
                <div id="card-impacto-economico" className={`bg-slate-900/90 p-4.5 rounded-lg border border-slate-800/80 flex flex-col justify-between shadow-xl space-y-3.5 ${decisionTab === 'all' ? '' : 'w-full'}`}>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Target className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide flex items-center">
                    <span>1. Impacto Econômico e Métrica Financeira</span>
                    <InfoTooltip 
                      title="Métrica Financeira e Retorno Econômico"
                      content="Calculadora e simulador que traduz o progresso genético e os descartes em valores monetários reais de mercado."
                      theory="Aplica pesos econômicos diretos e preços de mercado às características genéticas aditivas, demonstrando o retorno econômico (ROI) do investimento em sêmen ou IATF."
                      practice="Ajuste os preços de mercado de bezerros e matrizes para simular com precisão o ganho monetário da fazenda com a eliminação de animais de baixo desempenho."
                    />
                  </h4>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed mb-3.5">
                  Traduza a diferença do mérito genético do índice em termos financeiros reais e ordene apartações no curral.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-4">
                  {/* Slider 1: Preço Bezerro */}
                  <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center text-[10px] text-slate-300 mb-1">
                        <span className="font-bold text-slate-200">Preço Bezerro (R$/kg):</span>
                        <span className="font-mono font-bold text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">R$ {kgValue.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="8.0"
                        max="22.0"
                        step="0.5"
                        value={kgValue}
                        onChange={e => setKgValue(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>
                    <span className="text-[7.5px] text-slate-400 block mt-1 leading-tight">Valor por kg vivo de bezerro comercial desmamado.</span>
                  </div>

                  {/* Slider 2: Peso Descarte */}
                  <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center text-[10px] text-slate-300 mb-1">
                        <span className="font-bold text-slate-200">Peso Descarte (kg/cab):</span>
                        <span className="font-mono font-bold text-indigo-300 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/60">{cullingWeight} kg</span>
                      </div>
                      <input
                        type="range"
                        min="120"
                        max="350"
                        step="10"
                        value={cullingWeight}
                        onChange={e => setCullingWeight(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>
                    <span className="text-[7.5px] text-slate-400 block mt-1 leading-tight">Peso estimado de apartação dos animais jovens inferiores.</span>
                  </div>

                  {/* Slider 3: Valor Vaca Descarte */}
                  <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center text-[10px] text-slate-300 mb-1">
                        <span className="font-bold text-slate-200">Vaca Improdutiva (R$/cab):</span>
                        <span className="font-mono font-bold text-amber-300 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/60">R$ {cowCullingValue.toLocaleString('pt-BR')}</span>
                      </div>
                      <input
                        type="range"
                        min="1500"
                        max="6000"
                        step="100"
                        value={cowCullingValue}
                        onChange={e => setCowCullingValue(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>
                    <span className="text-[7.5px] text-slate-400 block mt-1 leading-tight">Valor bruto estimado de venda de fêmeas vazias.</span>
                  </div>
                </div>

                {/* Ações de Lote para Descarte (Bottom %) */}
                {(() => {
                  const cPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
                  const totalCount = rankedAnimals.length;
                  const discardThresholdPct = (100 - cPercent) / 100;
                  const discardThresholdIdx = Math.floor(totalCount * discardThresholdPct);
                  const discardList = rankedAnimals.slice(discardThresholdIdx);
                  
                  const countMales = discardList.filter(a => a.sex === 'M').length;
                  const countFemales = discardList.filter(a => a.sex === 'F').length;

                  const maleRevenue = countMales * cullingWeight * kgValue;
                  const femaleRevenue = countFemales * cowCullingValue;
                  const totalRevenue = maleRevenue + femaleRevenue;

                  const semenDoses = Math.floor(totalRevenue / 50);
                  const iatfProtocols = Math.floor(totalRevenue / 90);
                  const eliteHeifers = Math.floor(totalRevenue / 6000);

                  return (
                    <>
                      <span className="block text-[9.5px] uppercase font-black text-rose-300 tracking-wider mb-2">
                        Ações e Ordens de Manejo em Lote (Bottom {cPercent}%)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[9.5px] mb-3">
                        <button
                          onClick={() => exportFieldCullingOrderCSV('abate')}
                          className="bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 rounded py-1.5 px-2 font-bold text-center transition flex items-center justify-center gap-1 active:scale-[0.98] cursor-help"
                          title={`Critério de Abate Comercial: Destinado a animais do percentil inferior (Bottom ${cPercent}%) com pior musculatura e crescimento aditivo. A eliminação imediata evita o consumo ineficiente de pastagem e cessa o custo de manutenção de indivíduos improdutivos.`}
                        >
                          <Download className="w-3 h-3" /> Abate Comercial
                        </button>
                        <button
                          onClick={() => exportFieldCullingOrderCSV('castracao')}
                          className="bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 border border-amber-800/60 rounded py-1.5 px-2 font-bold text-center transition flex items-center justify-center gap-1 active:scale-[0.98] cursor-help"
                          title={`Critério de Castração Campo: Aplicado a machos inteiros de baixo mérito genético aditivo (Bottom ${cPercent}%). A castração sistemática no curral de manejo previne a reprodução indesejada e acidentes de cobertura, dociliza o lote de recria e estimula a deposição precoce de gordura subcutânea (EGS).`}
                        >
                          <Download className="w-3 h-3" /> Castração Campo
                        </button>
                        <button
                          onClick={() => exportFieldCullingOrderCSV('venda_leilao')}
                          className="bg-indigo-950/40 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-800/60 rounded py-1.5 px-2 font-bold text-center transition flex items-center justify-center gap-1 active:scale-[0.98] cursor-help"
                          title={`Critério de Venda / Leilão: Indicado para fêmeas improdutivas, descartes precoces ou matrizes com DEPs de habilidade materna deficientes. A venda em leilões comerciais de cria/recria/engorda converte animais indesejáveis em capital líquido para reinvestimento em genética superior.`}
                        >
                          <Download className="w-3 h-3" /> Venda / Leilão
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {/* CALCULADORA REINVESTIMENTO */}
                        <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-lg p-3 space-y-2 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center gap-1.5 text-emerald-300 mb-1.5">
                              <Sliders className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                              <span className="text-[10px] font-black uppercase tracking-wider">Calculadora de Faturamento</span>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2 text-[9px] text-slate-300 border-b border-emerald-800/60 pb-1.5 mb-2">
                              <div>
                                <span className="block text-slate-400">Descarte Fêmeas:</span>
                                <span className="font-mono font-bold text-slate-100">R$ {femaleRevenue.toLocaleString('pt-BR')}</span>
                              </div>
                              <div>
                                <span className="block text-slate-400">Descarte Machos:</span>
                                <span className="font-mono font-bold text-slate-100">R$ {maleRevenue.toLocaleString('pt-BR')}</span>
                              </div>
                            </div>

                            <div className="flex justify-between items-center bg-slate-900 px-2 py-1.5 rounded border border-emerald-800/60 mb-2">
                              <span className="text-[9.5px] font-bold text-emerald-200">Capital Recuperado:</span>
                              <span className="text-xs font-black font-mono text-emerald-300">R$ {totalRevenue.toLocaleString('pt-BR')}</span>
                            </div>
                          </div>

                          {totalRevenue > 0 ? (
                            <div className="text-[8.5px] text-slate-300 leading-normal bg-slate-900/80 p-2 rounded border border-emerald-800/60">
                              <span className="font-extrabold text-emerald-300 uppercase block tracking-wider text-[7.5px] mb-1">Poder de Reinvestimento Genético:</span>
                              <ul className="space-y-0.5 list-disc pl-3 text-slate-200 font-semibold">
                                <li>🧬 {semenDoses} doses Sêmen Elite (touros de ponta)</li>
                                <li>🏥 {iatfProtocols} protocolos IATF completos</li>
                                {eliteHeifers > 0 && <li>🐂 {eliteHeifers} Novilhas de Elite</li>}
                              </ul>
                            </div>
                          ) : (
                            <div className="text-[8px] text-slate-500 italic text-center py-2">Sem animais no descarte para reinvestimento.</div>
                          )}
                        </div>

                        {/* Critérios Explicativos para o Bottom % */}
                        <div className="bg-rose-950/30 border border-rose-800/50 rounded-lg p-3 flex flex-col justify-between">
                          <div>
                            <span className="block text-[9.5px] font-bold text-rose-300 uppercase tracking-wider mb-2 flex items-center gap-1">
                              <HelpCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" /> Descarte Técnico:
                            </span>
                            <ul className="text-[8.5px] text-slate-300 space-y-1.5 leading-relaxed">
                              <li>• <strong className="text-rose-200">Limiar Matemático:</strong> Filtro automático do percentil inferior (piores {cPercent}%) ordenado decrescentemente pelo Índice de Seleção.</li>
                              <li>• <strong className="text-rose-200">Manejo Direcionado:</strong> Exporta planilha de curral com Brinco, Nome, Sexo, Lote, Índice e Consanguinidade (<span className="font-serif italic">F</span>).</li>
                              <li>• <strong className="text-rose-200">Objetivo:</strong> Eliminar alelos desfavoráveis, reter recursos alimentares e elevar o mérito genético do plantel.</li>
                            </ul>
                          </div>
                          <span className="text-[7.5px] text-slate-400 block mt-2 pt-2 border-t border-rose-800/40">Evita prejuízos com animais improdutivos.</span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* CARD 2: Filtros Combinados para Descarte Estratégico (Zootécnico) */}
          {(decisionTab === 'all' || decisionTab === 'filters') && (
            <div id="card-filtros-restricoes" className={`bg-slate-900/90 p-4.5 rounded-lg border border-slate-800/80 flex flex-col justify-between shadow-xl space-y-3.5 ${decisionTab === 'all' ? 'xl:col-span-2' : 'w-full'}`}>
              <div>
                {/* Header & Sub-Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                    <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide flex items-center">
                      <span>2. Filtros Combinados para Descarte Estratégico (Zootécnico)</span>
                      <InfoTooltip 
                        title="Descarte Estratégico Zootécnico"
                        content="Motor multicritério para identificação e apartação precisa de animais sub-padrão, consanguíneos ou com defeitos genéticos."
                        theory="O descarte estratégico combinado acelera a resposta à seleção aumentando o diferencial de seleção (S) e eliminando alelos desfavoráveis, reduzindo a variância indesejada e prevenindo a depressão endogâmica."
                        practice="Selecione os gatilhos zootécnicos desejados (índice, endogamia, DEPs críticas) e visualize o lote apartado com estimativa econômica e romaneio de curral."
                      />
                    </h4>
                  </div>

                  {/* Sub-tab switcher */}
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setCard2SubTab('triggers')}
                      className={`px-2.5 py-1 rounded font-bold transition cursor-pointer flex items-center gap-1 ${
                        card2SubTab === 'triggers' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Sliders className="w-3 h-3" />
                      Gatilhos & Critérios
                    </button>
                    <button
                      type="button"
                      onClick={() => setCard2SubTab('diagnostic')}
                      className={`px-2.5 py-1 rounded font-bold transition cursor-pointer flex items-center gap-1 ${
                        card2SubTab === 'diagnostic' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Activity className="w-3 h-3" />
                      Diagnóstico & Lote ({strategicCullEvaluation.stats.totalCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCard2SubTab('safety')}
                      className={`px-2.5 py-1 rounded font-bold transition cursor-pointer flex items-center gap-1 ${
                        card2SubTab === 'safety' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <ShieldAlert className="w-3 h-3" />
                      Travas & Acurácia
                    </button>
                  </div>
                </div>

                {/* TAB 1: GATILHOS & CRITÉRIOS DE DESCARTE COMBINADO */}
                {card2SubTab === 'triggers' && (
                  <div className="space-y-3.5">
                    {/* Atalhos Rápidos de Manejo (Presets) */}
                    <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-slate-300 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-amber-400" />
                          <span>Atalhos Rápidos de Manejo (Presets Zootécnicos):</span>
                        </span>
                        <span className="text-[9px] text-slate-400">1-Clique para configurar</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[9.5px]">
                        <button
                          type="button"
                          onClick={() => {
                            setAdvFilterMode('or');
                            setAdvFilterBottomEnabled(true);
                            setAdvFilterBottomPct(20);
                            setAdvFilterInbreedingEnabled(false);
                            setAdvFilterSex('all');
                            setAdvFilterTraits({
                              pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                              pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                              pe: { enabled: false, operator: 'less_than', val: 0 },
                              aol: { enabled: false, operator: 'less_than', val: 0 },
                              egs: { enabled: false, operator: 'less_than', val: 0 }
                            });
                          }}
                          className={`p-1.5 rounded border font-semibold transition cursor-pointer text-left flex flex-col justify-between ${
                            advFilterBottomEnabled && advFilterBottomPct === 20 && !advFilterInbreedingEnabled && advFilterSex === 'all'
                              ? 'bg-amber-950/80 border-amber-600 text-amber-200'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span className="font-bold text-slate-100 flex items-center gap-1">🎯 Padrão 20%</span>
                          <span className="text-[8px] text-slate-400">Bottom 20% do Índice</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setAdvFilterMode('or');
                            setAdvFilterBottomEnabled(true);
                            setAdvFilterBottomPct(20);
                            setAdvFilterInbreedingEnabled(false);
                            setAdvFilterSex('F');
                            setAdvFilterTraits({
                              pesoDesmame: { enabled: true, operator: 'less_than', val: 0 },
                              pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                              pe: { enabled: false, operator: 'less_than', val: 0 },
                              aol: { enabled: false, operator: 'less_than', val: 0 },
                              egs: { enabled: false, operator: 'less_than', val: 0 }
                            });
                          }}
                          className={`p-1.5 rounded border font-semibold transition cursor-pointer text-left flex flex-col justify-between ${
                            advFilterSex === 'F' && advFilterTraits.pesoDesmame.enabled
                              ? 'bg-rose-950/80 border-rose-600 text-rose-200'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span className="font-bold text-slate-100 flex items-center gap-1">🐄 Matrizes</span>
                          <span className="text-[8px] text-slate-400">Fêmeas + PD &lt; 0 kg</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setAdvFilterMode('or');
                            setAdvFilterBottomEnabled(false);
                            setAdvFilterInbreedingEnabled(true);
                            setAdvFilterInbreeding(6.25);
                            setAdvFilterSex('all');
                            setAdvFilterTraits({
                              pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                              pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                              pe: { enabled: false, operator: 'less_than', val: 0 },
                              aol: { enabled: false, operator: 'less_than', val: 0 },
                              egs: { enabled: false, operator: 'less_than', val: 0 }
                            });
                          }}
                          className={`p-1.5 rounded border font-semibold transition cursor-pointer text-left flex flex-col justify-between ${
                            advFilterInbreedingEnabled && !advFilterBottomEnabled
                              ? 'bg-purple-950/80 border-purple-600 text-purple-200'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span className="font-bold text-slate-100 flex items-center gap-1">🧬 Endogamia</span>
                          <span className="text-[8px] text-slate-400">F &ge; 6.25% (Crítico)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setAdvFilterMode('or');
                            setAdvFilterBottomEnabled(false);
                            setAdvFilterInbreedingEnabled(false);
                            setAdvFilterSex('all');
                            setAdvFilterTraits({
                              pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                              pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                              pe: { enabled: false, operator: 'less_than', val: 0 },
                              aol: { enabled: true, operator: 'less_than', val: 0 },
                              egs: { enabled: true, operator: 'less_than', val: 0 }
                            });
                          }}
                          className={`p-1.5 rounded border font-semibold transition cursor-pointer text-left flex flex-col justify-between ${
                            advFilterTraits.aol.enabled && advFilterTraits.egs.enabled
                              ? 'bg-emerald-950/80 border-emerald-600 text-emerald-200'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <span className="font-bold text-slate-100 flex items-center gap-1">🥩 Carcaça</span>
                          <span className="text-[8px] text-slate-400">AOL &lt; 0 ou EGS &lt; 0</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setAdvFilterMode('or');
                            setAdvFilterBottomEnabled(true);
                            setAdvFilterBottomPct(20);
                            setAdvFilterInbreedingEnabled(false);
                            setAdvFilterInbreeding(6.25);
                            setAdvFilterSex('all');
                            setAdvFilterTraits({
                              pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                              pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                              pe: { enabled: false, operator: 'less_than', val: 0 },
                              aol: { enabled: false, operator: 'less_than', val: 0 },
                              egs: { enabled: false, operator: 'less_than', val: 0 }
                            });
                            setAdvFilterOnlyCullList(false);
                          }}
                          className="p-1.5 rounded border border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-100 hover:bg-slate-800 font-semibold transition cursor-pointer text-center flex items-center justify-center gap-1"
                        >
                          <span>🔄 Resetar</span>
                        </button>
                      </div>
                    </div>

                    {/* Conector Booleano & Sexo Alvo */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Conector Lógico (OU / E) */}
                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-slate-200 block">Lógica Combinatória:</span>
                          <span className="text-[8px] text-slate-400">
                            {advFilterMode === 'or' ? 'Aparta se falhar em QUALQUER critério ativo' : 'Aparta se falhar em TODOS os critérios ativos'}
                          </span>
                        </div>
                        <div className="flex bg-slate-900 p-0.5 rounded border border-slate-700 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setAdvFilterMode('or')}
                            className={`px-2 py-0.5 rounded font-bold cursor-pointer transition ${
                              advFilterMode === 'or' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
                            }`}
                            title="Descarte Rigoroso: Qualquer falha zootécnica dispara o descarte."
                          >
                            OU (Qualquer)
                          </button>
                          <button
                            type="button"
                            onClick={() => setAdvFilterMode('and')}
                            className={`px-2 py-0.5 rounded font-bold cursor-pointer transition ${
                              advFilterMode === 'and' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
                            }`}
                            title="Descarte Conservador: Exige falha simultânea em todos os critérios ativos."
                          >
                            E (Todos)
                          </button>
                        </div>
                      </div>

                      {/* Sexo Alvo */}
                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-slate-200 block">Sexo Alvo do Descarte:</span>
                          <span className="text-[8px] text-slate-400">Restringir descarte a uma categoria</span>
                        </div>
                        <div className="flex bg-slate-900 p-0.5 rounded border border-slate-700 text-[10px]">
                          {(['all', 'M', 'F'] as const).map(s => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setAdvFilterSex(s)}
                              className={`px-2 py-0.5 rounded font-bold cursor-pointer transition ${
                                advFilterSex === s ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {s === 'all' ? 'Ambos' : s === 'M' ? 'Machos' : 'Fêmeas'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Gatilhos de Descarte: Grid de Configuração */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Gatilho 1: Bottom % do Índice */}
                      <div className={`p-2.5 rounded-lg border transition ${
                        advFilterBottomEnabled ? 'bg-slate-950/90 border-amber-800/80' : 'bg-slate-950/40 border-slate-800/60 opacity-75'
                      }`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={advFilterBottomEnabled}
                              onChange={e => setAdvFilterBottomEnabled(e.target.checked)}
                              className="w-3.5 h-3.5 rounded bg-slate-800 border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-slate-200">Gatilho 1: Percentil Inferior do Índice</span>
                          </label>
                          <span className="font-mono text-[10px] font-bold text-amber-300 bg-amber-950/80 px-1.5 py-0.5 rounded border border-amber-800/60">
                            Bottom {advFilterBottomPct}% ({strategicCullEvaluation.stats.reasonsBreakdown.bottomIndex} animais)
                          </span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="50"
                          step="5"
                          disabled={!advFilterBottomEnabled}
                          value={advFilterBottomPct}
                          onChange={e => setAdvFilterBottomPct(Number(e.target.value))}
                          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500 disabled:opacity-30 disabled:cursor-not-allowed"
                        />
                        <div className="flex justify-between text-[8px] text-slate-400 mt-1">
                          <span>5% (Mais Leve)</span>
                          <span>20% (Padrão Zootécnico)</span>
                          <span>50% (Saneamento Forte)</span>
                        </div>
                      </div>

                      {/* Gatilho 2: Consanguinidade Crítica */}
                      <div className={`p-2.5 rounded-lg border transition ${
                        advFilterInbreedingEnabled ? 'bg-slate-950/90 border-rose-800/80' : 'bg-slate-950/40 border-slate-800/60 opacity-75'
                      }`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="flex items-center gap-1.5 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={advFilterInbreedingEnabled}
                              onChange={e => setAdvFilterInbreedingEnabled(e.target.checked)}
                              className="w-3.5 h-3.5 rounded bg-slate-800 border-slate-700 text-rose-500 focus:ring-0 cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-slate-200">Gatilho 2: Consanguinidade Máxima (F)</span>
                          </label>
                          <span className="font-mono text-[10px] font-bold text-rose-300 bg-rose-950/80 px-1.5 py-0.5 rounded border border-rose-800/60">
                            F &ge; {advFilterInbreeding.toFixed(2)}% ({strategicCullEvaluation.stats.reasonsBreakdown.inbreeding} animais)
                          </span>
                        </div>
                        <input
                          type="range"
                          min="1.0"
                          max="15.0"
                          step="0.5"
                          disabled={!advFilterInbreedingEnabled}
                          value={advFilterInbreeding}
                          onChange={e => setAdvFilterInbreeding(Number(e.target.value))}
                          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500 disabled:opacity-30 disabled:cursor-not-allowed"
                        />
                        <div className="flex justify-between text-[8px] text-slate-400 mt-1">
                          <span>3.12% (Estrito)</span>
                          <span>6.25% (FAO Alerta)</span>
                          <span>12.5% (Crítico)</span>
                        </div>
                      </div>
                    </div>

                    {/* Gatilho 3: Matriz de DEPs Críticas */}
                    <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-slate-200 flex items-center gap-1">
                          <Target className="w-3 h-3 text-indigo-400" />
                          <span>Gatilho 3: Travas Zootécnicas de DEPs Críticas (Defeitos / Sub-padrão):</span>
                        </span>
                        <span className="text-[8px] text-slate-400">Ative para eliminar animais com valor genético abaixo do ponto de corte</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                        {[
                          { key: 'pesoDesmame', code: 'PD', name: 'Desmame', unit: 'kg', color: 'indigo', breakdownKey: 'traitPD' as const },
                          { key: 'pesoSobreano', code: 'PS', name: 'Sobreano', unit: 'kg', color: 'purple', breakdownKey: 'traitPS' as const },
                          { key: 'pe', code: 'PE', name: 'Perímetro', unit: 'cm', color: 'emerald', breakdownKey: 'traitPE' as const },
                          { key: 'aol', code: 'AOL', name: 'Carcaça', unit: 'cm²', color: 'amber', breakdownKey: 'traitAOL' as const },
                          { key: 'egs', code: 'EGS', name: 'Acabamento', unit: 'mm', color: 'rose', breakdownKey: 'traitEGS' as const },
                        ].map(t => {
                          const rule = advFilterTraits[t.key] || { enabled: false, operator: 'less_than', val: 0 };
                          const affectedCount = strategicCullEvaluation.stats.reasonsBreakdown[t.breakdownKey] || 0;

                          return (
                            <div
                              key={t.key}
                              className={`p-2 rounded border transition ${
                                rule.enabled ? 'bg-slate-900 border-indigo-700/80 shadow-sm' : 'bg-slate-900/50 border-slate-800/80 opacity-70'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <label className="flex items-center gap-1 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={rule.enabled}
                                    onChange={e => {
                                      setAdvFilterTraits(prev => ({
                                        ...prev,
                                        [t.key]: { ...prev[t.key], enabled: e.target.checked }
                                      }));
                                    }}
                                    className="w-3 h-3 rounded bg-slate-800 border-slate-700 text-indigo-500 focus:ring-0 cursor-pointer"
                                  />
                                  <span className="text-[9.5px] font-bold text-slate-200">{t.code} ({t.name})</span>
                                </label>
                                {rule.enabled && (
                                  <span className="text-[8px] font-mono text-indigo-300 bg-indigo-950 px-1 rounded border border-indigo-800/60">
                                    {affectedCount}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1 pt-1">
                                <select
                                  disabled={!rule.enabled}
                                  value={rule.operator}
                                  onChange={e => {
                                    setAdvFilterTraits(prev => ({
                                      ...prev,
                                      [t.key]: { ...prev[t.key], operator: e.target.value as any }
                                    }));
                                  }}
                                  className="text-[9px] bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-slate-200 focus:outline-none focus:border-indigo-400 disabled:opacity-40"
                                >
                                  <option value="less_than">&lt;</option>
                                  <option value="greater_than">&gt;</option>
                                </select>
                                <input
                                  type="number"
                                  step="0.1"
                                  disabled={!rule.enabled}
                                  value={rule.val}
                                  onChange={e => {
                                    setAdvFilterTraits(prev => ({
                                      ...prev,
                                      [t.key]: { ...prev[t.key], val: Number(e.target.value) }
                                    }));
                                  }}
                                  className="w-full text-[9.5px] font-mono font-bold bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-slate-100 focus:outline-none focus:border-indigo-400 disabled:opacity-40"
                                />
                                <span className="text-[8px] text-slate-400 shrink-0">{t.unit}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: DIAGNÓSTICO & LOTE APARTADO EM TEMPO REAL */}
                {card2SubTab === 'diagnostic' && (
                  <div className="space-y-3.5">
                    {/* Grid de Métricas do Lote */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                        <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Lote Apartado:</span>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-base font-black text-rose-400 font-mono">
                            {strategicCullEvaluation.stats.totalCount}
                          </span>
                          <span className="text-[10px] text-slate-400">animais ({strategicCullEvaluation.stats.pct}%)</span>
                        </div>
                        <span className="text-[7.5px] text-slate-400 block mt-0.5">
                          {strategicCullEvaluation.stats.countMales} Machos • {strategicCullEvaluation.stats.countFemales} Fêmeas
                        </span>
                      </div>

                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                        <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Diferencial de Ganho:</span>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span className="text-base font-black text-emerald-400 font-mono">
                            +{(strategicCullEvaluation.stats.avgIndexRetained - strategicCullEvaluation.stats.avgIndexCull).toFixed(1)}
                          </span>
                          <span className="text-[10px] text-slate-400">pts no rebanho</span>
                        </div>
                        <span className="text-[7.5px] text-slate-400 block mt-0.5">
                          Descarte: {strategicCullEvaluation.stats.avgIndexCull} vs Retidos: {strategicCullEvaluation.stats.avgIndexRetained}
                        </span>
                      </div>

                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                        <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Receita Bruta Estimada:</span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-sm font-black text-emerald-300 font-mono">
                            R$ {strategicCullEvaluation.stats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                          </span>
                        </div>
                        <span className="text-[7.5px] text-slate-400 block mt-0.5">
                          Machos @ R$ {kgValue}/kg • Fêmeas @ R$ {cowCullingValue}
                        </span>
                      </div>

                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                        <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider block">Poder de Reinvestimento:</span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span className="text-sm font-black text-indigo-300 font-mono">
                            ~{strategicCullEvaluation.stats.semenDoses} doses
                          </span>
                        </div>
                        <span className="text-[7.5px] text-slate-400 block mt-0.5">
                          Ou ~{strategicCullEvaluation.stats.iatfProtocols} protocolos completos de IATF
                        </span>
                      </div>
                    </div>

                    {/* Botões de Ação de Apartação */}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setAdvFilterOnlyCullList(!advFilterOnlyCullList)}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                            advFilterOnlyCullList
                              ? 'bg-rose-600 text-white ring-2 ring-rose-500/50'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {advFilterOnlyCullList ? 'Exibindo Apenas Descarte (Isolado no Ranking)' : 'Isolar Animais de Descarte no Ranking'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowApartacaoDetails(!showApartacaoDetails)}
                          className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-amber-400" />
                          {showApartacaoDetails ? 'Ocultar Tabela de Curral' : 'Ver Tabela de Curral'}
                        </button>
                      </div>

                      {/* Exportadores de Romaneio */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => exportFieldCullingOrderCSV('abate')}
                          className="px-2.5 py-1 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-800/80 text-rose-300 text-[9.5px] font-bold transition cursor-pointer flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          Romaneio Abate
                        </button>
                        <button
                          type="button"
                          onClick={() => exportFieldCullingOrderCSV('castracao')}
                          className="px-2.5 py-1 rounded bg-amber-950/80 hover:bg-amber-900 border border-amber-800/80 text-amber-300 text-[9.5px] font-bold transition cursor-pointer flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          Castração
                        </button>
                        <button
                          type="button"
                          onClick={() => exportFieldCullingOrderCSV('venda_leilao')}
                          className="px-2.5 py-1 rounded bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-800/80 text-indigo-300 text-[9.5px] font-bold transition cursor-pointer flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          Leilão
                        </button>
                      </div>
                    </div>

                    {/* Tabela de Visualização Rápida de Apartação de Curral */}
                    {showApartacaoDetails && (
                      <div className="bg-slate-950 rounded-lg border border-slate-800 overflow-hidden">
                        <div className="p-2 bg-slate-900/90 border-b border-slate-800 text-[10px] font-bold text-slate-200 flex justify-between items-center">
                          <span>📋 Lote de Descarte Apartado ({strategicCullEvaluation.culledAnimals.length} animais)</span>
                          <span className="text-[8px] text-slate-400">Ordenado por classificação zootécnica</span>
                        </div>
                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-850">
                          {strategicCullEvaluation.culledAnimals.length === 0 ? (
                            <div className="p-4 text-center text-slate-400 text-[10px]">
                              Nenhum animal atende aos critérios atuais de descarte.
                            </div>
                          ) : (
                            strategicCullEvaluation.culledAnimals.map((item, i) => (
                              <div key={item.animal.id} className="p-2 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-900/50 text-[10px]">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-slate-400 font-bold w-5">#{item.rankIdx + 1}</span>
                                  <span className="font-mono font-black text-slate-100">{item.animal.id}</span>
                                  <span className="text-slate-300">{item.animal.name}</span>
                                  <span className={`px-1.5 py-0.2 rounded text-[8.5px] font-bold ${
                                    item.animal.sex === 'M' ? 'bg-blue-950 text-blue-300' : 'bg-pink-950 text-pink-300'
                                  }`}>
                                    {item.animal.sex === 'M' ? 'Macho' : 'Fêmea'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {item.reasons.map((r, rIdx) => (
                                    <span key={rIdx} className="text-[8px] font-semibold bg-rose-950/80 border border-rose-800/80 text-rose-300 px-1.5 py-0.5 rounded">
                                      {r}
                                    </span>
                                  ))}
                                  <span className="font-mono font-bold text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700">
                                    {item.animal.idxScore.toFixed(1)} pts
                                  </span>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: TRAVAS DE SEGURANÇA & ACURÁCIA ESTATÍSTICA */}
                {card2SubTab === 'safety' && (
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center text-[10px] text-slate-300 mb-1">
                            <span className="font-bold text-slate-200 flex items-center">
                              <span>Acurácia Mínima das DEPs</span>
                              <InfoTooltip 
                                title="Acurácia Mínima das DEPs"
                                content="Limiar estatístico mínimo exigido para as DEPs dos animais exibidos no ranking."
                                theory="A acurácia reflete a confiabilidade da estimativa do valor genético. Aumente para decisões focadas em touros provados."
                                practice="Animais jovens com acurácia inferior ao limiar serão ocultados do rebanho principal."
                              />
                            </span>
                            <span className="font-mono font-bold text-indigo-300 bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-800/60">
                              {(accuracyThreshold * 100).toFixed(0)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="0.0"
                            max="0.90"
                            step="0.05"
                            value={accuracyThreshold}
                            onChange={e => setAccuracyThreshold(Number(e.target.value))}
                            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                          />
                        </div>
                        <span className="text-[7.5px] text-slate-400 block mt-1 leading-tight">Oculta animais jovens com baixa fidedignidade de DEPs estimadas.</span>
                      </div>

                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center text-[10px] text-slate-300 mb-1">
                            <span className="font-bold text-slate-200 flex items-center">
                              <span>Alerta Consanguinidade (F)</span>
                              <InfoTooltip 
                                title="Alerta de Consanguinidade Máxima (F)"
                                content="Limite máximo tolerado de parentesco para disparar avisos e formatações de alerta de endogamia."
                                theory="O acúmulo de consanguinidade reduz a variabilidade e aumenta homozigose deletéria."
                                practice="Recomenda-se 6.25%. Animais acima receberão alertas em vermelho."
                              />
                            </span>
                            <span className="font-mono font-bold text-rose-300 bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800/60">
                              {(inbreedingAlertLimit).toFixed(2)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min="1.0"
                            max="15.0"
                            step="0.5"
                            value={inbreedingAlertLimit}
                            onChange={e => setInbreedingAlertLimit(Number(e.target.value))}
                            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
                          />
                        </div>
                        <span className="text-[7.5px] text-slate-400 block mt-1 leading-tight">Ativa alertas visuais de consanguinidade no rebanho.</span>
                      </div>
                    </div>

                    {/* Guia Zootécnico */}
                    <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-2.5 space-y-2">
                      <span className="block text-[8.5px] font-black text-slate-200 uppercase tracking-wide flex items-center gap-1">
                        <HelpCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0" /> Guia Zootécnico: Decisões de Campo
                      </span>
                      <div className="space-y-1.5 text-[8px] text-slate-300 leading-normal">
                        <div>
                          <strong className="text-indigo-300 block font-bold">A. Filtro por Acurácia Mínima (accuracyThreshold):</strong>
                          <span className="text-slate-400">Evita que seleções de longo prazo (como reter animais de alto custo) sejam baseadas em estimativas provisórias.</span>
                        </div>
                        <div className="border-t border-slate-800 pt-1.5">
                          <strong className="text-rose-300 block font-bold">B. Limite de Alerta de Consanguinidade (inbreedingAlertLimit):</strong>
                          <span className="text-slate-400">Sinaliza indivíduos com parentesco excessivo para evitar acasalamentos em consanguinidade fechada (F &ge; 6.25%).</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CARD 3: Simulação de Progresso Genético (ΔG) - AMPLIADA COM ESCOLHA DE CARACTERÍSTICA */}
          {(decisionTab === 'all' || decisionTab === 'progress') && (
            <div id="card-progresso-genetico" className={`bg-slate-900/90 p-4.5 rounded-lg border border-slate-800/80 flex flex-col justify-between shadow-xl space-y-4 ${decisionTab === 'all' ? 'xl:col-span-2' : 'w-full'}`}>
              <div>
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 mb-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide flex items-center">
                      <span>3. Progresso Genético (&Delta;G)</span>
                      <InfoTooltip 
                        title="Simulador de Progresso Esperado"
                        content="Projeta o ganho genético aditivo anual médio (ΔG) da próxima geração em resposta ao diferencial de seleção aplicado, para o Índice Geral ou qualquer característica individual."
                        theory="Equação de Rendimento Genético: ΔG = (Intensidade (i) * Acurácia (r) * Desvio Padrão Genético (σg)) / Intervalo de Geração (L). Permite avaliar o ganho acumulado por safra."
                        practice="Selecione abaixo a característica desejada para visualizar o histórico de DEPs reais e a projeção de progresso naquela unidade específica."
                      />
                    </h4>
                  </div>
                  {/* Tab Selector Inside Card 3 */}
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setCard4Tab('chart')}
                      className={`px-2 py-1 text-[8.5px] font-bold rounded-md transition cursor-pointer ${
                        card4Tab === 'chart'
                          ? 'bg-slate-800 text-emerald-400 border border-slate-700'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      📈 Gráfico &Delta;G
                    </button>
                    <button
                      type="button"
                      onClick={() => setCard4Tab('formula')}
                      className={`px-2 py-1 text-[8.5px] font-bold rounded-md transition cursor-pointer ${
                        card4Tab === 'formula'
                          ? 'bg-slate-800 text-indigo-400 border border-slate-700'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Equação
                    </button>
                    <button
                      type="button"
                      onClick={() => setCard4Tab('traits')}
                      className={`px-2 py-1 text-[8.5px] font-bold rounded-md transition cursor-pointer ${
                        card4Tab === 'traits'
                          ? 'bg-slate-800 text-indigo-400 border border-slate-700'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Por DEP
                    </button>
                    <button
                      type="button"
                      onClick={() => setCard4Tab('models')}
                      className={`px-2 py-1 text-[8.5px] font-bold rounded-md transition cursor-pointer ${
                        card4Tab === 'models'
                          ? 'bg-slate-800 text-indigo-400 border border-slate-700'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Comparativo
                    </button>
                  </div>
                </div>

                {/* Seletor de Foco do Progresso: Índice Geral vs Características Específicas */}
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 mb-3.5 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-200 uppercase tracking-wider">
                      <Target className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span>Foco da Análise & Projeção:</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-indigo-200 bg-indigo-950/80 px-2.5 py-0.5 rounded-md border border-indigo-700/60 font-bold">
                      <span>{PROGRESS_TRAIT_OPTIONS.find(o => o.key === progressTargetTrait)?.icon}</span>
                      <span>{geneticGainData.label}</span>
                      <span className="text-emerald-400 font-black">({geneticGainData.unit})</span>
                    </div>
                  </div>

                  {/* Grid responsivo sem barra de rolagem */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
                    {PROGRESS_TRAIT_OPTIONS.map(opt => {
                      const isSelected = progressTargetTrait === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setProgressTargetTrait(opt.key)}
                          className={`flex items-center justify-between gap-1 px-2 py-1.5 text-[9px] font-bold rounded-lg transition-all cursor-pointer border text-left ${
                            isSelected
                              ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white border-indigo-400 shadow-sm shadow-indigo-950/60 ring-1 ring-indigo-400/40'
                              : 'bg-slate-900/90 text-slate-300 border-slate-800/80 hover:bg-slate-800 hover:text-white'
                          }`}
                          title={`Ver evolução e ganho esperado para ${opt.label} (${opt.unit})`}
                        >
                          <div className="flex items-center gap-1 truncate">
                            <span className="text-[10px] shrink-0">{opt.icon}</span>
                            <span className="truncate">{opt.shortLabel}</span>
                          </div>
                          <span className={`text-[7.5px] px-1 py-0.5 rounded font-mono shrink-0 ${
                            isSelected ? 'bg-indigo-950/90 text-indigo-200 font-black' : 'bg-slate-950 text-slate-400'
                          }`}>
                            {opt.unit}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Painel de Controle de Intensidade de Seleção (i) - Direto, Limpo & Sem Scroll */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 mb-4 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span className="text-xs font-black text-slate-100 uppercase tracking-wide">
                        Intensidade de Seleção (<span className="font-serif italic">i</span>)
                      </span>
                      <InfoTooltip 
                        title="Intensidade de Seleção (i)"
                        content="Mede quão superior é o grupo de animais selecionados em relação à média geral do rebanho, expresso em unidades de desvio padrão."
                        theory="Dada a proporção p de indivíduos selecionados da curva normal de truncamento, i = φ(z)/p, onde z é o ponto de truncamento z = Φ⁻¹(1-p) e φ(z) é a densidade normal. Quanto menor a proporção p selecionada (ex: Top 5% vs Top 20%), maior a intensidade i e maior o ganho genético ΔG."
                        practice="No rebanho comercial, aumentar a intensidade de seleção significa reter apenas a elite (top p%) para reprodução ou reposição de matrizes."
                      />
                    </div>

                    {/* Resumo Dinâmico em Badge Unificado */}
                    <div className="flex items-center gap-1.5 text-[9.5px]">
                      <span className="font-mono font-extrabold text-indigo-200 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800/80">
                        Top {selectionProportion}%
                      </span>
                      <span className="font-mono font-black text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/80">
                        i = {currentI.toFixed(2)}
                      </span>
                      {currentI >= 2.0 ? (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-purple-950/80 text-purple-300 border border-purple-800/60 uppercase">
                          Elite
                        </span>
                      ) : currentI >= 1.4 ? (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-indigo-950/80 text-indigo-300 border border-indigo-800/60 uppercase">
                          Alta
                        </span>
                      ) : currentI >= 0.9 ? (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 uppercase">
                          Moderada
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-slate-800 text-slate-300 border border-slate-700 uppercase">
                          Suave
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Botões Rápidos de Seleção - Grid sem scrollbar */}
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
                    {[1, 5, 10, 15, 20, 30, 50].map(pct => {
                      const isSelected = selectionProportion === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setSelectionProportion(pct)}
                          className={`py-1 px-1.5 text-[9px] font-bold rounded-lg border transition text-center cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm shadow-indigo-950/60 font-black scale-[1.02]'
                              : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          Top {pct}%
                        </button>
                      );
                    })}
                  </div>

                  {/* Slider de ajuste fino */}
                  <div className="space-y-1 pt-0.5">
                    <input
                      type="range"
                      min="1"
                      max="50"
                      step="1"
                      value={selectionProportion}
                      onChange={e => setSelectionProportion(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                    <div className="flex items-center justify-between text-[8px] text-slate-400 font-mono">
                      <span>Alta Pressão (Top 1% • i=2.67)</span>
                      <span>Moderada (Top 50% • i=0.80)</span>
                    </div>
                  </div>

                  <p className="text-[8.5px] text-slate-400 leading-tight">
                    Retendo os <strong className="text-slate-100 font-mono">Top {selectionProportion}%</strong> melhores animais do rebanho para reprodução/reposição (pressão <strong className="text-emerald-300 font-mono">i = {currentI.toFixed(2)}</strong>).
                  </p>
                </div>

                {card4Tab === 'chart' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[10.5px] text-slate-300 bg-slate-950/80 p-2 rounded-lg border border-slate-800/80 flex-wrap gap-2">
                      <div>
                        <span className="font-bold text-slate-200 block">
                          Evolução de &Delta;G — <span className="text-indigo-300">{geneticGainData.label}</span>:
                        </span>
                        <span className="text-[9px] text-slate-400">
                          Curva de ganho aditivo ao longo das safras/anos sob L = {currentL} anos e i = {currentI.toFixed(2)}.
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[9.5px] font-mono font-bold">
                        <span className="text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                          Top {selectionProportion}% Elite: +{geneticGainData.deltaGSelection} {geneticGainData.unit}/ano
                        </span>
                        <span className="text-rose-300 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-800/60 flex items-center gap-1">
                          <span>Filtro Descarte: +{geneticGainData.deltaGCulling} {geneticGainData.unit}/ano</span>
                          <InfoTooltip 
                            title="Projeção Filtro de Descarte"
                            content="A 'Projeção Filtro de Descarte' estima o ganho genético aditivo anual obtido ao eliminar do rebanho os animais do estrato inferior (ex: bottom 20%), elevando a média dos mantidos."
                            theory="Ao descartar a cauda negativa da curva de distribuição genética, a média dos animais retidos passa a ser superior à média original do grupo (Diferencial de Seleção S > 0). Pela equação de rendimento genético (ΔG = i · r · σg / L), essa elevação se converte em ganho aditivo acumulado transmitido aos descendentes."
                            practice="O descarte estratégico de fêmeas ou machos de baixo valor genético é uma ferramenta prática e de custo zero para acelerar o progresso genético do rebanho mantido na propriedade."
                          />
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-950/90 p-3 rounded-lg border border-slate-800/80">
                      <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={geneticEvolutionChartData} margin={{ top: 10, right: 15, left: 10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                            <XAxis dataKey="period" stroke="#94a3b8" fontSize={9.5} tickLine={false} />
                            <YAxis 
                              stroke="#94a3b8" 
                              fontSize={9.5} 
                              tickLine={false} 
                              domain={['auto', 'auto']}
                              label={{ 
                                value: `Progresso Acumulado (${geneticGainData.unit} / ΔG)`, 
                                angle: -90, 
                                position: 'insideLeft', 
                                style: { textAnchor: 'middle', fontSize: '9px', fill: '#cbd5e1', fontWeight: '700' } 
                              }}
                            />
                            <RechartsTooltip
                              content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  return (
                                    <div className="bg-slate-950 text-white p-2.5 rounded-lg text-xs shadow-lg space-y-1 font-sans border border-slate-800">
                                      <p className="font-bold border-b border-slate-800 pb-1 text-indigo-400">{label}</p>
                                      {data.historico !== undefined && (
                                        <p className="text-sky-300 font-mono text-[11px]">
                                          Média Histórica Real: <strong className="text-white">{data.historico} {geneticGainData.unit}</strong>
                                        </p>
                                      )}
                                      {data.projElite !== undefined && (
                                        <p className="text-emerald-400 font-mono text-[11px]">
                                          Projeção Elite (Top {selectionProportion}%): <strong className="text-white">{data.projElite} {geneticGainData.unit}</strong>
                                          {data.acumuladoElite !== undefined && data.acumuladoElite > 0 && (
                                            <span className="text-[10px] text-emerald-300 ml-1">(+{data.acumuladoElite} {geneticGainData.unit})</span>
                                          )}
                                        </p>
                                      )}
                                      {data.projDescarte !== undefined && (
                                        <p className="text-rose-300 font-mono text-[11px]">
                                          Projeção Descarte: <strong className="text-white">{data.projDescarte} {geneticGainData.unit}</strong>
                                          {data.acumuladoDescarte !== undefined && data.acumuladoDescarte > 0 && (
                                            <span className="text-[10px] text-rose-300 ml-1">(+{data.acumuladoDescarte} {geneticGainData.unit})</span>
                                          )}
                                        </p>
                                      )}
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Legend
                              wrapperStyle={{ fontSize: '10px', paddingTop: '6px' }}
                              iconType="circle"
                            />
                            {geneticEvolutionChartData.some(p => p.historico !== undefined) && (
                              <Line
                                type="monotone"
                                dataKey="historico"
                                name="Histórico Real (Safras)"
                                stroke="#38bdf8"
                                strokeWidth={2.5}
                                dot={{ r: 4, fill: '#38bdf8' }}
                                activeDot={{ r: 6 }}
                              />
                            )}
                            <Line
                              type="monotone"
                              dataKey="projElite"
                              name={`Projeção Reposição Elite (+ΔG Top ${selectionProportion}%)`}
                              stroke="#34d399"
                              strokeWidth={2.5}
                              strokeDasharray="4 4"
                              dot={{ r: 3, fill: '#34d399' }}
                              activeDot={{ r: 5 }}
                            />
                            <Line
                              type="monotone"
                              dataKey="projDescarte"
                              name="Projeção Filtro de Descarte (+ΔG)"
                              stroke="#fb7185"
                              strokeWidth={2}
                              strokeDasharray="3 3"
                              dot={{ r: 3, fill: '#fb7185' }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-800 flex items-center justify-between text-[8px] text-slate-400">
                        <span>📈 Trajetória acumulada do ganho aditivo: &Delta;G_acumulado = t &times; &Delta;G_anual.</span>
                        <span>Acurácia Média: {(geneticGainData.avgAcc * 100).toFixed(1)}% • σg = {geneticGainData.sigmaG} {geneticGainData.unit}</span>
                      </div>
                    </div>
                  </div>
                )}

                {card4Tab === 'formula' && (
                  <div className="space-y-3">
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Estime o ganho genético aditivo anual esperado para <strong className="text-indigo-300">{geneticGainData.label}</strong> utilizando a equação tradicional de progresso:
                    </p>

                    {/* Fórmula */}
                    <div className="bg-slate-950/80 p-2.5 rounded border border-slate-800/80 flex items-center justify-center font-mono text-[10.5px] text-slate-200">
                      <span className="font-serif italic text-xs font-bold mr-1 text-indigo-400">&Delta;G</span> = 
                      <div className="flex flex-col items-center mx-1 text-[10px]">
                        <span className="border-b border-slate-600 pb-0.5 px-2">
                          <span className="font-serif italic font-bold" title="Intensidade de seleção (pelo descarte)">i</span> &times; 
                          <span className="font-serif italic font-bold" title="Desvio padrão genético"> &sigma;<sub>g</sub></span> &times; 
                          <span className="font-serif italic font-bold" title="Acurácia média de seleção"> r<sub>gĝ</sub></span>
                        </span>
                        <span className="pt-0.5 font-bold" title="Intervalo de gerações">L</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[9px] text-slate-300">
                      <div className="bg-slate-950/80 p-2 rounded border border-slate-800/80">
                        <span className="block font-bold text-slate-200">Desvio Genético (<span className="font-serif italic">&sigma;<sub>g</sub></span>):</span>
                        <span className="font-bold text-indigo-400 font-mono text-xs">{geneticGainData.sigmaG} {geneticGainData.unit}</span>
                        <span className="block text-[7.5px] text-slate-400">Variabilidade aditiva da característica</span>
                      </div>
                      <div className="bg-slate-950/80 p-2 rounded border border-slate-800/80">
                        <span className="block font-bold text-slate-200">Acurácia Média (<span className="font-serif italic">r<sub>gĝ</sub></span>):</span>
                        <span className="font-bold text-emerald-400 font-mono text-xs">{(geneticGainData.avgAcc * 100).toFixed(1)}%</span>
                        <span className="block text-[7.5px] text-slate-400">Fidedignidade das estimativas no rebanho</span>
                      </div>
                    </div>

                    {/* Opções de Intervalo de Gerações (L) */}
                    <div className="space-y-2 pt-1">
                      <div className="flex justify-between items-center text-[10px] text-slate-300">
                        <span className="font-bold text-slate-200">Intervalo de Gerações (<span className="font-serif italic">L</span>):</span>
                        <span className="font-mono font-bold text-indigo-300 bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-800/60">{currentL} anos</span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
                        <button
                          type="button"
                          onClick={() => setLOption('custom')}
                          className={`text-[9.5px] font-bold py-1 px-1.5 rounded transition cursor-pointer ${
                            lOption === 'custom'
                              ? 'bg-slate-800 text-indigo-300 shadow-2xs border border-slate-700'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Opção 1: Régua Manual
                        </button>
                        <button
                          type="button"
                          onClick={() => setLOption('calculated')}
                          className={`text-[9.5px] font-bold py-1 px-1.5 rounded transition flex items-center justify-center gap-1 cursor-pointer ${
                            lOption === 'calculated'
                              ? 'bg-slate-800 text-emerald-300 shadow-2xs border border-slate-700'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Opção 2: Calculado BD
                        </button>
                      </div>

                      {lOption === 'custom' ? (
                        <div className="pt-1">
                          <input
                            type="range"
                            min="2.0"
                            max="10.0"
                            step="0.5"
                            value={customL}
                            onChange={e => setCustomL(Number(e.target.value))}
                            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                          />
                          <span className="block text-[7.5px] text-slate-400 mt-1">Tempo médio de renovação do plantel. Reduzir L acelera o ganho anual.</span>
                        </div>
                      ) : (
                        <div className="bg-emerald-950/30 border border-emerald-800/60 p-2 rounded-lg text-[8.2px] text-slate-300 leading-relaxed pt-1.5">
                          <span className="font-bold text-emerald-300 block">Métrica Baseada em Evidências:</span>
                          <p>O intervalo de gerações (<span className="font-serif italic">L</span>) foi calculado dinamicamente com base nas datas de nascimento dos animais e seus respectivos pais registrados no banco de dados.</p>
                          <p className="mt-1 text-emerald-400 font-bold">L Calculado = {calculatedL} anos (com base no rebanho registrado)</p>
                        </div>
                      )}
                    </div>

                    {/* Resultados Cenários */}
                    <div className="border-t border-slate-800 pt-2 text-[9px] space-y-2">
                      <span className="block font-bold text-slate-300 uppercase tracking-wider text-[8px]">
                        Ganhos Anuais Estimados ({geneticGainData.label})
                      </span>
                      {(() => {
                        const cPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
                        return (
                          <div className="grid grid-cols-2 gap-2">
                            <div className="bg-rose-950/40 border border-rose-800/60 p-2 rounded">
                              <span className="text-[7.5px] font-black text-rose-300 uppercase block tracking-wider">Descarte (Bottom {cPercent}%)</span>
                              <span className="text-[11px] font-extrabold text-rose-200 block font-mono">
                                +{geneticGainData.deltaGCulling} <span className="text-[8px] font-normal text-slate-400">{geneticGainData.unit}/ano</span>
                              </span>
                              <span className="text-[7px] text-slate-400 block mt-0.5">Com intensidade de descarte real</span>
                            </div>
                            <div className="bg-emerald-950/40 border border-emerald-800/60 p-2 rounded">
                              <span className="text-[7.5px] font-black text-emerald-300 uppercase block tracking-wider">
                                Elite Reposição (Top {selectionProportion}%)
                              </span>
                              <span className="text-[11px] font-extrabold text-emerald-200 block font-mono">
                                +{geneticGainData.deltaGSelection} <span className="text-[8px] font-normal text-slate-400">{geneticGainData.unit}/ano</span>
                              </span>
                              <span className="text-[7px] text-slate-400 block mt-0.5">Seleção dos top-avaliados (i = {currentI.toFixed(2)})</span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {card4Tab === 'traits' && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-slate-300 leading-tight">
                      Ganho genético aditivo anual esperado <strong className="text-slate-100">por característica individual</strong> com base nas DEPs do lote ativo (clique para focar o gráfico):
                    </p>
                    <div className="space-y-2 bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                      {traitProgressData.map(trait => {
                        const maxVal = Math.max(...traitProgressData.map(t => Math.max(t.progressSelection, 0.01)));
                        const pctSelection = Math.min(100, (trait.progressSelection / maxVal) * 100);
                        const pctCulling = Math.min(100, (trait.progressCulling / maxVal) * 100);
                        const isFocus = progressTargetTrait === trait.key;
                        return (
                          <div 
                            key={trait.key} 
                            onClick={() => setProgressTargetTrait(trait.key)}
                            className={`space-y-1 text-[9.5px] p-1.5 rounded-lg transition cursor-pointer border ${
                              isFocus 
                                ? 'bg-indigo-950/40 border-indigo-600/70 ring-1 ring-indigo-500/30' 
                                : 'border-transparent hover:bg-slate-900/60'
                            }`}
                          >
                            <div className="flex justify-between font-bold text-slate-200">
                              <span className="flex items-center gap-1.5">
                                {isFocus && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                                <span>{trait.label}</span>
                              </span>
                              <span className="font-mono text-indigo-300 font-black">
                                +{trait.progressSelection.toFixed(2)} / +{trait.progressCulling.toFixed(2)} {trait.unit}
                              </span>
                            </div>
                            {/* Dual mini bar chart */}
                            <div className="space-y-0.5">
                              {/* Top (Elite) */}
                              <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                                <div 
                                  className="bg-emerald-500 h-1 rounded-full transition-all duration-500" 
                                  style={{ width: `${pctSelection}%` }} 
                                  title="Reposição de Elites"
                                />
                              </div>
                              {/* Bottom (Culling) */}
                              <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden">
                                <div 
                                  className="bg-rose-500 h-1 rounded-full transition-all duration-500" 
                                  style={{ width: `${pctCulling}%` }} 
                                  title="Filtro de Descarte"
                                />
                              </div>
                            </div>
                            <div className="flex justify-between text-[7.5px] text-slate-400">
                              <span>&sigma;g_dep: {trait.sigma} {trait.unit}</span>
                              <span>Acurácia: {(trait.acc * 100).toFixed(1)}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <span className="block text-[7.5px] text-slate-400 leading-tight">
                      A escala representa <span className="text-emerald-400 font-bold">Elite (Top 20%)</span> e <span className="text-rose-400 font-bold">Descarte (Bottom)</span> em taxa anual. Ganhos estimados de acordo com a herdabilidade empírica e as DEPs reais do lote.
                    </span>
                  </div>
                )}

                {card4Tab === 'models' && (
                  <div className="space-y-2.5">
                    <div className="bg-amber-950/30 border border-amber-800/60 p-2.5 rounded-lg text-[10px] space-y-2 text-slate-300">
                      <span className="font-bold text-amber-300 uppercase block tracking-wider flex items-center gap-1 text-[9px]">
                        <HelpCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        Guia: Por que os resultados de progresso diferem?
                      </span>
                      <p className="leading-relaxed text-[9px]">
                        O progresso nesta aba <strong className="text-slate-100">Análise Genética (Card 4)</strong> e o do <strong className="text-slate-100">Simulador de Progresso Esperado</strong> sob a aba "Simular Efeitos" servem a propósitos distintos e utilizam premissas matemáticas diferentes:
                      </p>
                      
                      <div className="space-y-1.5 text-[8.5px] pl-1">
                        <div>
                          <strong className="text-slate-200 font-bold block">• Análise Genética (Empírico & Instantâneo):</strong>
                          Mede a variabilidade <strong className="text-indigo-300 font-bold">real empírica</strong> do lote atual (<span className="font-mono font-bold">σg</span> calculado dinamicamente no índice e nas DEPs) e a acurácia calculada do seu rebanho ativo. Utiliza a Equação de Rendel & Robertson clássica sem perdas aditivas.
                        </div>
                        <div>
                          <strong className="text-slate-200 font-bold block">• Simulador de Progresso (Teórico & Multi-geracional):</strong>
                          É um modelo populacional simulado de longo prazo. Emprega estimativas <strong className="text-indigo-300 font-bold">teóricas de herdabilidade (h²)</strong> globais, intensidades de seleção customizadas de forma independente para machos e fêmeas e, crucialmente, <strong className="text-rose-400 font-black">deduz a Depressão por Endogamia</strong> (ΔG_real = ΔG_teorico - 2F · depressão) para punir a consanguinidade cumulativa ao longo das gerações.
                        </div>
                      </div>
                    </div>
                    <span className="block text-[7.5px] text-slate-400">
                      Ambos os modelos validam as decisões zootécnicas, sendo o do rebanho focado no presente (lote real) e o do simulador focado na projeção populacional futura.
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CARD 4: VISUALIZAÇÃO DAS DEPS & ANÁLISE GENÉTICA (SELETOR DE CARACTERÍSTICAS) */}
          {(decisionTab === 'all' || decisionTab === 'deps') && (
            <div id="card-analise-genetica-deps" className={`bg-slate-900/90 p-4.5 rounded-lg border border-slate-800/80 flex flex-col justify-between shadow-xl space-y-4 ${decisionTab === 'all' ? 'xl:col-span-2' : 'w-full'}`}>
              {/* Header Bar com Título Prominente e Breadcrumb */}
              <div className="border-b border-slate-800/80 pb-3.5 flex flex-wrap items-center justify-between gap-4 w-full">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 shadow-inner">
                    <Dna className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9.5px] font-extrabold uppercase tracking-widest text-indigo-400 bg-indigo-950/70 px-2 py-0.5 rounded border border-indigo-800/60">
                        Análise Genética &gt; Visualização das DEPs
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide flex items-center">
                        <span>4. Visualização das DEPs & Análise Genética</span>
                        <InfoTooltip
                          title="Visualização das DEPs (Diferença Esperada na Progênie)"
                          content="Painel analítico com as DEPs estimadas pelo modelo BLUP Animal multicaracterístico para cada característica produtiva do plantel."
                          theory="A DEP expressa a metade do valor genético aditivo (BV/2) transmitido aos descendentes. As acurácias BIF quantificam a segurança da estimativa estatística."
                          practice="Selecione as características abaixo para filtrar e controlar a visualização individual de cada DEP e acurácia na tabela de classificação do rebanho."
                        />
                      </h4>
                    </div>
                    <p className="text-[10px] text-slate-300 mt-0.5">
                      Selecione as características para exibição das médias populacionais, acurácias BIF e colunas no ranking de animais.
                    </p>
                  </div>
                </div>

                {/* Quick Action Presets & Count Badge */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-indigo-950/90 border border-indigo-700/80 text-indigo-200 font-mono text-[11px] font-extrabold flex items-center gap-1.5 shadow-md">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                    {Object.values(visibleTraits).filter(Boolean).length} / 5 Características Selecionadas
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      id="btn-select-all-deps"
                      onClick={() => setVisibleTraits({ pesoDesmame: true, pesoSobreano: true, pe: true, aol: true, egs: true })}
                      className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 text-indigo-200 border border-indigo-700/60 transition cursor-pointer flex items-center gap-1.5"
                      title="Selecionar e exibir todas as características"
                    >
                      <Eye className="w-3.5 h-3.5 text-indigo-400" /> Selecionar Todas
                    </button>
                    <button
                      type="button"
                      id="btn-select-growth-deps"
                      onClick={() => setVisibleTraits({ pesoDesmame: true, pesoSobreano: true, pe: false, aol: false, egs: false })}
                      className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition cursor-pointer"
                      title="Selecionar apenas Peso ao Desmame e Sobreano"
                    >
                      Crescimento (PD/PS)
                    </button>
                    <button
                      type="button"
                      id="btn-select-fertility-deps"
                      onClick={() => setVisibleTraits({ pesoDesmame: false, pesoSobreano: false, pe: true, aol: false, egs: false })}
                      className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition cursor-pointer"
                      title="Selecionar apenas Perímetro Escrotal"
                    >
                      Fertilidade (PE)
                    </button>
                    <button
                      type="button"
                      id="btn-select-carcass-deps"
                      onClick={() => setVisibleTraits({ pesoDesmame: false, pesoSobreano: false, pe: false, aol: true, egs: true })}
                      className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition cursor-pointer"
                      title="Selecionar Área de Olho de Lombo e Espessura de Gordura"
                    >
                      Carcaça (AOL/EGS)
                    </button>
                    <button
                      type="button"
                      id="btn-hide-all-deps"
                      onClick={() => setVisibleTraits({ pesoDesmame: false, pesoSobreano: false, pe: false, aol: false, egs: false })}
                      className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-900 text-slate-400 border border-slate-800 transition cursor-pointer flex items-center gap-1.5"
                      title="Ocultar todas as características"
                    >
                      <EyeOff className="w-3.5 h-3.5" /> Limpar
                    </button>
                  </div>
                </div>
              </div>

              {/* 5 Interactive Trait Selection & Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
                {depSummaryStats.map(trait => {
                  const isVisible = !!visibleTraits[trait.key];
                  return (
                    <div
                      key={trait.key}
                      id={`trait-card-select-${trait.key}`}
                      onClick={() => setVisibleTraits(prev => ({ ...prev, [trait.key]: !prev[trait.key] }))}
                      className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer flex flex-col justify-between select-none ${
                        isVisible
                          ? `${trait.bgClass} ${trait.borderClass} ${trait.activeRing} shadow-lg ring-1`
                          : 'bg-slate-950/60 border-slate-800/80 opacity-60 hover:opacity-90 hover:border-slate-700'
                      }`}
                    >
                      {/* Top Row: Checkbox, Code badge, Status */}
                      <div>
                        <div className="flex items-center justify-between gap-1.5 mb-2.5">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isVisible}
                              onChange={e => {
                                e.stopPropagation();
                                setVisibleTraits(prev => ({ ...prev, [trait.key]: e.target.checked }));
                              }}
                              className="rounded text-indigo-500 focus:ring-indigo-500 w-4 h-4 cursor-pointer bg-slate-900 border-slate-700"
                            />
                            <span className={`text-[10.5px] font-black px-2 py-0.5 rounded border uppercase tracking-wider ${trait.badgeClass}`}>
                              {trait.code}
                            </span>
                          </div>
                          <span className={`text-[9.5px] font-extrabold flex items-center gap-1 px-1.5 py-0.5 rounded ${isVisible ? `${trait.text} bg-slate-900/80 border border-slate-800` : 'text-slate-500'}`}>
                            {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {isVisible ? 'Selecionada' : 'Oculta'}
                          </span>
                        </div>

                        {/* Trait Name & Subtitle */}
                        <div className="mb-2.5">
                          <h5 className="text-xs font-bold text-slate-100 leading-snug">{trait.name}</h5>
                          <span className="text-[9.5px] text-slate-400 font-mono">{trait.sub} ({trait.unit})</span>
                        </div>

                        {/* Stats Metrics */}
                        <div className="bg-slate-950/90 rounded-lg p-2.5 border border-slate-800/90 space-y-1.5 text-[9.5px]">
                          <div className="flex justify-between items-center">
                            <span className="text-slate-400">Média DEP:</span>
                            <span className={`font-mono font-extrabold ${trait.avgDep >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {trait.avgDep >= 0 ? `+${trait.avgDep.toFixed(2)}` : trait.avgDep.toFixed(2)} {trait.unit}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-400">Acurácia Média:</span>
                            <span className="font-mono font-bold text-slate-200">
                              {(trait.avgAcc * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-400">Amplitude:</span>
                            <span className="font-mono text-[9px] text-slate-300">
                              {trait.minDep.toFixed(1)} a +{trait.maxDep.toFixed(1)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-[8.5px] text-slate-400 pt-1 border-t border-slate-800/60">
                            <span>DEP &gt; 0:</span>
                            <span className="font-mono font-bold text-slate-300">{trait.positivePct}% do rebanho</span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom selection button */}
                      <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVisibleTraits(prev => ({ ...prev, [trait.key]: !prev[trait.key] }));
                          }}
                          className={`w-full py-1 text-[9.5px] font-bold rounded-lg border transition text-center cursor-pointer flex items-center justify-center gap-1 ${
                            isVisible
                              ? 'bg-indigo-950/80 border-indigo-700/80 text-indigo-200 hover:bg-indigo-900'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                        >
                          {isVisible ? '✓ Característica Ativa' : '+ Selecionar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer helper tip */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] text-slate-400 bg-slate-950/80 px-4 py-2 rounded-lg border border-slate-800/80">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  As características selecionadas acima são exibidas dinamicamente nas colunas da tabela de Classificação do Rebanho.
                </span>
                <span className="text-indigo-300 font-bold font-mono bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800/60">
                  {Object.values(visibleTraits).filter(Boolean).length} de 5 DEPs ativas no ranking
                </span>
              </div>
            </div>
          )}

          </div>
        </div>

          <div className="bg-slate-900/90 p-2.5 rounded-lg border border-slate-800/80 flex flex-wrap gap-2.5 items-center justify-between">
            <div className="flex flex-wrap gap-2 items-center flex-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1">
                <Sliders className="w-3 h-3" /> Filtros
              </span>

              {/* Instant Live Search Box */}
              <div className="relative min-w-[150px] max-w-[220px]">
                <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar ID ou Nome..."
                  value={animalSearchQuery}
                  onChange={e => setAnimalSearchQuery(e.target.value)}
                  className="text-xs bg-slate-950 border border-slate-700 rounded-lg pl-7 pr-2.5 py-1 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-400 w-full"
                />
                {animalSearchQuery && (
                  <button
                    onClick={() => setAnimalSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-xs font-bold"
                  >
                    ✕
                  </button>
                )}
              </div>
              
              <select 
                value={filterTop} 
                onChange={e => setFilterTop(e.target.value as any)}
                className="text-xs bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:border-indigo-400"
              >
                <option value="all">Todo o Rebanho</option>
                <option value="top5">Apenas Top 5% (Elites)</option>
                <option value="top10">Apenas Top 10%</option>
                <option value="top20">Apenas Top 20%</option>
              </select>

              <select 
                value={filterSex} 
                onChange={e => setFilterSex(e.target.value as any)}
                className="text-xs bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:border-indigo-400"
              >
                <option value="all">Ambos os Sexos</option>
                <option value="M">Apenas Machos</option>
                <option value="F">Apenas Fêmeas</option>
                <option value="F_repro">Fêmeas Reprodutivas {">"} 2A</option>
              </select>

              <select 
                value={filterSire} 
                onChange={e => setFilterSire(e.target.value)}
                className="text-xs bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:border-indigo-400 max-w-[130px]"
              >
                <option value="">Linhagem - Todos</option>
                {siresList.map(sire => (
                  <option key={sire} value={sire}>Pai: {sire}</option>
                ))}
              </select>

              {/* Toggle button for advanced filters */}
              <button
                onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition duration-150 flex items-center gap-1.5 cursor-pointer ${
                  showAdvancedFilters || advFilterOnlyCullList || advFilterInbreedingEnabled || advFilterSex !== 'all' || (Object.values(advFilterTraits) as any[]).some(t => t.enabled)
                    ? 'bg-amber-600 border-amber-700 text-white font-extrabold shadow-sm ring-2 ring-amber-500/30'
                    : 'bg-amber-950/60 border-amber-800/80 text-amber-300 hover:bg-amber-900/60 ring-1 ring-amber-500/20'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Descarte Estratégico</span>
                <span className="font-mono text-[9px] bg-black/40 px-1 py-0.2 rounded">
                  {strategicCullEvaluation.stats.totalCount}
                </span>
              </button>
              
              {(filterTop !== 'all' || filterSex !== 'all' || filterSire !== '' || advFilterOnlyCullList || advFilterInbreedingEnabled || advFilterSex !== 'all' || (Object.values(advFilterTraits) as any[]).some(t => t.enabled) || animalSearchQuery !== '') && (
                <button 
                  onClick={() => { 
                    setFilterTop('all'); 
                    setFilterSex('all'); 
                    setFilterSire(''); 
                    setAdvFilterSex('all');
                    setAdvFilterInbreedingEnabled(false);
                    setAdvFilterInbreeding(6.25);
                    setAdvFilterBottomEnabled(true);
                    setAdvFilterBottomPct(20);
                    setAdvFilterOnlyCullList(false);
                    setAdvFilterTraits({
                      pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                      pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                      pe: { enabled: false, operator: 'less_than', val: 0 },
                      aol: { enabled: false, operator: 'less_than', val: 0 },
                      egs: { enabled: false, operator: 'less_than', val: 0 }
                    });
                    setAnimalSearchQuery('');
                  }}
                  className="text-[10px] text-rose-400 font-medium hover:underline cursor-pointer"
                >
                  Limpar Filtros
                </button>
              )}
            </div>

            {/* Pagination / View limit selector */}
            <div className="flex items-center gap-2 self-end sm:self-auto text-[10px] text-slate-400">
              <span className="font-medium">Exibir:</span>
              <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                {[25, 50, 100, 9999].map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => setVisibleAnimalsCount(limit)}
                    className={`px-2 py-0.5 rounded text-[9.5px] font-bold transition cursor-pointer ${
                      visibleAnimalsCount === limit
                        ? 'bg-indigo-600 text-white font-black'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {limit === 9999 ? 'Todos' : limit}
                  </button>
                ))}
              </div>
              <span className="font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-[9.5px]">
                {Math.min(visibleAnimalsCount, filteredRankedAnimals.length)} de {filteredRankedAnimals.length}
              </span>
            </div>
          </div>

          {/* Sub-painel: Filtros Avançados de Descarte Estratégico (Zootécnico) */}
          {showAdvancedFilters && (
            <div className="bg-slate-950/90 border border-amber-900/60 p-3.5 rounded-lg space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-2 text-[10px] font-black text-amber-300 uppercase tracking-wider">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                  <span>Filtros Combinados para Descarte Estratégico (Zootécnico)</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9px] text-slate-300 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    Lote: <strong className="text-rose-400">{strategicCullEvaluation.stats.totalCount}</strong> animais ({strategicCullEvaluation.stats.pct}%)
                  </span>

                  <button
                    type="button"
                    onClick={() => setAdvFilterOnlyCullList(!advFilterOnlyCullList)}
                    className={`text-[9px] font-bold px-2 py-0.5 rounded border transition cursor-pointer flex items-center gap-1 ${
                      advFilterOnlyCullList
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    {advFilterOnlyCullList ? 'Exibindo Apenas Descarte' : 'Isolar Descarte no Ranking'}
                  </button>

                  <button
                    type="button"
                    onClick={() => exportFieldCullingOrderCSV('abate')}
                    className="text-[9px] font-bold px-2 py-0.5 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 transition cursor-pointer flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Romaneio
                  </button>
                </div>
              </div>

              {/* Presets rápidos */}
              <div className="flex items-center gap-1.5 flex-wrap text-[9px]">
                <span className="text-slate-400 font-bold">Presets Rápidos:</span>
                <button
                  type="button"
                  onClick={() => {
                    setAdvFilterMode('or');
                    setAdvFilterBottomEnabled(true);
                    setAdvFilterBottomPct(20);
                    setAdvFilterInbreedingEnabled(false);
                    setAdvFilterSex('all');
                    setAdvFilterTraits({
                      pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                      pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                      pe: { enabled: false, operator: 'less_than', val: 0 },
                      aol: { enabled: false, operator: 'less_than', val: 0 },
                      egs: { enabled: false, operator: 'less_than', val: 0 }
                    });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-semibold cursor-pointer"
                >
                  🎯 Bottom 20%
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdvFilterMode('or');
                    setAdvFilterBottomEnabled(true);
                    setAdvFilterBottomPct(20);
                    setAdvFilterInbreedingEnabled(false);
                    setAdvFilterSex('F');
                    setAdvFilterTraits({
                      pesoDesmame: { enabled: true, operator: 'less_than', val: 0 },
                      pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                      pe: { enabled: false, operator: 'less_than', val: 0 },
                      aol: { enabled: false, operator: 'less_than', val: 0 },
                      egs: { enabled: false, operator: 'less_than', val: 0 }
                    });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-semibold cursor-pointer"
                >
                  🐄 Fêmeas (PD &lt; 0)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdvFilterMode('or');
                    setAdvFilterBottomEnabled(false);
                    setAdvFilterInbreedingEnabled(true);
                    setAdvFilterInbreeding(6.25);
                    setAdvFilterSex('all');
                    setAdvFilterTraits({
                      pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                      pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                      pe: { enabled: false, operator: 'less_than', val: 0 },
                      aol: { enabled: false, operator: 'less_than', val: 0 },
                      egs: { enabled: false, operator: 'less_than', val: 0 }
                    });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-semibold cursor-pointer"
                >
                  🧬 Endogamia F &ge; 6.25%
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdvFilterMode('or');
                    setAdvFilterBottomEnabled(false);
                    setAdvFilterInbreedingEnabled(false);
                    setAdvFilterSex('all');
                    setAdvFilterTraits({
                      pesoDesmame: { enabled: false, operator: 'less_than', val: 0 },
                      pesoSobreano: { enabled: false, operator: 'less_than', val: 0 },
                      pe: { enabled: false, operator: 'less_than', val: 0 },
                      aol: { enabled: true, operator: 'less_than', val: 0 },
                      egs: { enabled: true, operator: 'less_than', val: 0 }
                    });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 font-semibold cursor-pointer"
                >
                  🥩 Carcaça (AOL/EGS &lt; 0)
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                {/* 1. Sex Filter */}
                <div className="flex flex-col gap-1 bg-slate-900/90 p-2 rounded border border-slate-800">
                  <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wide">Sexo Alvo:</label>
                  <select
                    value={advFilterSex}
                    onChange={e => setAdvFilterSex(e.target.value as any)}
                    className="text-[11px] bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">Ambos os Sexos</option>
                    <option value="M">Apenas Machos</option>
                    <option value="F">Apenas Fêmeas</option>
                  </select>
                </div>

                {/* 2. Bottom Index Slider */}
                <div className="flex flex-col gap-1 bg-slate-900/90 p-2 rounded border border-slate-800">
                  <div className="flex justify-between items-center text-[8.5px]">
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={advFilterBottomEnabled}
                        onChange={e => setAdvFilterBottomEnabled(e.target.checked)}
                        className="w-3 h-3 rounded bg-slate-800 border-slate-700 text-amber-500"
                      />
                      <span className="font-bold text-slate-300">Bottom % Índice:</span>
                    </label>
                    <span className="font-mono font-bold text-amber-300">{advFilterBottomPct}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="50"
                    step="5"
                    disabled={!advFilterBottomEnabled}
                    value={advFilterBottomPct}
                    onChange={e => setAdvFilterBottomPct(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-amber-500 disabled:opacity-30"
                  />
                </div>

                {/* 3. Inbreeding (Endogamia) Filter */}
                <div className="flex flex-col gap-1 bg-slate-900/90 p-2 rounded border border-slate-800">
                  <div className="flex justify-between items-center text-[8.5px]">
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={advFilterInbreedingEnabled}
                        onChange={e => setAdvFilterInbreedingEnabled(e.target.checked)}
                        className="w-3 h-3 rounded bg-slate-800 border-slate-700 text-rose-500"
                      />
                      <span className="font-bold text-slate-300">Consanguinidade F &ge;</span>
                    </label>
                    <span className="font-mono font-bold text-rose-300">{advFilterInbreeding.toFixed(2)}%</span>
                  </div>
                  <input
                    type="range"
                    min="1.0"
                    max="15.0"
                    step="0.5"
                    disabled={!advFilterInbreedingEnabled}
                    value={advFilterInbreeding}
                    onChange={e => setAdvFilterInbreeding(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded appearance-none cursor-pointer accent-rose-500 disabled:opacity-30"
                  />
                </div>

                {/* 4. Conector Lógico */}
                <div className="flex flex-col gap-1 bg-slate-900/90 p-2 rounded border border-slate-800">
                  <span className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wide">Conector Lógico:</span>
                  <div className="flex bg-slate-950 p-0.5 rounded border border-slate-700 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setAdvFilterMode('or')}
                      className={`flex-1 py-0.5 rounded font-bold cursor-pointer transition ${
                        advFilterMode === 'or' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      OU (Qualquer)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdvFilterMode('and')}
                      className={`flex-1 py-0.5 rounded font-bold cursor-pointer transition ${
                        advFilterMode === 'and' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      E (Todos)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {filteredRankedAnimals.length === 0 ? (
              <div className="text-center py-10 bg-slate-950/60 rounded-xl border border-slate-800 p-6">
                <p className="text-xs text-slate-300 font-semibold mb-1">Nenhum animal encontrado com os filtros selecionados.</p>
                <p className="text-[10px] text-slate-500">Tente ajustar a busca, o sexo, a linhagem ou os filtros de acurácia.</p>
                {(filterTop !== 'all' || filterSex !== 'all' || filterSire !== '' || animalSearchQuery !== '') && (
                  <button
                    onClick={() => {
                      setFilterTop('all');
                      setFilterSex('all');
                      setFilterSire('');
                      setAnimalSearchQuery('');
                    }}
                    className="mt-3 px-3 py-1 bg-indigo-600/80 hover:bg-indigo-600 text-white rounded text-[10px] font-bold transition cursor-pointer"
                  >
                    Restaurar Filtros Padrão
                  </button>
                )}
              </div>
            ) : (
              filteredRankedAnimals.slice(0, visibleAnimalsCount).map((anim) => {
                const rankIdx = rankedAnimals.findIndex(a => a.id === anim.id); // Must use absolute rank from original array
                const percentile = (rankIdx + 1) / Math.max(1, rankedAnimals.length);
                const baseRank = baseRankMap[anim.id];
                const rankShift = baseRank !== undefined ? baseRank - rankIdx : 0; // Positive = climbed in ranking

                const inbreedingPercent = Number(((anim.f_inbreeding || 0) * 100).toFixed(1));
                const isElite = anim.idxScore >= 110;
                
                const cullingPercent = Number(localStorage.getItem('geno_culling_percent')) || 20;
                const discardThresholdPct = (100 - cullingPercent) / 100;

                let classificationInfo = { label: "Regular", color: "text-slate-300 bg-slate-800/80 border-slate-700" };
                if (percentile <= 0.05) {
                   classificationInfo = { label: "Elite (Top 5%)", color: "text-amber-300 bg-amber-950/80 border-amber-800/60" };
                } else if (percentile <= 0.20) {
                   classificationInfo = { label: "Superior (Top 20%)", color: "text-emerald-300 bg-emerald-950/80 border-emerald-800/60" };
                } else if (percentile >= discardThresholdPct) {
                   classificationInfo = { label: `Descarte (Bottom ${cullingPercent}%)`, color: "text-rose-300 bg-rose-950/80 border-rose-800/60" };
                }
                
                // Friendly translations
                const desmameHabilidade = evaluationEstimates['pesoDesmame']?.[anim.id]?.dep || 0.0;
                const desmameAcc = evaluationEstimates['pesoDesmame']?.[anim.id]?.acc || 0.0;

                const carneHabilidade = evaluationEstimates['pesoSobreano']?.[anim.id]?.dep || 0.0;
                const carneAcc = evaluationEstimates['pesoSobreano']?.[anim.id]?.acc || 0.0;
                
                const fertilidadeHabilidade = evaluationEstimates['pe']?.[anim.id]?.dep || 0.0;
                const fertilidadeAcc = evaluationEstimates['pe']?.[anim.id]?.acc || 0.0;
                
                const carcaçaHabilidade = evaluationEstimates['aol']?.[anim.id]?.dep || 0.0;
                const carcaçaAcc = evaluationEstimates['aol']?.[anim.id]?.acc || 0.0;

                const gorduraHabilidade = evaluationEstimates['egs']?.[anim.id]?.dep || 0.0;
                const gorduraAcc = evaluationEstimates['egs']?.[anim.id]?.acc || 0.0;

                return (
                  <div
                    key={anim.id}
                    className={`border rounded-xl p-3.5 transition duration-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-900/90 hover:border-indigo-500/50 ${
                      inbreedingPercent >= 6.25 ? 'border-rose-900/50 bg-rose-950/20' : isElite ? 'border-amber-900/50 bg-amber-950/20' : 'border-slate-800/80'
                    }`}
                  >
                    <div className="flex gap-3 items-center">
                      <div className="flex flex-col items-center gap-0.5 justify-center shrink-0 w-10">
                        <div className="font-mono text-xs font-extrabold text-slate-300 select-none bg-slate-950 rounded p-1 w-full text-center border border-slate-800">
                          #{rankIdx + 1}
                        </div>
                        {rankShift !== 0 && (
                          <div className={`text-[9px] font-bold flex items-center gap-0.5 leading-none ${rankShift > 0 ? 'text-emerald-400' : 'text-rose-400'}`} title={`Simulação: Alteração de rank devido aos multiplicadores. Movimentou ${Math.abs(rankShift)} posições.`}>
                            {rankShift > 0 ? <ArrowUp className="w-2.5 h-2.5" /> : <ArrowDown className="w-2.5 h-2.5" />}
                            {Math.abs(rankShift)}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-100 font-mono text-xs">{anim.id}</span>
                          <span className="text-[11px] text-slate-200 font-semibold">{anim.name}</span>
                          <button 
                            title="Visualizar Pedigree Interativo"
                            onClick={() => setSelectedPedigreeAnimal(anim)}
                            className="bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-800/60 p-1 rounded transition ml-1"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/></svg>
                          </button>
                          
                          <span 
                            title={
                              classificationInfo.label.includes('Descarte') 
                                ? "Descarte (Bottom 20%): Animais que pertencem aos 20% de menor desempenho no índice. Recomendados para eliminação, abate ou substituição para acelerar o progresso genético e otimizar custos."
                                : classificationInfo.label.includes('Elite')
                                ? "Elite (Top 5%): Animais no percentil superior de 5%. Desempenho excepcional, ideais para acasalamentos dirigidos e produção de sêmen/embriões."
                                : classificationInfo.label.includes('Superior')
                                ? "Superior (Top 20%): Animais com desempenho acima da média do rebanho comercial. Ideais para retenção de fêmeas de reposição."
                                : "Regular: Animais que representam a média padrão estável do rebanho comercial."
                            }
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wide border cursor-help ${classificationInfo.color}`}
                          >
                            {classificationInfo.label.includes('Elite') && <Award className="w-2.5 h-2.5" />}
                            {classificationInfo.label}
                          </span>

                          {/* Recomendação de Brinco Físico de Curral */}
                          <span 
                            title={`Manejo Prático: Recomendação de Brinco Físico de identificação no curral de apartação para facilitação visual da equipe de campo.`}
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase border cursor-help ${
                              classificationInfo.label.includes('Elite')
                                ? 'bg-amber-950/60 text-amber-300 border-amber-800/60'
                                : classificationInfo.label.includes('Superior')
                                ? 'bg-blue-950/60 text-blue-300 border-blue-800/60'
                                : classificationInfo.label.includes('Descarte')
                                ? 'bg-rose-950/60 text-rose-300 border-rose-800/60'
                                : 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${
                              classificationInfo.label.includes('Elite')
                                ? 'bg-amber-400'
                                : classificationInfo.label.includes('Superior')
                                ? 'bg-blue-400'
                                : classificationInfo.label.includes('Descarte')
                                ? 'bg-rose-500'
                                : 'bg-emerald-400'
                            }`} />
                            Brinco {
                              classificationInfo.label.includes('Elite')
                                ? 'Dourado ⭐️'
                                : classificationInfo.label.includes('Superior')
                                ? 'Azul 🟦'
                                : classificationInfo.label.includes('Descarte')
                                ? 'Vermelho 🟥'
                                : 'Verde 🟩'
                            }
                          </span>

                          {/* Badge de Descarte Estratégico (Zootécnico) com Motivos */}
                          {(() => {
                            const cullInfo = strategicCullEvaluation.culledAnimals.find(c => c.animal.id === anim.id);
                            if (!cullInfo) return null;
                            return (
                              <span 
                                title={`Descarte Estratégico Ativo:\n${cullInfo.reasons.join('\n')}`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] font-bold tracking-tight bg-rose-950/90 text-rose-200 border border-rose-700/90 cursor-help"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                                <span>Descarte: {cullInfo.reasons.join(' | ')}</span>
                              </span>
                            );
                          })()}
                        </div>
 
                        {/* Pedigree & friendly indicators */}
                        <div className="flex gap-2 items-center flex-wrap pt-1 text-[10px] text-slate-400">
                          <span>Grau: <strong className="text-slate-200">{Object.entries(anim.breedComp).map(([b, p]) => `${(Number(p) * 100).toFixed(0)}% ${b}`).join('/')}</strong></span>
                          <span>•</span>
                          {(anim.heterozygosity ?? 0) > 0 && (
                            <>
                              <span
                                className="cursor-help border-b border-dashed border-slate-600"
                                title={`Heterozigose Individual: ${((anim.heterozygosity ?? 0) * 100).toFixed(0)}%. Fração de locos gênicos contendo alelos de origens raciais distintas. Promove vigor híbrido (heterozigose).`}
                              >
                                Heterozigose: <strong className="text-indigo-400 font-bold">{((anim.heterozygosity ?? 0) * 100).toFixed(0)}%</strong>
                              </span>
                              <span>•</span>
                            </>
                          )}
                          <span>
                            Consanguinidade: <strong className={inbreedingPercent >= inbreedingAlertLimit ? 'text-rose-400 font-bold' : 'text-slate-200'}>{inbreedingPercent}%</strong>
                          </span>
                          {inbreedingPercent >= inbreedingAlertLimit && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-rose-400 px-1.5 py-0.5 bg-rose-950/60 rounded border border-rose-800/60 uppercase tracking-widest ml-1 animate-pulse" title="⚠️ ALERTA DE ENDOGAMIA LIMITE - Restrição de plantel reprodutivo configurada pelo técnico.">
                              <Flag className="w-3 h-3 fill-rose-500" />
                              Alerta Endogamia ({inbreedingAlertLimit}%)
                            </span>
                          )}
                        </div>

                        {/* Projeção de Retorno Financeiro */}
                        <div className="mt-1 flex items-center gap-1.5 text-[10px]">
                          <span className="text-slate-400">Impacto Econômico:</span>
                          {desmameHabilidade > 0 ? (
                            <span className="font-extrabold text-emerald-300 bg-emerald-950/60 border border-emerald-800/60 px-1.5 py-0.5 rounded text-[9px]" title={`Pelo Peso ao Desmame (+${desmameHabilidade} kg) * Cotação de R$ ${kgValue.toFixed(2)}/kg`}>
                              💰 +R$ {(desmameHabilidade * kgValue).toFixed(2)} por cria
                            </span>
                          ) : desmameHabilidade < 0 ? (
                            <span className="font-extrabold text-rose-300 bg-rose-950/60 border border-rose-800/60 px-1.5 py-0.5 rounded text-[9px]" title={`Depreciação por Peso ao Desmame (${desmameHabilidade} kg) * Cotação de R$ ${kgValue.toFixed(2)}/kg`}>
                              📉 -R$ {Math.abs(desmameHabilidade * kgValue).toFixed(2)} por cria
                            </span>
                          ) : (
                            <span className="font-bold text-slate-400 bg-slate-950/60 border border-slate-800 px-1.5 py-0.5 rounded text-[9px]">
                              R$ 0,00 (Média)
                            </span>
                          )}
                        </div>

                        {/* Nivelamento de Idades (Transparência Científica do Ajuste de P205 / P550) */}
                        {showPhenotypeAjustado && (() => {
                          const stdInfo = getDisplayWeight(anim, 'pesoDesmame', weightConfig);
                          return (
                            <div className="mt-2.5 text-[10px] bg-slate-950/80 border border-slate-800/80 p-2.5 rounded-lg space-y-1 w-full max-w-lg">
                              <div className="flex justify-between items-center text-slate-300">
                                <span className="font-extrabold text-indigo-300 uppercase tracking-wider text-[8px]">Nivelamento Ambiental (Padronização P{stdInfo.targetAge})</span>
                                <span className="font-mono text-indigo-300 bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-800/60 text-[9px] font-bold">Zootecnia de Precisão</span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-300 pt-1">
                                <div>
                                  <span className="block text-slate-400 text-[8px] font-semibold">Observado:</span>
                                  <span className="font-bold text-slate-200">{stdInfo.rawWeight ? `${stdInfo.rawWeight} kg` : 'N/A'}</span>
                                </div>
                                <div>
                                  <span className="block text-slate-400 text-[8px] font-semibold">Peso Nasc (PN):</span>
                                  <span className="font-bold text-slate-200">{stdInfo.pn} kg</span>
                                </div>
                                <div>
                                  <span className="block text-slate-400 text-[8px] font-semibold">Idade Real:</span>
                                  <span className="font-bold text-slate-200">{stdInfo.actualAge} dias</span>
                                </div>
                                <div>
                                  <span className="block text-slate-400 text-[8px] font-semibold">Padronizado (P{stdInfo.targetAge}):</span>
                                  <span className="font-bold text-emerald-400 font-mono">
                                    {stdInfo.displayValue !== null ? `${stdInfo.displayValue.toFixed(1)} kg` : 'N/A'}
                                  </span>
                                </div>
                              </div>
                              <div className="text-[9px] text-slate-400 italic leading-snug mt-1 pt-1 border-t border-dashed border-slate-800">
                                Fórmula Oficial: <span className="font-mono bg-slate-900 text-slate-200 px-1 py-0.5 rounded border border-slate-700">((Obs - PN) / Idade_Dias) * {stdInfo.targetAge} + PN</span>
                              </div>
                            </div>
                          );
                        })()}

                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-stretch sm:self-auto justify-between border-t sm:border-t-0 border-slate-800/80 pt-2 sm:pt-0">
                      {/* Technical values translated simply */}
                      <div className="flex flex-wrap gap-1.5 md:gap-2 text-[10px]">
                        {!visibleTraits.pesoDesmame && !visibleTraits.pesoSobreano && !visibleTraits.pe && !visibleTraits.aol && !visibleTraits.egs && (
                          <span className="text-slate-500 italic text-[9px] self-center">Ocultas pelo seletor</span>
                        )}

                        {visibleTraits.pesoDesmame && (
                          <div
                            className="bg-slate-950/80 border border-slate-800/80 p-1.5 rounded-md text-center cursor-help relative min-w-[53px]"
                            onMouseEnter={() => setShowTooltip(`desmame-${anim.id}`)}
                            onMouseLeave={() => setShowTooltip(null)}
                          >
                            <span className="text-slate-400 block font-bold text-[8px] uppercase leading-none mb-0.5">Desmame</span>
                            <span className="font-bold text-indigo-300 block text-[11px] leading-tight">{desmameHabilidade > 0 ? `+${desmameHabilidade}` : desmameHabilidade} kg</span>
                            <span className="text-slate-400 font-medium text-[8px] block mt-0.5">Acc: {(desmameAcc * 100).toFixed(0)}%</span>
                            {showTooltip === `desmame-${anim.id}` && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 text-[8px] font-normal leading-normal shadow-lg z-50">
                                <strong className="text-emerald-400 block mb-0.5">DEP Peso ao Desmame (PD)</strong>
                                Mede o potencial para crescimento do filhote até a desmama (em kg). Valores maiores indicam progênie com maior peso à desmama, elevando a eficiência da fase de cria. Eleva a lucratividade do criador.
                              </div>
                            )}
                          </div>
                        )}

                        {visibleTraits.pesoSobreano && (
                          <div
                            className="bg-slate-950/80 border border-slate-800/80 p-1.5 rounded-md text-center cursor-help relative min-w-[53px]"
                            onMouseEnter={() => setShowTooltip(`carne-${anim.id}`)}
                            onMouseLeave={() => setShowTooltip(null)}
                          >
                            <span className="text-slate-400 block font-bold text-[8px] uppercase leading-none mb-0.5">Sobreano</span>
                            <span className="font-bold text-indigo-300 block text-[11px] leading-tight">{carneHabilidade > 0 ? `+${carneHabilidade}` : carneHabilidade} kg</span>
                            <span className="text-slate-400 font-medium text-[8px] block mt-0.5">Acc: {(carneAcc * 100).toFixed(0)}%</span>
                            {showTooltip === `carne-${anim.id}` && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 text-[8px] font-normal leading-normal shadow-lg z-50">
                                <strong className="text-emerald-400 block mb-0.5">DEP Peso ao Sobreano (PS)</strong>
                                Representa o vigor genético para o ganho de peso pós-desmame (em kg). Característica crucial para sistemas de engorda intensiva, confinamento e terminação precoce de bovinos de corte.
                              </div>
                            )}
                          </div>
                        )}

                        {visibleTraits.pe && (
                          <div
                            className="bg-slate-950/80 border border-slate-800/80 p-1.5 rounded-md text-center cursor-help relative min-w-[53px]"
                            onMouseEnter={() => setShowTooltip(`fert-${anim.id}`)}
                            onMouseLeave={() => setShowTooltip(null)}
                          >
                            <span className="text-slate-400 block font-bold text-[8px] uppercase leading-none mb-0.5">Fértil</span>
                            <span className="font-bold text-indigo-300 block text-[11px] leading-tight">{fertilidadeHabilidade > 0 ? `+${fertilidadeHabilidade}` : fertilidadeHabilidade} cm</span>
                            <span className="text-slate-400 font-medium text-[8px] block mt-0.5">Acc: {(fertilidadeAcc * 100).toFixed(0)}%</span>
                            {showTooltip === `fert-${anim.id}` && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 text-[8px] font-normal leading-normal shadow-lg z-50">
                                <strong className="text-emerald-400 block mb-0.5">DEP Perímetro Escrotal (PE)</strong>
                                Indicador indireto clássico de precocidade sexual e fertilidade (em cm). Reprodutores com elevados valores transmitem puberdade mais temporã e fertilidade às filhas e filhos machos.
                              </div>
                            )}
                          </div>
                        )}

                        {visibleTraits.aol && (
                          <div
                            className="bg-slate-950/80 border border-slate-800/80 p-1.5 rounded-md text-center cursor-help relative min-w-[53px]"
                            onMouseEnter={() => setShowTooltip(`carb-${anim.id}`)}
                            onMouseLeave={() => setShowTooltip(null)}
                          >
                            <span className="text-slate-400 block font-bold text-[8px] uppercase leading-none mb-0.5">Carcaça</span>
                            <span className="font-bold text-indigo-300 block text-[11px] leading-tight">{carcaçaHabilidade > 0 ? `+${carcaçaHabilidade}` : carcaçaHabilidade} cm²</span>
                            <span className="text-slate-400 font-medium text-[8px] block mt-0.5">Acc: {(carcaçaAcc * 100).toFixed(0)}%</span>
                            {showTooltip === `carb-${anim.id}` && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 text-[8px] font-normal leading-normal shadow-lg z-50">
                                <strong className="text-emerald-400 block mb-0.5">DEP Área Olho de Lombo (AOL)</strong>
                                Mede a quantidade total de carne vermelha limpa na carcaça (em cm²). Correlaciona-se com a musculatura geral, rendimento de desossa no açougue e conformação física do novilho.
                              </div>
                            )}
                          </div>
                        )}

                        {visibleTraits.egs && (
                          <div
                            className="bg-slate-950/80 border border-slate-800/80 p-1.5 rounded-md text-center cursor-help relative min-w-[53px]"
                            onMouseEnter={() => setShowTooltip(`gord-${anim.id}`)}
                            onMouseLeave={() => setShowTooltip(null)}
                          >
                            <span className="text-slate-400 block font-bold text-[8px] uppercase leading-none mb-0.5">Acabam.</span>
                            <span className="font-bold text-indigo-300 block text-[11px] leading-tight">{gorduraHabilidade > 0 ? `+${gorduraHabilidade}` : gorduraHabilidade} mm</span>
                            <span className="text-slate-400 font-medium text-[8px] block mt-0.5">Acc: {(gorduraAcc * 100).toFixed(0)}%</span>
                            {showTooltip === `gord-${anim.id}` && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 text-[8px] font-normal leading-normal shadow-lg z-50">
                                <strong className="text-emerald-400 block mb-0.5">DEP Espessura de Gordura (EGS)</strong>
                                Mede a capacidade de acabamento de carcaça e deposição de gordura subcutânea (em mm). Garante proteção fria no frigorífico, suculência, sabor e mantenabilidade reprodutiva da vacada.
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Main Index Display */}
                      <div className="text-right">
                        <span className="text-[14px] font-black text-indigo-400 font-mono block">
                          {anim.idxScore}
                        </span>
                        <span className="text-[8px] text-slate-400 block font-bold uppercase tracking-wider">Índice</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {/* Load More Pagination Bar */}
            {filteredRankedAnimals.length > visibleAnimalsCount && (
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 bg-slate-950/80 p-3 rounded-xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400">
                  Exibindo <strong className="text-slate-200">{visibleAnimalsCount}</strong> de <strong className="text-slate-200">{filteredRankedAnimals.length}</strong> animais
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleAnimalsCount(prev => Math.min(prev + 25, filteredRankedAnimals.length))}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    + Carregar mais 25 animais
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleAnimalsCount(9999)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition border border-slate-700 cursor-pointer"
                  >
                    Exibir Todos ({filteredRankedAnimals.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* NATIVE EXQUISITE SVG CHART MODULE FOR TRENDS */}
      {trendData.length >= 2 && chartsElements && (
        <div className="bg-slate-900/90 rounded-xl border border-slate-800/80 p-6 space-y-5">
          {/* Header & Category Navigator */}
          <div className="border-b border-slate-800/80 pb-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                  Módulo de Gráficos Analíticos e Visualizações Zootécnicas
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Evolução por ano de nascimento (Safra), dispersão fenotípica, endogamia e distribuição Gaussiana do rebanho.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start md:self-auto">
                <span className="text-[10px] text-slate-400">Característica Ativa:</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wide flex items-center gap-1 ${currentTrendTrait.badgeClass}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                  {currentTrendTrait.code} - {currentTrendTrait.name} ({currentTrendTrait.unit})
                </span>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
                <BarChart3 className="w-3.5 h-3.5" /> Visualização:
              </span>
              {[
                { key: 'all', label: 'Todos os Gráficos', icon: Layers },
                { key: 'trend', label: 'Tendência Safra a Safra', icon: TrendingUp },
                { key: 'scatter', label: 'Dispersão & Endogamia', icon: ActivitySquare },
                { key: 'histogram', label: 'Curva de Gauss (Régua)', icon: Sliders },
                { key: 'accuracy', label: 'Acurácia vs DEP', icon: Target },
              ].map(cat => {
                const isCatActive = activeChartCategory === cat.key;
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setActiveChartCategory(cat.key as any)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isCatActive
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                        : 'bg-slate-950 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* BOTÕES DE ESCOLHA DA CARACTERÍSTICA COM SINCRONIZAÇÃO AUTOMÁTICA */}
          <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800/80 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Escolha a Característica para os Gráficos:
                </span>
                <InfoTooltip
                  title="Sincronização Unificada de Características"
                  content="Ao clicar em qualquer característica abaixo, todos os gráficos analíticos (Tendência Safra a Safra, Dispersão Genótipo x Fenótipo e Relação Acurácia x DEP) são recalculados e atualizados instantaneamente."
                  theory="Avaliar a tendência genética individualizada por DEP permite identificar se o ganho genético (ΔG) está acontecendo equilibradamente entre crescimento, fertilidade e carcaça."
                  practice="Alterne entre PD, PS, PE, AOL e EGS para avaliar o progresso por ano de nascimento e a acurácia dos dados observados no campo."
                />
              </div>
              <span className="text-[9.5px] text-indigo-300 font-mono">
                ⚡ Atualização instantânea em 3 gráficos
              </span>
            </div>

            {/* Grid de Botões Interativos de Seleção */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {TREND_TRAIT_OPTIONS.map((trait) => {
                const isSelected = trendTrait === trait.key;
                return (
                  <button
                    key={trait.key}
                    type="button"
                    onClick={() => setTrendTrait(trait.key)}
                    className={`px-3 py-2 rounded-lg border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                      isSelected ? trait.activeClass : trait.inactiveClass
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full mb-1">
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                        isSelected ? 'bg-white/20 border-white/40 text-white' : trait.badgeClass
                      }`}>
                        {trait.code}
                      </span>
                      <span className={`text-[9px] font-mono font-semibold ${isSelected ? 'text-white/90' : 'text-slate-400'}`}>
                        ({trait.unit})
                      </span>
                    </div>
                    <div>
                      <div className={`text-[11px] font-bold leading-tight ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                        {trait.name}
                      </div>
                      <div className={`text-[9px] truncate ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                        {trait.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {(activeChartCategory === 'all' || activeChartCategory === 'trend') && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Chart 1: Average Trait DEP Trend */}
            <div className="border border-slate-800/80 rounded-xl p-4 bg-slate-950/80 cursor-help" title="Prática: Trajetória das Diferenças Esperadas na Progênie. O objetivo é formar uma declividade consistentemente ascendente (Delta G positivo).">
              <div className="flex justify-between items-center mb-3 border-b border-dashed border-indigo-800/60 pb-2">
                <div>
                  <h4 className="text-[11px] font-bold text-indigo-300 block">
                    Evolução Genética: {currentTrendTrait.name} (DEP Média)
                  </h4>
                  <span className="text-[9px] text-slate-400 font-mono">
                    Unidade: {currentTrendTrait.unit} | Progresso Safra a Safra (ΔG)
                  </span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wider ${currentTrendTrait.badgeClass}`}>
                  {currentTrendTrait.code}
                </span>
              </div>
              <div className="relative w-full overflow-hidden flex justify-center">
                <svg
                  width={svgDimensions.width}
                  height={svgDimensions.height}
                  className="max-w-full h-auto text-slate-300 font-mono"
                >
                  {/* Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1.0].map((pct, i) => {
                    const y = svgDimensions.padding + pct * (svgDimensions.height - 2 * svgDimensions.padding);
                    return (
                      <line
                        key={i}
                        x1={svgDimensions.padding}
                        y1={y}
                        x2={svgDimensions.width - svgDimensions.padding}
                        y2={y}
                        stroke="#334155"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Connecting Line */}
                  <path
                    d={chartsElements.depPath}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Dots & Labels */}
                  {chartsElements.depPoints.map((pt, i) => (
                    <g key={i} className="group cursor-pointer">
                      <circle cx={pt.x} cy={pt.y} r="5" fill="#6366f1" stroke="#0f172a" strokeWidth="2" />
                      <text x={pt.x} y={pt.y - 10} textAnchor="middle" className="text-[9px] fill-indigo-300 font-bold">
                        {pt.val > 0 ? `+${pt.val}` : pt.val} {currentTrendTrait.unit}
                      </text>
                      <text x={pt.x} y={svgDimensions.height - 12} textAnchor="middle" className="text-[9px] fill-slate-400 font-semibold">
                        {pt.year}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* Chart 2: Average Inbreeding F Trend */}
            <div className="border border-slate-800/80 rounded-xl p-4 bg-slate-950/80 cursor-help" title="Prática: Indica se acasalamentos muito parentais estão ocorrendo. Teoria: Calculado por algorítmos tabulares de Wright a partir das genealogias iteradas atreladas a equação estrutural de variâncias. F a cima de 6% gera perdas marginais.">
              <div className="flex justify-between items-center mb-3 border-b border-dashed border-rose-800/60 pb-2">
                <div>
                  <h4 className="text-[11px] font-bold text-rose-300 block">
                    Evolução do Índice de Consanguinidade Médio (% F)
                  </h4>
                  <span className="text-[9px] text-slate-400 font-mono">
                    Ideal: Estável ou decrescente (&lt; 6.25%)
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded border border-rose-500/40 bg-rose-500/20 text-rose-300 uppercase tracking-wider">
                  % F Wright
                </span>
              </div>
              <div className="relative w-full overflow-hidden flex justify-center">
                <svg
                  width={svgDimensions.width}
                  height={svgDimensions.height}
                  className="max-w-full h-auto text-slate-300 font-mono"
                >
                  {/* Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1.0].map((pct, i) => {
                    const y = svgDimensions.padding + pct * (svgDimensions.height - 2 * svgDimensions.padding);
                    return (
                      <line
                        key={i}
                        x1={svgDimensions.padding}
                        y1={y}
                        x2={svgDimensions.width - svgDimensions.padding}
                        y2={y}
                        stroke="#334155"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Connecting Line */}
                  <path
                    d={chartsElements.fPath}
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Dots & Labels */}
                  {chartsElements.fPoints.map((pt, i) => (
                    <g key={i} className="group cursor-pointer">
                      <circle cx={pt.x} cy={pt.y} r="5" fill="#f43f5e" stroke="#0f172a" strokeWidth="2" />
                      <text x={pt.x} y={pt.y - 10} textAnchor="middle" className="text-[9px] fill-rose-300 font-bold">
                        {pt.val.toFixed(2)}%
                      </text>
                      <text x={pt.x} y={svgDimensions.height - 12} textAnchor="middle" className="text-[9px] fill-slate-400 font-semibold">
                        {pt.year}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>
    )}

      {/* SCATTER PLOT GRID */}
      {(activeChartCategory === 'all' || activeChartCategory === 'scatter') && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* SCATTER PLOT FOR INDEX VS INBREEDING */}
        {scatterData.length > 0 && (
          <div className="bg-slate-900/90 rounded-xl border border-slate-800/80 p-6 flex flex-col">
            <div className="border-b border-slate-800/80 pb-3 mb-5 flex items-center justify-between cursor-help" title="Prática: Ajuda a identificar animais de alto índice produtivo, mas com consanguinidade alta (canto superior direito). Teoria: Ao avaliar ambos os eixos, o criador equilibra o ganho genético com a preservação da diversidade genética.">
              <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-1.5 border-b border-dashed border-slate-600 w-max">
                <ActivitySquare className="w-4 h-4 text-indigo-400" />
                Relação Índice Produtivo vs Endogamia
              </h3>
            </div>
            <div className="w-full h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 35, left: 55 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} stroke="#64748b" />
                  <XAxis 
                    type="number" 
                    dataKey="inbreeding" 
                    name="Consanguinidade" 
                    unit="%" 
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    label={{ value: "Coeficiente de Consanguinidade (F %)", position: 'bottom', offset: 5, fontSize: 11, fill: '#cbd5e1' }} 
                  />
                  <YAxis 
                    type="number" 
                    dataKey="index" 
                    name="Índice" 
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    label={{ value: "Índice de Produtividade", angle: -90, position: 'insideLeft', offset: 10, fontSize: 11, fill: '#cbd5e1' }}
                  />
                  <RechartsTooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ payload, active }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-xl">
                            <p className="text-xs font-bold text-white mb-1">{data.name}</p>
                            <p className="text-[10px] text-slate-300">Índice: <strong className="text-indigo-400">{data.index}</strong></p>
                            <p className="text-[10px] text-slate-300">Endogamia: <strong className={data.isAlert ? "text-rose-400" : "text-emerald-400"}>{data.inbreeding}%</strong></p>
                            {data.isAlert && (
                              <p className="text-[9px] text-rose-300 mt-1 flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" /> Alerta Crítico
                              </p>
                            )}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine x={6.25} stroke="#f43f5e" strokeDasharray="3 3" />
                  <Scatter 
                    name="Animais" 
                    data={scatterData} 
                    fill="#6366f1"
                    shape={(props: any) => {
                      const { cx, cy, payload } = props;
                      return (
                        <circle 
                          cx={cx} 
                          cy={cy} 
                          r={payload.isAlert ? 6 : 5} 
                          fill={payload.isAlert ? "#f43f5e" : "#6366f1"} 
                          opacity={0.85}
                          stroke="#0f172a"
                          strokeWidth={1.5}
                        />
                      );
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 mt-4 text-[10px] text-slate-400 font-medium pb-2 border-b border-dashed border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-indigo-500 border border-slate-900 shadow-sm block"></span>
                Animal Padrão (F &lt; 6.25%)
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500 border border-slate-900 shadow-sm block"></span>
                Animal Consanguíneo (F &ge; 6.25%)
              </div>
            </div>
          </div>
        )}

        {/* SCATTER PLOT FOR DEP VS PHENOTYPE */}
        {genoPhenoCorrelationData.length > 0 && (
          <div className="bg-slate-900/90 rounded-xl border border-slate-800/80 p-6 flex flex-col">
            <div className="border-b border-slate-800/80 pb-3 mb-5 flex items-center justify-between cursor-help" title="Prática: Permite visualizar a acurácia fenotípica (o quanto o animal parece bom) versus mérito genético (o quanto ele é bom reprodutor).">
              <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-1.5 border-b border-dashed border-slate-600 w-max">
                <ActivitySquare className="w-4 h-4 text-emerald-400" />
                Dispersão: Genótipo vs Fenótipo ({currentTrendTrait.name})
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wide ${currentTrendTrait.badgeClass}`}>
                {currentTrendTrait.code} ({currentTrendTrait.unit})
              </span>
            </div>
            <div className="w-full h-80">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 35, left: 70 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} stroke="#64748b" />
                  <XAxis 
                    type="number" 
                    dataKey="phenotype" 
                    name="Fenótipo" 
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    label={{ value: `Valor Fenotípico Observado (${currentTrendTrait.unit})`, position: 'bottom', offset: 5, fontSize: 11, fill: '#cbd5e1' }} 
                  />
                  <YAxis 
                    type="number" 
                    dataKey="dep" 
                    name="DEP" 
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    label={{ value: `Valor Genético Estimado - DEP (${currentTrendTrait.unit})`, angle: -90, position: 'insideLeft', offset: 12, style: { textAnchor: 'middle' }, fontSize: 11, fill: '#cbd5e1' }}
                  />
                  <RechartsTooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ payload, active }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-xl">
                            <p className="text-xs font-bold text-white mb-1">{data.name}</p>
                            <p className="text-[10px] text-emerald-300">Fenótipo: <strong className="text-white">{data.phenotype} {currentTrendTrait.unit}</strong></p>
                            <p className="text-[10px] text-emerald-300">DEP: <strong className="text-white">{data.dep > 0 ? `+${data.dep}` : data.dep} {currentTrendTrait.unit}</strong></p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Scatter 
                    name="Animais" 
                    data={genoPhenoCorrelationData} 
                    fill="#10b981"
                    shape={(props: any) => {
                      const { cx, cy } = props;
                      return (
                        <circle 
                          cx={cx} 
                          cy={cy} 
                          r={5} 
                          fill="#10b981" 
                          opacity={0.85}
                          stroke="#0f172a"
                          strokeWidth={1.5}
                        />
                      );
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 mt-4 text-[10px] text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500 border border-slate-900 shadow-sm block"></span>
                Correlação Genoma-Fenótipo para: {currentTrendTrait.name} ({currentTrendTrait.code} - {currentTrendTrait.unit})
              </div>
            </div>
          </div>
        )}
      </div>
    )}

      {/* HISTOGRAM PLOT FOR DISTRIBUTION WITH INTERACTIVE SELECTION RULER */}
      {(activeChartCategory === 'all' || activeChartCategory === 'histogram') && histogramData.length > 0 && (
        <div className="bg-slate-900/90 rounded-xl border border-slate-800/80 p-6 space-y-6">
          <div className="border-b border-slate-800/80 pb-3 flex items-center justify-between cursor-help" title="Prática: Ajuda a entender como o rebanho está distribuído segundo o índice. Teoria: A Curva de Gauss natural das distribuições genômicas indica a concentração nos animais intermediários. Focar seleção à direita significa ganho acelerado.">
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-1.5 border-b border-dashed border-slate-600 w-max">
              <ActivitySquare className="w-4 h-4 text-indigo-400" />
              Distribuição de Índice Produtivo (Curva de Gauss)
            </h3>
          </div>

          {/* Régua de Seleção e Métricas */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 bg-slate-950/80 border border-slate-800/80 p-4 rounded-xl" id="interactive-curve-ruler">
            {/* Controle da Régua */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-slate-100 uppercase tracking-wide flex items-center gap-1">
                    <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                    Régua de Seleção & Pressão de Seleção
                  </h4>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Arraste o controle para selecionar a proporção da área da curva de Gauss e calcular o impacto genético real no rebanho.
                  </p>
                </div>

                {/* Seleção de Direção */}
                <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg p-0.5 self-start">
                  <button
                    type="button"
                    onClick={() => setCurveSelectionDir('top')}
                    className={`px-2.5 py-1 text-[9.5px] font-bold rounded-md transition ${
                      curveSelectionDir === 'top'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Top (Melhores)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurveSelectionDir('bottom')}
                    className={`px-2.5 py-1 text-[9.5px] font-bold rounded-md transition ${
                      curveSelectionDir === 'bottom'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    Bottom (Piores)
                  </button>
                </div>
              </div>

              {/* Slider da Régua */}
              <div className="flex items-center gap-3 bg-slate-900 p-3 rounded-lg border border-slate-800 shadow-2xs">
                <span className="text-[10.5px] font-black text-slate-400 w-8 text-right">1%</span>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={curveSelectionPercent}
                  onChange={(e) => setCurveSelectionPercent(Number(e.target.value))}
                  className="flex-1 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 focus:outline-hidden"
                />
                <span className={`text-xs font-black px-2 py-0.5 rounded-md min-w-[52px] text-center border ${
                  curveSelectionDir === 'top' 
                    ? 'text-indigo-300 bg-indigo-950/80 border-indigo-800/60' 
                    : 'text-rose-300 bg-rose-950/80 border-rose-800/60'
                }`}>
                  {curveSelectionPercent}%
                </span>
              </div>
            </div>

            {/* Resultado da Simulação */}
            <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-800 shadow-2xs flex flex-col justify-between">
              <div className="space-y-2">
                <span className="text-[9px] uppercase font-black text-slate-400 tracking-wider block">Impacto Zootécnico da Seleção</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-950 p-2 rounded-md border border-slate-800">
                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">Animais Contidos</span>
                    <span className="text-xs font-black text-slate-100">
                      {curveSelectionStats.selectedCount} <span className="text-[10px] font-medium text-slate-500">/ {rankedAnimals.length}</span>
                    </span>
                  </div>

                  <div className="bg-slate-950 p-2 rounded-md border border-slate-800">
                    <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block">
                      {curveSelectionDir === 'top' ? 'Índice de Corte' : 'Índice Máximo'}
                    </span>
                    <span className={`text-xs font-black ${curveSelectionDir === 'top' ? 'text-indigo-400' : 'text-rose-400'}`}>
                      {curveSelectionStats.cutoffScore}
                    </span>
                  </div>
                </div>
              </div>

              {/* Diferencial de Seleção (S) */}
              <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-1">
                  <span className="text-slate-400 font-medium">Diferencial (<span className="font-serif italic">S</span>):</span>
                  <span className={`font-black ${curveSelectionStats.diffSelection >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {curveSelectionStats.diffSelection >= 0 ? '+' : ''}{curveSelectionStats.diffSelection} pts
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-400">
                  Média Sel: <strong className="text-slate-200">{curveSelectionStats.selectedAvg}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Gráfico da Curva de Gauss / Histograma */}
          <div className="w-full h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={histogramData} margin={{ top: 20, right: 20, bottom: 35, left: 50 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} stroke="#64748b" vertical={false} />
                <XAxis 
                  dataKey="rangeStr" 
                  tick={{ fontSize: 9, fill: '#94a3b8' }}
                  label={{ value: "Intervalo do Índice Produtivo", position: 'bottom', offset: 5, fontSize: 11, fill: '#cbd5e1' }} 
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  label={{ value: "Nº de Animais", angle: -90, position: 'insideLeft', offset: 10, fontSize: 11, fill: '#cbd5e1' }}
                />
                <RechartsTooltip 
                  cursor={{ fill: 'rgba(99, 102, 241, 0.1)' }}
                  content={({ payload, active }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-xl text-slate-100">
                          <p className="text-xs font-bold mb-1 text-indigo-300">Faixa de Índice: {data.rangeStr}</p>
                          <div className="space-y-1 text-[10px]">
                            <p className="text-slate-300">Total na faixa: <strong className="text-white">{data.count}</strong> animais</p>
                            <p className={curveSelectionDir === 'top' ? 'text-emerald-400' : 'text-rose-400'}>
                              Selecionados na Área: <strong>{data.countSelected}</strong>
                            </p>
                            <p className="text-slate-400">Não selecionados: <strong>{data.countUnselected}</strong></p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar 
                  dataKey="countSelected" 
                  stackId="a" 
                  fill={curveSelectionDir === 'top' ? '#10b981' : '#f43f5e'} 
                  name="Selecionados (Área)"
                  radius={[4, 4, 0, 0]}
                />
                <Bar 
                  dataKey="countUnselected" 
                  stackId="a" 
                  fill="#334155" 
                  name="Outros Animais"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Relação Acurácia x DEP */}
      {(activeChartCategory === 'all' || activeChartCategory === 'accuracy') && accDepData.length > 0 && (
        <div className="bg-slate-900/90 rounded-xl border border-slate-800/80 p-6 flex flex-col">
          <div className="border-b border-slate-800/80 pb-3 mb-5 flex items-center justify-between cursor-help" title="Prática e Teoria: Acurácia mede a confiabilidade da DEP. Identifique os reprodutores provados (Acurácia Alta) ou jovens promessas (Acurácia Baixa). É a relação fundamental do risco vs. ganho em Melhoramento Genético.">
            <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wider flex items-center gap-1.5 border-b border-dashed border-slate-600 w-max">
              <ActivitySquare className="w-4 h-4 text-purple-400" />
              Acurácia vs DEP ({currentTrendTrait.name})
            </h3>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wide ${currentTrendTrait.badgeClass}`}>
              {currentTrendTrait.code} ({currentTrendTrait.unit})
            </span>
          </div>
          <div className="w-full h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 35, left: 55 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} stroke="#64748b" />
                <XAxis 
                  type="number" 
                  dataKey="dep" 
                  name="DEP" 
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  label={{ value: `Valor Genético (DEP em ${currentTrendTrait.unit})`, position: 'bottom', offset: 5, fontSize: 11, fill: '#cbd5e1' }} 
                />
                <YAxis 
                  type="number" 
                  dataKey="acc" 
                  name="Acurácia" 
                  unit="%"
                  tick={{ fontSize: 10, fill: '#94a3b8' }}
                  label={{ value: "Acurácia BIF (%)", angle: -90, position: 'insideLeft', offset: 10, fontSize: 11, fill: '#cbd5e1' }}
                />
                <RechartsTooltip 
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ payload, active }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 border border-slate-700 p-3 rounded-lg shadow-xl">
                          <p className="text-xs font-bold text-white mb-1">{data.name}</p>
                          <p className="text-[10px] text-purple-300">DEP {currentTrendTrait.code}: <strong className="text-white">{data.dep > 0 ? `+${data.dep}` : data.dep} {currentTrendTrait.unit}</strong></p>
                          <p className="text-[10px] text-purple-300">Acurácia: <strong className="text-white">{data.acc}%</strong></p>
                          {data.isElite && <p className="text-[9px] text-amber-400 mt-1 uppercase font-bold text-center bg-purple-950 rounded py-0.5"><Award className="w-3 h-3 inline pb-0.5" /> Elite</p>}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter 
                  name="Animais" 
                  data={accDepData} 
                  fill="#a855f7"
                  shape={(props: any) => {
                    const { cx, cy, payload } = props;
                    const r = payload.isElite ? 6 : 4;
                    const fill = payload.isElite ? "#fbbf24" : "#a855f7";
                    return (
                      <circle 
                        cx={cx} 
                        cy={cy} 
                        r={r} 
                        fill={fill} 
                        opacity={payload.isElite ? 1 : 0.7}
                        stroke="#0f172a"
                        strokeWidth={payload.isElite ? 1.5 : 1}
                      />
                    );
                  }}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-center gap-6 mt-4 text-[10px] text-slate-400 font-medium">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-purple-500 border border-slate-900 shadow-sm block opacity-70"></span>
              Regular ({currentTrendTrait.name})
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-400 border border-slate-900 shadow-sm block"></span>
              Animais Elite
            </div>
          </div>
        </div>
      )}
      {/* MODAL PEDIGREE INTERATIVO */}
      {selectedPedigreeAnimal && (
        <PedigreeGraph 
          animal={selectedPedigreeAnimal} 
          animals={animals} 
          onClose={() => setSelectedPedigreeAnimal(null)} 
        />
      )}
    </div>
  );
}
