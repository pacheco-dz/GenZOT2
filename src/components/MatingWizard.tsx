/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import { Animal, SelectionIndexConfig, CustomLote } from '../types';
import { recommendSiresForDam as runRecommender, buildClosedSortedPedigree, computeRelationshipMatrix, calculateSelectionIndex } from '../utils/math';
import { HeartHandshake, AlertTriangle, ShieldCheck, TrendingUp, Sparkles, Scale, Info, Zap, Eye, EyeOff, FileSpreadsheet, HelpCircle, BookOpen, GraduationCap, Award, RotateCcw, Dna, Layers, Grid, Sliders, SlidersHorizontal, Activity, CheckCircle2, XCircle, Lock, Unlock, ArrowRightLeft, ShieldAlert, Binary, Percent, Plus, Pencil, Trash2, FolderPlus, Users, Check, Search, X, Filter, Copy, ChevronDown, ChevronUp, ChevronRight, CheckSquare, Square, Trophy, Target, Tag, BarChart3 } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine, Cell } from 'recharts';
import * as XLSX from 'xlsx';
import ProgenyModal from './ProgenyModal';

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
        className="text-slate-400 hover:text-indigo-400 transition-colors cursor-help inline-flex items-center justify-center p-0.5 ml-1"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {active && (
        <div className={`absolute ${posClass} w-72 bg-slate-900 text-slate-100 rounded-xl p-3 text-xs font-normal leading-relaxed shadow-xl z-50 border border-slate-800 text-left normal-case tracking-normal`}>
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

// Scale factors to normalize DEPs into 0-100 radar chart (where 50 = average/zero)
const traitScales: Record<string, number> = {
  pesoDesmame: 10,
  pesoSobreano: 15,
  pe: 2,
  aol: 4,
  egs: 1.5,
  pesoNascimento: 4,
  gmd: 250,
  marmoreio: 1.2
};

const normalizeDep = (dep: number, traitName: string) => {
  const maxScale = traitScales[traitName] || 10;
  // Mapped from -maxScale..+maxScale to 0..100
  const normalized = ((dep + maxScale) / (2 * maxScale)) * 100;
  return Math.max(0, Math.min(100, normalized));
};

const maxVariances: Record<string, number> = {
  pesoDesmame: 4.5,
  pesoSobreano: 6.5,
  pe: 0.8,
  aol: 1.5,
  egs: 0.6,
  pesoNascimento: 1.8,
  gmd: 150,
  marmoreio: 0.4
};

export interface TraitOption {
  key: string;
  label: string;
  shortKey: string;
  name: string;
  sub: string;
  category: 'Crescimento' | 'Fertilidade' | 'Carcaça' | 'Qualidade';
  unit: string;
  badgeClass: string;
  activeBorder: string;
  activeBg: string;
  textColor: string;
  bg: string;
}

const TRAITS_OPTIONS: TraitOption[] = [
  { 
    key: 'pesoDesmame', 
    label: 'PD (kg)', 
    shortKey: 'PD', 
    name: 'Peso ao Desmame',
    sub: 'Desmame 205d',
    category: 'Crescimento',
    unit: 'kg',
    badgeClass: 'bg-emerald-950/90 border-emerald-700/70 text-emerald-300',
    activeBorder: 'border-emerald-500/70',
    activeBg: 'bg-emerald-950/40',
    textColor: 'text-emerald-400',
    bg: 'bg-emerald-950/90 border-emerald-800/80 text-emerald-200' 
  },
  { 
    key: 'pesoSobreano', 
    label: 'PS (kg)', 
    shortKey: 'PS', 
    name: 'Peso ao Sobreano',
    sub: 'Sobreano 550d',
    category: 'Crescimento',
    unit: 'kg',
    badgeClass: 'bg-indigo-950/90 border-indigo-700/70 text-indigo-300',
    activeBorder: 'border-indigo-500/70',
    activeBg: 'bg-indigo-950/40',
    textColor: 'text-indigo-400',
    bg: 'bg-indigo-950/90 border-indigo-800/80 text-indigo-200' 
  },
  { 
    key: 'pe', 
    label: 'PE (cm)', 
    shortKey: 'PE', 
    name: 'Perímetro Escrotal',
    sub: 'Fertilidade e Precocidade',
    category: 'Fertilidade',
    unit: 'cm',
    badgeClass: 'bg-amber-950/90 border-amber-700/70 text-amber-300',
    activeBorder: 'border-amber-500/70',
    activeBg: 'bg-amber-950/40',
    textColor: 'text-amber-400',
    bg: 'bg-amber-950/90 border-amber-800/80 text-amber-200' 
  },
  { 
    key: 'aol', 
    label: 'AOL (cm²)', 
    shortKey: 'AOL', 
    name: 'Área Olho de Lombo',
    sub: 'Musculosidade Carcaça',
    category: 'Carcaça',
    unit: 'cm²',
    badgeClass: 'bg-cyan-950/90 border-cyan-700/70 text-cyan-300',
    activeBorder: 'border-cyan-500/70',
    activeBg: 'bg-cyan-950/40',
    textColor: 'text-cyan-400',
    bg: 'bg-cyan-950/90 border-cyan-800/80 text-cyan-200' 
  },
  { 
    key: 'egs', 
    label: 'EGS (mm)', 
    shortKey: 'EGS', 
    name: 'Espessura Gordura',
    sub: 'Acabamento Subcutâneo',
    category: 'Carcaça',
    unit: 'mm',
    badgeClass: 'bg-rose-950/90 border-rose-700/70 text-rose-300',
    activeBorder: 'border-rose-500/70',
    activeBg: 'bg-rose-950/40',
    textColor: 'text-rose-400',
    bg: 'bg-rose-950/90 border-rose-800/80 text-rose-200' 
  },
  { 
    key: 'pesoNascimento', 
    label: 'PN (kg)', 
    shortKey: 'PN', 
    name: 'Peso ao Nascimento',
    sub: 'Facilidade de Parto',
    category: 'Crescimento',
    unit: 'kg',
    badgeClass: 'bg-slate-800/90 border-slate-600/70 text-slate-300',
    activeBorder: 'border-slate-400/70',
    activeBg: 'bg-slate-800/40',
    textColor: 'text-slate-300',
    bg: 'bg-slate-950 border-slate-800 text-slate-200' 
  },
  { 
    key: 'gmd', 
    label: 'GMD (g/d)', 
    shortKey: 'GMD', 
    name: 'Ganho Médio Diário',
    sub: 'Desmame ao Sobreano',
    category: 'Crescimento',
    unit: 'g/d',
    badgeClass: 'bg-teal-950/90 border-teal-700/70 text-teal-300',
    activeBorder: 'border-teal-500/70',
    activeBg: 'bg-teal-950/40',
    textColor: 'text-teal-400',
    bg: 'bg-teal-950/90 border-teal-800/80 text-teal-200' 
  },
  { 
    key: 'marmoreio', 
    label: 'Marm. (%)', 
    shortKey: 'MARM', 
    name: 'Marmoreio',
    sub: 'Gordura Intramuscular',
    category: 'Qualidade',
    unit: '%',
    badgeClass: 'bg-fuchsia-950/90 border-fuchsia-700/70 text-fuchsia-300',
    activeBorder: 'border-fuchsia-500/70',
    activeBg: 'bg-fuchsia-950/40',
    textColor: 'text-fuchsia-400',
    bg: 'bg-fuchsia-950/90 border-fuchsia-800/80 text-fuchsia-200' 
  },
];

interface MatingWizardProps {
  animals: Animal[];
  indexConfig: SelectionIndexConfig;
  evaluationEstimates: { [trait: string]: { [id: string]: { dep: number; acc: number } } };
  selectedSpecies?: 'bovino';
  onSelectedSpeciesChange?: (species: 'bovino') => void;
  viewMode?: 'producer' | 'academic';
  onGoToBLUP?: () => void;
  onUpdateAnimal?: (id: string, updatedAnimal: Animal) => void;
  customLotes?: CustomLote[];
  onSaveCustomLote?: (lote: CustomLote) => void;
  onDeleteCustomLote?: (id: string) => void;
}

export default function MatingWizard({ 
  animals, 
  indexConfig, 
  evaluationEstimates,
  selectedSpecies: propSelectedSpecies,
  onSelectedSpeciesChange,
  viewMode = 'producer',
  onGoToBLUP,
  onUpdateAnimal,
  customLotes: customLotesProp,
  onSaveCustomLote: onSaveCustomLoteProp,
  onDeleteCustomLote: onDeleteCustomLoteProp
}: MatingWizardProps) {
  const [localSpecies, setLocalSpecies] = useState<'bovino'>('bovino');
  const selectedSpecies = propSelectedSpecies !== undefined ? propSelectedSpecies : localSpecies;
  const setSelectedSpecies = onSelectedSpeciesChange !== undefined ? onSelectedSpeciesChange : setLocalSpecies;

  // Filter available females and males of selected species
  const availableDams = useMemo(() => animals.filter(a => a.sex === 'F' && a.species === selectedSpecies), [animals, selectedSpecies]);
  const availableSires = useMemo(() => animals.filter(a => a.sex === 'M' && a.species === selectedSpecies), [animals, selectedSpecies]);

  // Fallback internal custom lotes if not passed in props
  const [internalCustomLotes, setInternalCustomLotes] = useState<CustomLote[]>(() => {
    try {
      const saved = localStorage.getItem('genzot_custom_lotes');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  const activeCustomLotes = customLotesProp ?? internalCustomLotes;

  const handleSaveLoteInternal = (lote: CustomLote) => {
    if (onSaveCustomLoteProp) {
      onSaveCustomLoteProp(lote);
    } else {
      setInternalCustomLotes(prev => {
        const idx = prev.findIndex(l => l.id === lote.id);
        const next = idx >= 0 ? prev.map(l => l.id === lote.id ? lote : l) : [...prev, lote];
        localStorage.setItem('genzot_custom_lotes', JSON.stringify(next));
        return next;
      });
    }
  };

  const handleDeleteLoteInternal = (id: string) => {
    if (onDeleteCustomLoteProp) {
      onDeleteCustomLoteProp(id);
    } else {
      setInternalCustomLotes(prev => {
        const next = prev.filter(l => l.id !== id);
        localStorage.setItem('genzot_custom_lotes', JSON.stringify(next));
        return next;
      });
    }
  };

  // Helper to resolve animals (dams) belonging to any lote (custom or automatic)
  const getDamsForLote = useCallback((loteKey: string): Animal[] => {
    if (!loteKey) return [];
    
    // Custom Lote by prefix custom:
    if (loteKey.startsWith('custom:')) {
      const cid = loteKey.replace('custom:', '');
      const found = activeCustomLotes.find(c => c.id === cid);
      if (!found) return [];
      return availableDams.filter(d => found.animalIds.includes(d.id));
    }

    // Custom Lote by direct ID match
    const customById = activeCustomLotes.find(c => c.id === loteKey);
    if (customById) {
      return availableDams.filter(d => customById.animalIds.includes(d.id));
    }

    // Auto Lote by prefix auto:
    if (loteKey.startsWith('auto:')) {
      const autoStr = loteKey.replace('auto:', '');
      return availableDams.filter(d => `${d.rebanho} - ${d.manejo}` === autoStr);
    }

    // Direct rebanho - manejo string match
    return availableDams.filter(d => `${d.rebanho} - ${d.manejo}` === loteKey);
  }, [activeCustomLotes, availableDams]);

  const autoLotesList = useMemo(() => {
    return Array.from(new Set(availableDams.map(d => `${d.rebanho} - ${d.manejo}`))).sort();
  }, [availableDams]);

  // Modal State for Lote Creation & Editing
  const [isLoteModalOpen, setIsLoteModalOpen] = useState(false);
  const [editingLote, setEditingLote] = useState<CustomLote | null>(null);
  const [loteModalName, setLoteModalName] = useState('');
  const [loteModalDesc, setLoteModalDesc] = useState('');
  const [loteModalSelectedDams, setLoteModalSelectedDams] = useState<string[]>([]);
  const [loteModalSearch, setLoteModalSearch] = useState('');
  const [loteModalRebanhoFilter, setLoteModalRebanhoFilter] = useState('');
  const [loteModalBreedFilter, setLoteModalBreedFilter] = useState('');
  const [loteModalTopPercent, setLoteModalTopPercent] = useState<number>(0);
  const [loteModalSortBy, setLoteModalSortBy] = useState<'id' | 'name' | 'index' | 'inbreeding'>('index');

  // Interactive UI view states for Lotes in the main page
  const [showLoteDamsPreview, setShowLoteDamsPreview] = useState(false);
  const [loteSelectorTab, setLoteSelectorTab] = useState<'all' | 'custom' | 'auto'>('all');

  const openCreateLoteModal = () => {
    setEditingLote(null);
    setLoteModalName('');
    setLoteModalDesc('');
    setLoteModalSelectedDams([]);
    setLoteModalSearch('');
    setLoteModalRebanhoFilter('');
    setLoteModalBreedFilter('');
    setLoteModalTopPercent(0);
    setLoteModalSortBy('index');
    setIsLoteModalOpen(true);
  };

  const openEditLoteModal = (lote: CustomLote) => {
    setEditingLote(lote);
    setLoteModalName(lote.name);
    setLoteModalDesc(lote.description || '');
    setLoteModalSelectedDams(lote.animalIds);
    setLoteModalSearch('');
    setLoteModalRebanhoFilter('');
    setLoteModalBreedFilter('');
    setLoteModalTopPercent(0);
    setLoteModalSortBy('index');
    setIsLoteModalOpen(true);
  };

  const handleDuplicateCustomLote = (customId: string) => {
    const customLote = activeCustomLotes.find(c => c.id === customId || `custom:${c.id}` === customId);
    if (!customLote) return;
    const dupId = `lote_${Date.now()}`;
    const newLote: CustomLote = {
      id: dupId,
      name: `${customLote.name} (Cópia)`,
      description: customLote.description ? `${customLote.description} (Duplicado)` : undefined,
      animalIds: [...customLote.animalIds],
      createdAt: new Date().toISOString(),
    };
    handleSaveLoteInternal(newLote);
    setSelectedLote(`custom:${dupId}`);
  };

  const handleSaveModalLote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loteModalName.trim()) {
      alert('Informe um nome para o lote.');
      return;
    }
    if (loteModalSelectedDams.length === 0) {
      alert('Selecione pelo menos uma fêmea para compor o lote.');
      return;
    }

    const loteId = editingLote ? editingLote.id : `lote_${Date.now()}`;
    const newLote: CustomLote = {
      id: loteId,
      name: loteModalName.trim(),
      description: loteModalDesc.trim() || undefined,
      animalIds: loteModalSelectedDams,
      createdAt: editingLote?.createdAt || new Date().toISOString(),
    };

    handleSaveLoteInternal(newLote);
    setSelectedLote(`custom:${loteId}`);
    setIsLoteModalOpen(false);
  };

  const handleDeleteSelectedCustomLote = (customId: string) => {
    const customLote = activeCustomLotes.find(c => c.id === customId || `custom:${c.id}` === customId);
    if (!customLote) return;
    if (confirm(`Tem certeza que deseja excluir o lote personalizado "${customLote.name}"?`)) {
      handleDeleteLoteInternal(customLote.id);
      if (selectedLote === `custom:${customLote.id}` || selectedLote === customLote.id) {
        setSelectedLote('');
      }
    }
  };
  const [matingMode, setMatingMode] = useState<'individual' | 'lote' | 'multitouro'>('individual');
  const batchMode = matingMode === 'lote';

  // Sires selection states for Lote Coletivo
  const [selectedLoteSires, setSelectedLoteSires] = useState<string[]>(() => availableSires.map(s => s.id));
  const [selectedLoteSingleSireId, setSelectedLoteSingleSireId] = useState<string>('');
  const [loteSireSelectionMode, setLoteSireSelectionMode] = useState<'pool' | 'single'>('pool');
  const [loteSireSearch, setLoteSireSearch] = useState<string>('');
  const [loteSireBreedFilter, setLoteSireBreedFilter] = useState<string>('');

  // Sires selection states for IATF Coletivo (multitouro)
  const [selectedMultiBulls, setSelectedMultiBulls] = useState<string[]>(() => availableSires.map(s => s.id));
  const [multiBullSearch, setMultiBullSearch] = useState<string>('');
  const [multiBullBreedFilter, setMultiBullBreedFilter] = useState<string>('');

  const [collectiveResults, setCollectiveResults] = useState<any | null>(null);
  const [maxCowsPerBull, setMaxCowsPerBull] = useState<number>(10);

  const [selectedDamId, setSelectedDamId] = useState('');
  const [selectedSireId, setSelectedSireId] = useState('');
  const [selectedLote, setSelectedLote] = useState('');
  const [presetMode, setPresetMode] = useState<'padrao' | 'ciclo_curto' | 'reposicao'>('padrao');
  const [lambdaPenalty, setLambdaPenalty] = useState<number>(80); // lambda parameter for inbreeding
  const [maxFTolerance, setMaxFTolerance] = useState<number>(6.25); // Hard block for inbreeding %
  const [recommendations, setRecommendations] = useState<any[]>([]);

  // Update sire pools when available sires change
  React.useEffect(() => {
    const sireIds = availableSires.map(s => s.id);
    setSelectedLoteSires(prev => {
      const valid = prev.filter(id => sireIds.includes(id));
      return valid.length > 0 ? valid : sireIds;
    });
    setSelectedMultiBulls(prev => {
      const valid = prev.filter(id => sireIds.includes(id));
      return valid.length > 0 ? valid : sireIds;
    });
  }, [availableSires]);

  // Academic Mode States for Planned Mating
  const [academicSubTab, setAcademicSubTab] = useState<'didactic' | 'traditional'>('didactic');
  const [simulatedF, setSimulatedF] = useState<number>(6.25);
  const [simulatedLambda, setSimulatedLambda] = useState<number>(100);
  const [simulatedDamBreed, setSimulatedDamBreed] = useState<'nelore' | 'angus' | 'f1_ang_nel'>('nelore');
  const [simulatedSireBreed, setSimulatedSireBreed] = useState<'nelore' | 'angus' | 'hereford' | 'senepol'>('angus');
  const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: number }>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);

  const runCollectiveOptimization = () => {
    if (!selectedLote) {
      alert("Selecione um lote de fêmeas!");
      return;
    }
    if (selectedMultiBulls.length === 0) {
      alert("Selecione pelo menos um touro disponível para o IATF Coletivo!");
      return;
    }

    let damsInLote = getDamsForLote(selectedLote);
    if (damsInLote.length === 0) {
      alert("Nenhuma fêmea encontrada no lote selecionado!");
      return;
    }

    const sortedPed = buildClosedSortedPedigree(animals);
    const relationshipResult = computeRelationshipMatrix(sortedPed);
    const A = relationshipResult.A;
    const idxToId = new Map<string, number>();
    relationshipResult.ids.forEach((id, i) => idxToId.set(id, i));

    const siresList = animals.filter(a => selectedMultiBulls.includes(a.id));

    // For each dam, evaluate all selected sires, calculate MSI score, filter out those that exceed maxFTolerance
    const pairingMatrix: any[] = [];

    damsInLote.forEach(dam => {
      const candidates: any[] = [];
      siresList.forEach(sire => {
        let fProj = 0.0;
        const sireIdx = idxToId.get(sire.id);
        const damIdx = idxToId.get(dam.id);

        if (sireIdx !== undefined && damIdx !== undefined) {
          fProj = 0.5 * A[sireIdx][damIdx];
        }

        const fPercent = Number((fProj * 100).toFixed(3));
        if (fPercent > maxFTolerance) {
          return;
        }

        const sireIndexVal = calculateSelectionIndex(sire, effectiveIndexConfig, evaluationEstimates);
        const damIndexVal = calculateSelectionIndex(dam, effectiveIndexConfig, evaluationEstimates);

        const indexProj = Number(((sireIndexVal + damIndexVal) / 2).toFixed(2));
        const msiScore = Number((indexProj - (fProj * lambdaPenalty)).toFixed(4));

        let risk: 'safe' | 'warning' | 'high_risk' = 'safe';
        if (fProj >= 0.0625) {
          risk = 'high_risk';
        } else if (fProj >= 0.03125) {
          risk = 'warning';
        }

        candidates.push({
          sire,
          dam,
          fProj: fPercent,
          indexProj,
          msiScore,
          riskStatus: risk
        });
      });

      // Sort candidates by penalized msiScore descending
      candidates.sort((a, b) => b.msiScore - a.msiScore);
      pairingMatrix.push({
        dam,
        candidates
      });
    });

    // Solve using a capped greedy assignment or Stable-Marriage approximation to distribute bulls
    // Let's keep track of how many cows are assigned to each bull
    const bullCounts: { [sireId: string]: number } = {};
    selectedMultiBulls.forEach(id => { bullCounts[id] = 0; });

    const finalPairings: any[] = [];

    // Simple, elegant capped greedy assignment
    pairingMatrix.forEach(entry => {
      const dam = entry.dam;
      // Find the first candidate whose bull has not reached the cap, otherwise take the next best, or any fallback
      let chosen = entry.candidates.find((c: any) => bullCounts[c.sire.id] < maxCowsPerBull);
      if (!chosen && entry.candidates.length > 0) {
        // Fallback: ignore the cap if all selected bulls are full (since we must pair every cow)
        chosen = entry.candidates[0];
      }

      if (chosen) {
        bullCounts[chosen.sire.id]++;
        
        // Breed Composition projection
        let projectedBreedComp: Record<string, number> = {};
        Object.entries(dam.breedComp).forEach(([b, frac]) => {
          projectedBreedComp[b] = (projectedBreedComp[b] || 0) + (frac as number) * 0.5;
        });
        Object.entries(chosen.sire.breedComp).forEach(([b, frac]) => {
          projectedBreedComp[b] = (projectedBreedComp[b] || 0) + (frac as number) * 0.5;
        });

        const progenyBreedStr = Object.entries(projectedBreedComp)
          .sort((a,b) => b[1] - a[1])
          .map(([b, frac]) => `${b} ${(frac * 100).toFixed(0)}%`)
          .join(' / ');

        finalPairings.push({
          dam,
          sire: chosen.sire,
          fOffspringProj: chosen.fProj,
          indexProj: chosen.indexProj,
          msiScore: chosen.msiScore,
          riskStatus: chosen.riskStatus,
          progenyBreedStr
        });
      }
    });

    // Calculate aggregated results
    const totalDams = finalPairings.length;
    const activeSiresCount = Object.values(bullCounts).filter(c => c > 0).length;
    
    const sumIndexProj = finalPairings.reduce((sum, p) => sum + p.indexProj, 0);
    const avgIndexProj = totalDams > 0 ? Number((sumIndexProj / totalDams).toFixed(2)) : 0;

    const sumFProj = finalPairings.reduce((sum, p) => sum + p.fOffspringProj, 0);
    const avgFProj = totalDams > 0 ? Number((sumFProj / totalDams).toFixed(3)) : 0;

    setCollectiveResults({
      pairings: finalPairings,
      bullDistribution: bullCounts,
      stats: {
        totalDams,
        activeSiresCount,
        avgIndexProj,
        avgFProj
      }
    });
  };

  const exportCollectiveMatingXLSX = () => {
    if (!collectiveResults) return;
    const headers = [
      "ID Matriz", "Nome Matriz", "Composição Matriz", "Rebanho", "Manejo",
      "ID Reprodutor Designado", "Nome Reprodutor", "Raça Reprodutor",
      "Consanguinidade Offspring (F%)", "Status Consanguinidade", "Índice de Seleção Projetado", "Índice Penalizado (MSI)"
    ];

    const data = collectiveResults.pairings.map((p: any) => ({
      "ID Matriz": p.dam.id,
      "Nome Matriz": p.dam.name,
      "Composição Matriz": Object.keys(p.dam.breedComp).join('/'),
      "Rebanho": p.dam.rebanho,
      "Manejo": p.dam.manejo,
      "ID Reprodutor Designado": p.sire.id,
      "Nome Reprodutor": p.sire.name,
      "Raça Reprodutor": Object.keys(p.sire.breedComp).join('/'),
      "Consanguinidade Offspring (F%)": p.fOffspringProj,
      "Status Consanguinidade": p.riskStatus === 'safe' ? 'Seguro' : p.riskStatus === 'warning' ? 'Atenção' : 'Alto Risco',
      "Índice de Seleção Projetado": p.indexProj,
      "Índice Penalizado (MSI)": p.msiScore
    }));

    const worksheet = XLSX.utils.json_to_sheet(data, { header: headers });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Plano_IATF_Coletivo');
    
    // Auto column size adjustments
    const colWidths = headers.map(h => ({ wch: Math.max(h.length + 3, 14) }));
    worksheet['!cols'] = colWidths;

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `plano_acasalamento_IATF_coletivo_${selectedSpecies}_${selectedLote}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmIatfDoses = () => {
    if (!collectiveResults || !collectiveResults.bullDistribution) return;
    if (!onUpdateAnimal) {
      alert('A atualização de animais não está disponível nesta visualização.');
      return;
    }
    
    let updatedCount = 0;
    let totalDosesDeducted = 0;

    Object.entries(collectiveResults.bullDistribution).forEach(([sireId, count]) => {
      const numCows = count as number;
      if (numCows <= 0) return;
      const sireBull = animals.find(a => a.id === sireId);
      if (sireBull && (sireBull.isSemenPurchase || sireBull.semenInfo)) {
        const currentStock = sireBull.semenInfo?.dosesEstoque ?? 0;
        const newStock = Math.max(0, currentStock - numCows);
        onUpdateAnimal(sireBull.id, {
          ...sireBull,
          semenInfo: {
            ...sireBull.semenInfo,
            dosesEstoque: newStock
          }
        });
        updatedCount++;
        totalDosesDeducted += Math.min(currentStock, numCows);
      }
    });

    if (updatedCount > 0) {
      alert(`✅ Execução IATF Confirmada!\n\nForam deduzidas ${totalDosesDeducted} doses de sêmen no estoque do botijão para ${updatedCount} touro(s) de inseminação.`);
    } else {
      alert(`⚠️ Nenhum dos touros alocados no plano de acasalamento possui estoque de sêmen ativo cadastrado.`);
    }
  };
  const [selectedTraitsKeys, setSelectedTraitsKeys] = useState<string[]>(['pesoDesmame', 'pesoSobreano', 'pe', 'aol', 'egs']);
  const [progenyModalData, setProgenyModalData] = useState<{
    sire: Animal;
    dam: Animal;
    fOffspringProj: number;
    riskStatus: 'safe' | 'warning' | 'high_risk';
    msiScore: number;
    indexProj: number;
  } | null>(null);

  const exportMatingRecommendationsXLSX = () => {
    if (recommendations.length === 0) {
      alert("Nenhum acasalamento listado para exportação.");
      return;
    }
    
    const headers = [
      "Ranking",
      "Touro_ID",
      "Touro_Nome",
      "Touro_Composicao_Racial",
      "Matriz_ID",
      "Matriz_Nome",
      "Matriz_Composicao_Racial",
      "Grau_Parentesco_F_Cria_Pct",
      "Status_Risco",
      "Score_MSI_MateSel",
      "Indice_Projetado_Cria"
    ];
    
    const rows = recommendations.map((rec, idx) => {
      const sireObj = animals.find(a => a.id === rec.sireId);
      const sireBreed = sireObj ? Object.keys(sireObj.breedComp).join('/') : '';
      const referenceDamObj = selectedDamObj || (loteTarget ? loteTarget.damsInLote[0] : null);
      const damBreed = referenceDamObj ? Object.keys(referenceDamObj.breedComp).join('/') : '';
      
      const riskLabel = rec.riskStatus === 'high_risk' 
        ? 'Crítico (F >= 6.25%)' 
        : rec.riskStatus === 'warning' 
        ? 'Atenção (F 3.1% - 6.25%)' 
        : 'Seguro';

      return [
        idx + 1,
        rec.sireId,
        rec.sireName,
        sireBreed,
        batchMode ? `LOTE: ${selectedLote}` : selectedDamId,
        batchMode ? 'Várias Matrizes' : (selectedDamObj?.name || ''),
        damBreed,
        `${rec.fOffspringProj}%`,
        riskLabel,
        rec.msiScore,
        rec.indexProj
      ];
    });

    const wsData = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Recomendações");
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `gene_corte_recomendacao_acasalamento_${selectedSpecies}_${batchMode ? 'lote' : 'matriz'}.xlsx`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };



  const effectiveIndexConfig = React.useMemo(() => {
    if (presetMode === 'ciclo_curto') {
      return {
        name: 'Foco em Ciclo Curto',
        weight_pesoDesmame: 0.1,
        weight_pesoSobreano: 0.5,
        weight_pe: 0,
        weight_aol: 0.2,
        weight_egs: 0.2,
      };
    }
    if (presetMode === 'reposicao') {
      return {
        name: 'Reposição de Matrizes',
        weight_pesoDesmame: 0.4,
        weight_pesoSobreano: 0.1,
        weight_pe: 0.5,
        weight_aol: 0,
        weight_egs: 0,
      };
    }
    return indexConfig;
  }, [presetMode, indexConfig]);

  const calculateRecommendations = (
    damId: string, 
    loteStr: string, 
    isBatch: boolean, 
    penalty: number, 
    maxF: number, 
    config: SelectionIndexConfig,
    specificSireId?: string,
    loteSiresPool?: string[],
    loteModeType?: 'pool' | 'single'
  ) => {
    // PRECALCULATE INBREEDING MATRIX HERE TO AVOID 50x CASCADING COMPUTATIONS
    const sortedPed = buildClosedSortedPedigree(animals);
    const result = computeRelationshipMatrix(sortedPed);
    const A = result.A;
    const idxToId = new Map<string, number>();
    result.ids.forEach((id, i) => idxToId.set(id, i));

    if (!isBatch) {
      if (!damId) {
        setRecommendations([]);
        return;
      }
      const dam = animals.find(a => a.id === damId);
      if (dam) {
        if (selectedSireId) {
          const sire = animals.find(a => a.id === selectedSireId);
          if (sire) {
            let fProj = 0.0;
            const sireIdx = idxToId.get(sire.id);
            const damIdx = idxToId.get(dam.id);

            if (sireIdx !== undefined && damIdx !== undefined) {
              fProj = 0.5 * A[sireIdx][damIdx];
            }

            const sireIndex = calculateSelectionIndex(sire, config, evaluationEstimates);
            const damIndex = calculateSelectionIndex(dam, config, evaluationEstimates);
            const indexProj = Number(((sireIndex + damIndex) / 2).toFixed(2));
            const msiScore = Number((indexProj - (fProj * penalty)).toFixed(4));
            const accSire = evaluationEstimates['pesoDesmame']?.[sire.id]?.acc || 0.1;
            const accDam = evaluationEstimates['pesoDesmame']?.[dam.id]?.acc || 0.1;
            const pedigreeAccProj = Number((0.5 * (accSire + accDam)).toFixed(2));

            let risk: 'safe' | 'warning' | 'high_risk' = 'safe';
            if (fProj >= 0.0625) {
              risk = 'high_risk';
            } else if (fProj >= 0.03125) {
              risk = 'warning';
            }

            const singleRec = {
              sireId: sire.id,
              sireName: sire.name,
              indexProj,
              fOffspringProj: Number((fProj * 100).toFixed(3)), // Expressed in %
              msiScore,
              riskStatus: risk,
              isInbredPedigree: fProj > 0,
              pedigreeAccProj,
              isManual: true
            };
            setRecommendations([singleRec]);
          } else {
            setRecommendations([]);
          }
        } else {
          const recs = runRecommender(dam, animals, config, evaluationEstimates, penalty, A, idxToId);
          // HARD LOCK: Filter by max tolerance
          const filteredRecs = recs.filter(r => r.fOffspringProj <= maxF);
          setRecommendations(filteredRecs);
        }
      }
    } else {
      if (!loteStr) {
        setRecommendations([]);
        return;
      }
      const damsInLote = getDamsForLote(loteStr);
      if (damsInLote.length === 0) return setRecommendations([]);

      // Single specific sire mode for Lote Coletivo
      if (loteModeType === 'single') {
        if (!specificSireId) {
          setRecommendations([]);
          return;
        }
        const sire = animals.find(a => a.id === specificSireId);
        if (!sire) {
          setRecommendations([]);
          return;
        }

        let sumMsi = 0;
        let sumF = 0;
        let count = 0;
        let riskWarnings = 0;
        let riskHigh = 0;
        let sumIndexProj = 0;

        const sireIndex = calculateSelectionIndex(sire, config, evaluationEstimates);
        const sireIdx = idxToId.get(sire.id);

        damsInLote.forEach(dam => {
          let fProj = 0.0;
          const damIdx = idxToId.get(dam.id);
          if (sireIdx !== undefined && damIdx !== undefined) {
            fProj = 0.5 * A[sireIdx][damIdx];
          }
          const damIndex = calculateSelectionIndex(dam, config, evaluationEstimates);
          const indexProj = (sireIndex + damIndex) / 2;
          const msi = indexProj - (fProj * penalty);
          const fPct = fProj * 100;

          sumMsi += msi;
          sumF += fPct;
          sumIndexProj += indexProj;
          count += 1;

          if (fProj >= 0.0625) riskHigh += 1;
          else if (fProj >= 0.03125) riskWarnings += 1;
        });

        if (count === 0) {
          setRecommendations([]);
          return;
        }

        const avgF = sumF / count;
        let riskStatus: 'safe' | 'warning' | 'high_risk' = 'safe';
        if (avgF >= 6.25 || riskHigh > 0) riskStatus = 'high_risk';
        else if (avgF >= 3.125 || riskWarnings > (count * 0.5)) riskStatus = 'warning';

        setRecommendations([{
          sireId: sire.id,
          sireName: sire.name,
          msiScore: Number((sumMsi / count).toFixed(4)),
          fOffspringProj: Number(avgF.toFixed(3)),
          riskStatus,
          indexProj: `+${(sumIndexProj / count).toFixed(2)} (Média Lote)`,
          isLote: true,
          isManual: true,
          highRiskCount: riskHigh,
          warningCount: riskWarnings,
          totalDamsCount: count,
        }]);
        return;
      }

      // Pool of selected sires for Lote Coletivo
      const allAvailable = animals.filter(a => a.sex === 'M' && a.species === selectedSpecies);
      const targetSires = (loteSiresPool && loteSiresPool.length > 0)
        ? allAvailable.filter(s => loteSiresPool.includes(s.id))
        : allAvailable;

      if (targetSires.length === 0) {
        setRecommendations([]);
        return;
      }

      const allSiresAgg = new Map<string, { sireId: string, sireName: string, msiSum: number, fOffspringSum: number, count: number, riskWarnings: number, riskHigh: number, sumIndexProj: number }>();
      targetSires.forEach(s => {
         allSiresAgg.set(s.id, { sireId: s.id, sireName: s.name, msiSum: 0, fOffspringSum: 0, count: 0, riskWarnings: 0, riskHigh: 0, sumIndexProj: 0 });
      });
      
      damsInLote.forEach(dam => {
         const recs = runRecommender(dam, animals, config, evaluationEstimates, penalty, A, idxToId);
         recs.forEach(r => {
            const s = allSiresAgg.get(r.sireId);
            if (s) {
                s.msiSum += r.msiScore;
                s.fOffspringSum += r.fOffspringProj;
                s.sumIndexProj += (typeof r.indexProj === 'number' ? r.indexProj : 0);
                s.count += 1;
                if (r.riskStatus === 'high_risk') s.riskHigh += 1;
                else if (r.riskStatus === 'warning') s.riskWarnings += 1;
            }
         });
      });
      
      const finalRecs = Array.from(allSiresAgg.values())
        .filter(s => s.count > 0)
        .map(s => {
           const avgF = s.fOffspringSum / s.count;
           let riskStatus: 'safe' | 'warning' | 'high_risk' = 'safe';
           if (avgF >= 6.25 || s.riskHigh > 0) riskStatus = 'high_risk';
           else if (avgF >= 3.125 || s.riskWarnings > (s.count * 0.5)) riskStatus = 'warning';
           
           return {
              sireId: s.sireId,
              sireName: s.sireName,
              msiScore: Number((s.msiSum / s.count).toFixed(4)),
              fOffspringProj: Number(avgF.toFixed(3)),
              riskStatus: riskStatus,
              indexProj: s.sumIndexProj > 0 ? `+${(s.sumIndexProj / s.count).toFixed(2)}` : 'Média Lote',
              isLote: true,
              highRiskCount: s.riskHigh,
              warningCount: s.riskWarnings,
              totalDamsCount: s.count,
           };
        })
        .filter(r => r.fOffspringProj <= maxF)
        .sort((a,b) => b.msiScore - a.msiScore);
        
      setRecommendations(finalRecs);
    }
  };

  const handleDamChange = (id: string) => {
    setSelectedDamId(id);
    setSelectedSireId(''); // Clear selected sire when dam changes
  };

  const handleLoteChange = (lote: string) => {
    setSelectedLote(lote);
  };

  const handlePenaltyChange = (val: number) => {
    setLambdaPenalty(val);
  };

  const handleMaxFChange = (val: number) => {
    setMaxFTolerance(val);
  };

  const toggleTraitSelection = (key: string) => {
    setSelectedTraitsKeys(prev => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev; // Keep at least one
        return prev.filter(k => k !== key);
      }
      return [...prev, key];
    });
  };

  const handleSelectAllTraits = () => {
    setSelectedTraitsKeys(TRAITS_OPTIONS.map(t => t.key));
  };

  const handleSelectGrowthTraits = () => {
    setSelectedTraitsKeys(['pesoNascimento', 'pesoDesmame', 'pesoSobreano', 'gmd']);
  };

  const handleSelectCarcassFertility = () => {
    setSelectedTraitsKeys(['pe', 'aol', 'egs', 'marmoreio']);
  };

  const handleSelectStandardBLUP = () => {
    setSelectedTraitsKeys(['pesoDesmame', 'pesoSobreano', 'pe', 'aol', 'egs']);
  };
  
  React.useEffect(() => {
    calculateRecommendations(
      selectedDamId, 
      selectedLote, 
      batchMode, 
      lambdaPenalty, 
      maxFTolerance, 
      effectiveIndexConfig,
      batchMode ? selectedLoteSingleSireId : selectedSireId,
      selectedLoteSires,
      loteSireSelectionMode
    );
  }, [
    batchMode, 
    selectedDamId, 
    selectedSireId, 
    selectedLote, 
    lambdaPenalty, 
    maxFTolerance, 
    effectiveIndexConfig,
    selectedLoteSingleSireId,
    selectedLoteSires,
    loteSireSelectionMode
  ]);

  const selectedDamObj = !batchMode ? animals.find(a => a.id === selectedDamId) : undefined;
  
  const selectedCustomLote = useMemo(() => {
    if (!selectedLote) return null;
    return activeCustomLotes.find(c => `custom:${c.id}` === selectedLote || c.id === selectedLote) || null;
  }, [selectedLote, activeCustomLotes]);

  // Create average dummy object for Lotes regarding projection display
  const getLoteAverageStats = () => {
     if (!selectedLote) return null;
     const damsInLote = getDamsForLote(selectedLote);
     if (damsInLote.length === 0) return null;
     
     const customObj = activeCustomLotes.find(c => `custom:${c.id}` === selectedLote || c.id === selectedLote);
     const rebanho = customObj ? (customObj.description || 'Lote Personalizado') : damsInLote[0].rebanho;
     const manejo = customObj ? customObj.name : damsInLote[0].manejo;

     let sumIndex = 0;
     let sumInbreeding = 0;
     let minF = 100;
     let maxF = 0;
     const breedCounts: Record<string, number> = {};

     const damsWithIndices = damsInLote.map(d => {
       const ind = calculateSelectionIndex(d, effectiveIndexConfig, evaluationEstimates);
       const fVal = (d.inbreeding || 0) * 100;
       sumIndex += ind;
       sumInbreeding += fVal;
       if (fVal < minF) minF = fVal;
       if (fVal > maxF) maxF = fVal;
       Object.entries(d.breedComp || {}).forEach(([b, frac]) => {
         breedCounts[b] = (breedCounts[b] || 0) + (frac as number);
       });
       return { dam: d, index: ind, inbreedingPct: fVal };
     });

     const avgIndex = Number((sumIndex / damsInLote.length).toFixed(1));
     const avgF = Number((sumInbreeding / damsInLote.length).toFixed(2));
     
     const totalBreedFrac = Object.values(breedCounts).reduce((a, b) => a + b, 0);
     const breedBreakdown = Object.entries(breedCounts).map(([b, val]) => ({
       breed: b,
       pct: totalBreedFrac > 0 ? Math.round((val / totalBreedFrac) * 100) : 0
     })).sort((a, b) => b.pct - a.pct);

     return { 
       damsInLote, 
       damsWithIndices,
       rebanho, 
       manejo, 
       count: damsInLote.length, 
       isCustom: !!customObj, 
       customObj,
       avgIndex,
       avgF,
       minF: Number(minF.toFixed(2)),
       maxF: Number(maxF.toFixed(2)),
       breedBreakdown
     };
  };
  
  const loteTarget = getLoteAverageStats();

  const renderLoteSelector = () => {
    const totalCustomCount = activeCustomLotes.length;
    const totalAutoCount = autoLotesList.length;

    return (
      <div className="space-y-2.5">
        {/* Header with Title and Create Button */}
        <div className="flex justify-between items-center">
          <label className="block text-[11px] font-bold text-slate-200 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span>Lote de Fêmeas / Matrizes</span>
            <InfoTooltip
              title="Lotes de Campo e Lotes Personalizados"
              content="Permite selecionar lotes gerados automaticamente por Rebanho/Manejo ou criar lotes personalizados com fêmeas específicas."
              theory="A comparação dentro de lotes garante homogeneidade de manejo ou agrupamento direcionado de matrizes para IATF."
              practice="Crie lotes personalizados para agrupar primíparas, doadoras ou lotes específicos de IATF."
            />
          </label>
          <button
            type="button"
            onClick={openCreateLoteModal}
            className="flex items-center gap-1 text-[10px] font-bold text-indigo-300 bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-700/80 rounded-md px-2.5 py-1 transition cursor-pointer active:scale-95 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 text-indigo-400" />
            <span>Criar Lote</span>
          </button>
        </div>

        {/* Quick Filter Pill Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[10px] font-semibold">
          <button
            type="button"
            onClick={() => setLoteSelectorTab('all')}
            className={`py-1 rounded text-center transition cursor-pointer ${loteSelectorTab === 'all' ? 'bg-indigo-600 text-white font-bold shadow-xs' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Todos ({totalCustomCount + totalAutoCount})
          </button>
          <button
            type="button"
            onClick={() => setLoteSelectorTab('custom')}
            className={`py-1 rounded text-center transition cursor-pointer ${loteSelectorTab === 'custom' ? 'bg-indigo-600 text-white font-bold shadow-xs' : 'text-slate-400 hover:text-slate-200'}`}
          >
            ✨ IATF ({totalCustomCount})
          </button>
          <button
            type="button"
            onClick={() => setLoteSelectorTab('auto')}
            className={`py-1 rounded text-center transition cursor-pointer ${loteSelectorTab === 'auto' ? 'bg-indigo-600 text-white font-bold shadow-xs' : 'text-slate-400 hover:text-slate-200'}`}
          >
            🏷️ Campo ({totalAutoCount})
          </button>
        </div>

        {/* Lote Dropdown */}
        <select
          value={selectedLote}
          onChange={(e) => handleLoteChange(e.target.value)}
          className="w-full text-xs border border-slate-800 rounded-lg p-2.5 bg-slate-950 font-semibold text-slate-100 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-inner"
        >
          <option value="">-- Selecione o Lote de Acasalamento --</option>
          {(loteSelectorTab === 'all' || loteSelectorTab === 'custom') && activeCustomLotes.length > 0 && (
            <optgroup label="✨ Lotes Personalizados / IATF">
              {activeCustomLotes.map(c => {
                const damsCount = getDamsForLote(`custom:${c.id}`).length;
                return (
                  <option key={`custom:${c.id}`} value={`custom:${c.id}`}>
                    ✨ {c.name} ({damsCount} matrizes)
                  </option>
                );
              })}
            </optgroup>
          )}
          {(loteSelectorTab === 'all' || loteSelectorTab === 'auto') && (
            <optgroup label="🏷️ Lotes Automáticos (Rebanho - Manejo)">
              {autoLotesList.map(lote => {
                const damsCount = getDamsForLote(`auto:${lote}`).length;
                return (
                  <option key={`auto:${lote}`} value={`auto:${lote}`}>
                    🏷️ {lote} ({damsCount} matrizes)
                  </option>
                );
              })}
            </optgroup>
          )}
        </select>

        {/* Selected Lote Executive Diagnostic Card */}
        {loteTarget && (
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2.5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wider uppercase shrink-0 ${loteTarget.isCustom ? 'bg-indigo-950 text-indigo-300 border border-indigo-700/80' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                  {loteTarget.isCustom ? 'Personalizado' : 'Manejo'}
                </span>
                <span className="font-bold text-xs text-slate-100 truncate">
                  {loteTarget.isCustom ? loteTarget.customObj?.name : `${loteTarget.rebanho} - ${loteTarget.manejo}`}
                </span>
              </div>

              {/* Action Buttons for Custom Lote */}
              {selectedCustomLote && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditLoteModal(selectedCustomLote)}
                    className="p-1 text-slate-400 hover:text-indigo-300 hover:bg-slate-800 rounded transition cursor-pointer"
                    title="Editar Lote (Adicionar/Remover Matrizes)"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateCustomLote(selectedCustomLote.id)}
                    className="p-1 text-slate-400 hover:text-emerald-300 hover:bg-slate-800 rounded transition cursor-pointer"
                    title="Duplicar Lote (Criar Cópia)"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSelectedCustomLote(selectedCustomLote.id)}
                    className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition cursor-pointer"
                    title="Excluir Lote"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Metric Badges */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="bg-slate-900 border border-slate-800/80 rounded-lg p-1.5">
                <span className="text-[9px] text-slate-400 block font-medium">Matrizes</span>
                <span className="text-xs font-extrabold text-slate-100">{loteTarget.count}</span>
              </div>
              <div className="bg-slate-900 border border-slate-800/80 rounded-lg p-1.5">
                <span className="text-[9px] text-slate-400 block font-medium">Índice Médio</span>
                <span className="text-xs font-extrabold text-indigo-400">{loteTarget.avgIndex}</span>
              </div>
              <div className="bg-slate-900 border border-slate-800/80 rounded-lg p-1.5">
                <span className="text-[9px] text-slate-400 block font-medium">Inbreeding F̄</span>
                <span className={`text-xs font-extrabold ${loteTarget.avgF > 6.25 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {loteTarget.avgF}%
                </span>
              </div>
            </div>

            {/* Breed Composition Breakdown */}
            {loteTarget.breedBreakdown.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-900">
                <span className="text-[9px] text-slate-400 font-medium">Raças:</span>
                {loteTarget.breedBreakdown.map(b => (
                  <span key={b.breed} className="text-[9px] bg-slate-900 text-slate-300 border border-slate-800 px-1.5 py-0.5 rounded">
                    {b.breed}: <strong className="text-slate-100">{b.pct}%</strong>
                  </span>
                ))}
              </div>
            )}

            {/* Expand / Collapse Dams Preview */}
            <div className="pt-1 border-t border-slate-900">
              <button
                type="button"
                onClick={() => setShowLoteDamsPreview(!showLoteDamsPreview)}
                className="w-full flex items-center justify-between text-[10px] font-bold text-slate-400 hover:text-indigo-300 py-0.5 transition cursor-pointer"
              >
                <span>{showLoteDamsPreview ? 'Ocultar Matrizes do Lote' : `Ver ${loteTarget.count} Matrizes do Lote`}</span>
                {showLoteDamsPreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showLoteDamsPreview && (
                <div className="mt-2 border border-slate-800/80 bg-slate-900/90 rounded-lg p-2 max-h-44 overflow-y-auto space-y-1 divide-y divide-slate-800/50">
                  {loteTarget.damsWithIndices.map(({ dam, index, inbreedingPct }) => {
                    const breedStr = Object.keys(dam.breedComp).join('/');
                    return (
                      <div key={dam.id} className="pt-1 first:pt-0 flex items-center justify-between text-[10px]">
                        <div className="truncate mr-2">
                          <span className="font-bold text-slate-200">{dam.id}</span>
                          <span className="text-slate-400 ml-1">({dam.name})</span>
                          <span className="text-slate-500 ml-1">[{breedStr}]</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="bg-indigo-950 text-indigo-300 border border-indigo-800/60 px-1 py-0.2 rounded text-[9px] font-bold">
                            Índ: {index.toFixed(1)}
                          </span>
                          <span className={`px-1 py-0.2 rounded text-[9px] font-bold ${inbreedingPct > 6.25 ? 'bg-amber-950 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>
                            F: {inbreedingPct.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderLoteSireSelector = () => {
    const allBreeds = Array.from(new Set(availableSires.flatMap(s => Object.keys(s.breedComp))));

    const filteredPoolSires = availableSires.filter(sire => {
      const matchText = (sire.id + ' ' + sire.name).toLowerCase().includes(loteSireSearch.toLowerCase());
      const matchBreed = !loteSireBreedFilter || (sire.breedComp && sire.breedComp[loteSireBreedFilter]);
      return matchText && matchBreed;
    });

    // Calculate ranking of sires by index for quick top presets
    const rankedSires = [...availableSires].sort((a, b) => {
      const indA = calculateSelectionIndex(a, effectiveIndexConfig, evaluationEstimates);
      const indB = calculateSelectionIndex(b, effectiveIndexConfig, evaluationEstimates);
      return indB - indA;
    });

    return (
      <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
        <div className="flex justify-between items-center">
          <label className="block text-[11px] font-bold text-slate-200 flex items-center gap-1">
            <Target className="w-3.5 h-3.5 text-indigo-400" />
            <span>Seleção de Reprodutores do Lote</span>
            <InfoTooltip
              title="Seleção de Touros para Lote Coletivo"
              content="Permite selecionar um grupo de touros candidatos para comparar o desempenho médio no lote, ou simular um único touro cobrindo todo o lote."
              theory="A avaliação de reprodutores sobre a média fenotípica e genômica do lote de matrizes permite identificar quais touros corrigem melhor os defeitos coletivos e mantêm o inbreeding sob controle."
              practice="Selecione um pool de touros do seu botijão para ranquear os melhores ou escolha um reprodutor específico para analisar a compatibilidade do lote inteiro."
            />
          </label>
        </div>

        {/* Mode toggle: Pool vs Single */}
        <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => setLoteSireSelectionMode('pool')}
            className={`py-1.5 rounded text-center transition cursor-pointer ${loteSireSelectionMode === 'pool' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'}`}
          >
            🎯 Pool de Reprodutores ({selectedLoteSires.length})
          </button>
          <button
            type="button"
            onClick={() => setLoteSireSelectionMode('single')}
            className={`py-1.5 rounded text-center transition cursor-pointer ${loteSireSelectionMode === 'single' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'}`}
          >
            🐂 Touro Único
          </button>
        </div>

        {loteSireSelectionMode === 'single' ? (
          <div className="space-y-2">
            <select
              value={selectedLoteSingleSireId}
              onChange={(e) => setSelectedLoteSingleSireId(e.target.value)}
              className="w-full text-xs border border-slate-800 rounded-lg p-2 bg-slate-950 font-semibold text-slate-100 focus:outline-none focus:border-indigo-500 cursor-pointer shadow-inner"
            >
              <option value="">-- Selecione o Touro para Cobrir o Lote --</option>
              {availableSires.map(sire => {
                const bStr = Object.keys(sire.breedComp).join('/');
                const ind = calculateSelectionIndex(sire, effectiveIndexConfig, evaluationEstimates);
                return (
                  <option key={sire.id} value={sire.id}>
                    {sire.id} - {sire.name} ({bStr}) • Índice: {ind.toFixed(1)}
                  </option>
                );
              })}
            </select>
            <p className="text-[10px] text-slate-400">
              Simula o acasalamento deste reprodutor específico com todas as matrizes do lote selecionado.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Quick Presets Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] font-bold">
              <span className="text-slate-400">Atalhos Zootécnicos:</span>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedLoteSires(rankedSires.slice(0, 5).map(s => s.id))}
                  className="px-1.5 py-0.5 bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-800/80 rounded text-indigo-300 transition cursor-pointer flex items-center gap-1"
                >
                  <Trophy className="w-2.5 h-2.5" />
                  Top 5
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLoteSires(availableSires.map(s => s.id))}
                  className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition cursor-pointer"
                >
                  Todos ({availableSires.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLoteSires([])}
                  className="px-1.5 py-0.5 bg-slate-800 hover:bg-rose-950 border border-transparent hover:border-rose-800 rounded text-slate-400 hover:text-rose-300 transition cursor-pointer"
                >
                  Limpar
                </button>
              </div>
            </div>

            {/* Search and breed filter */}
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3 h-3 text-slate-500 absolute left-2 top-2" />
                <input
                  type="text"
                  placeholder="Buscar touro por ID/Nome..."
                  value={loteSireSearch}
                  onChange={(e) => setLoteSireSearch(e.target.value)}
                  className="w-full pl-6 pr-2 py-1 text-[10px] bg-slate-950 border border-slate-800 rounded text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                {loteSireSearch && (
                  <button 
                    type="button"
                    onClick={() => setLoteSireSearch('')}
                    className="absolute right-1.5 top-1.5 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              {allBreeds.length > 1 && (
                <select
                  value={loteSireBreedFilter}
                  onChange={(e) => setLoteSireBreedFilter(e.target.value)}
                  className="text-[10px] bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-slate-300 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Todas Raças</option>
                  {allBreeds.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              )}
            </div>

            {/* Selection Counter */}
            <div className="flex justify-between items-center text-[9px] font-bold">
              <span className="text-slate-400">
                <strong className="text-indigo-400">{selectedLoteSires.length}</strong> de {availableSires.length} touros ativos
              </span>
            </div>

            {/* Interactive Bull Pool Cards List */}
            <div className="border border-slate-800 rounded-xl p-1.5 max-h-40 overflow-y-auto bg-slate-950 space-y-1">
              {filteredPoolSires.length === 0 ? (
                <div className="text-[10px] text-slate-500 italic text-center py-2">
                  Nenhum touro encontrado com os filtros atuais.
                </div>
              ) : (
                filteredPoolSires.map(sire => {
                  const isChecked = selectedLoteSires.includes(sire.id);
                  const ind = calculateSelectionIndex(sire, effectiveIndexConfig, evaluationEstimates);
                  const breedStr = Object.keys(sire.breedComp).join('/');
                  return (
                    <label
                      key={sire.id}
                      className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition select-none ${isChecked ? 'bg-indigo-950/40 border border-indigo-800/60' : 'hover:bg-slate-900 border border-transparent'}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setSelectedLoteSires(selectedLoteSires.filter(id => id !== sire.id));
                            } else {
                              setSelectedLoteSires([...selectedLoteSires, sire.id]);
                            }
                          }}
                          className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                        />
                        <div className="truncate">
                          <span className="font-bold text-xs text-slate-100">{sire.name}</span>
                          <span className="text-[9px] text-slate-400 ml-1">({sire.id} • {breedStr})</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="bg-indigo-950 text-indigo-300 border border-indigo-800/50 px-1.5 py-0.5 rounded text-[9px] font-extrabold">
                          Índ: {ind.toFixed(1)}
                        </span>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMultiBullSelector = () => {
    const allBreeds = Array.from(new Set(availableSires.flatMap(s => Object.keys(s.breedComp))));

    const filteredMultiSires = availableSires.filter(sire => {
      const matchText = (sire.id + ' ' + sire.name).toLowerCase().includes(multiBullSearch.toLowerCase());
      const matchBreed = !multiBullBreedFilter || (sire.breedComp && sire.breedComp[multiBullBreedFilter]);
      return matchText && matchBreed;
    });

    const rankedSires = [...availableSires].sort((a, b) => {
      const indA = calculateSelectionIndex(a, effectiveIndexConfig, evaluationEstimates);
      const indB = calculateSelectionIndex(b, effectiveIndexConfig, evaluationEstimates);
      return indB - indA;
    });

    const damsInLoteCount = selectedLote ? getDamsForLote(selectedLote).length : 0;
    const totalDosesCapacity = selectedMultiBulls.length * maxCowsPerBull;
    const isCapacityDeficit = damsInLoteCount > 0 && totalDosesCapacity < damsInLoteCount;

    return (
      <div className="space-y-3">
        <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
          <div className="flex justify-between items-center">
            <label className="block text-[11px] font-bold text-slate-200 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pool Multitouro (IATF em Lote)</span>
              <InfoTooltip
                title="Pool de Reprodutores IATF"
                content="Lista de touros reprodutores aptos que podem ser utilizados na inseminação em lote."
                theory="A diversidade genética do pool de sêmen previne a perda de vigor híbrido em larga escala e reduz a taxa média de inbreeding no médio prazo."
                practice="Selecione os touros que você já possui em estoque na central ou no botijão para que o algoritmo os distribua da forma zootécnica mais eficiente."
              />
            </label>
          </div>

          {/* Quick Presets Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] font-bold">
            <span className="text-slate-400">Atalhos do Botijão:</span>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setSelectedMultiBulls(rankedSires.slice(0, 5).map(s => s.id))}
                className="px-1.5 py-0.5 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-800/80 rounded text-emerald-300 transition cursor-pointer flex items-center gap-1"
              >
                <Trophy className="w-2.5 h-2.5" />
                Top 5
              </button>
              <button
                type="button"
                onClick={() => setSelectedMultiBulls(availableSires.map(s => s.id))}
                className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 transition cursor-pointer"
              >
                Todos ({availableSires.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedMultiBulls([])}
                className="px-1.5 py-0.5 bg-slate-800 hover:bg-rose-950 border border-transparent hover:border-rose-800 rounded text-slate-400 hover:text-rose-300 transition cursor-pointer"
              >
                Limpar
              </button>
            </div>
          </div>

          {/* Search and breed filter */}
          <div className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3 h-3 text-slate-500 absolute left-2 top-2" />
              <input
                type="text"
                placeholder="Buscar touro..."
                value={multiBullSearch}
                onChange={(e) => setMultiBullSearch(e.target.value)}
                className="w-full pl-6 pr-2 py-1 text-[10px] bg-slate-950 border border-slate-800 rounded text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              {multiBullSearch && (
                <button 
                  type="button"
                  onClick={() => setMultiBullSearch('')}
                  className="absolute right-1.5 top-1.5 text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            {allBreeds.length > 1 && (
              <select
                value={multiBullBreedFilter}
                onChange={(e) => setMultiBullBreedFilter(e.target.value)}
                className="text-[10px] bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-slate-300 focus:outline-none focus:border-emerald-500"
              >
                <option value="">Todas Raças</option>
                {allBreeds.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            )}
          </div>

          {/* Bull List with Selection Badges */}
          <div className="flex justify-between items-center text-[9px] font-bold">
            <span className="text-slate-400">
              <strong className="text-emerald-400">{selectedMultiBulls.length}</strong> de {availableSires.length} touros selecionados
            </span>
          </div>

          <div className="border border-slate-800 rounded-xl p-1.5 max-h-36 overflow-y-auto bg-slate-950 space-y-1">
            {filteredMultiSires.length === 0 ? (
              <div className="text-[10px] text-slate-500 italic text-center py-2">
                Nenhum touro encontrado com este filtro.
              </div>
            ) : (
              filteredMultiSires.map(sire => {
                const isChecked = selectedMultiBulls.includes(sire.id);
                const ind = calculateSelectionIndex(sire, effectiveIndexConfig, evaluationEstimates);
                const breedStr = Object.keys(sire.breedComp).join('/');
                return (
                  <label
                    key={sire.id}
                    className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition select-none ${isChecked ? 'bg-emerald-950/40 border border-emerald-800/60' : 'hover:bg-slate-900 border border-transparent'}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedMultiBulls(selectedMultiBulls.filter(id => id !== sire.id));
                          } else {
                            setSelectedMultiBulls([...selectedMultiBulls, sire.id]);
                          }
                        }}
                        className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                      />
                      <div className="truncate">
                        <span className="font-bold text-xs text-slate-100">{sire.name}</span>
                        <span className="text-[9px] text-slate-400 ml-1">({sire.id} • {breedStr})</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="bg-emerald-950 text-emerald-300 border border-emerald-800/50 px-1.5 py-0.5 rounded text-[9px] font-extrabold">
                        Índ: {ind.toFixed(1)}
                      </span>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>

        {/* Operational Limits / Capacity */}
        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
          <div className="flex justify-between items-center text-[11px] font-bold text-slate-300">
            <span className="flex items-center gap-1">
              <span>Capacidade Máx. por Touro</span>
              <InfoTooltip
                title="Capacidade Operacional de Coberturas"
                content="Limite máximo de fêmeas que podem ser destinadas a um mesmo touro na otimização coletiva."
                theory="A limitação do uso de reprodutores individuais evita o 'efeito do touro popular', que reduz a variabilidade genética geral e acelera a consanguinidade futura do rebanho."
                practice="Ajuste de acordo com a quantidade de doses de sêmen disponíveis no botijão para aquele touro específico nesta estação."
              />
            </span>
            <span className="font-extrabold text-emerald-400">{maxCowsPerBull} matrizes/touro</span>
          </div>
          <input 
            type="range"
            min="1"
            max="30"
            step="1"
            value={maxCowsPerBull}
            onChange={(e) => setMaxCowsPerBull(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />

          {/* Capacity Diagnostic Notice */}
          {damsInLoteCount > 0 && (
            <div className={`p-2 rounded-lg text-[10px] flex items-center justify-between ${isCapacityDeficit ? 'bg-amber-950/40 border border-amber-800 text-amber-300' : 'bg-slate-950 border border-slate-800 text-slate-300'}`}>
              <span>Capacidade Total: <strong>{totalDosesCapacity} coberturas</strong> ({selectedMultiBulls.length} touros × {maxCowsPerBull})</span>
              <span className="font-bold">{damsInLoteCount} matrizes no lote</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={runCollectiveOptimization}
          disabled={!selectedLote || selectedMultiBulls.length === 0}
          className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-extrabold text-[11px] py-2.5 px-3 rounded-lg uppercase tracking-wider transition-all duration-150 active:scale-[0.98] shadow-md flex items-center justify-center gap-2 cursor-pointer mt-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>Otimizar IATF Coletivo</span>
        </button>
      </div>
    );
  };

  const getLambdaExplanation = (val: number) => {
    if (val === 0) {
      return {
        title: 'Ignorar Parentesco (Sem Correção)',
        color: 'text-amber-300 bg-amber-950/80 border-amber-800/60',
        text: 'O sistema escolhe os touros unicamente por suas qualidades genéticas (DEPs), ignorando se pai e mãe são parentes. Alto risco de gerar bezerros fracos, com menor fertilidade e baixa imunidade devido a consanguinidade (endogamia).'
      };
    }
    if (val <= 50) {
      return {
        title: `Priorizar Ganho Genético Máximo (λ = ${val})`,
        color: 'text-sky-300 bg-sky-950/80 border-sky-800/60',
        text: `Foco total em selecionar bezerros com belezas e ganhos extraordinários, aceitando pequenos riscos de parentesco próximo. Aplica um desconto suave de apenas ${(0.0625 * val).toFixed(1)} pontos caso o filhote nasça com consanguinidade prejudicial (F = 6.25%).`
      };
    }
    if (val <= 120) {
      return {
        title: `Equilíbrio Recomendado pelo GenZOT (λ = ${val})`,
        color: 'text-emerald-300 bg-emerald-950/80 border-emerald-800/60 font-semibold',
        text: `Combinação ideal para a fazenda. O sistema busca ótimos ganhos de carne e carcaça, mas desconta severamente ${(0.0625 * val).toFixed(1)} pontos do índice de acasalamento se pai e mãe forem parentes próximos (F = 6.25%). Força a escolha de um touro excelente e sem parentesco perigoso.`
      };
    }
    return {
      title: `Segurança Extrema - Trava de Parentesco (λ = ${val})`,
      color: 'text-rose-300 bg-rose-950/80 border-rose-800/60',
      text: `Controle de endogamia ultra-rigoroso. Aplica desconto pesado de ${(0.0625 * val).toFixed(1)} pontos no índice de cruzamento caso ocorra parentesco próximo (F = 6.25%). Praticamente descarta touros que tenham qualquer parentesco com a vaca, priorizando a saúde do animal.`
    };
  };

  // Didactic module for academic mode
  const renderDidacticMatingModule = () => {
    // 1. Calculations for Inbreeding Depression Simulator
    const weaningLoss = simulatedF * 0.45;
    const yearlingLoss = simulatedF * 0.90;
    const intervalIncrease = simulatedF * 0.52;
    const immuneCost = simulatedF * 1.25;

    let fRiskColor = 'bg-emerald-950/80 border-emerald-800/80 text-emerald-300';
    let fRiskTitle = 'Consanguinidade Basal (Seguro)';
    let fRiskDesc = 'Sem parentesco relevante ou risco de depressão endogâmica. Ideal para animais comerciais.';

    if (simulatedF > 0 && simulatedF <= 3.125) {
      fRiskColor = 'bg-blue-950/80 border-blue-800/80 text-blue-300';
      fRiskTitle = 'Parentesco Distante (Segurança Tolerável)';
      fRiskDesc = 'Consanguinidade aceitável em programas de melhoramento para fixação de características benéficas, mas requer vigilância.';
    } else if (simulatedF > 3.125 && simulatedF <= 6.25) {
      fRiskColor = 'bg-amber-950/80 border-amber-800/80 text-amber-300';
      fRiskTitle = 'Endogamia Moderada (Limite Comercial - F = 6.25%)';
      fRiskDesc = 'Nível de acasalamento entre primos de primeiro grau. Inicia-se a depressão por endogamia perceptível e perdas produtivas.';
    } else if (simulatedF > 6.25 && simulatedF <= 12.5) {
      fRiskColor = 'bg-orange-950/80 border-orange-800/80 text-orange-300';
      fRiskTitle = 'Endogamia Severa (Meio-Irmãos - F = 12.5%)';
      fRiskDesc = 'Alto risco de expressar defeitos recessivos deletérios. Perdas severas no peso ao desmame e imunidade geral.';
    } else if (simulatedF > 12.5) {
      fRiskColor = 'bg-rose-950/80 border-rose-800/80 text-rose-300';
      fRiskTitle = 'Endogamia Catastrófica (Irmãos Inteiros / Pai × Filha - F = 25%)';
      fRiskDesc = 'Bloqueado por qualquer recomendação zootécnica de bem-estar e produção. Comprometimento grave da sobrevivência.';
    }

    // 2. Calculations for Kinghorn Multi-objective Index
    const indexAOrig = 200;
    const indexBOrig = 160;
    const fA = 0.125; // 12.5% inbreeding
    const fB = 0.00;  // 0% inbreeding

    const penaltyA = simulatedLambda * fA;
    const penaltyB = simulatedLambda * fB;

    const indexACorr = Math.max(0, indexAOrig - penaltyA);
    const indexBCorr = Math.max(0, indexBOrig - penaltyB);

    const recommendedBull = indexACorr >= indexBCorr ? 'Touro A (Hércules)' : 'Touro B (Soberano)';

    // 3. Calculations for Crossbreeding & Heterosis
    let heterosis = 0;
    let complementarityTitle = '';
    let complementarityDesc = '';
    let weaningBoost = 0;

    if (simulatedDamBreed === 'nelore') {
      if (simulatedSireBreed === 'nelore') {
        heterosis = 0;
        complementarityTitle = 'Sem Complementaridade (Zebu Puro)';
        complementarityDesc = 'Acasalamento puro-sangue Nelore. Sem ganho por heterose, focado unicamente na seleção de genes aditivos de rusticidade e adaptação tropical.';
        weaningBoost = 0;
      } else if (simulatedSireBreed === 'angus') {
        heterosis = 1.0;
        complementarityTitle = 'Complementaridade Máxima (F1 Industrial Taurus-Indicus)';
        complementarityDesc = 'Combinação perfeita: a rusticidade, tolerância ao calor e habilidade materna do Nelore unida à velocidade de ganho, qualidade de carcaça e precocidade sexual do Angus. Bezerros altamente vigorosos!';
        weaningBoost = 22.5;
      } else if (simulatedSireBreed === 'hereford') {
        heterosis = 1.0;
        complementarityTitle = 'Cruzamento Industrial F1 Britânico-Zebuíno';
        complementarityDesc = 'Foco em produzir bezerros rústicos, pesados e de carcaça limpa. Excelente vigor híbrido individual e ganho na desmama.';
        weaningBoost = 21.0;
      } else if (simulatedSireBreed === 'senepol') {
        heterosis = 1.0;
        complementarityTitle = 'Cruzamento F1 Adaptado × Zebu';
        complementarityDesc = 'Alta rusticidade e adaptabilidade ao pastejo tropical. Bezerros 100% taurinos-adaptados rústicos, ideais para climas quentes.';
        weaningBoost = 18.5;
      }
    } else if (simulatedDamBreed === 'angus') {
      if (simulatedSireBreed === 'nelore') {
        heterosis = 1.0;
        complementarityTitle = 'F1 Industrial Recíproco';
        complementarityDesc = 'Excelente ganho de peso, mas as fêmeas Angus puras sofrem mais com estresse térmico em clima quente durante a gestação.';
        weaningBoost = 22.5;
      } else if (simulatedSireBreed === 'angus') {
        heterosis = 0;
        complementarityTitle = 'Sem Complementaridade (Taurus Puro)';
        complementarityDesc = 'Acasalamento puro-sangue Angus britânico. Alta qualidade de carne, porém exige pastejo de alta qualidade e controle extremo de parasitas no clima tropical.';
        weaningBoost = 0;
      } else if (simulatedSireBreed === 'hereford') {
        heterosis = 0.5; // taurine x taurine genetic distance is lower
        complementarityTitle = 'Cruzamento Intrataurino Britânico (Cruza)';
        complementarityDesc = 'Heterose moderada. Excelente complementaridade para acabamento de gordura e marmoreio sob pastejo temperado.';
        weaningBoost = 9.5;
      } else if (simulatedSireBreed === 'senepol') {
        heterosis = 0.5;
        complementarityTitle = 'Cruzamento Adaptado × Britânico';
        complementarityDesc = 'Introduz genes de tolerância ao calor em linhagem britânica de alta qualidade de carne.';
        weaningBoost = 11.0;
      }
    } else if (simulatedDamBreed === 'f1_ang_nel') {
      if (simulatedSireBreed === 'nelore') {
        heterosis = 0.5;
        complementarityTitle = 'Retrocruzamento para Zebuíno (3/4 Nelore 1/4 Angus)';
        complementarityDesc = 'Eleva a proporção de sangue zebuíno no rebanho, readequando o rebanho para climas mais rigorosos. Há perda de 50% da heterose materna e individual.';
        weaningBoost = 11.25;
      } else if (simulatedSireBreed === 'angus') {
        heterosis = 0.5;
        complementarityTitle = 'Retrocruzamento para Britânico (3/4 Angus 1/4 Nelore)';
        complementarityDesc = 'Excelente qualidade de carne e precocidade sexual, mas exige maior investimento nutricional por ter menor adaptabilidade térmica que o F1.';
        weaningBoost = 11.25;
      } else if (simulatedSireBreed === 'hereford') {
        heterosis = 0.75;
        complementarityTitle = 'Acasalamento de Três Raças (Three-way Cross - Tricross)';
        complementarityDesc = 'Retém excelente nível de heterose (75%) utilizando uma terceira raça de alta qualidade de carne e crescimento, aproveitando ao máximo a habilidade materna da mãe F1 Angus-Nelore.';
        weaningBoost = 16.8;
      } else if (simulatedSireBreed === 'senepol') {
        heterosis = 0.75;
        complementarityTitle = 'Tricross com Touro Adaptado';
        complementarityDesc = 'Aproveita 100% da excelente habilidade materna e leite da mãe F1, gerando bezerros rústicos, de pelo curto e pesados.';
        weaningBoost = 15.5;
      }
    }

    const quizQuestions = [
      {
        id: 1,
        question: 'Qual o efeito esperado da depressão por endogamia no peso ao desmame de bezerros para cada 1% de aumento na consanguinidade (F)?',
        options: [
          'Ganho de peso de 0.5 kg por estímulo de homozigose benéfica.',
          'Nenhum efeito perceptível, pois o ambiente mascara toda a consanguinidade.',
          'Perda de peso aproximada de 0.45 kg devido à expressão de genes recessivos prejudiciais.',
          'Queda abrupta de 10.0 kg já no primeiro nível basal.'
        ],
        correct: 2,
        explanation: 'De acordo com a literatura clássica de melhoramento genético (Burrow, 1993), cada 1% de consanguinidade (F) acarreta em uma depressão endogâmica média de -0.45 kg no peso ao desmame de bovinos de corte.'
      },
      {
        id: 2,
        question: 'No modelo multiobjetivo de Kinghorn (2011), qual é a função prática do parâmetro Lambda (λ)?',
        options: [
          'Aumentar o valor genético de touros com alta habilidade materna.',
          'Pesar a aversão ao risco de parentesco, penalizando o índice de touros consanguíneos com a matriz.',
          'Multiplicar o limite máximo de descendentes permitidos por touro popular.',
          'Mapear a acurácia genômica dos marcadores SNP.'
        ],
        correct: 1,
        explanation: 'Lambda (λ) atua como um peso de penalização na equação: Índice_Corrigido = Índice_Genético - λ × Parentesco. Valores maiores de λ diminuem o índice final de touros aparentados, priorizando touros seguros.'
      },
      {
        id: 3,
        question: 'Por que o cruzamento de um Touro Angus puro em uma vaca Nelore pura (F1) gera 100% de heterozigose individual?',
        options: [
          'Porque ambas as raças pertencem à mesma subespécie, facilitando a mitose.',
          'Devido à homozigose induzida que fixa os melhores alelos aditivos de cada raça.',
          'Pela máxima distância genética entre Bos taurus taurus (Angus) e Bos taurus indicus (Nelore), sem sobreposição de alelos idênticos por descendência.',
          'Porque a raça Nelore possui maior dominância cromossômica que as demais.'
        ],
        correct: 2,
        explanation: 'Como o Angus (Taurino) e o Nelore (Zebuíno) evoluíram separadamente por milhares de anos, a distância genética deles é máxima. Ao cruzá-los, a cria herda alelos totalmente diferentes em cada loco de seus pais, alcançando 100% de heterozigose.'
      },
      {
        id: 4,
        question: 'Qual é a fórmula para estimar a DEP esperada da progênie (DEP_prog) resultante do acasalamento de um touro com uma matriz?',
        options: [
          'DEP_prog = (DEP_pai + DEP_mãe) / 2',
          'DEP_prog = DEP_pai * DEP_mãe * h²',
          'DEP_prog = DEP_pai + Consanguinidade (F)',
          'DEP_prog = (DEP_pai - DEP_mãe) / 4'
        ],
        correct: 0,
        explanation: 'Exato! Como o bezerro herda exatamente 50% da carga genética aditiva do pai e 50% da mãe, a DEP esperada da progênie é a média aritmética simples das DEPs dos pais: (DEP_pai + DEP_mãe) / 2.'
      },
      {
        id: 5,
        question: 'Qual é a grande vantagem zootécnica de um sistema Tricross (Three-Way Cross) com touro adaptado (ex: Senepol ou Caracu) em vacas F1 Angus x Nelore?',
        options: [
          'Aproveita 100% da heterose materna da fêmea F1 (leite e rusticidade) e adiciona 100% de heterose individual no bezerro de 3ª raça com elevada adaptação ao calor.',
          'Elimina totalmente a necessidade de vacinar e dar sal mineral ao rebanho.',
          'Reduz o peso de abate do bezerro para 100 kg.',
          'Faz com que 100% das bezerras nasçam mochas e férteis sem touro.'
        ],
        correct: 0,
        explanation: 'Perfeito! No Tricross, a vaca F1 atua como mãe de alta habilidade materna (100% heterose materna) e o bezerro tricross expressa 100% de heterose individual (máximo vigor híbrido) combinando carne de qualidade e pelo curto!'
      }
    ];

    const handleAnswerSelect = (qId: number, oIdx: number) => {
      setQuizAnswers({ ...quizAnswers, [qId]: oIdx });
    };

    const handleQuizReset = () => {
      setQuizAnswers({});
      setQuizSubmitted(false);
    };

    return (
      <div className="space-y-8 animate-fade-in text-slate-850">
        {/* BANNER ACADÊMICO */}
        <div className="bg-indigo-900 text-white rounded-2xl p-6 shadow-md relative overflow-hidden border border-indigo-950">
          <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-y-4 translate-x-4">
            <GraduationCap className="w-64 h-64" />
          </div>
          <div className="flex items-start gap-4">
            <div className="bg-indigo-600/30 p-3 rounded-xl border border-indigo-500/20">
              <GraduationCap className="w-8 h-8 text-indigo-300" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] bg-indigo-500/30 border border-indigo-400/35 px-2.5 py-0.5 rounded-full font-black tracking-widest uppercase text-indigo-200">
                ZOOTECNIA & ENGENHARIA GENÉTICA
              </span>
              <h3 className="text-lg font-bold">Laboratório Didático de Acasalamento</h3>
              <p className="text-xs text-indigo-200 max-w-2xl leading-relaxed">
                Explore os alicerces estatísticos e práticos de biotecnologia reprodutiva. Entenda o controle matemático da endogamia, as perdas físicas da depressão por endogamia e a força biológica do vigor híbrido.
              </p>
            </div>
          </div>
        </div>

        {/* TRÊS ENFOQUES DIDÁTICOS */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          
          {/* SIMULADOR DE DEPRESSÃO POR ENDOGAMIA */}
          <div className="xl:col-span-6 bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <div className="p-1.5 bg-rose-950/80 text-rose-400 rounded-lg border border-rose-800/60">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Dimensão 1</h4>
                <h3 className="text-sm font-black text-slate-100">Simulador de Depressão por Endogamia</h3>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Arraste o slider para ajustar o <strong className="text-slate-200">Coeficiente de Consanguinidade (F)</strong> do bezerro. Veja os prejuízos reais ocultos causados pelo aumento da homozigose recessiva (Burrow, 1993).
            </p>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3.5">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-300">F do Bezerro Projetado:</span>
                  <span className="font-mono text-rose-300 bg-rose-950/80 border border-rose-800/60 px-2 py-0.5 rounded-md">
                    {simulatedF.toFixed(3)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={25}
                  step={0.125}
                  value={simulatedF}
                  onChange={(e) => setSimulatedF(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
                />
              </div>

              {/* Quick reference tabs */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setSimulatedF(0)}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-md transition-all cursor-pointer ${simulatedF === 0 ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 border border-slate-800'}`}
                >
                  🌱 Seguro (0%)
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedF(3.125)}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-md transition-all cursor-pointer ${simulatedF === 3.125 ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 border border-slate-800'}`}
                >
                  👵 Bisavô Comum (3.12%)
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedF(6.25)}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-md transition-all cursor-pointer ${simulatedF === 6.25 ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 border border-slate-800'}`}
                >
                  👥 Primos (6.25%)
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedF(12.5)}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-md transition-all cursor-pointer ${simulatedF === 12.5 ? 'bg-orange-600 text-white shadow-xs' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 border border-slate-800'}`}
                >
                  👫 Meio-Irmãos (12.5%)
                </button>
                <button
                  type="button"
                  onClick={() => setSimulatedF(25.0)}
                  className={`px-2 py-1 text-[9.5px] font-bold rounded-md transition-all cursor-pointer ${simulatedF === 25 ? 'bg-rose-600 text-white shadow-xs' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 border border-slate-800'}`}
                >
                  🛑 Irmãos/Pai (25.0%)
                </button>
              </div>

              {/* Status Alert */}
              <div className={`p-3 rounded-lg border text-xs leading-relaxed space-y-1 ${fRiskColor}`}>
                <div className="font-extrabold uppercase tracking-wide text-[10px] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-ping" />
                  {fRiskTitle}
                </div>
                <p className="text-[11px] opacity-90">{fRiskDesc}</p>
              </div>
            </div>

            {/* Simulated physical impacts table */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                Impactos Clínicos e Produtivos Projetados:
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-0.5">
                  <span className="text-[9.5px] font-semibold text-slate-400 uppercase">Peso ao Desmame</span>
                  <div className="text-base font-mono font-bold text-rose-400">
                    -{weaningLoss.toFixed(2)} kg
                  </div>
                  <p className="text-[9px] text-slate-400 leading-snug">Perda ponderal direta pela depressão metabólica.</p>
                </div>

                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-0.5">
                  <span className="text-[9.5px] font-semibold text-slate-400 uppercase">Peso ao Sobreano</span>
                  <div className="text-base font-mono font-bold text-rose-400">
                    -{yearlingLoss.toFixed(2)} kg
                  </div>
                  <p className="text-[9px] text-slate-400 leading-snug">Efeito residual prejudicial na fase de crescimento pós-desmame.</p>
                </div>

                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-0.5">
                  <span className="text-[9.5px] font-semibold text-slate-400 uppercase">Intervalo de Partos</span>
                  <div className="text-base font-mono font-bold text-amber-400">
                    +{intervalIncrease.toFixed(1)} dias
                  </div>
                  <p className="text-[9px] text-slate-400 leading-snug">Prejuízo na fertilidade e atraso na concepção da fêmea.</p>
                </div>

                <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-0.5">
                  <span className="text-[9.5px] font-semibold text-slate-400 uppercase">Suscetibilidade Clínica</span>
                  <div className="text-base font-mono font-bold text-rose-400">
                    +{immuneCost.toFixed(0)}%
                  </div>
                  <p className="text-[9px] text-slate-400 leading-snug">Aumento de incidências infecciosas por deficiência imunológica.</p>
                </div>
              </div>
            </div>
          </div>

          {/* OTIMIZADOR MULTIOBJETIVO DE KINGHORN (2011) */}
          <div className="xl:col-span-6 bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <div className="p-1.5 bg-indigo-950/80 text-indigo-400 rounded-lg border border-indigo-800/60">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Dimensão 2</h4>
                <h3 className="text-sm font-black text-slate-100">Otimização Multiobjetivo (Kinghorn, 2011)</h3>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              O sistema calcula o índice corrigido subtraindo o risco de parentesco do mérito genético:
              <br />
              <strong className="text-indigo-300 font-mono text-[11.5px] block my-1.5 bg-indigo-950/80 p-1.5 rounded text-center border border-indigo-800/60">
                Índice Corrigido = Índice Original - (λ × F_progênie)
              </strong>
              Modifique a <strong className="text-slate-200">Aversão ao Risco (Lambda - λ)</strong> abaixo para ver como o algoritmo reordena os touros.
            </p>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-300">
                  <span>Peso de Aversão ao Risco (λ):</span>
                  <span className="font-mono text-indigo-300 bg-indigo-950/80 border border-indigo-800/60 px-2 py-0.5 rounded">
                    {simulatedLambda}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  step={10}
                  value={simulatedLambda}
                  onChange={(e) => setSimulatedLambda(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between text-[9px] text-slate-400 font-bold">
                  <span>0 (Ignora parentesco)</span>
                  <span>100 (Recomendável)</span>
                  <span>200 (Aversão Extrema)</span>
                </div>
              </div>
            </div>

            {/* Simulated Duel of Bulls */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 block">
                Cenário de Simulação: Cruzar com Matriz "Estrela" (Filha de "Faraó")
              </span>

              <div className="space-y-3">
                {/* BULL A CARD */}
                <div className={`p-3 rounded-xl border transition ${indexACorr >= indexBCorr ? 'bg-indigo-950/60 border-indigo-800 shadow-sm' : 'bg-slate-950 border-slate-800 opacity-70'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-100">Touro A: Hércules (Superior, mas Parente)</span>
                        {indexACorr >= indexBCorr && <span className="bg-indigo-600 text-white text-[8px] px-1.5 py-0.5 rounded font-black uppercase">Indicado #1</span>}
                      </div>
                      <p className="text-[9.5px] text-slate-400 leading-tight">Filho direto de "Faraó". Produz cria com <strong className="text-rose-400">F = 12.5%</strong>.</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] text-slate-400 block font-semibold">Índice Corrigido</span>
                      <span className="font-mono font-black text-sm text-slate-100">{indexACorr.toFixed(1)} pts</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[9px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-1.5">
                    <span>Índice Base: {indexAOrig}</span>
                    <span className="text-rose-400 font-medium">Penalidade de Endogamia: -{penaltyA.toFixed(1)} ({simulatedLambda} × 12.5%)</span>
                  </div>
                </div>

                {/* BULL B CARD */}
                <div className={`p-3 rounded-xl border transition ${indexBCorr > indexACorr ? 'bg-indigo-950/60 border-indigo-800 shadow-sm' : 'bg-slate-950 border-slate-800 opacity-70'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-100">Touro B: Soberano (Médio, mas Seguro)</span>
                        {indexBCorr > indexACorr && <span className="bg-indigo-600 text-white text-[8px] px-1.5 py-0.5 rounded font-black uppercase">Indicado #1</span>}
                      </div>
                      <p className="text-[9.5px] text-slate-400 leading-tight">Completamente sem parentesco. Produz cria com <strong className="text-emerald-400">F = 0%</strong>.</p>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] text-slate-400 block font-semibold">Índice Corrigido</span>
                      <span className="font-mono font-black text-sm text-slate-100">{indexBCorr.toFixed(1)} pts</span>
                    </div>
                  </div>
                  <div className="mt-2 text-[9px] text-slate-400 flex items-center justify-between border-t border-slate-800 pt-1.5">
                    <span>Índice Base: {indexBOrig}</span>
                    <span className="text-emerald-400 font-medium">Penalidade de Endogamia: -{penaltyB.toFixed(1)} ({simulatedLambda} × 0%)</span>
                  </div>
                </div>
              </div>

              {/* Explicação da dinâmica */}
              <div className="p-3 bg-indigo-950 text-indigo-200 rounded-lg text-[10px] leading-relaxed border border-indigo-900/80">
                <span className="text-amber-300 font-bold block mb-0.5">🧠 Conclusão Estatística:</span>
                Ao regular o Lambda para <span className="font-bold text-white">{simulatedLambda}</span>, o sistema escolhe o <strong>{recommendedBull}</strong>. 
                {simulatedLambda < 100 ? (
                  <span> Com Lambda baixo, você está priorizando o desempenho genético isolado, aceitando os prejuízos de um bezerro fraco decorrente de endogamia.</span>
                ) : (
                  <span> Com Lambda equilibrado ou alto, o sistema descarta com segurança a opção consanguinidade e promove o touro livre de parentesco, mesmo que ele tenha DEPs um pouco menores. Isso protege a rentabilidade de longo prazo!</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* COMPLEMENTARIDADE DE RAÇAS E HETEROZIGOSE */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <div className="p-1.5 bg-emerald-950/80 text-emerald-400 rounded-lg border border-emerald-800/60">
              <Dna className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Dimensão 3</h4>
              <h3 className="text-sm font-black text-slate-100">Laboratório de Heterozigose e Cruzamento Industrial</h3>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Selecione o perfil genético da Matriz e do Touro. O laboratório calcula a retenção de <strong className="text-slate-200">Heterozigose Individual Projetada</strong> na cria e estima o impacto zootécnico do vigor híbrido.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-center">
            
            {/* Inputs de Raça */}
            <div className="lg:col-span-5 space-y-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Perfil Genético da Matriz (Mãe):</label>
                <select
                  value={simulatedDamBreed}
                  onChange={(e) => setSimulatedDamBreed(e.target.value as any)}
                  className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-900 font-semibold text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="nelore">🥩 Nelore Puro (Zebuíno - 100%)</option>
                  <option value="angus">🌾 Angus Puro (Taurino Britânico - 100%)</option>
                  <option value="f1_ang_nel">🧬 F1 Angus × Nelore (Composta - 50%/50%)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Raça do Reprodutor (Pai):</label>
                <select
                  value={simulatedSireBreed}
                  onChange={(e) => setSimulatedSireBreed(e.target.value as any)}
                  className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-900 font-semibold text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="nelore">🥩 Nelore (Zebu Puro)</option>
                  <option value="angus">🐂 Angus (Taurino Britânico)</option>
                  <option value="hereford">🌾 Hereford (Taurino Britânico)</option>
                  <option value="senepol">🍀 Senepol (Taurino Adaptado)</option>
                </select>
              </div>

              <div className="text-[9.5px] text-slate-400 leading-relaxed bg-slate-900 p-3 rounded-lg border border-slate-800">
                <strong className="text-emerald-400 block mb-0.5">💡 Conceito de Vigor Híbrido:</strong>
                O cruzamento de raças puras e distantes (como Nelore × Angus) resulta em bezerros que superam a média de produção de seus pais em taxas de crescimento e fertilidade devido ao "efeito do choque de sangue".
              </div>
            </div>

            {/* Gráfico/Progresso Radial de Heterozigose */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center space-y-2">
              <div className="relative w-32 h-32 flex items-center justify-center">
                {/* SVG circular track and progress */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className="stroke-slate-800"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    className="stroke-emerald-500 transition-all duration-500"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * heterosis)}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Heterozigose</span>
                  <span className="text-xl font-mono font-black text-slate-100">{(heterosis * 100).toFixed(0)}%</span>
                </div>
              </div>
              <span className="text-[10px] font-extrabold text-emerald-300 bg-emerald-950/80 border border-emerald-800/80 px-2.5 py-0.5 rounded-full uppercase">
                {heterosis === 1 ? 'Vigor Máximo (F1)' : heterosis === 0.75 ? 'Vigor Elevado (Tricross)' : heterosis === 0.5 ? 'Retrocruzamento' : 'Zero Heterose'}
              </span>
            </div>

            {/* Resultados do Cruzamento */}
            <div className="lg:col-span-4 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div>
                <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 block">Classificação de Complementaridade</span>
                <span className="text-xs font-black text-slate-100 block">{complementarityTitle}</span>
                <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">{complementarityDesc}</p>
              </div>

              {heterosis > 0 && (
                <div className="border-t border-slate-800/80 pt-2 space-y-1.5">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 block">Vantagem Estimada por Heterose Individual:</span>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>+{weaningBoost.toFixed(2)} kg na desmama de bezerros</span>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* ESTUDOS DE CASO ACADÊMICOS */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3.5 shadow-xl">
          <div className="flex items-center gap-1.5 text-slate-300">
            <BookOpen className="w-4 h-4 text-indigo-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Estudos de Caso de Tomada de Decisão:</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => {
                setSimulatedF(12.5);
                setSimulatedLambda(0);
              }}
              className="p-3 text-left rounded-xl bg-rose-950/30 hover:bg-rose-950/60 border border-rose-900/60 transition duration-150 space-y-1 group cursor-pointer"
            >
              <span className="text-xs font-bold text-rose-300 block group-hover:text-rose-200 transition-colors">🍂 1. A Consanguinidade Oculta</span>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Bezerro fruto de acasalamento entre meio-irmãos com Lambda zerado. Veja o desastre financeiro da depressão endogâmica.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSimulatedDamBreed('nelore');
                setSimulatedSireBreed('angus');
              }}
              className="p-3 text-left rounded-xl bg-emerald-950/30 hover:bg-emerald-950/60 border border-emerald-900/60 transition duration-150 space-y-1 group cursor-pointer"
            >
              <span className="text-xs font-bold text-emerald-300 block group-hover:text-emerald-200 transition-colors">🌾 2. Cruzamento F1 Angus x Nelore</span>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Simulação de cruzamento industrial perfeito. Veja o pico biológico de 100% de heterozigose e o bônus de peso ao desmame.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSimulatedF(12.5);
                setSimulatedLambda(140);
              }}
              className="p-3 text-left rounded-xl bg-indigo-950/30 hover:bg-indigo-950/60 border border-indigo-900/60 transition duration-150 space-y-1 group cursor-pointer"
            >
              <span className="text-xs font-bold text-indigo-300 block group-hover:text-indigo-200 transition-colors">🛡️ 3. Correção de Kinghorn Ativa</span>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Configure um Lambda ativo de 140 para ver como o algoritmo multiobjetivo corrige o erro e promove o touro sem parentesco.
              </p>
            </button>
          </div>
        </div>

        {/* ROTEIRO DE AULA PRÁTICA */}
        <div className="bg-gradient-to-r from-indigo-950/80 to-purple-950/80 p-5 rounded-2xl border border-indigo-900/80 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 border-b border-indigo-900/60 pb-2">
            <GraduationCap className="w-5 h-5 text-indigo-400" />
            <div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-400 block">Atividade Supervisionada</span>
              <h3 className="text-sm font-black text-indigo-100">Roteiro de Atividade Prática: Decisão Genética & Acasalamentos</h3>
            </div>
          </div>
          
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Considere-se o consultor genético oficial da fazenda. Siga as tarefas práticas abaixo utilizando os painéis de simulação para responder às perguntas clássicas de planejamento de estações de monta:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[10.5px]">
            <div className="bg-slate-900 p-3.5 rounded-xl border border-indigo-900/60 space-y-2 flex flex-col justify-between">
              <div>
                <span className="inline-block bg-rose-950/80 text-rose-300 font-extrabold text-[8.5px] px-2 py-0.5 rounded-full mb-1 border border-rose-800/60">Tarefa 1</span>
                <h4 className="font-bold text-slate-100">Custo da Endogamia</h4>
                <p className="text-[9.5px] text-slate-400 leading-relaxed mt-1">
                  Ative o <strong>Caso 1 (Consanguinidade Oculta)</strong>. Verifique o peso ao desmame perdido. Se o preço do bezerro vivo for <strong>R$ 12.00/kg</strong>, qual é a perda monetária direta por bezerro sob F = 12.5%?
                </p>
              </div>
              <div className="bg-slate-950 p-2 rounded text-[8.5px] text-indigo-200 font-semibold border border-indigo-900/60 leading-normal">
                💡 <strong className="text-indigo-300 block font-bold mb-0.5">Diagnóstico Zootécnico:</strong> Perda de Peso = 5.62kg | Prejuízo estimado de R$ 67.50 por cria produzida!
              </div>
            </div>

            <div className="bg-slate-900 p-3.5 rounded-xl border border-indigo-900/60 space-y-2 flex flex-col justify-between">
              <div>
                <span className="inline-block bg-amber-950/80 text-amber-300 font-extrabold text-[8.5px] px-2 py-0.5 rounded-full mb-1 border border-amber-800/60">Tarefa 2</span>
                <h4 className="font-bold text-slate-100">Ponto de Equilíbrio (λ)</h4>
                <p className="text-[9.5px] text-slate-400 leading-relaxed mt-1">
                  Ative o <strong>Caso 3 (Correção Ativa)</strong>. Vá alterando o Lambda (<span className="font-serif italic">λ</span>) progressivamente de 0 a 200. Qual é o valor exato de <span className="font-serif italic">λ</span> em que o sistema inverte a recomendação do Touro A para o Touro B?
                </p>
              </div>
              <div className="bg-slate-950 p-2 rounded text-[8.5px] text-indigo-200 font-semibold border border-indigo-900/60 leading-normal">
                💡 <strong className="text-indigo-300 block font-bold mb-0.5">Diagnóstico Zootécnico:</strong> O equilíbrio ocorre exatamente em λ = 40. Qualquer peso acima disso seleciona o Touro B (Soberano) pela segurança biológica.
              </div>
            </div>

            <div className="bg-slate-900 p-3.5 rounded-xl border border-indigo-900/60 space-y-2 flex flex-col justify-between">
              <div>
                <span className="inline-block bg-emerald-950/80 text-emerald-300 font-extrabold text-[8.5px] px-2 py-0.5 rounded-full mb-1 border border-emerald-800/60">Tarefa 3</span>
                <h4 className="font-bold text-slate-100">Estratégias de Cruzamento</h4>
                <p className="text-[9.5px] text-slate-400 leading-relaxed mt-1">
                  Selecione uma fêmea <strong>F1 Angus x Nelore</strong>. Compare o vigor híbrido final acasalando-a com touro <strong>Nelore</strong> (Retrocruzamento) vs touro <strong>Senepol</strong> (Three-way cross). Qual delas retém maior heterose?
                </p>
              </div>
              <div className="bg-slate-950 p-2 rounded text-[8.5px] text-indigo-200 font-semibold border border-indigo-900/60 leading-normal">
                💡 <strong className="text-indigo-300 block font-bold mb-0.5">Diagnóstico Zootécnico:</strong> O Tricross (Senepol) retém 75% de heterose materna e individual, enquanto o retrocruzamento retém apenas 50%.
              </div>
            </div>
          </div>
        </div>

        {/* QUIZ ZOOTÉCNICO DE ACASALAMENTO */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-400 animate-bounce" />
              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-indigo-400">Desafio Acadêmico</h4>
                <h3 className="text-sm font-black">Quiz de Fixação de Conceitos</h3>
              </div>
            </div>
            {quizSubmitted && (
              <button
                onClick={handleQuizReset}
                className="text-[10px] font-bold text-indigo-300 hover:text-white flex items-center gap-1 bg-slate-850 px-2.5 py-1.5 rounded-lg border border-slate-800 transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reiniciar Quiz
              </button>
            )}
          </div>

          <div className="space-y-6">
            {quizQuestions.map((q, idx) => {
              const selectedOpt = quizAnswers[q.id];
              const isCorrect = selectedOpt === q.correct;

              return (
                <div key={q.id} className="space-y-2 border-b border-slate-800/60 pb-5 last:border-0 last:pb-0">
                  <p className="text-xs font-bold text-slate-200">
                    {idx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((option, oIdx) => {
                      let btnStyle = 'bg-slate-950/40 border-slate-800 hover:bg-slate-950/80 text-slate-300';
                      if (quizSubmitted) {
                        if (oIdx === q.correct) {
                          btnStyle = 'bg-emerald-950/60 border-emerald-500 text-emerald-200 font-bold';
                        } else if (selectedOpt === oIdx) {
                          btnStyle = 'bg-rose-950/60 border-rose-500 text-rose-200 font-bold';
                        } else {
                          btnStyle = 'bg-slate-950/20 border-slate-900 text-slate-500';
                        }
                      } else if (selectedOpt === oIdx) {
                        btnStyle = 'bg-indigo-950 border-indigo-500 text-indigo-200 font-bold';
                      }

                      return (
                        <button
                          key={oIdx}
                          disabled={quizSubmitted}
                          onClick={() => handleAnswerSelect(q.id, oIdx)}
                          className={`w-full text-left p-3 rounded-xl border text-[11px] leading-snug transition duration-150 flex items-start gap-2.5 ${btnStyle} ${!quizSubmitted ? 'cursor-pointer' : ''}`}
                        >
                          <span className="w-5 h-5 shrink-0 rounded-full bg-slate-800 flex items-center justify-center text-[9px] font-bold">
                            {String.fromCharCode(65 + oIdx)}
                          </span>
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>

                  {quizSubmitted && selectedOpt !== undefined && (
                    <div className={`p-3 rounded-lg border text-[10px] leading-relaxed ${isCorrect ? 'bg-emerald-950/20 border-emerald-900/50 text-emerald-300' : 'bg-rose-950/20 border-rose-900/50 text-rose-300'}`}>
                      <strong className="block mb-0.5">{isCorrect ? '✓ Excelente!' : '✗ Alternativa Incorreta'}</strong>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {!quizSubmitted ? (
            <button
              type="button"
              onClick={() => setQuizSubmitted(true)}
              disabled={Object.keys(quizAnswers).length < quizQuestions.length}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-extrabold text-[10px] py-2.5 px-4 rounded-xl uppercase tracking-wider transition cursor-pointer"
            >
              Enviar Respostas do Quiz
            </button>
          ) : (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Seu Desempenho</span>
              <p className="text-sm font-black text-slate-100">
                Você acertou <strong className="text-emerald-400">{Object.keys(quizAnswers).filter(id => quizAnswers[Number(id)] === quizQuestions.find(q => q.id === Number(id))?.correct).length}</strong> de <strong className="text-indigo-400">{quizQuestions.length}</strong> questões!
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-900 text-slate-100 rounded-2xl shadow-xl border border-slate-800 p-6 space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 flex items-center justify-center text-white shadow-sm ring-2 ring-rose-500/20">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-indigo-300 bg-indigo-950/80 border border-indigo-800/80 px-2 py-0.5 rounded-full">
                  MOTOR ZOOTÉCNICO DE DECISÃO
                </span>
                <span className="text-[9px] font-mono text-slate-400">
                  Meuwissen & Luo (1992) • Kinghorn (2011)
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-100 tracking-tight">
                Acasalamento Planejado & Otimização Dirigida
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onGoToBLUP && (
              <button
                type="button"
                onClick={onGoToBLUP}
                className="text-xs font-bold text-indigo-300 hover:text-indigo-100 bg-indigo-950/80 hover:bg-indigo-900/80 border border-indigo-800 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                title="Voltar para a Avaliação Genética BLUP"
              >
                <Dna className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                <span>Avaliação Genética BLUP</span>
              </button>
            )}
            <span className="text-[10px] font-bold text-slate-300 bg-slate-950 border border-slate-800 px-3 py-1 rounded-lg flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {availableDams.length} Matrizes / {availableSires.length} Reprodutores Aptos
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-400 max-w-4xl leading-relaxed">
          Selecione uma matriz individual, um lote de campo ou ative o otimizador IATF Coletivo. O motor científico calcula recursivamente a matriz de parentesco pedigree <span className="font-mono font-bold text-slate-200">A</span>, prevê o coeficiente de consanguinidade projetado da progênie (<span className="font-mono font-bold text-rose-400">F_progênie</span>) e pondera o ganho genético aditivo (DEPs) sob a trava de penalização por aversão ao risco <span className="font-mono font-bold text-indigo-400">Lambda (λ)</span>.
        </p>

        {/* Amplified Educational banner explaining mating zootecny */}
        <div className="bg-gradient-to-r from-rose-950/40 via-indigo-950/40 to-slate-950/60 border border-indigo-900/50 rounded-xl p-4 mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-slate-300 shadow-sm">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-[11px] space-y-1 leading-relaxed">
              <p className="font-extrabold text-rose-300 uppercase tracking-wide flex items-center gap-2">
                <span>Vínculo Direto com a Avaliação Genética BLUP</span>
                <span className="text-[9px] bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded-full font-mono font-bold border border-indigo-800">
                  MME Solved
                </span>
              </p>
              <p className="text-slate-400">
                Este assistente utiliza as <strong>DEPs e Acurácias estimadas pelo modelo BLUP (Henderson, 1975 / Meuwissen & Luo, 1992)</strong> calculadas na aba de Avaliação Genética. O índice multiobjetivo de <strong>Kinghorn (2011)</strong> cruza automaticamente as predições aditivas das matrizes e touros selecionados sob a penalização de endogamia <span className="font-semibold text-indigo-300">Lambda (λ)</span>.
              </p>
            </div>
          </div>
          {onGoToBLUP && (
            <button
              type="button"
              onClick={onGoToBLUP}
              className="shrink-0 text-[11px] font-bold text-indigo-300 bg-slate-900 hover:bg-slate-800 border border-indigo-800 px-3 py-1.5 rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              <Dna className="w-3.5 h-3.5 text-indigo-400" />
              <span>Ver Matriz BLUP</span>
            </button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left column: Selection parameters */}
        <div className="space-y-4 md:col-span-1 border-r border-slate-800/80 pr-0 md:pr-6">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Matriz & Espécie</h3>

          <div className="pt-2 border-t border-slate-800/80">
             <label className="block text-[11px] font-semibold text-slate-300 mb-2 flex items-center">
               <span>Modo de Acasalamento</span>
               <InfoTooltip
                 title="Modos de Acasalamento"
                 content="Escolha entre acasalamento individual (uma fêmea por vez), Lote Coletivo (planejar touros para a média de um grupo de manejo) ou IATF Coletivo (otimizador linear que distribui o pool de touros de forma ótima limitando doses por touro)."
                 theory="O acasalamento ótimo pode ser calculated de forma individual para ganhos genéticos pontuais, ou através de otimização de portfólio (Mate Selection, Kinghorn 2011) para maximizar o ganho de todo o rebanho sob restrições físicas."
                 practice="Utilize 'IATF Coletivo' para planejar as inseminações de toda a estação de monta de uma vez, limitando o número máximo de doses por touro para economizar sêmen e evitar gargalos."
               />
             </label>
             <div className="grid grid-cols-3 gap-1 mb-3">
               <button
                 type="button"
                 onClick={() => { setMatingMode('individual'); setSelectedLote(''); setSelectedSireId(''); setRecommendations([]); setCollectiveResults(null); }}
                 className={`py-1.5 px-1 rounded-md text-[9px] font-bold border text-center transition cursor-pointer ${matingMode === 'individual' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'}`}
               >
                 Individual
               </button>
               <button
                 type="button"
                 onClick={() => { setMatingMode('lote'); setSelectedDamId(''); setSelectedSireId(''); setRecommendations([]); setCollectiveResults(null); }}
                 className={`py-1.5 px-1 rounded-md text-[9px] font-bold border text-center transition cursor-pointer ${matingMode === 'lote' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'}`}
               >
                 Lote Coletivo
               </button>
               <button
                 type="button"
                 onClick={() => { setMatingMode('multitouro'); setSelectedDamId(''); setSelectedSireId(''); setRecommendations([]); setCollectiveResults(null); setSelectedMultiBulls(availableSires.map(s => s.id)); }}
                 className={`py-1.5 px-1 rounded-md text-[9px] font-bold border text-center transition cursor-pointer ${matingMode === 'multitouro' ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'}`}
               >
                 IATF Coletivo
               </button>
             </div>

             {matingMode === 'individual' ? (
               <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center">
                    <span>Matriz Selecionada (Dam)</span>
                    <InfoTooltip
                      title="Seleção de Matrizes"
                      content="Fêmeas ativas e aptas à reprodução no rebanho."
                      theory="A fêmea contribui com 50% dos genes aditivos da progênie e é fundamental para transmitir habilidade materna e fertilidade à próxima geração."
                      practice="Escolha uma matriz com dados genômicos completos para obter maior acurácia (Acc) nas projeções de ganho genético do bezerro."
                    />
                  </label>
                  <select
                    value={selectedDamId}
                    onChange={(e) => handleDamChange(e.target.value)}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 font-semibold text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- Selecione uma Fêmea --</option>
                    {availableDams.map(dam => {
                      const bStr = Object.keys(dam.breedComp).join('/');
                      return (
                        <option key={dam.id} value={dam.id}>
                          {dam.id} - {dam.name} ({bStr})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center">
                    <span>Touro Selecionado (Sire)</span>
                    <InfoTooltip
                      title="Simulação Específica de Touro"
                      content="Selecione um reprodutor específico para avaliar a compatibilidade genética e a consanguinidade individual simulada com a fêmea escolhida."
                      theory="Cruzamentos específicos nos permitem simular o coeficiente de parentesco direto entre qualquer par de animais."
                      practice="Deixe em 'Todos ou Sugeridos' para que o sistema vasculhe todo o banco de touros e indique automaticamente as melhores opções de cruzamento."
                    />
                  </label>
                  <select
                    value={selectedSireId}
                    onChange={(e) => setSelectedSireId(e.target.value)}
                    disabled={!selectedDamId}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 font-semibold text-slate-100 focus:outline-none focus:border-indigo-500 disabled:bg-slate-900 disabled:text-slate-600"
                  >
                    <option value="">-- Todos ou Sugeridos --</option>
                    {availableSires.map(sire => {
                      const bStr = Object.keys(sire.breedComp).join('/');
                      return (
                        <option key={sire.id} value={sire.id}>
                          {sire.id} - {sire.name} ({bStr})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            ) : matingMode === 'lote' ? (
              <div className="space-y-3">
                {renderLoteSelector()}
                {renderLoteSireSelector()}
              </div>
            ) : (
              <div className="space-y-3">
                {renderLoteSelector()}
                {renderMultiBullSelector()}
              </div>
            )}
          </div>
          
          <div className="pt-2 border-t border-slate-800/80">
            <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center">
              <span>Objetivo de Produção (Presets de Mercado)</span>
              <InfoTooltip
                title="Objetivos Econômicos e Presets"
                content="Permite carregar ponderações automáticas de pesos com base no objetivo comercial do rebanho."
                theory="Os presets simulam diferentes índices de seleção multicaracterística (Hazel, 1943), focando em traços de importância econômica distinta dependendo do modelo de negócios."
                practice="Escolha 'Ciclo Curto' se seu foco for vender animais pesados diretamente para o frigorífico, ou 'Novilhas de Reposição' se sua prioridade for reter as fêmeas para crescer a fazenda."
              />
            </label>
            <div className="flex flex-col gap-1.5 mt-2">
               <button
                  type="button"
                  onClick={() => setPresetMode('padrao')}
                  title="Busca o melhor equilíbrio entre peso ao desmame, carcaça e precocidade sem focar em apenas uma linha extrema."
                  className={`text-left px-3 py-2 text-[10px] font-medium border rounded-lg transition-colors cursor-pointer ${presetMode === 'padrao' ? 'bg-indigo-950/80 border-indigo-800 text-indigo-200' : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:bg-slate-800/80'}`}
               >
                 <span className="font-bold block text-slate-100">⚖️ Equilíbrio Padrão</span>
                 <span className="text-slate-400">Equilibra peso à desmama, rendimento de carcaça e fertilidade.</span>
               </button>
               <button
                  type="button"
                  onClick={() => setPresetMode('ciclo_curto')}
                  title="Ideal para venda de bezerros para confinamento rápido. Foca em ganho de peso ao sobreano e acabamento precoce com gordura na carcaça."
                  className={`text-left px-3 py-2 text-[10px] font-medium border rounded-lg transition-colors cursor-pointer ${presetMode === 'ciclo_curto' ? 'bg-indigo-950/80 border-indigo-800 text-indigo-200' : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:bg-slate-800/80'}`}
               >
                 <span className="font-bold block text-slate-100">🚀 Foco em Ciclo Curto (Corte)</span>
                 <span className="text-slate-400">Prioriza crescimento rápido (Peso ao Sobreano) e gordura de acabamento (EGS).</span>
               </button>
               <button
                  type="button"
                  onClick={() => setPresetMode('reposicao')}
                  title="Foco em produzir fêmeas excelentes para ficarem no rebanho. Valoriza leite/habilidade materna e precocidade sexual (PE)."
                  className={`text-left px-3 py-2 text-[10px] font-medium border rounded-lg transition-colors cursor-pointer ${presetMode === 'reposicao' ? 'bg-indigo-950/80 border-indigo-800 text-indigo-200' : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:bg-slate-800/80'}`}
               >
                 <span className="font-bold block text-slate-100">🍼 Produzir Novilhas de Reposição</span>
                 <span className="text-slate-400">Habilidade materna/leite (Desmame) e precocidade de fertilidade (PE).</span>
               </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80 space-y-4">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
              <label className="block text-[11.5px] font-bold text-slate-200 flex items-center">
                <Scale className="w-3.5 h-3.5 text-indigo-400 mr-1" />
                <span>Evitar Parentesco Próximo (Lambda - λ)</span>
                <InfoTooltip
                  title="Aversão ao Risco de Consanguinidade"
                  content="Fator multiplicador de penalidade (Lambda) para evitar cruzamentos com touros aparentados."
                  theory="O método Mate Selection (Kinghorn, 2011) usa uma função penalizada: Índice_Corrigido = Índice_Genético - λ × Parentesco_Médio. Isso remove touros aparentados sem descartar genes excelentes."
                  practice="Mantenha o valor recomendado de 100 para ter o melhor equilíbrio entre ganho genético e controle de endogamia zootécnica."
                />
              </label>
              
              <p className="text-[10px] text-slate-400 leading-tight">
                Mova o controle para definir quanto o programa deve penalizar/descartar touros que tenham parentesco (evitar consanguidade):
              </p>

              <input 
                type="range"
                min="0"
                max="200"
                step="10"
                value={lambdaPenalty}
                onChange={(e) => handlePenaltyChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-bold">
                <span>0 (Aceita Parentesco)</span>
                <span className="text-indigo-400 font-extrabold text-[10px]">Ajustado em: {lambdaPenalty}</span>
                <span>200 (Evita ao Máximo)</span>
              </div>

              {/* Dynamic explanations cards for ranchers */}
              {(() => {
                const expl = getLambdaExplanation(lambdaPenalty);
                return (
                  <div className={`p-2.5 rounded border text-[10.5px] leading-relaxed transition-all duration-200 mt-2 ${expl.color}`}>
                    <strong className="block text-[11px] uppercase tracking-wide mb-0.5">{expl.title}</strong>
                    {expl.text}
                  </div>
                );
              })()}
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
              <label className="block text-[11.5px] font-bold text-slate-200 flex items-center">
                <ShieldCheck className="w-3.5 h-3.5 text-rose-400 mr-1" />
                <span>Bloqueio Duro de Endogamia (F%)</span>
                <InfoTooltip
                  title="Filtro de Descarte por Inbreeding"
                  content="Coeficiente limite acima do qual qualquer cruzamento é sumariamente proibido."
                  theory="A depressão por endogamia reduz vigor híbrido e bem-estar (Burrow, 1993). O cruzamento de meio-irmãos gera F = 6.25% e de irmãos inteiros gera F = 12.5%."
                  practice="Recomendamos fixar em 6.25% (padrão internacional) para evitar o surgimento de defeitos congênitos e perdas de peso na desmama."
                />
              </label>
              <input 
                type="range"
                min="0"
                max="25"
                step="0.25"
                value={maxFTolerance}
                onChange={(e) => handleMaxFChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
              />
              <div className="flex justify-between text-[9px] text-slate-400 font-bold">
                <span>0% (Sem tolerância)</span>
                <span className="text-rose-400 font-extrabold text-[10px]">{maxFTolerance}% MAX</span>
                <span>25%</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Acasalamentos que gerem crias com grau acima de <strong className="text-rose-400">{maxFTolerance}%</strong> (ex: cruzar meio-irmãos é 6,25%) serão **descartados automaticamente** da lista de recomendação.
              </p>
            </div>
          </div>

          {/* Exibição de Características (DEPs no Acasalamento) */}
          <div className="bg-slate-950 rounded-xl p-3.5 border border-indigo-900/50 space-y-3 shadow-md">
            {/* Header & Tooltip */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
              <div className="flex items-center gap-1.5">
                <div className="p-1 rounded bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                </div>
                <label className="text-[11px] font-bold text-slate-200 uppercase tracking-wide flex items-center">
                  <span>Exibição de Características</span>
                  <InfoTooltip
                    title="Traços e DEPs de Comparação no Acasalamento"
                    content="Selecione as DEPs (Diferenças Esperadas na Progênie) que serão analisadas no gráfico de radar biométrico e no cálculo de segregamento genético da progênie."
                    theory="As DEPs selecionadas alimentam o modelo multicaracterístico que compara o touro, a matriz/lote e a cria projetada, quantificando os ganhos aditivos esperados."
                    practice="Utilize os botões de atalho ou clique diretamente nos cards de características para personalizar seu diagnóstico zootécnico."
                  />
                </label>
              </div>
              <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-indigo-950/80 text-indigo-300 border border-indigo-800/60 font-mono">
                {selectedTraitsKeys.length} / {TRAITS_OPTIONS.length} ativas
              </span>
            </div>

            {/* Quick Action Presets */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[9px] font-bold text-slate-400 mr-1 uppercase">Atalhos:</span>
              <button
                type="button"
                onClick={handleSelectAllTraits}
                className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-indigo-950/80 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-800/60 transition cursor-pointer flex items-center gap-1"
              >
                <Eye className="w-2.5 h-2.5 text-indigo-400" /> Todas (8)
              </button>
              <button
                type="button"
                onClick={handleSelectStandardBLUP}
                className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition cursor-pointer"
              >
                BLUP Padrão (5)
              </button>
              <button
                type="button"
                onClick={handleSelectGrowthTraits}
                className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition cursor-pointer"
              >
                Crescimento (4)
              </button>
              <button
                type="button"
                onClick={handleSelectCarcassFertility}
                className="text-[9.5px] font-bold px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition cursor-pointer"
              >
                Carcaça & Repr. (4)
              </button>
            </div>

            {/* Interactive Trait Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {TRAITS_OPTIONS.map(opt => {
                const isActive = selectedTraitsKeys.includes(opt.key);
                return (
                  <div
                    key={opt.key}
                    onClick={() => toggleTraitSelection(opt.key)}
                    className={`p-2 rounded-lg border transition-all duration-150 cursor-pointer flex items-center justify-between select-none ${
                      isActive
                        ? `${opt.activeBg} ${opt.activeBorder} ring-1 ring-indigo-500/40 shadow-sm`
                        : 'bg-slate-900/50 border-slate-800/80 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={e => {
                          e.stopPropagation();
                          toggleTraitSelection(opt.key);
                        }}
                        className="rounded text-indigo-500 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer bg-slate-900 border-slate-700 shrink-0"
                      />
                      <span className={`text-[9.5px] font-black px-1.5 py-0.2 rounded border uppercase tracking-wider shrink-0 ${opt.badgeClass}`}>
                        {opt.shortKey}
                      </span>
                      <div className="truncate">
                        <span className="text-[10px] font-bold text-slate-100 block truncate leading-tight">
                          {opt.name}
                        </span>
                        <span className="text-[8.5px] text-slate-400 font-mono block">
                          {opt.unit} • {opt.category}
                        </span>
                      </div>
                    </div>
                    <span className={`text-[8.5px] font-bold shrink-0 ml-1 flex items-center gap-0.5 ${isActive ? opt.textColor : 'text-slate-500'}`}>
                      {isActive ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Info notice */}
            <div className="flex items-center gap-1.5 text-[9px] text-slate-400 bg-slate-900/60 p-2 rounded border border-slate-800/80">
              <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
              <span>
                As DEPs selecionadas alimentam em tempo real o radar biométrico, o segregamento e o $\Delta$ da progênie.
              </span>
            </div>
          </div>

          {!batchMode && selectedDamObj && (
            <div className="bg-indigo-950/40 rounded-xl p-4 border border-indigo-800/80 space-y-2">
              <h4 className="text-[10px] font-bold text-indigo-300 uppercase">Perfil Fisiológico</h4>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between border-b border-indigo-900/50 pb-1">
                  <span className="text-slate-400">Fazenda:</span>
                  <span className="font-bold text-slate-100">{selectedDamObj.rebanho}</span>
                </div>
                <div className="flex justify-between border-b border-indigo-900/50 pb-1">
                  <span className="text-slate-400">Manejo:</span>
                  <span className="font-bold text-slate-100">{selectedDamObj.manejo}</span>
                </div>
                <div className="flex justify-between border-b border-indigo-900/50 pb-1">
                  <span className="text-slate-400">Nascimento:</span>
                  <span className="font-semibold text-slate-100 font-mono">{selectedDamObj.birthDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Pai e Mãe:</span>
                  <span className="font-mono text-[10px] text-slate-300">
                    {selectedDamObj.sireId || '?'}/{selectedDamObj.damId || '?'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {batchMode && loteTarget && (
            <div className="bg-indigo-950/40 rounded-xl p-4 border border-indigo-800/80 space-y-2">
              <h4 className="text-[10px] font-bold text-indigo-300 uppercase">Perfil do Lote</h4>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between border-b border-indigo-900/50 pb-1">
                  <span className="text-slate-400">Fazenda:</span>
                  <span className="font-bold text-slate-100">{loteTarget.rebanho}</span>
                </div>
                <div className="flex justify-between border-b border-indigo-900/50 pb-1">
                  <span className="text-slate-400">Manejo:</span>
                  <span className="font-bold text-slate-100">{loteTarget.manejo}</span>
                </div>
                <div className="flex justify-between border-b border-indigo-900/50 pb-1">
                  <span className="text-slate-400">Volumetria:</span>
                  <span className="font-semibold text-indigo-300 font-mono tracking-tight">{loteTarget.count} MATRIZES</span>
                </div>
              </div>
              <p className="text-[9px] text-indigo-300/80 leading-tight mt-2">
                 O algoritmo ponderará toda a heterogeneidade genética deste grupo, priorizando touros que cobrem os gargalos da maioria minimizando endogamia média do lote.
              </p>
            </div>
          )}
        </div>

        {/* Right columns: Recommendations list */}
        <div className="md:col-span-2 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800/80 pb-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              {matingMode === 'multitouro' ? 'Resultado do Acasalamento IATF Coletivo' : 'Sugestões de Reprodutores Alvo'}
            </h3>
            {matingMode === 'multitouro' && collectiveResults && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleConfirmIatfDoses}
                  className="flex items-center gap-1.5 text-[10.5px] font-bold text-indigo-200 bg-indigo-900/90 hover:bg-indigo-800 border border-indigo-700/80 rounded-lg px-2.5 py-1 transition cursor-pointer active:scale-[0.98] shadow-xs"
                  title="Atualizar automaticamente o estoque de sêmen no botijão deduzindo as doses de sêmen utilizadas nesta rodada IATF."
                >
                  <Dna className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Confirmar Execução & Deduzir Doses</span>
                </button>
                <button
                  onClick={exportCollectiveMatingXLSX}
                  className="flex items-center gap-1 text-[10.5px] font-bold text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-800/80 rounded-lg px-2.5 py-1 transition cursor-pointer active:scale-[0.98]"
                  title="Exportar plano de acasalamento planejado para planilha Excel."
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Exportar Planilha IATF
                </button>
              </div>
            )}
            {matingMode !== 'multitouro' && recommendations.length > 0 && (
              <button
                onClick={exportMatingRecommendationsXLSX}
                className="flex items-center gap-1 text-[10.5px] font-bold text-emerald-300 bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-800/80 rounded-lg px-2.5 py-1 transition cursor-pointer active:scale-[0.98]"
                title="Exportar plano de acasalamento planejado para planilha Excel."
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Exportar Planilha
              </button>
            )}
          </div>

          {matingMode === 'multitouro' ? (
             !collectiveResults ? (
               <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 bg-slate-950 border border-dashed border-slate-800 rounded-2xl">
                 <HeartHandshake className="w-10 h-10 stroke-1 text-slate-500 mb-2" />
                 <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wide">Planejamento IATF Coletivo (Lote Multitouros)</h4>
                 <p className="text-[11px] text-slate-400 max-w-sm leading-relaxed mt-1">
                    Selecione o lote de fêmeas na barra lateral, defina o pool de touros de seu interesse e clique em <strong>"Otimizar IATF Coletivo"</strong> para calcular a alocação matemática perfeita.
                 </p>
               </div>
             ) : (
               <div className="space-y-6">
                 {/* Aggregated KPI Cards */}
                 <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                   <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-md">
                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Matrizes Alocadas</span>
                     <span className="text-lg font-mono font-black text-slate-100">{collectiveResults.stats.totalDams}</span>
                     <span className="text-[8px] text-emerald-400 font-bold block">100% Cobertas</span>
                   </div>
                   <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-md">
                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Reprodutores Ativos</span>
                     <span className="text-lg font-mono font-black text-slate-100">{collectiveResults.stats.activeSiresCount} / {selectedMultiBulls.length}</span>
                     <span className="text-[8px] text-indigo-400 font-bold block">Empregados no Lote</span>
                   </div>
                   <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-md">
                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Índice Médio Filho</span>
                     <span className="text-lg font-mono font-black text-indigo-300">+{collectiveResults.stats.avgIndexProj}</span>
                     <span className="text-[8px] text-indigo-400 font-bold block">Capacidade Aditiva Média</span>
                   </div>
                   <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-md">
                     <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Consanguinidade (F%)</span>
                     <span className={`text-lg font-mono font-black ${collectiveResults.stats.avgFProj >= 4.0 ? 'text-amber-400' : 'text-emerald-400'}`}>{collectiveResults.stats.avgFProj}%</span>
                     <span className="text-[8px] text-slate-400 block">Grau de Inbreeding Médio</span>
                   </div>
                 </div>

                 {/* Bull distribution chart */}
                 <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-3 shadow-md">
                   <h4 className="text-[10px] font-extrabold text-slate-300 uppercase tracking-widest">Distribuição de Matrizes por Reprodutor</h4>
                   <div className="space-y-2">
                     {Object.entries(collectiveResults.bullDistribution).map(([sireId, count]) => {
                       const sire = animals.find(a => a.id === sireId);
                       if (!sire || (count as number) === 0) return null;
                       const pct = (count as number) / collectiveResults.stats.totalDams * 100;
                       return (
                         <div key={sireId} className="space-y-1">
                           <div className="flex justify-between text-xs font-semibold text-slate-200">
                             <span>{sire.id} - {sire.name} ({Object.keys(sire.breedComp).join('/')})</span>
                             <span className="font-mono">{count as number} matrizes ({pct.toFixed(0)}%)</span>
                           </div>
                           <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden">
                             <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${pct}%` }}></div>
                           </div>
                         </div>
                       );
                     })}
                   </div>
                 </div>

                 {/* Detailed pair-up table */}
                 <div className="overflow-x-auto border border-slate-800 rounded-xl shadow-md bg-slate-950">
                   <table className="w-full text-left border-collapse font-sans">
                     <thead>
                       <tr className="bg-slate-900 text-[9px] font-bold text-slate-400 uppercase border-b border-slate-800 tracking-wider">
                         <th className="py-2.5 px-3">Matriz</th>
                         <th className="py-2.5 px-3">Touro Designado (Sire)</th>
                         <th className="py-2.5 px-3 text-center">Inbreeding (F)</th>
                         <th className="py-2.5 px-3 text-right">Média Proj. EPD</th>
                         <th className="py-2.5 px-3 text-right">Índice MSI</th>
                         <th className="py-2.5 px-3 text-center">Ficha Completa</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-800 text-xs">
                       {collectiveResults.pairings.map((p: any, idx: number) => {
                         const colorClass = p.riskStatus === 'high_risk' 
                           ? 'text-rose-300 font-bold bg-rose-950/80 border border-rose-800 px-1.5 py-0.5 rounded text-[10px]' 
                           : p.riskStatus === 'warning' 
                           ? 'text-amber-300 font-bold bg-amber-950/80 border border-amber-800 px-1.5 py-0.5 rounded text-[10px]' 
                           : 'text-emerald-300 font-bold bg-emerald-950/80 border border-emerald-800 px-1.5 py-0.5 rounded text-[10px]';

                         return (
                           <tr key={idx} className="hover:bg-slate-900/60 transition">
                             <td className="py-2.5 px-3">
                               <div className="font-bold text-slate-100">{p.dam.name}</div>
                               <div className="text-[9px] font-mono text-slate-400">{p.dam.id} • {Object.keys(p.dam.breedComp).join('/')}</div>
                             </td>
                             <td className="py-2.5 px-3">
                               <div className="font-bold text-slate-100">{p.sire.name}</div>
                               <div className="text-[9px] font-mono text-slate-400">{p.sire.id} • {Object.keys(p.sire.breedComp).join('/')}</div>
                             </td>
                             <td className="py-2.5 px-3 text-center">
                               <span className={colorClass}>
                                 {p.fOffspringProj}%
                               </span>
                             </td>
                             <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-300">
                               +{p.indexProj}
                             </td>
                             <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-200">
                               {p.msiScore.toFixed(2)}
                             </td>
                             <td className="py-2.5 px-3 text-center">
                               <button
                                 type="button"
                                 onClick={() => setProgenyModalData({
                                   sire: p.sire,
                                   dam: p.dam,
                                   fOffspringProj: p.fOffspringProj,
                                   riskStatus: p.riskStatus,
                                   msiScore: p.msiScore,
                                   indexProj: p.indexProj
                                 })}
                                 className="bg-indigo-950/80 hover:bg-indigo-900/80 text-indigo-300 border border-indigo-800 font-bold text-[9px] px-2 py-1 rounded transition uppercase cursor-pointer"
                               >
                                 Ver Ficha
                               </button>
                             </td>
                           </tr>
                         );
                       })}
                     </tbody>
                   </table>
                 </div>
               </div>
             )
          ) : ((matingMode === 'individual' && !selectedDamId) || (matingMode === 'lote' && !selectedLote)) ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 bg-slate-950 border border-dashed border-slate-800 rounded-2xl">
              <HeartHandshake className="w-10 h-10 stroke-1 text-slate-500 mb-2" />
              <p className="text-xs font-medium text-slate-300">
                 {matingMode === 'lote' ? 'Selecione um lote ao lado para calcular os cruzamentos recomendados médios.' : 'Selecione uma matriz ao lado para calcular os cruzamentos recomendados.'}
              </p>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="text-center py-8 text-slate-400 italic text-xs bg-slate-950 border border-slate-800 rounded-xl">
              Nenhum touro reprodutor disponível para acasalamento cadastrado nesta categoria.
            </div>
          ) : (
            <div className="space-y-4">
              {recommendations.map((rec, index) => {
                const sireObj = animals.find(a => a.id === rec.sireId);
                const sireBreedStr = sireObj ? Object.keys(sireObj.breedComp).join('/') : 'Purebred';
                const referenceDamObj = selectedDamObj || (loteTarget ? loteTarget.damsInLote[0] : null);
                const damBreedStr = referenceDamObj ? Object.keys(referenceDamObj.breedComp).join('/') : 'Purebred';
                
                // Heterosis check (if main breeds differ)
                let isCrossbreed = false;
                let projectedBreedComp: Record<string, number> = {};
                if (referenceDamObj && sireObj) {
                  const damMain = Object.keys(referenceDamObj.breedComp).sort((a,b) => referenceDamObj.breedComp[b] - referenceDamObj.breedComp[a])[0];
                  const sireMain = Object.keys(sireObj.breedComp).sort((a,b) => sireObj.breedComp[b] - sireObj.breedComp[a])[0];
                  if (damMain && sireMain && damMain !== sireMain) {
                    isCrossbreed = true;
                  }
                  
                  // Compute expected breed fractions
                  Object.entries(referenceDamObj.breedComp).forEach(([b, frac]) => {
                    projectedBreedComp[b] = (projectedBreedComp[b] || 0) + Number(frac) * 0.5;
                  });
                  Object.entries(sireObj.breedComp).forEach(([b, frac]) => {
                    projectedBreedComp[b] = (projectedBreedComp[b] || 0) + Number(frac) * 0.5;
                  });
                }
                
                const progenyBreedStr = Object.entries(projectedBreedComp)
                  .sort((a,b) => b[1] - a[1])
                  .map(([b, frac]) => `${b} ${(frac * 100).toFixed(0)}%`)
                  .join(' / ');

                // Calculate heterozygosity of expected progênie
                let progHeterozygosity = 0;
                if (sireObj && referenceDamObj) {
                  let sumIntersect = 0;
                  const allBreeds = new Set([
                    ...Object.keys(sireObj.breedComp),
                    ...Object.keys(referenceDamObj.breedComp)
                  ]);
                  allBreeds.forEach(breed => {
                    const pS = sireObj.breedComp[breed] || 0;
                    const pD = referenceDamObj.breedComp[breed] || 0;
                    sumIntersect += pS * pD;
                  });
                  progHeterozygosity = Math.max(0, Math.min(1.0, 1.0 - sumIntersect));
                }

                // Build Radar Data
                const activeTraits = selectedTraitsKeys.map(k => TRAITS_OPTIONS.find(t => t.key === k)!);

                const radarData = activeTraits.map(trait => {
                  const sireDep = evaluationEstimates[trait.key]?.[rec.sireId]?.dep || 0;
                  
                  let damDep = 0;
                  if (!batchMode) {
                     damDep = evaluationEstimates[trait.key]?.[selectedDamId]?.dep || 0;
                  } else if (loteTarget) {
                     const total = loteTarget.damsInLote.reduce((acc, sumDam) => acc + (evaluationEstimates[trait.key]?.[sumDam.id]?.dep || 0), 0);
                     damDep = total / loteTarget.damsInLote.length;
                  }
                  const progDep = (sireDep + damDep) / 2;

                  return {
                    subject: trait.label,
                    DamName: normalizeDep(damDep, trait.key),
                    Touro: normalizeDep(sireDep, trait.key),
                    Progênie: normalizeDep(progDep, trait.key),
                    deltaAbs: progDep - damDep,
                    prog: progDep,
                    base: damDep,
                    fullMark: 100,
                  };
                });

                const deltaData = radarData.map(item => ({
                  name: item.subject,
                  Evolução: Number(item.deltaAbs.toFixed(2))
                }));

                return (
                  <div
                    key={rec.sireId}
                    className={`border rounded-xl p-4 transition duration-200 relative ${
                      rec.riskStatus === 'high_risk'
                        ? 'border-rose-800/80 bg-rose-950/30 hover:bg-rose-950/50'
                        : rec.riskStatus === 'warning'
                        ? 'border-amber-800/80 bg-amber-950/30 hover:bg-amber-950/50'
                        : 'border-slate-800 bg-slate-950 hover:border-indigo-800/80 shadow-md'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            RANK #{index + 1}
                          </span>
                          <span className="font-bold text-slate-100 font-mono text-[13px]">{rec.sireId}</span>
                          <span className="text-xs font-semibold px-1.5 py-0.2 bg-slate-900 text-slate-300 border border-slate-800 rounded">
                            {sireBreedStr}
                          </span>
                        </div>
                        <h4 className="text-xs text-slate-400 mt-0.5">{rec.sireName}</h4>
                      </div>

                      <div className="text-right flex items-center gap-4">
                        <div>
                          <span className="block text-[9px] text-slate-400 uppercase font-bold text-right" title="Mate Selection Index (MSI)">MSI (MateSel)</span>
                          <span className="text-sm font-extrabold text-indigo-300 flex items-center justify-end gap-1">
                            {rec.msiScore}
                          </span>
                        </div>
                        <div className="pl-4 border-l border-slate-800">
                          <span className="block text-[9px] text-slate-400 uppercase font-bold text-right">Índice Bruto</span>
                          <span className="text-sm font-extrabold text-emerald-400 flex items-center justify-end gap-1">
                            <TrendingUp className="w-3 h-3 text-emerald-400" />
                            {rec.indexProj}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Visual Complementary Radar & Heterosis */}
                    <div className="mt-4 border-t border-slate-800/80 pt-4 flex flex-col lg:flex-row gap-6 items-center">
                      <div className="w-full lg:w-1/3 flex flex-col justify-between">
                        <div className="text-center">
                          <h4 
                            className="text-[11px] font-bold text-slate-200 uppercase flex items-center justify-center gap-1 mb-1 cursor-help"
                            title="O cruzamento corrige falhas: se a mãe é fraca em uma característica, o sistema recomenda um touro forte nela para puxar o bezerro para cima."
                          >
                            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                            Complementariedade da Cria
                            <Info className="w-3 h-3 text-slate-400 inline" />
                          </h4>
                        </div>

                         {/* Farmer-friendly explanation box */}
                        <div className="my-2 bg-gradient-to-r from-indigo-950/60 to-slate-950/80 border border-indigo-800/50 p-2.5 rounded-lg text-[10px] text-slate-300 leading-relaxed">
                          <span className="font-extrabold text-indigo-300 block uppercase tracking-wide text-[9px] mb-0.5">O que é complementar?</span>
                          Casar as qualidades do touro com as necessidades da vaca. Se a fêmea possui valor baixo (linha laranja tracejada), o sistema busca um touro superior (linha azul tracejada) para compensar, resultando em uma cria com genética elevada e equilibrada (área verde).
                        </div>

                        <div className="h-[210px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                               <PolarGrid stroke="#334155" />
                              <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 9, fontWeight: 'bold' }} />
                              <Radar name={batchMode ? 'Média Lote (Laranja)' : 'Matriz (Laranja)'} dataKey="DamName" stroke="#f97316" strokeWidth={2.5} fill="#f97316" fillOpacity={0.2} strokeDasharray="4 3"/>
                              <Radar name="Touro (Azul)" dataKey="Touro" stroke="#818cf8" fill="#6366f1" fillOpacity={0.1} strokeDasharray="3 3" />
                              <Radar name="Cria Projetada (Verde)" dataKey="Progênie" stroke="#10b981" fill="#10b981" fillOpacity={0.45} />
                              <Legend wrapperStyle={{ fontSize: '8.5px', marginTop: '5px' }} />
                              <RechartsTooltip wrapperStyle={{ fontSize: '10px' }} formatter={(value: number) => value.toFixed(0)} />
                            </RadarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="w-full lg:w-2/3 space-y-4">
                        {isCrossbreed && (
                           <div className="flex items-start gap-2 bg-gradient-to-r from-amber-950/60 to-orange-950/60 border border-amber-800/60 p-3 rounded-lg text-slate-200">
                             <Zap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                             <div>
                               <h5 className="text-[11px] font-bold text-amber-300 uppercase">Choque de Sangue e Vigor Híbrido (Heterozigose)</h5>
                               <p className="text-[10px] text-amber-200 leading-tight mt-0.5">
                                 Este acasalamento utiliza cruzamento industrial ({progenyBreedStr}). A progênie experimentará retenção de vigor híbrido, aumentando rusticidade e ganhos não explicados apenas pela genética aditiva (DEP).
                               </p>
                             </div>
                           </div>
                        )}

                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <div 
                              className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 uppercase cursor-help border-b border-dashed border-slate-700"
                              title="Exibe a faixa provável de variação genética da cria. Como a transmissão de genes é aleatória (segregação mendeliana), a cria pode herdar um valor acima ou abaixo da média projetada. Quanto maior a Acurácia (Acc), menor é essa margem de variação."
                            >
                              <Info className="w-3.5 h-3.5 text-indigo-400" />
                              Probabilidade de Segregamento Genético
                            </div>
                          </div>
                      
                          <div className="flex flex-wrap gap-2">
                            {activeTraits.map(trait => {
                              const sireDep = evaluationEstimates[trait.key]?.[rec.sireId]?.dep || 0;
                              let damDep = 0;
                              if (!batchMode) {
                                 damDep = evaluationEstimates[trait.key]?.[selectedDamId]?.dep || 0;
                              } else if (loteTarget) {
                                 const total = loteTarget.damsInLote.reduce((acc, sumDam) => acc + (evaluationEstimates[trait.key]?.[sumDam.id]?.dep || 0), 0);
                                 damDep = total / loteTarget.damsInLote.length;
                              }
                              
                              const sireAcc = evaluationEstimates[trait.key]?.[rec.sireId]?.acc || 0;
                              let damAcc = 0;
                              if (!batchMode) {
                                 damAcc = evaluationEstimates[trait.key]?.[selectedDamId]?.acc || 0;
                              } else if (loteTarget) {
                                 const totalAcc = loteTarget.damsInLote.reduce((acc, sumDam) => acc + (evaluationEstimates[trait.key]?.[sumDam.id]?.acc || 0), 0);
                                 damAcc = totalAcc / loteTarget.damsInLote.length;
                              }
                              
                              const progDep = (sireDep + damDep) / 2;
                              const avgAcc = (sireAcc + damAcc) / 2;
                              
                              // Calculate error margin based on Accuracy (1 - Acc) * Standard Deviation of trait
                              const margin = (1 - avgAcc) * (maxVariances[trait.key] || 1);
                              const minDep = progDep - margin;
                              const maxDep = progDep + margin;
                              
                              return (
                                <div key={trait.key} className={`flex-1 min-w-[80px] border rounded-lg p-2 text-center flex flex-col justify-center items-center ${trait.bg}`}>
                                  <span className="text-[9px] uppercase font-bold text-slate-300 opacity-90 mb-0.5">{trait.label}</span>
                                  <div className="flex flex-col items-center">
                                    <span className="font-mono text-[8px] font-medium text-slate-400">Média: {progDep > 0 ? '+' : ''}{progDep.toFixed(2)}</span>
                                    <span className="font-mono text-[10px] font-black text-slate-100 leading-tight mt-0.5">
                                      {minDep > 0 ? '+' : ''}{minDep.toFixed(2)} a {maxDep > 0 ? '+' : ''}{maxDep.toFixed(2)}
                                    </span>
                                  </div>
                                  <span className="text-[8px] text-slate-300 mt-1 font-medium bg-slate-950/60 border border-slate-800 px-1 rounded-sm">Acc Média: {(avgAcc * 100).toFixed(0)}%</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        
                        <div className="pt-2">
                          <div className="flex items-center justify-between mb-2">
                            <div 
                              className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 uppercase cursor-help border-b border-dashed border-slate-700"
                              title="Demonstra o ganho ou perda genética (Delta Δ) esperado na progênie em comparação com a mãe ou com a média do lote. Exemplo: se o gráfico indica +2.5 para Peso ao Desmame, espera-se que o bezerro nasça com uma habilidade genética de ganho de peso 2.5 kg superior à da mãe."
                            >
                              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                              Impacto Esperado (Δ Progênie vs {batchMode ? 'Lote' : 'Matriz'})
                            </div>
                          </div>
                          <div className="h-[120px] w-full bg-slate-900 rounded-lg border border-slate-800 p-2">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={deltaData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                                <RechartsTooltip 
                                  wrapperStyle={{ fontSize: '10px' }} 
                                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                  formatter={(value: number) => [`${value > 0 ? '+' : ''}${value}`, 'Evolução']}
                                />
                                <ReferenceLine y={0} stroke="#64748b" />
                                <Bar dataKey="Evolução" radius={[2, 2, 0, 0]} maxBarSize={30}>
                                  {deltaData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.Evolução > 0 ? '#10b981' : entry.Evolução < 0 ? '#f43f5e' : '#cbd5e1'} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800/80 pt-3">
                      {/* Left side: Consanguinity and Heterozygosity bars */}
                      <div className="space-y-3">
                        {/* Consanguinity Bar */}
                        <div>
                          <div className="flex justify-between items-center text-[10px] mb-1">
                            <span className="text-slate-400">Consanguinidade da progênie estimada (F)</span>
                            <span className={`font-mono font-bold ${
                              rec.riskStatus === 'high_risk'
                                ? 'text-rose-400'
                                : rec.riskStatus === 'warning'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                            }`}>
                              {rec.fOffspringProj}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-900 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-all duration-300 ${
                                rec.riskStatus === 'high_risk'
                                  ? 'bg-rose-500'
                                  : rec.riskStatus === 'warning'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, rec.fOffspringProj * 8)}%` }} // Scaling representation for easy visual
                            />
                          </div>
                        </div>

                        {/* Heterozigose da progênie */}
                        <div>
                          <div className="flex justify-between items-center text-[10px] mb-1">
                            <span className="text-slate-400">Heterozigose da progênie</span>
                            <span className="font-mono font-bold text-indigo-300">
                              {(progHeterozygosity * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-900 rounded-full h-1.5">
                            <div
                              className="h-1.5 rounded-full transition-all duration-300 bg-indigo-500"
                              style={{ width: `${Math.min(100, progHeterozygosity * 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Warning badges and simulation card */}
                      <div className="flex flex-col sm:flex-row items-center gap-3 w-full">
                        <div className="flex-1 w-full">
                          {rec.riskStatus === 'high_risk' ? (
                            <div className="flex items-center gap-1.5 text-rose-300 bg-rose-950/80 border border-rose-800/80 p-2 rounded-lg w-full">
                              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                              <div className="text-[10px] leading-tight">
                                <strong>Aviso Consanguíneo Elevado:</strong> F ≥ 6.25%. Risco máximo de depressão por endogamia e malformações. Não recomendado.
                              </div>
                            </div>
                          ) : rec.riskStatus === 'warning' ? (
                            <div className="flex items-center gap-1.5 text-amber-300 bg-amber-950/80 border border-amber-800/80 p-2 rounded-lg w-full">
                              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                              <div className="text-[10px] leading-tight">
                                <strong>Alerta de Parentesco:</strong> F entre 3.1% e 6.2%. Acasalamento de monitoramento ativo em rebanho zootécnico.
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-emerald-300 bg-emerald-950/80 border border-emerald-800/80 p-2 rounded-lg w-full">
                              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                              <div className="text-[10px] leading-tight">
                                <strong>Acasalamento Seguro:</strong> Genealogias limpas. Proporção nula ou basal de consanguinidade na futura cria.
                              </div>
                            </div>
                          )}
                        </div>

                        <button
                          onClick={() => {
                            const damObj = selectedDamObj || (loteTarget ? loteTarget.damsInLote[0] : null);
                            if (sireObj && damObj) {
                              setProgenyModalData({
                                sire: sireObj,
                                dam: damObj,
                                fOffspringProj: rec.fOffspringProj,
                                riskStatus: rec.riskStatus,
                                msiScore: rec.msiScore,
                                indexProj: rec.indexProj
                              });
                            }
                          }}
                          className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-1.5 py-2 px-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-lg shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Ficha da Progênie
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {progenyModalData && (
        <ProgenyModal
          sire={progenyModalData.sire}
          dam={progenyModalData.dam}
          animals={animals}
          indexConfig={indexConfig}
          evaluationEstimates={evaluationEstimates}
          fOffspringProj={progenyModalData.fOffspringProj}
          riskStatus={progenyModalData.riskStatus}
          msiScore={progenyModalData.msiScore}
          indexProj={progenyModalData.indexProj}
          onClose={() => setProgenyModalData(null)}
        />
      )}

      {isLoteModalOpen && (() => {
        // Calculate all breeds for the modal filter
        const modalAllBreeds = Array.from(new Set(availableDams.flatMap(d => Object.keys(d.breedComp))));

        // Calculate indices for all dams for filtering/ranking
        const damsWithModalStats = availableDams.map(d => {
          const ind = calculateSelectionIndex(d, effectiveIndexConfig, evaluationEstimates);
          const fPct = (d.inbreeding || 0) * 100;
          return { dam: d, index: ind, inbreedingPct: fPct };
        });

        // Filter dams
        let filteredModalDams = damsWithModalStats.filter(({ dam, index }) => {
          const q = loteModalSearch.toLowerCase().trim();
          const matchSearch = !q || 
            dam.id.toLowerCase().includes(q) || 
            dam.name.toLowerCase().includes(q) ||
            (dam.sireId && dam.sireId.toLowerCase().includes(q)) ||
            (dam.damId && dam.damId.toLowerCase().includes(q));
          
          const matchRebanho = !loteModalRebanhoFilter || dam.rebanho === loteModalRebanhoFilter;
          const matchBreed = !loteModalBreedFilter || (dam.breedComp && dam.breedComp[loteModalBreedFilter]);
          
          return matchSearch && matchRebanho && matchBreed;
        });

        // Apply Top % filter if selected
        if (loteModalTopPercent > 0) {
          const sortedByInd = [...filteredModalDams].sort((a, b) => b.index - a.index);
          const cutoff = Math.ceil(sortedByInd.length * (loteModalTopPercent / 100));
          const allowedIds = new Set(sortedByInd.slice(0, cutoff).map(x => x.dam.id));
          filteredModalDams = filteredModalDams.filter(x => allowedIds.has(x.dam.id));
        }

        // Apply sorting
        filteredModalDams.sort((a, b) => {
          if (loteModalSortBy === 'index') return b.index - a.index;
          if (loteModalSortBy === 'inbreeding') return a.inbreedingPct - b.inbreedingPct;
          if (loteModalSortBy === 'name') return a.dam.name.localeCompare(b.dam.name);
          return a.dam.id.localeCompare(b.dam.id);
        });

        // Real-time diagnostics of selected dams
        const selectedDamsObjects = damsWithModalStats.filter(x => loteModalSelectedDams.includes(x.dam.id));
        const selectedCount = selectedDamsObjects.length;
        let selectedAvgIndex = 0;
        let selectedAvgF = 0;
        const selectedBreedCounts: Record<string, number> = {};

        if (selectedCount > 0) {
          const sumInd = selectedDamsObjects.reduce((acc, cur) => acc + cur.index, 0);
          const sumF = selectedDamsObjects.reduce((acc, cur) => acc + cur.inbreedingPct, 0);
          selectedAvgIndex = Number((sumInd / selectedCount).toFixed(1));
          selectedAvgF = Number((sumF / selectedCount).toFixed(2));

          selectedDamsObjects.forEach(({ dam }) => {
            Object.entries(dam.breedComp || {}).forEach(([b, frac]) => {
              selectedBreedCounts[b] = (selectedBreedCounts[b] || 0) + (frac as number);
            });
          });
        }

        const totalFrac = Object.values(selectedBreedCounts).reduce((a, b) => a + b, 0);
        const modalBreedBreakdown = Object.entries(selectedBreedCounts).map(([b, val]) => ({
          breed: b,
          pct: totalFrac > 0 ? Math.round((val / totalFrac) * 100) : 0
        })).sort((a, b) => b.pct - a.pct);

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
              {/* Header */}
              <div className="bg-slate-950 px-5 py-4 border-b border-slate-800 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-950 border border-indigo-700/80 rounded-xl text-indigo-400">
                    <FolderPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                      <span>{editingLote ? 'Editar Lote Personalizado' : 'Criar Novo Lote de Matrizes'}</span>
                      <span className="text-[10px] font-extrabold bg-indigo-950 text-indigo-300 border border-indigo-700/80 px-2 py-0.5 rounded-full">
                        {availableDams.length} matrizes disponíveis
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Selecione e filtre as fêmeas para formação do lote com diagnóstico genético em tempo real.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLoteModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveModalLote} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-5 space-y-4 overflow-y-auto flex-1">
                  {/* Basic Info: Name and Description */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        Nome do Lote <span className="text-rose-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: IATF Lote 1 - Primíparas Pasto 4"
                        value={loteModalName}
                        onChange={(e) => setLoteModalName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 font-semibold focus:outline-none focus:border-indigo-500 shadow-inner"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1">
                        Descrição / Objetivo Zootécnico
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Matrizes para acasalamento direcionado de reposição"
                        value={loteModalDesc}
                        onChange={(e) => setLoteModalDesc(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 font-medium focus:outline-none focus:border-indigo-500 shadow-inner"
                      />
                    </div>
                  </div>

                  {/* Zootechnical Filters */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Filtros Zootécnicos Rápidos</span>
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Mostrando <strong className="text-slate-200">{filteredModalDams.length}</strong> de {availableDams.length} matrizes
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      {/* Search */}
                      <div className="relative sm:col-span-1">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
                        <input
                          type="text"
                          placeholder="Buscar ID, Nome, Pais..."
                          value={loteModalSearch}
                          onChange={(e) => setLoteModalSearch(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                        {loteModalSearch && (
                          <button
                            type="button"
                            onClick={() => setLoteModalSearch('')}
                            className="absolute right-2 top-2 text-slate-500 hover:text-slate-300"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {/* Rebanho / Manejo */}
                      <select
                        value={loteModalRebanhoFilter}
                        onChange={(e) => setLoteModalRebanhoFilter(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="">Todos Rebanhos</option>
                        {Array.from(new Set(availableDams.map(d => d.rebanho))).sort().map(reb => (
                          <option key={reb} value={reb}>{reb}</option>
                        ))}
                      </select>

                      {/* Breed Filter */}
                      <select
                        value={loteModalBreedFilter}
                        onChange={(e) => setLoteModalBreedFilter(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="">Todas as Raças</option>
                        {modalAllBreeds.map(b => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>

                      {/* Top % Filter */}
                      <select
                        value={loteModalTopPercent}
                        onChange={(e) => setLoteModalTopPercent(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="0">Qualquer Percentil</option>
                        <option value="10">🏆 Top 10% do Índice</option>
                        <option value="25">🏆 Top 25% do Índice</option>
                        <option value="50">🏆 Top 50% do Índice</option>
                      </select>
                    </div>

                    {/* Mass Selection Action Shortcuts */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <span>Ordenar por:</span>
                        <button
                          type="button"
                          onClick={() => setLoteModalSortBy('index')}
                          className={`px-1.5 py-0.5 rounded cursor-pointer ${loteModalSortBy === 'index' ? 'bg-indigo-900 text-indigo-200 font-bold' : 'hover:bg-slate-800 text-slate-400'}`}
                        >
                          Índice
                        </button>
                        <button
                          type="button"
                          onClick={() => setLoteModalSortBy('inbreeding')}
                          className={`px-1.5 py-0.5 rounded cursor-pointer ${loteModalSortBy === 'inbreeding' ? 'bg-indigo-900 text-indigo-200 font-bold' : 'hover:bg-slate-800 text-slate-400'}`}
                        >
                          Menor F
                        </button>
                        <button
                          type="button"
                          onClick={() => setLoteModalSortBy('id')}
                          className={`px-1.5 py-0.5 rounded cursor-pointer ${loteModalSortBy === 'id' ? 'bg-indigo-900 text-indigo-200 font-bold' : 'hover:bg-slate-800 text-slate-400'}`}
                        >
                          ID
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const ids = filteredModalDams.map(x => x.dam.id);
                            setLoteModalSelectedDams(prev => Array.from(new Set([...prev, ...ids])));
                          }}
                          className="text-[10px] font-bold text-indigo-300 hover:text-white bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/80 px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1"
                        >
                          <CheckSquare className="w-3 h-3 text-indigo-400" />
                          <span>Selecionar Filtradas ({filteredModalDams.length})</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const sortedByInd = [...availableDams].sort((a, b) => {
                              const indA = calculateSelectionIndex(a, effectiveIndexConfig, evaluationEstimates);
                              const indB = calculateSelectionIndex(b, effectiveIndexConfig, evaluationEstimates);
                              return indB - indA;
                            });
                            const top25Count = Math.ceil(sortedByInd.length * 0.25);
                            const top25Ids = sortedByInd.slice(0, top25Count).map(d => d.id);
                            setLoteModalSelectedDams(top25Ids);
                          }}
                          className="text-[10px] font-bold text-emerald-300 hover:text-white bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700/80 px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1"
                        >
                          <Trophy className="w-3 h-3 text-emerald-400" />
                          <span>Top 25% do Rebanho</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const filteredIds = new Set(filteredModalDams.map(x => x.dam.id));
                            setLoteModalSelectedDams(prev => {
                              const notInPrev = filteredModalDams.filter(x => !prev.includes(x.dam.id)).map(x => x.dam.id);
                              const keepOthers = prev.filter(id => !filteredIds.has(id));
                              return [...keepOthers, ...notInPrev];
                            });
                          }}
                          className="text-[10px] font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2 py-1 rounded-md transition cursor-pointer"
                        >
                          Inverter
                        </button>

                        <button
                          type="button"
                          onClick={() => setLoteModalSelectedDams([])}
                          className="text-[10px] font-bold text-rose-300 hover:text-white bg-rose-950/60 hover:bg-rose-900 border border-rose-800/80 px-2 py-1 rounded-md transition cursor-pointer"
                        >
                          Limpar
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Real-Time Lote Diagnostic Panel */}
                  <div className="bg-slate-950 border border-indigo-900/60 rounded-xl p-3 space-y-2 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Diagnóstico Zootécnico do Lote em Formação</span>
                      </span>
                      <span className="text-[10px] font-extrabold bg-indigo-900 text-indigo-200 px-2 py-0.5 rounded-full">
                        {selectedCount} matrizes selecionadas
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                        <span className="text-[9px] text-slate-400 block font-medium">Tamanho do Lote</span>
                        <span className="text-xs font-black text-slate-100">{selectedCount} matrizes</span>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                        <span className="text-[9px] text-slate-400 block font-medium">Índice Médio (Ī)</span>
                        <span className="text-xs font-black text-indigo-400">{selectedCount > 0 ? selectedAvgIndex : '--'}</span>
                      </div>
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                        <span className="text-[9px] text-slate-400 block font-medium">Inbreeding Médio (F̄)</span>
                        <span className={`text-xs font-black ${selectedAvgF > 6.25 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {selectedCount > 0 ? `${selectedAvgF}%` : '--'}
                        </span>
                      </div>
                    </div>

                    {modalBreedBreakdown.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-900 text-[9px]">
                        <span className="text-slate-400 font-medium">Composição do Lote:</span>
                        {modalBreedBreakdown.map(b => (
                          <span key={b.breed} className="bg-slate-900 text-slate-300 border border-slate-800 px-1.5 py-0.5 rounded">
                            {b.breed}: <strong className="text-slate-100">{b.pct}%</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Fluid Dams Selection List */}
                  <div className="border border-slate-800 bg-slate-950 rounded-xl max-h-64 overflow-y-auto divide-y divide-slate-800/60 p-1">
                    {filteredModalDams.length === 0 ? (
                      <div className="text-center py-6 text-slate-500 text-xs italic">
                        Nenhuma matriz atende aos filtros selecionados.
                      </div>
                    ) : (
                      filteredModalDams.map(({ dam, index, inbreedingPct }) => {
                        const isChecked = loteModalSelectedDams.includes(dam.id);
                        const bStr = Object.keys(dam.breedComp).join('/');
                        return (
                          <label
                            key={dam.id}
                            className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition select-none ${isChecked ? 'bg-indigo-950/50 border border-indigo-800/60' : 'hover:bg-slate-900 border border-transparent'}`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setLoteModalSelectedDams(prev => [...prev, dam.id]);
                                  } else {
                                    setLoteModalSelectedDams(prev => prev.filter(id => id !== dam.id));
                                  }
                                }}
                                className="w-4 h-4 rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 accent-indigo-600 cursor-pointer shrink-0"
                              />
                              <div className="truncate">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-xs text-slate-100">{dam.id}</span>
                                  <span className="text-xs text-slate-300 truncate">{dam.name}</span>
                                </div>
                                <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                                  <span>{dam.rebanho} • {dam.manejo}</span>
                                  <span>•</span>
                                  <span className="text-slate-300">{bStr}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-3">
                              <span className="bg-indigo-950 text-indigo-300 border border-indigo-800/60 px-2 py-0.5 rounded text-[10px] font-extrabold">
                                Índ: {index.toFixed(1)}
                              </span>
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${inbreedingPct > 6.25 ? 'bg-amber-950 text-amber-300 border border-amber-800' : 'bg-slate-900 text-slate-400 border border-slate-800'}`}>
                                F: {inbreedingPct.toFixed(1)}%
                              </span>
                              {isChecked && (
                                <Check className="w-4 h-4 text-indigo-400 shrink-0 ml-1" />
                              )}
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="bg-slate-950 px-5 py-3.5 border-t border-slate-800 flex justify-between items-center shrink-0">
                  <div className="text-xs text-slate-400">
                    Total no lote: <strong className="text-indigo-400 font-bold">{selectedCount}</strong> matrizes
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsLoteModalOpen(false)}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold rounded-lg shadow-md transition cursor-pointer active:scale-95 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>{editingLote ? 'Atualizar Lote' : 'Salvar e Usar Lote'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
