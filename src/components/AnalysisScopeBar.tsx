/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Building2, Layers, Calendar, Globe, RotateCcw, Dna, Check, SlidersHorizontal, CheckSquare, Square, ShieldCheck } from 'lucide-react';
import { Animal } from '../types';

export type AnalysisScopeMode = 'all' | 'rebanho' | 'manejo' | 'birthYear' | 'custom';

export interface AnalysisScopeConfig {
  mode: AnalysisScopeMode;
  selectedRebanhos: string[];    // Array of selected property names
  selectedManejos: string[];     // Array of selected management groups
  selectedBirthYears: string[];  // Array of selected birth years e.g. ['2022', '2023']
}

interface AnalysisScopeBarProps {
  scopeConfig: AnalysisScopeConfig;
  onUpdateScope: (config: AnalysisScopeConfig) => void;
  animals: Animal[];
  scopedAnimalsCount: number;
  directMatchesCount: number;
  onGoToMating?: () => void;
}

export default function AnalysisScopeBar({
  scopeConfig,
  onUpdateScope,
  animals,
  scopedAnimalsCount,
  directMatchesCount,
  onGoToMating
}: AnalysisScopeBarProps) {
  // Extract unique options with counts from animals list
  const rebanhoCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    animals.forEach(a => {
      if (a.rebanho && a.rebanho.trim() !== '') {
        map.set(a.rebanho, (map.get(a.rebanho) || 0) + 1);
      }
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [animals]);

  const manejoCounts = React.useMemo(() => {
    const map = new Map<string, number>();
    animals.forEach(a => {
      if (a.manejo && a.manejo.trim() !== '') {
        map.set(a.manejo, (map.get(a.manejo) || 0) + 1);
      }
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [animals]);

  const birthYearCounts = React.useMemo(() => {
    const map = new Map<number, number>();
    animals.forEach(a => {
      if (a.birthYear) {
        map.set(a.birthYear, (map.get(a.birthYear) || 0) + 1);
      }
    });
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [animals]);

  const handleModeChange = (newMode: AnalysisScopeMode) => {
    if (newMode === 'all') {
      onUpdateScope({
        mode: 'all',
        selectedRebanhos: [],
        selectedManejos: [],
        selectedBirthYears: []
      });
      return;
    }

    let newRebanhos = [...(scopeConfig.selectedRebanhos || [])];
    let newManejos = [...(scopeConfig.selectedManejos || [])];
    let newYears = [...(scopeConfig.selectedBirthYears || [])];

    if (newMode === 'rebanho' && newRebanhos.length === 0 && rebanhoCounts.length > 0) {
      newRebanhos = [rebanhoCounts[0][0]];
    } else if (newMode === 'manejo' && newManejos.length === 0 && manejoCounts.length > 0) {
      newManejos = [manejoCounts[0][0]];
    } else if (newMode === 'birthYear' && newYears.length === 0 && birthYearCounts.length > 0) {
      newYears = [String(birthYearCounts[0][0])];
    }

    onUpdateScope({
      mode: newMode,
      selectedRebanhos: newRebanhos,
      selectedManejos: newManejos,
      selectedBirthYears: newYears
    });
  };

  const toggleRebanho = (reb: string) => {
    const current = scopeConfig.selectedRebanhos || [];
    const exists = current.includes(reb);
    const updated = exists ? current.filter(r => r !== reb) : [...current, reb];
    onUpdateScope({
      ...scopeConfig,
      mode: scopeConfig.mode === 'all' ? 'rebanho' : scopeConfig.mode,
      selectedRebanhos: updated
    });
  };

  const selectAllRebanhos = () => {
    onUpdateScope({
      ...scopeConfig,
      selectedRebanhos: rebanhoCounts.map(([r]) => r)
    });
  };

  const clearRebanhos = () => {
    onUpdateScope({
      ...scopeConfig,
      selectedRebanhos: []
    });
  };

  const toggleManejo = (man: string) => {
    const current = scopeConfig.selectedManejos || [];
    const exists = current.includes(man);
    const updated = exists ? current.filter(m => m !== man) : [...current, man];
    onUpdateScope({
      ...scopeConfig,
      mode: scopeConfig.mode === 'all' ? 'manejo' : scopeConfig.mode,
      selectedManejos: updated
    });
  };

  const selectAllManejos = () => {
    onUpdateScope({
      ...scopeConfig,
      selectedManejos: manejoCounts.map(([m]) => m)
    });
  };

  const clearManejos = () => {
    onUpdateScope({
      ...scopeConfig,
      selectedManejos: []
    });
  };

  const toggleBirthYear = (yrStr: string) => {
    const current = scopeConfig.selectedBirthYears || [];
    const exists = current.includes(yrStr);
    const updated = exists ? current.filter(y => y !== yrStr) : [...current, yrStr];
    onUpdateScope({
      ...scopeConfig,
      mode: scopeConfig.mode === 'all' ? 'birthYear' : scopeConfig.mode,
      selectedBirthYears: updated
    });
  };

  const selectAllBirthYears = () => {
    onUpdateScope({
      ...scopeConfig,
      selectedBirthYears: birthYearCounts.map(([y]) => String(y))
    });
  };

  const clearBirthYears = () => {
    onUpdateScope({
      ...scopeConfig,
      selectedBirthYears: []
    });
  };

  const handleReset = () => {
    onUpdateScope({
      mode: 'all',
      selectedRebanhos: [],
      selectedManejos: [],
      selectedBirthYears: []
    });
  };

  // Human friendly label for current scope
  const getScopeLabel = () => {
    if (scopeConfig.mode === 'all') {
      return 'Base Genética Completa (Todos os Animais)';
    }
    if (scopeConfig.mode === 'rebanho') {
      const count = (scopeConfig.selectedRebanhos || []).length;
      if (count === 0) return 'Propriedades: Nenhuma selecionada (Mostrando todos)';
      if (count === 1) return `Propriedade Selecionada: ${scopeConfig.selectedRebanhos[0]}`;
      return `Propriedades Selecionadas (${count} fazendas): ${scopeConfig.selectedRebanhos.join(', ')}`;
    }
    if (scopeConfig.mode === 'manejo') {
      const count = (scopeConfig.selectedManejos || []).length;
      if (count === 0) return 'Manejos: Nenhum selecionado (Mostrando todos)';
      if (count === 1) return `Lote / Manejo: ${scopeConfig.selectedManejos[0]}`;
      return `Lotes de Manejo Selecionados (${count}): ${scopeConfig.selectedManejos.join(', ')}`;
    }
    if (scopeConfig.mode === 'birthYear') {
      const count = (scopeConfig.selectedBirthYears || []).length;
      if (count === 0) return 'Safras: Nenhuma selecionada (Mostrando todas)';
      if (count === 1) return `Safra Selecionada: ${scopeConfig.selectedBirthYears[0]}`;
      return `Safras Selecionadas (${count}): ${scopeConfig.selectedBirthYears.sort().join(', ')}`;
    }
    if (scopeConfig.mode === 'custom') {
      return 'Escopo Combinado Multi-Filtros (Propriedade + Manejo + Safra)';
    }
    return 'Escopo Personalizado';
  };

  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-indigo-950 text-white rounded-lg p-2.5 sm:p-3 shadow-xs border border-slate-700/80 mb-3.5 transition-all" id="analysis-scope-bar">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2">
        
        {/* Left Title & Status */}
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-md bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-400 shrink-0">
            <Dna className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] uppercase tracking-wider font-extrabold text-indigo-300 bg-indigo-950/90 px-1.5 py-0.5 rounded border border-indigo-800/70">
                Avaliação Genética BLUP
              </span>
              <span className="text-[11px] text-slate-300 font-medium hidden sm:inline">• Escopo</span>
            </div>
            <h3 className="text-xs font-bold text-white flex items-center gap-1 mt-0.5 max-w-lg truncate">
              <span>{getScopeLabel()}</span>
            </h3>
          </div>
        </div>

        {/* Middle Mode Switches */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-900/90 p-0.5 rounded-lg border border-slate-700/70 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => handleModeChange('all')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              scopeConfig.mode === 'all'
                ? 'bg-indigo-600 text-white shadow font-bold ring-1 ring-indigo-400'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Avaliar todos os animais cadastrados na mesma matriz MME"
          >
            <Globe className="w-3 h-3" />
            <span>Todos</span>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('rebanho')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              scopeConfig.mode === 'rebanho'
                ? 'bg-indigo-600 text-white shadow font-bold ring-1 ring-indigo-400'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Avaliar por Propriedade / Fazenda (Permite seleção múltipla)"
          >
            <Building2 className="w-3 h-3" />
            <span>Propriedade</span>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('manejo')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              scopeConfig.mode === 'manejo'
                ? 'bg-indigo-600 text-white shadow font-bold ring-1 ring-indigo-400'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Avaliar por Grupo de Manejo / Lote Nutricional (Permite seleção múltipla)"
          >
            <Layers className="w-3 h-3" />
            <span>Manejo</span>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('birthYear')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              scopeConfig.mode === 'birthYear'
                ? 'bg-indigo-600 text-white shadow font-bold ring-1 ring-indigo-400'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Avaliar por Safra / Ano de Nascimento (Permite seleção múltipla)"
          >
            <Calendar className="w-3 h-3" />
            <span>Safra</span>
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('custom')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold transition-all cursor-pointer ${
              scopeConfig.mode === 'custom'
                ? 'bg-indigo-600 text-white shadow font-bold ring-1 ring-indigo-400'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Filtro Combinado Avançado (Propriedade + Manejo + Safra)"
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Combinado</span>
          </button>
        </div>

        {/* Global Reset */}
        {scopeConfig.mode !== 'all' && (
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1 text-[10px] text-indigo-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 px-2 py-1 rounded border border-slate-600 transition-colors cursor-pointer shrink-0"
            title="Restaurar para Todos os Animais"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Restaurar</span>
          </button>
        )}
      </div>

      {/* Interactive Multi-Selection Chips for active mode */}
      {scopeConfig.mode === 'rebanho' && (
        <div className="mt-2 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-indigo-400" />
              <span>Propriedades na análise:</span>
            </span>
            <div className="flex items-center gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={selectAllRebanhos}
                className="text-indigo-400 hover:text-indigo-300 font-semibold hover:underline cursor-pointer"
              >
                Todas
              </button>
              <span className="text-slate-600">•</span>
              <button
                type="button"
                onClick={clearRebanhos}
                className="text-slate-400 hover:text-slate-300 hover:underline cursor-pointer"
              >
                Limpar
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {rebanhoCounts.map(([reb, count]) => {
              const selected = (scopeConfig.selectedRebanhos || []).includes(reb);
              return (
                <button
                  key={reb}
                  type="button"
                  onClick={() => toggleRebanho(reb)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-medium transition-all cursor-pointer border ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-400 font-bold shadow-2xs'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:bg-slate-750 hover:text-white'
                  }`}
                >
                  {selected ? <CheckSquare className="w-3 h-3 text-indigo-200" /> : <Square className="w-3 h-3 text-slate-500" />}
                  <span>{reb}</span>
                  <span className={`px-1 py-0.1 rounded text-[9px] ${selected ? 'bg-indigo-800 text-indigo-100 font-mono' : 'bg-slate-900 text-slate-400 font-mono'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {scopeConfig.mode === 'manejo' && (
        <div className="mt-2 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
              <Layers className="w-3 h-3 text-indigo-400" />
              <span>Lotes de Manejo na análise:</span>
            </span>
            <div className="flex items-center gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={selectAllManejos}
                className="text-indigo-400 hover:text-indigo-300 font-semibold hover:underline cursor-pointer"
              >
                Todos
              </button>
              <span className="text-slate-600">•</span>
              <button
                type="button"
                onClick={clearManejos}
                className="text-slate-400 hover:text-slate-300 hover:underline cursor-pointer"
              >
                Limpar
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {manejoCounts.map(([man, count]) => {
              const selected = (scopeConfig.selectedManejos || []).includes(man);
              return (
                <button
                  key={man}
                  type="button"
                  onClick={() => toggleManejo(man)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-medium transition-all cursor-pointer border ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-400 font-bold shadow-2xs'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:bg-slate-750 hover:text-white'
                  }`}
                >
                  {selected ? <CheckSquare className="w-3 h-3 text-indigo-200" /> : <Square className="w-3 h-3 text-slate-500" />}
                  <span>{man}</span>
                  <span className={`px-1 py-0.1 rounded text-[9px] ${selected ? 'bg-indigo-800 text-indigo-100 font-mono' : 'bg-slate-900 text-slate-400 font-mono'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {scopeConfig.mode === 'birthYear' && (
        <div className="mt-2 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-indigo-400" />
              <span>Safras na análise:</span>
            </span>
            <div className="flex items-center gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={selectAllBirthYears}
                className="text-indigo-400 hover:text-indigo-300 font-semibold hover:underline cursor-pointer"
              >
                Todas
              </button>
              <span className="text-slate-600">•</span>
              <button
                type="button"
                onClick={clearBirthYears}
                className="text-slate-400 hover:text-slate-300 hover:underline cursor-pointer"
              >
                Limpar
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {birthYearCounts.map(([yr, count]) => {
              const yrStr = String(yr);
              const selected = (scopeConfig.selectedBirthYears || []).includes(yrStr);
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => toggleBirthYear(yrStr)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-medium transition-all cursor-pointer border ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-400 font-bold shadow-2xs'
                      : 'bg-slate-800/90 text-slate-300 border-slate-700 hover:bg-slate-750 hover:text-white'
                  }`}
                >
                  {selected ? <CheckSquare className="w-3 h-3 text-indigo-200" /> : <Square className="w-3 h-3 text-slate-500" />}
                  <span>Safra {yr}</span>
                  <span className={`px-1 py-0.1 rounded text-[9px] ${selected ? 'bg-indigo-800 text-indigo-100 font-mono' : 'bg-slate-900 text-slate-400 font-mono'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {scopeConfig.mode === 'custom' && (
        <div className="mt-2 pt-2 border-t border-slate-800/80 space-y-2">
          <div className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
            <SlidersHorizontal className="w-3 h-3 text-indigo-400" />
            <span>Filtro Combinado (Propriedades, Manejos e Safras):</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {/* Propriedades */}
            <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
              <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider block mb-1">Propriedades</span>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                {rebanhoCounts.map(([reb, count]) => {
                  const selected = (scopeConfig.selectedRebanhos || []).includes(reb);
                  return (
                    <button
                      key={reb}
                      type="button"
                      onClick={() => toggleRebanho(reb)}
                      className={`text-[10px] px-1.5 py-0.5 rounded transition cursor-pointer flex items-center gap-1 ${
                        selected ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {reb} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Manejos */}
            <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
              <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider block mb-1">Lotes de Manejo</span>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                {manejoCounts.map(([man, count]) => {
                  const selected = (scopeConfig.selectedManejos || []).includes(man);
                  return (
                    <button
                      key={man}
                      type="button"
                      onClick={() => toggleManejo(man)}
                      className={`text-[10px] px-1.5 py-0.5 rounded transition cursor-pointer flex items-center gap-1 ${
                        selected ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {man} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Safras */}
            <div className="bg-slate-900/80 p-2 rounded border border-slate-800">
              <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider block mb-1">Safras</span>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                {birthYearCounts.map(([yr, count]) => {
                  const yrStr = String(yr);
                  const selected = (scopeConfig.selectedBirthYears || []).includes(yrStr);
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => toggleBirthYear(yrStr)}
                      className={`text-[10px] px-1.5 py-0.5 rounded transition cursor-pointer flex items-center gap-1 ${
                        selected ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {yr} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scope Footer Badge / Information */}
      <div className="mt-2 pt-1.5 border-t border-slate-800 flex flex-wrap items-center justify-between text-[10px] text-slate-300 gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 font-bold text-[9.5px]">
            <Check className="w-3 h-3 text-emerald-400" />
            {directMatchesCount} animais no escopo
          </span>
          {scopedAnimalsCount > directMatchesCount && (
            <span className="text-slate-400 text-[9.5px]" title="Genealogia preservada para conectividade da matriz de parentesco A^-1">
              (+{scopedAnimalsCount - directMatchesCount} ancestrais na matriz BLUP)
            </span>
          )}
          <span className="text-slate-400 text-[9.5px] hidden sm:inline">
            | Total banco: {animals.length}
          </span>
        </div>

        <p className="text-[9.5px] text-slate-400 italic">
          💡 DEPs e matriz MME/BLUP recalculadas em tempo real.
        </p>
      </div>
    </div>
  );
}

