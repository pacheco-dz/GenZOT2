/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Animal, GeneticParameters, SelectionIndexConfig, Species, WeightStandardizationSettings, CustomLote } from './types';
import { initialAnimals, defaultGeneticParameters, defaultSelectionIndexConfig } from './utils/dummyData';
import { solveBLUP, computeRelationshipMatrix, buildClosedSortedPedigree, computeHeterozygosity } from './utils/math';
import { DEFAULT_WEIGHT_STANDARDIZATION } from './utils/weightStandardization';


// Modular Components Imports
import ProducerView from './components/ProducerView';
import AcademicView from './components/AcademicView';
import DataSection from './components/DataSection';
import MatingWizard from './components/MatingWizard';
import ReferenceSection from './components/ReferenceSection';
import GeneticSimulator from './components/GeneticSimulator';
import SettingsSection from './components/SettingsSection';
import ReportModal from './components/ReportModal';
import AnalysisScopeBar, { AnalysisScopeConfig } from './components/AnalysisScopeBar';
import AboutSection from './components/AboutSection';

import logoUrl from './assets/images/genecorte_bovino_logo_v2_1782841611872.jpg';
import LoginScreen from './components/LoginScreen';

import { Sprout, LayoutDashboard, Settings, UserCheck, BookOpen, Layers, ShieldCheck, TrendingUp, HelpCircle, LogOut, Sliders, FileText, Dna, GraduationCap, Info } from 'lucide-react';

export default function App() {
  const loadState = <T,>(key: string, defaultVal: T): T => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : defaultVal;
    } catch {
      return defaultVal;
    }
  };

  // Auth gate State
  const [authMode, setAuthMode] = useState<'demo' | null>(() => {
    try {
      const stored = localStorage.getItem('geno_auth_mode');
      return (stored as 'demo' | null) || null;
    } catch {
      return null;
    }
  });

  // App-level state
  const [animals, setAnimals] = useState<Animal[]>(() => {
    const loaded = loadState<Animal[]>('geno_animals', initialAnimals);
    // Auto-merge initial benchmark animals if missing from stored state
    const existingIds = new Set(loaded.map(a => a.id));
    const missing = initialAnimals.filter(a => !existingIds.has(a.id));
    if (missing.length > 0) {
      const merged = [...loaded, ...missing];
      try {
        localStorage.setItem('geno_animals', JSON.stringify(merged));
      } catch (e) {
        console.error('Failed to update geno_animals in localStorage', e);
      }
      return merged;
    }
    return loaded;
  });

  const [geneticParams, setGeneticParams] = useState<GeneticParameters>(() => loadState('geno_params', defaultGeneticParameters));
  const [indexConfig, setIndexConfig] = useState<SelectionIndexConfig>(() => loadState('geno_index', defaultSelectionIndexConfig));
  
  // Genetic Analysis Scope state
  const [scopeConfig, setScopeConfig] = useState<AnalysisScopeConfig>(() => {
    const raw = loadState<any>('geno_scope', {
      mode: 'all',
      selectedRebanhos: [],
      selectedManejos: [],
      selectedBirthYears: []
    });
    // Migration helper for legacy single-value config
    return {
      mode: raw.mode || 'all',
      selectedRebanhos: Array.isArray(raw.selectedRebanhos) 
        ? raw.selectedRebanhos 
        : (raw.selectedRebanho && raw.selectedRebanho !== 'all' ? [raw.selectedRebanho] : []),
      selectedManejos: Array.isArray(raw.selectedManejos) 
        ? raw.selectedManejos 
        : (raw.selectedManejo && raw.selectedManejo !== 'all' ? [raw.selectedManejo] : []),
      selectedBirthYears: Array.isArray(raw.selectedBirthYears) 
        ? raw.selectedBirthYears 
        : (raw.selectedBirthYear && raw.selectedBirthYear !== 'all' ? [raw.selectedBirthYear] : [])
    };
  });

  useEffect(() => {
    localStorage.setItem('geno_animals', JSON.stringify(animals));
  }, [animals]);

  useEffect(() => {
    localStorage.setItem('geno_params', JSON.stringify(geneticParams));
  }, [geneticParams]);

  useEffect(() => {
    localStorage.setItem('geno_index', JSON.stringify(indexConfig));
  }, [indexConfig]);

  useEffect(() => {
    localStorage.setItem('geno_scope', JSON.stringify(scopeConfig));
  }, [scopeConfig]);

  useEffect(() => {
    if (authMode) {
      localStorage.setItem('geno_auth_mode', authMode);
    } else {
      localStorage.removeItem('geno_auth_mode');
    }
  }, [authMode]);

  // Configuração Global de Padronização de Pesos por Idade Padrão
  const [weightConfig, setWeightConfig] = useState<WeightStandardizationSettings>(() => {
    try {
      const saved = localStorage.getItem('genzot_weight_std_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return DEFAULT_WEIGHT_STANDARDIZATION;
  });

  useEffect(() => {
    localStorage.setItem('genzot_weight_std_config', JSON.stringify(weightConfig));
  }, [weightConfig]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'genzot_weight_std_config' && e.newValue) {
        try {
          setWeightConfig(JSON.parse(e.newValue));
        } catch (err) {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleUpdateWeightConfig = (newConfig: Partial<WeightStandardizationSettings>) => {
    setWeightConfig(prev => ({ ...prev, ...newConfig }));
  };

  // Custom Lotes state for Mating Wizard
  const [customLotes, setCustomLotes] = useState<CustomLote[]>(() => {
    try {
      const saved = localStorage.getItem('genzot_custom_lotes');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  useEffect(() => {
    localStorage.setItem('genzot_custom_lotes', JSON.stringify(customLotes));
  }, [customLotes]);

  const handleSaveCustomLote = (lote: CustomLote) => {
    setCustomLotes(prev => {
      const idx = prev.findIndex(l => l.id === lote.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = lote;
        return copy;
      }
      return [...prev, lote];
    });
  };

  const handleDeleteCustomLote = (id: string) => {
    setCustomLotes(prev => prev.filter(l => l.id !== id));
  };

  // Academic mode setting for sub-components (didactic guides & quizzes)
  const [viewMode] = useState<'producer' | 'academic'>('academic');

  
  // Active sub-tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'records' | 'mating' | 'academic' | 'simulator' | 'references' | 'settings' | 'about'>('dashboard');

  // Global keyboard shortcuts hook for quick tab switching
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if the user is typing in form fields or editable areas
      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName;
        if (
          tagName === 'INPUT' || 
          tagName === 'TEXTAREA' || 
          tagName === 'SELECT' || 
          (activeEl as HTMLElement).isContentEditable
        ) {
          return;
        }
      }

      // Map shortcuts: '1' Records, '2' Dashboard, '3' Mating, '4' Academic, '5' Simulator, '6' References
      switch (e.key) {
        case '1':
          setActiveTab('records');
          break;
        case '2':
          setActiveTab('dashboard');
          break;
        case '3':
          setActiveTab('mating');
          break;
        case '4':
          setActiveTab('academic');
          break;
        case '5':
          setActiveTab('simulator');
          break;
        case '6':
          setActiveTab('references');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Active global species state
  const [selectedSpecies, setSelectedSpecies] = useState<Species>('bovino');

  // Report Modal state
  const [isReportOpen, setIsReportOpen] = useState(false);

  // Automatic Backup execution check on animal database change
  useEffect(() => {
    try {
      const freq = localStorage.getItem('geno_backup_freq');
      if (freq && freq !== 'off') {
        const days = parseInt(freq);
        if (!isNaN(days) && days > 0) {
          const lastTsStr = localStorage.getItem('geno_last_backup_ts');
          const lastTs = lastTsStr ? parseInt(lastTsStr) : 0;
          const now = Date.now();
          const elapsedDays = (now - lastTs) / (1000 * 60 * 60 * 24);
          
          if (elapsedDays >= days && animals.length > 0) {
            // Run automatic backup logic
            const backupData = {
              app: 'GenZOT',
              version: '3.0',
              timestamp: new Date().toISOString(),
              animalsCount: animals.length,
              data: animals
            };

            const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `genzot_backup_auto_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            const nowStr = new Date().toLocaleString('pt-BR');
            localStorage.setItem('geno_last_backup_time', nowStr);
            localStorage.setItem('geno_last_backup_ts', String(now));

            // Log history tracking
            let currentLog = [];
            try {
              const logStr = localStorage.getItem('geno_backup_log');
              currentLog = logStr ? JSON.parse(logStr) : [];
            } catch {
              currentLog = [];
            }
            const newLog = [{
              id: Math.random().toString(36).substring(2, 9),
              timestamp: nowStr,
              count: animals.length,
              type: 'auto' as const
            }, ...currentLog].slice(0, 10);
            localStorage.setItem('geno_backup_log', JSON.stringify(newLog));
            
            console.log('Auto-backup executado automaticamente (Frequência: de ' + days + ' em ' + days + ' dias)');
          }
        }
      } else {
        if (!localStorage.getItem('geno_last_backup_ts')) {
          localStorage.setItem('geno_last_backup_time', new Date().toLocaleString('pt-BR'));
          localStorage.setItem('geno_last_backup_ts', String(Date.now()));
        }
      }
    } catch (e) {
      console.warn('Falha na orquestração de auto-backup:', e);
    }
  }, [animals]);

  // Reactively compute inbreeding coefficients F and heterozygosity for each animal
  const computedAnimals = useMemo(() => {
    const sortedPed = buildClosedSortedPedigree(animals);
    const { F } = computeRelationshipMatrix(sortedPed);
    
    return animals.map(a => ({
      ...a,
      f_inbreeding: F[a.id] || 0.0,
      heterozygosity: computeHeterozygosity(a, animals)
    }));
  }, [animals]);

  // Scoped animals calculation with ancestor pedigree preservation for MME BLUP
  const { analysisAnimals, directMatches } = useMemo(() => {
    if (scopeConfig.mode === 'all') {
      return { analysisAnimals: computedAnimals, directMatches: computedAnimals };
    }

    let matches: Animal[] = [];
    if (scopeConfig.mode === 'rebanho') {
      const selected = scopeConfig.selectedRebanhos || [];
      matches = selected.length === 0 
        ? computedAnimals 
        : computedAnimals.filter(a => a.rebanho && selected.includes(a.rebanho));
    } else if (scopeConfig.mode === 'manejo') {
      const selected = scopeConfig.selectedManejos || [];
      matches = selected.length === 0 
        ? computedAnimals 
        : computedAnimals.filter(a => a.manejo && selected.includes(a.manejo));
    } else if (scopeConfig.mode === 'birthYear') {
      const selected = scopeConfig.selectedBirthYears || [];
      matches = selected.length === 0 
        ? computedAnimals 
        : computedAnimals.filter(a => a.birthYear && selected.includes(String(a.birthYear)));
    } else if (scopeConfig.mode === 'custom') {
      matches = computedAnimals.filter(a => {
        const passRebanho = (scopeConfig.selectedRebanhos || []).length === 0 || (!!a.rebanho && scopeConfig.selectedRebanhos.includes(a.rebanho));
        const passManejo = (scopeConfig.selectedManejos || []).length === 0 || (!!a.manejo && scopeConfig.selectedManejos.includes(a.manejo));
        const passYear = (scopeConfig.selectedBirthYears || []).length === 0 || (!!a.birthYear && scopeConfig.selectedBirthYears.includes(String(a.birthYear)));
        return passRebanho && passManejo && passYear;
      });
    }

    if (matches.length === 0) {
      return { analysisAnimals: computedAnimals, directMatches: computedAnimals };
    }

    // Include ancestors to preserve pedigree relationship matrix A^-1 connectivity
    const idMap = new Map<string, Animal>(computedAnimals.map(a => [a.id, a]));
    const includedIds = new Set<string>(matches.map(a => a.id));

    const queue = [...matches];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.sireId && idMap.has(current.sireId) && !includedIds.has(current.sireId)) {
        includedIds.add(current.sireId);
        queue.push(idMap.get(current.sireId)!);
      }
      if (current.damId && idMap.has(current.damId) && !includedIds.has(current.damId)) {
        includedIds.add(current.damId);
        queue.push(idMap.get(current.damId)!);
      }
    }

    const analysisSet = computedAnimals.filter(a => includedIds.has(a.id));
    return { analysisAnimals: analysisSet, directMatches: matches };
  }, [computedAnimals, scopeConfig]);

  // Reactively solve BLUP/MME evaluations for all active traits on analysisAnimals
  const evaluationEstimates = useMemo(() => {
    const pesoDesmame = solveBLUP(analysisAnimals, 'pesoDesmame', geneticParams, weightConfig).estimates;
    const pesoSobreano = solveBLUP(analysisAnimals, 'pesoSobreano', geneticParams, weightConfig).estimates;
    const pe = solveBLUP(analysisAnimals, 'pe', geneticParams, weightConfig).estimates;
    const aol = solveBLUP(analysisAnimals, 'aol', geneticParams, weightConfig).estimates;
    const egs = solveBLUP(analysisAnimals, 'egs', geneticParams, weightConfig).estimates;

    return {
      pesoDesmame,
      pesoSobreano,
      pe,
      aol,
      egs
    };
  }, [analysisAnimals, geneticParams, weightConfig]);


  // Action: Add new animal record
  const handleAddAnimal = (newAnimal: Animal) => {
    // Check for existing ID
    if (animals.some(a => a.id === newAnimal.id)) {
      alert(`Erro: Já existe um animal registrado sob o identificador ${newAnimal.id}.`);
      return;
    }
    setAnimals(prev => [...prev, newAnimal]);
  };

  // Action: Delete animal record
  const handleDeleteAnimal = (idToDel: string) => {
    setAnimals(prev => prev.filter(a => a.id !== idToDel));
  };

  // Action: Update animal record
  const handleUpdateAnimal = (idToUpdate: string, updatedAnimal: Animal) => {
    setAnimals(prev => prev.map(a => a.id === idToUpdate ? updatedAnimal : a));
  };

  // Action: Reset dummy dataset
  const handleResetData = () => {
    if (window.confirm("Deseja redefinir os dados para o rebanho de teste padrão?")) {
      setAnimals(initialAnimals);
      setGeneticParams(defaultGeneticParameters);
      setIndexConfig(defaultSelectionIndexConfig);
    }
  };

  // Live stats computed for the header to match the Geometric Balance design
  const headerStats = useMemo(() => {
    if (computedAnimals.length === 0) return { h2Avg: 0.30, fAvg: 0.0 };
    const h2Avg = (geneticParams.h2_pesoDesmame + geneticParams.h2_pesoSobreano + geneticParams.h2_pe + geneticParams.h2_aol + geneticParams.h2_egs) / 5;
    const fAvgVal = computedAnimals.reduce((acc, curr) => acc + (curr.f_inbreeding || 0), 0) / computedAnimals.length;
    return {
      h2Avg: Number(h2Avg.toFixed(2)),
      fAvg: Number((fAvgVal * 100).toFixed(2))
    };
  }, [computedAnimals, geneticParams]);

  if (!authMode) {
    return <LoginScreen onLoginSuccess={(mode) => setAuthMode(mode)} />;
  }

  return (
    <div className="min-h-screen bg-[#080D1A] text-slate-100 font-sans antialiased flex flex-col" id="app-container">
      {/* Upper Navigation Rail - Geometric Balance Styled */}
      <header className="h-auto md:h-18 bg-[#0C1222]/95 flex flex-col md:flex-row items-center justify-between px-6 py-3.5 md:py-0 border-b border-slate-800/90 w-full shrink-0 shadow-2xl backdrop-blur-md">
        
        {/* Logo & Headline */}
        <div className="flex items-center space-x-3.5 mb-3 md:mb-0">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 flex items-center justify-center text-slate-950 shadow-xl ring-2 ring-emerald-400/40 shrink-0">
            <Dna className="w-7 h-7 text-slate-950 animate-[pulse_3s_infinite]" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-wider text-white leading-none font-mono drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              Gen<span className="text-emerald-400 drop-shadow-[0_0_16px_rgba(52,211,153,0.7)]">ZOT</span>
            </h1>
            <p className="text-[10px] text-emerald-300/80 font-black uppercase tracking-widest leading-none mt-1">
              Melhoramento Genético de Animais
            </p>
          </div>
        </div>

        {/* Species Selection on the right */}
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => setIsReportOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black tracking-wider transition-all duration-200 shadow-md border border-indigo-400/50 shrink-0 cursor-pointer"
            id="global-report-button"
            title="Abrir Centro de Relatórios com exportação Excel & PDF"
          >
            <FileText className="w-4 h-4" />
            <span>RELATÓRIO</span>
          </button>

          <button 
            onClick={() => setActiveTab('settings')}
            className={`flex items-center justify-center p-2.5 rounded-xl transition-all border shrink-0 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-emerald-500 text-white border-emerald-400 shadow-md ring-1 ring-emerald-400/40'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
            }`}
            title="Configurações & Backup"
            id="global-settings-button"
          >
            <Settings className={`w-4.5 h-4.5 ${activeTab === 'settings' ? 'text-white animate-spin' : 'text-emerald-400 hover:animate-spin'}`} style={{ animationDuration: '6s' }} />
          </button>

          <button 
            onClick={() => setAuthMode(null)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600/90 hover:bg-rose-600 text-white rounded-lg text-[10px] font-bold tracking-wider transition-all border border-rose-500 shadow-sm cursor-pointer"
            title="Desconectar do sistema"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">SAIR</span>
          </button>
        </div>
      </header>

      {/* Main Structural Layout Wrapper with Left Vertical Sidebar Navigation */}
      <main className="max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        
        {/* Left Vertical Navigation Menu Sidebar */}
        <aside className="w-full lg:w-52 shrink-0">
          <div className="bg-gradient-to-b from-[#0F172A] to-[#080D1A] p-2.5 rounded-[1.5rem] border border-slate-800/90 shadow-2xl flex flex-col gap-1.5 lg:sticky lg:top-6 backdrop-blur-md" id="navigation-tabs">
            
            <div className="px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-slate-400 hidden lg:block">
              Navegação Principal
            </div>

            <button
              id="tab-records"
              onClick={() => setActiveTab('records')}
              className={`flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'records'
                  ? 'bg-gradient-to-r from-emerald-600 via-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-950/60 border border-emerald-400/50 ring-1 ring-emerald-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'
              }`}
            >
              <Settings className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'records' ? 'text-white animate-spin' : 'text-emerald-400'}`} style={{ animationDuration: '6s' }} />
              <span className="truncate">COLETA DE DADOS</span>
            </button>

            <button
              id="tab-dashboard"
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-gradient-to-r from-emerald-600 via-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-950/60 border border-emerald-400/50 ring-1 ring-emerald-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'
              }`}
            >
              <LayoutDashboard className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'dashboard' ? 'text-white' : 'text-emerald-400'}`} />
              <span className="truncate">ANÁLISE GENÉTICA</span>
            </button>

            <button
              id="tab-mating"
              onClick={() => setActiveTab('mating')}
              className={`flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === 'mating'
                  ? 'bg-gradient-to-r from-emerald-600 via-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-950/60 border border-emerald-400/50 ring-1 ring-emerald-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'
              }`}
            >
              <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'mating' ? 'text-white' : 'text-emerald-400'}`} />
              <span className="truncate">ACASALAMENTO</span>
            </button>

            {/* Academic Modules Sub-Section */}
            <div className="pt-1.5 border-t border-indigo-900/60 mt-0.5">
              <div className="px-2.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-widest text-indigo-400 hidden lg:block">
                Módulos de Ensino
              </div>
              <button
                id="tab-academic"
                onClick={() => setActiveTab('academic')}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'academic'
                    ? 'bg-gradient-to-r from-indigo-600 via-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-950/80 border border-indigo-400/50 ring-1 ring-indigo-400/40'
                    : 'text-indigo-200 hover:text-white hover:bg-indigo-950/60 border border-transparent'
                }`}
                title="Módulo Acadêmico: Equações de Modelo Misto (MME BLUP), Matriz A de Parentesco, Teoria e Quizzes"
              >
                <GraduationCap className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'academic' ? 'text-white' : 'text-indigo-400'}`} />
                <span className="truncate">ACADÊMICO</span>
              </button>

              <button
                id="tab-simulator"
                onClick={() => setActiveTab('simulator')}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all cursor-pointer mt-1 ${
                  activeTab === 'simulator'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-950/80 border border-indigo-400/50 ring-1 ring-indigo-400/40'
                    : 'text-indigo-200 hover:text-white hover:bg-indigo-950/60 border border-transparent'
                }`}
                title="Simulador Genético Interativo de Seleção, Ganho Genético e Cruzamentos"
              >
                <Sliders className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'simulator' ? 'text-white' : 'text-indigo-400'}`} />
                <span className="truncate">SIMULADOR GENÉTICO</span>
              </button>

              <button
                id="tab-references"
                onClick={() => setActiveTab('references')}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all cursor-pointer mt-1 ${
                  activeTab === 'references'
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-950/80 border border-indigo-400/50 ring-1 ring-indigo-400/40'
                    : 'text-indigo-200 hover:text-white hover:bg-indigo-950/60 border border-transparent'
                }`}
                title="Referências Bibliográficas clássicas e artigos fundamentais de Melhoramento Animal"
              >
                <BookOpen className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'references' ? 'text-white' : 'text-indigo-400'}`} />
                <span className="truncate">REFERÊNCIAS</span>
              </button>
            </div>

            {/* Sobre o app Button */}
            <div className="pt-1.5 border-t border-slate-800/80 mt-1">
              <button
                id="tab-about"
                onClick={() => setActiveTab('about')}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === 'about'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black shadow-lg shadow-amber-950/60 border border-amber-400/50'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'
                }`}
                title="Conheça os objetivos, metodologias e funcionalidades do GenZOT"
              >
                <HelpCircle className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'about' ? 'text-slate-950' : 'text-amber-400'}`} />
                <span className="truncate">SOBRE O APP</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Global Genetic Analysis Scope Bar */}
          <AnalysisScopeBar
            scopeConfig={scopeConfig}
            onUpdateScope={setScopeConfig}
            animals={computedAnimals}
            scopedAnimalsCount={analysisAnimals.length}
            directMatchesCount={directMatches.length}
            onGoToMating={() => setActiveTab('mating')}
          />

          {/* Tab Selection routing components */}
          <section className="space-y-6" id="active-panel">
          {activeTab === 'dashboard' && (
            <ProducerView
              animals={directMatches}
              indexConfig={indexConfig}
              onUpdateIndexConfig={setIndexConfig}
              evaluationEstimates={evaluationEstimates}
              selectedSpecies={selectedSpecies}
              onSelectedSpeciesChange={setSelectedSpecies}
              scopeConfig={scopeConfig}
              onUpdateScope={setScopeConfig}
              allAnimals={computedAnimals}
              geneticParams={geneticParams}
              onUpdateGeneticParams={setGeneticParams}
              weightConfig={weightConfig}
              onUpdateWeightConfig={handleUpdateWeightConfig}
            />
          )}

          {activeTab === 'academic' && (
            <AcademicView
              animals={analysisAnimals}
              geneticParams={geneticParams}
              onUpdateParams={setGeneticParams}
              evaluationEstimates={evaluationEstimates}
            />
          )}

          {activeTab === 'records' && (
            <DataSection
              animals={computedAnimals}
              onAddAnimal={handleAddAnimal}
              onDeleteAnimal={handleDeleteAnimal}
              onResetData={handleResetData}
              onUpdateAnimal={handleUpdateAnimal}
              selectedSpecies={selectedSpecies}
              onSelectedSpeciesChange={setSelectedSpecies}
              viewMode={viewMode}
              weightConfig={weightConfig}
              onUpdateWeightConfig={handleUpdateWeightConfig}
            />
          )}

          {activeTab === 'mating' && (
            <MatingWizard
              animals={directMatches}
              indexConfig={indexConfig}
              evaluationEstimates={evaluationEstimates}
              selectedSpecies={selectedSpecies}
              onSelectedSpeciesChange={setSelectedSpecies}
              viewMode={viewMode}
              onGoToBLUP={() => setActiveTab('dashboard')}
              onUpdateAnimal={handleUpdateAnimal}
              customLotes={customLotes}
              onSaveCustomLote={handleSaveCustomLote}
              onDeleteCustomLote={handleDeleteCustomLote}
            />
          )}

          {activeTab === 'simulator' && (
            <GeneticSimulator evaluationEstimates={evaluationEstimates} animals={computedAnimals} />
          )}

          {activeTab === 'references' && (
            <ReferenceSection />
          )}

          {activeTab === 'about' && (
            <AboutSection />
          )}

          {activeTab === 'settings' && (
            <SettingsSection
              animals={animals}
              onRestoreAnimals={setAnimals}
              onResetAllData={handleResetData}
            />
          )}
        </section>
        </div>
      </main>

      {/* Humble, Clean Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800 text-center py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-bold text-slate-200 text-[11px]">Gen<span className="text-amber-500">ZOT</span> • Predição Genética para animais.</p>
          <p className="text-[10px] text-slate-500">Ciência acadêmica a serviço da Zootecnia.</p>
          <p className="text-[9px] text-slate-600 mt-2">© 2026 Prof. Paulo Pacheco e Profa. Thaise Melo. Todos os direitos reservados.</p>
        </div>
      </footer>

      {/* Global Interactive Report Modal Panel */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        animals={computedAnimals}
        indexConfig={indexConfig}
        evaluationEstimates={evaluationEstimates}
        currentSpecies={selectedSpecies}
      />
    </div>
  );
}
