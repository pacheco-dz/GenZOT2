/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Animal, GeneticParameters } from '../types';
import {
  computeRelationshipMatrix,
  computeAInverse,
  buildClosedSortedPedigree,
  solveLinearSystem
} from '../utils/math';
import {
  Calculator,
  Sliders,
  Grid,
  Layers,
  ArrowRight,
  CheckCircle2,
  Info,
  RotateCcw,
  Sparkles,
  Cpu,
  Zap,
  TrendingUp,
  BarChart2,
  Eye,
  HelpCircle,
  BookOpen
} from 'lucide-react';

interface MMEInteractiveLabProps {
  animals: Animal[];
  geneticParams: GeneticParameters;
  onUpdateParams: (params: GeneticParameters) => void;
}

// Sample Didactic Pedigree for step-by-step clear matrix visualization
const DIDACTIC_ANIMALS: Animal[] = [
  {
    id: 'P1',
    name: 'Touro Patriarca P1',
    rfid: 'BR-101',
    sireId: '',
    damId: '',
    birthDate: '2018-05-10',
    birthYear: 2018,
    sex: 'M',
    species: 'bovino',
    rebanho: 'Fazenda_A',
    manejo: 'Pasto',
    breedComp: { Nelore: 1.0 },
    phenotypes: {
      pesoDesmame: 210,
      pesoSobreano: 340,
      pe: 34,
      aol: 78,
      egs: 4.2
    }
  },
  {
    id: 'M1',
    name: 'Matriz M1',
    rfid: 'BR-102',
    sireId: '',
    damId: '',
    birthDate: '2019-02-14',
    birthYear: 2019,
    sex: 'F',
    species: 'bovino',
    rebanho: 'Fazenda_A',
    manejo: 'Pasto',
    breedComp: { Nelore: 1.0 },
    phenotypes: {
      pesoDesmame: 195,
      pesoSobreano: 310,
      pe: null,
      aol: 68,
      egs: 3.8
    }
  },
  {
    id: 'F1',
    name: 'Filho F1 (P1 x M1)',
    rfid: 'BR-103',
    sireId: 'P1',
    damId: 'M1',
    birthDate: '2021-09-01',
    birthYear: 2021,
    sex: 'M',
    species: 'bovino',
    rebanho: 'Fazenda_A',
    manejo: 'Pasto',
    breedComp: { Nelore: 1.0 },
    phenotypes: {
      pesoDesmame: 225,
      pesoSobreano: 360,
      pe: 36,
      aol: 82,
      egs: 4.5
    }
  },
  {
    id: 'F2',
    name: 'Filha F2 (P1 x M1)',
    rfid: 'BR-104',
    sireId: 'P1',
    damId: 'M1',
    birthDate: '2021-10-15',
    birthYear: 2021,
    sex: 'F',
    species: 'bovino',
    rebanho: 'Fazenda_A',
    manejo: 'Pasto',
    breedComp: { Nelore: 1.0 },
    phenotypes: {
      pesoDesmame: 205,
      pesoSobreano: 325,
      pe: null,
      aol: 72,
      egs: 4.0
    }
  },
  {
    id: 'N1',
    name: 'Neto Consanguíneo N1 (F1 x F2)',
    rfid: 'BR-105',
    sireId: 'F1',
    damId: 'F2',
    birthDate: '2023-11-20',
    birthYear: 2023,
    sex: 'M',
    species: 'bovino',
    rebanho: 'Fazenda_A',
    manejo: 'Pasto',
    breedComp: { Nelore: 1.0 },
    phenotypes: {
      pesoDesmame: 230,
      pesoSobreano: 375,
      pe: 37,
      aol: 85,
      egs: 4.8
    }
  }
];

export default function MMEInteractiveLab({
  animals,
  geneticParams,
  onUpdateParams
}: MMEInteractiveLabProps) {
  // Dataset choice: Didactic minimum pedigree (5 animals) or active herd
  const [datasetMode, setDatasetMode] = useState<'didactic' | 'herd'>('didactic');

  // Interactive step tab (1 to 6)
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Variance parameters
  const [varG, setVarG] = useState<number>(20.0);
  const [varE, setVarE] = useState<number>(60.0);

  // Derived Heritability & Alpha
  const h2 = useMemo(() => {
    const total = varG + varE;
    return total > 0 ? varG / total : 0.25;
  }, [varG, varE]);

  const alpha = useMemo(() => {
    return varG > 0 ? varE / varG : 3.0;
  }, [varG, varE]);

  // Selected dataset animals
  const activeAnimals = useMemo(() => {
    return datasetMode === 'didactic' ? DIDACTIC_ANIMALS : animals;
  }, [datasetMode, animals]);

  // Topologically sorted pedigree
  const sortedPedigree = useMemo(() => {
    return buildClosedSortedPedigree(activeAnimals);
  }, [activeAnimals]);

  // Numerator Relationship Matrix A, Inbreeding F, and Inverse A^-1
  const pedigreeData = useMemo(() => {
    const rel = computeRelationshipMatrix(sortedPedigree);
    const ainv = computeAInverse(sortedPedigree, rel.F);
    return {
      A: rel.A,
      AInv: ainv,
      F: rel.F,
      ids: rel.ids
    };
  }, [sortedPedigree]);

  // Step-by-step MME Matrix Assembly
  const mmeAssembly = useMemo(() => {
    const nAnim = sortedPedigree.length;
    const animIds = sortedPedigree.map((a) => a.id);
    const idToIndex = new Map<string, number>();
    animIds.forEach((id, idx) => idToIndex.set(id, idx));

    // For simplicity and clarity in the didactic step-by-step, we build:
    // Fixed effects: Contemporary Groups (e.g. GC_1, GC_2) or Sex (M/F)
    // Here we extract Contemporary Groups
    const gcSet = new Set<string>();
    sortedPedigree.forEach((a) => {
      const gc = `${a.rebanho}_${a.birthYear}`;
      gcSet.add(gc);
    });
    const gcList = Array.from(gcSet);
    const nFixed = gcList.length;

    // Design matrix X (nRecords x nFixed)
    // Design matrix Z (nRecords x nAnim)
    // Vector y (nRecords x 1)
    const records = sortedPedigree.map((a) => {
      const gcIndex = gcList.indexOf(`${a.rebanho}_${a.birthYear}`);
      const animIndex = idToIndex.get(a.id)!;
      const weightVal = a.phenotypes?.pesoDesmame ?? (a as any).weightDesmame ?? 200;
      return {
        id: a.id,
        name: a.name,
        gcIndex,
        gcName: gcList[gcIndex],
        animIndex,
        yVal: weightVal
      };
    });

    const nRec = records.length;

    // 1. Compute X'X (nFixed x nFixed)
    const XtX: number[][] = Array.from({ length: nFixed }, () => Array(nFixed).fill(0));
    records.forEach((r) => {
      XtX[r.gcIndex][r.gcIndex] += 1;
    });

    // 2. Compute X'Z (nFixed x nAnim) and Z'X (nAnim x nFixed)
    const XtZ: number[][] = Array.from({ length: nFixed }, () => Array(nAnim).fill(0));
    const ZtX: number[][] = Array.from({ length: nAnim }, () => Array(nFixed).fill(0));
    records.forEach((r) => {
      XtZ[r.gcIndex][r.animIndex] = 1;
      ZtX[r.animIndex][r.gcIndex] = 1;
    });

    // 3. Compute Z'Z (nAnim x nAnim)
    const ZtZ: number[][] = Array.from({ length: nAnim }, () => Array(nAnim).fill(0));
    records.forEach((r) => {
      ZtZ[r.animIndex][r.animIndex] += 1;
    });

    // 4. Compute A^-1 * alpha
    const AInvAlpha: number[][] = pedigreeData.AInv.map((row) =>
      row.map((val) => val * alpha)
    );

    // 5. Compute (Z'Z + A^-1 * alpha)
    const ZtZ_plus_AInvAlpha: number[][] = Array.from({ length: nAnim }, () =>
      Array(nAnim).fill(0)
    );
    for (let i = 0; i < nAnim; i++) {
      for (let j = 0; j < nAnim; j++) {
        ZtZ_plus_AInvAlpha[i][j] = ZtZ[i][j] + AInvAlpha[i][j];
      }
    }

    // 6. Assemble Full LHS Matrix [(nFixed + nAnim) x (nFixed + nAnim)]
    const totalDim = nFixed + nAnim;
    const LHS: number[][] = Array.from({ length: totalDim }, () =>
      Array(totalDim).fill(0)
    );

    // Top-Left: X'X
    for (let i = 0; i < nFixed; i++) {
      for (let j = 0; j < nFixed; j++) {
        LHS[i][j] = XtX[i][j];
      }
    }
    // Top-Right: X'Z
    for (let i = 0; i < nFixed; i++) {
      for (let j = 0; j < nAnim; j++) {
        LHS[i][nFixed + j] = XtZ[i][j];
      }
    }
    // Bottom-Left: Z'X
    for (let i = 0; i < nAnim; i++) {
      for (let j = 0; j < nFixed; j++) {
        LHS[nFixed + i][j] = ZtX[i][j];
      }
    }
    // Bottom-Right: Z'Z + A^-1 * alpha
    for (let i = 0; i < nAnim; i++) {
      for (let j = 0; j < nAnim; j++) {
        LHS[nFixed + i][nFixed + j] = ZtZ_plus_AInvAlpha[i][j];
      }
    }

    // 7. Compute RHS Vector
    // X'y (nFixed x 1)
    const Xty: number[] = Array(nFixed).fill(0);
    records.forEach((r) => {
      Xty[r.gcIndex] += r.yVal;
    });

    // Z'y (nAnim x 1)
    const Zty: number[] = Array(nAnim).fill(0);
    records.forEach((r) => {
      Zty[r.animIndex] += r.yVal;
    });

    // Full RHS Vector
    const RHS: number[] = [...Xty, ...Zty];

    // 8. Solve System LHS * b_hat = RHS
    const { solutions, inverse: LHS_Inv } = solveLinearSystem(LHS, RHS);

    // Extract solutions
    const fixedSolutions = solutions.slice(0, nFixed);
    const uHat = solutions.slice(nFixed);

    // Calculate PEV & Analytical Accuracies for each animal
    // PEV_i = C_uu[i][i] * varE
    // Acc_i = sqrt(1 - PEV_i / varG) = sqrt(1 - C_uu[i][i] * alpha)
    const animalResults = sortedPedigree.map((anim, idx) => {
      const c_uu = LHS_Inv[nFixed + idx][nFixed + idx];
      const pev = Math.max(0, c_uu * varE);
      const accRatio = Math.max(0, Math.min(1, 1 - c_uu * alpha));
      const acc = Math.sqrt(accRatio);
      const ebv = uHat[idx];
      const dep = ebv / 2;

      return {
        id: anim.id,
        name: anim.name,
        sireId: anim.sireId || 'Desconhecido',
        damId: anim.damId || 'Desconhecida',
        yVal: anim.phenotypes?.pesoDesmame ?? (anim as any).weightDesmame ?? 200,
        fVal: pedigreeData.F[anim.id] || 0,
        ebv,
        dep,
        cuu: c_uu,
        pev,
        acc
      };
    });

    return {
      gcList,
      animIds,
      records,
      nFixed,
      nAnim,
      totalDim,
      XtX,
      XtZ,
      ZtX,
      ZtZ,
      AInvAlpha,
      ZtZ_plus_AInvAlpha,
      LHS,
      Xty,
      Zty,
      RHS,
      solutions,
      fixedSolutions,
      uHat,
      LHS_Inv,
      animalResults
    };
  }, [sortedPedigree, pedigreeData, alpha, varE, varG]);

  // Comparison module state (High h2 vs Low h2)
  const comparisonData = useMemo(() => {
    // Scenario A: High h2 = 0.50 (varG=40, varE=40, alpha=1.0)
    // Scenario B: Low h2 = 0.10 (varG=10, varE=90, alpha=9.0)
    const computeScenario = (targetAlpha: number, targetVarG: number, targetVarE: number) => {
      const nAnim = sortedPedigree.length;
      const animIds = sortedPedigree.map((a) => a.id);
      const gcList = Array.from(new Set(sortedPedigree.map((a) => `${a.rebanho}_${a.birthYear}`)));
      const nFixed = gcList.length;

      const totalDim = nFixed + nAnim;
      const LHS: number[][] = Array.from({ length: totalDim }, () => Array(totalDim).fill(0));

      sortedPedigree.forEach((a, i) => {
        const gcIdx = gcList.indexOf(`${a.rebanho}_${a.birthYear}`);
        LHS[gcIdx][gcIdx] += 1;
        LHS[gcIdx][nFixed + i] = 1;
        LHS[nFixed + i][gcIdx] = 1;
        LHS[nFixed + i][nFixed + i] += 1;
      });

      for (let i = 0; i < nAnim; i++) {
        for (let j = 0; j < nAnim; j++) {
          LHS[nFixed + i][nFixed + j] += pedigreeData.AInv[i][j] * targetAlpha;
        }
      }

      const Xty: number[] = Array(nFixed).fill(0);
      const Zty: number[] = Array(nAnim).fill(0);
      sortedPedigree.forEach((a, i) => {
        const gcIdx = gcList.indexOf(`${a.rebanho}_${a.birthYear}`);
        const wVal = a.phenotypes?.pesoDesmame ?? (a as any).weightDesmame ?? 200;
        Xty[gcIdx] += wVal;
        Zty[i] += wVal;
      });

      const RHS = [...Xty, ...Zty];
      const { solutions, inverse: LHS_Inv } = solveLinearSystem(LHS, RHS);
      const uHat = solutions.slice(nFixed);

      return sortedPedigree.map((a, i) => {
        const cuu = LHS_Inv[nFixed + i][nFixed + i];
        const accRatio = Math.max(0, Math.min(1, 1 - cuu * targetAlpha));
        const acc = Math.sqrt(accRatio);
        return {
          id: a.id,
          ebv: uHat[i],
          dep: uHat[i] / 2,
          acc
        };
      });
    };

    const scenarioA = computeScenario(1.0, 40, 40); // h2 = 0.50
    const scenarioB = computeScenario(9.0, 10, 90); // h2 = 0.10

    return sortedPedigree.map((a, i) => ({
      id: a.id,
      name: a.name,
      scenA_dep: scenarioA[i].dep,
      scenA_acc: scenarioA[i].acc,
      scenB_dep: scenarioB[i].dep,
      scenB_acc: scenarioB[i].acc,
      shrinkageRatio:
        scenarioA[i].dep !== 0
          ? Math.abs(scenarioB[i].dep / scenarioA[i].dep)
          : 0
    }));
  }, [sortedPedigree, pedigreeData]);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-[#0F172A] rounded-2xl border border-indigo-900/60 p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-800/80 text-indigo-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Laboratório Didático Interativo
            </div>
            <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
              Montagem Passo a Passo do MME (Modelo Misto de Henderson)
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Explore o funcionamento interno das <strong>Equações de Modelo Misto (Mixed Model Equations)</strong>.
              Altere a variância genética ($\sigma^2_a$) e a variância residual ($\sigma^2_e$) para ver como a razão $\alpha = \sigma^2_e / \sigma^2_a$ reescreve a matriz inversa de parentesco $A^{-1}$ e altera os valores de DEP e Acurácia em tempo real.
            </p>
          </div>

          {/* Dataset Toggle Control */}
          <div className="bg-slate-900/90 border border-slate-800 p-2 rounded-xl flex flex-col gap-2 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Conjunto de Dados para Estudo:
            </span>
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setDatasetMode('didactic')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                  datasetMode === 'didactic'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> Pedigree Didático (5 Animais)
              </button>
              <button
                onClick={() => setDatasetMode('herd')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${
                  datasetMode === 'herd'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Grid className="w-3.5 h-3.5" /> Rebanho Ativo ({animals.length} Animais)
              </button>
            </div>
          </div>
        </div>

        {/* Step Navigation Bar */}
        <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[
            { num: 1, title: '1. Modelo Estatístico', icon: BookOpen },
            { num: 2, title: '2. Variâncias & α', icon: Sliders },
            { num: 3, title: '3. Matrizes A & A⁻¹', icon: Layers },
            { num: 4, title: '4. Matriz LHS', icon: Grid },
            { num: 5, title: '5. Vetor RHS & Solução', icon: Calculator },
            { num: 6, title: '6. Efeito Shrinkage', icon: TrendingUp }
          ].map((step) => {
            const Icon = step.icon;
            const isActive = currentStep === step.num;
            return (
              <button
                key={step.num}
                onClick={() => setCurrentStep(step.num)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg ring-2 ring-indigo-500/30'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-indigo-400'}`} />
                <span className="text-[11px] font-bold leading-tight truncate">{step.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1: STATISTICAL MODEL & DATA PREPARATION */}
      {currentStep === 1 && (
        <div className="bg-[#0F172A]/90 rounded-2xl border border-slate-800/90 p-6 space-y-6 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="p-2.5 bg-indigo-950 rounded-xl border border-indigo-800 text-indigo-400">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Etapa 1: Equação do Modelo Linear Misto</h3>
              <p className="text-xs text-slate-400">
                Entenda a decomposição dos fenótipos medidos em efeitos fixos de ambiente (β) e efeitos genéticos aditivos aleatórios (u).
              </p>
            </div>
          </div>

          {/* Equation Formula Banner */}
          <div className="bg-slate-950 p-5 rounded-xl border border-indigo-900/50 flex flex-col md:flex-row items-center justify-around gap-6 text-center md:text-left">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-widest font-bold text-indigo-400 block">
                Fórmula Fundamental do BLUP
              </span>
              <div className="text-2xl font-black font-mono text-emerald-400 tracking-wide">
                {"y = Xβ + Zu + e"}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px] font-mono">
              <div className="p-2 bg-slate-900 rounded-lg border border-slate-800">
                <span className="text-emerald-400 font-bold block">{"y"}</span>
                <span className="text-slate-400 text-[10px]">Vetor de Fenótipos</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-lg border border-slate-800">
                <span className="text-indigo-400 font-bold block">{"Xβ"}</span>
                <span className="text-slate-400 text-[10px]">Efeitos Fixos (GC)</span>
              </div>
              <div className="p-2 bg-slate-900 rounded-lg border border-slate-800">
                <span className="text-amber-400 font-bold block">{"Zu"}</span>
                <span className="text-slate-400 text-[10px]">Efeito Genético (u)</span>
              </div>
            </div>
          </div>

          {/* Table of records and contemporary groups */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Grid className="w-4 h-4 text-indigo-400" /> Registros Fenotípicos do Rebanho Ativo ($y$)
              </h4>
              <span className="text-[11px] font-mono text-indigo-300 bg-indigo-950/80 px-2.5 py-0.5 rounded-full border border-indigo-800">
                {mmeAssembly.records.length} animais registrados
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-1">
              <table className="w-full text-left font-mono text-xs text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/80 text-slate-400">
                    <th className="p-2.5">ID Animal</th>
                    <th className="p-2.5">Nome / Identificação</th>
                    <th className="p-2.5">Grupo Contemporâneo ($X$)</th>
                    <th className="p-2.5 text-right">Fenótipo Medido ($y$)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {mmeAssembly.records.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-900/50">
                      <td className="p-2.5 font-bold text-indigo-400">{rec.id}</td>
                      <td className="p-2.5 text-slate-200">{rec.name}</td>
                      <td className="p-2.5 text-slate-400">
                        <span className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-[10px]">
                          {rec.gcName}
                        </span>
                      </td>
                      <td className="p-2.5 text-right font-bold text-emerald-400">
                        {(rec.yVal ?? 0).toFixed(1)} kg
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: VARIANCES & SHRINKAGE FACTOR ALPHA */}
      {currentStep === 2 && (
        <div className="bg-[#0F172A]/90 rounded-2xl border border-slate-800/90 p-6 space-y-6 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="p-2.5 bg-indigo-950 rounded-xl border border-indigo-800 text-indigo-400">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Etapa 2: Componentes de Variância e Razão $\alpha$</h3>
              <p className="text-xs text-slate-400">
                Ajuste os valores de variância genética e residual e observe o impacto direto no parâmetro de penalização $\alpha = \sigma^2_e / \sigma^2_a$.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Interactive Sliders Pane */}
            <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-400" /> Controles Interativos de Variância
              </h4>

              {/* Slider 1: Additive Genetic Variance */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-300">Variância Genética Aditiva ($\sigma^2_a$):</span>
                  <span className="font-mono font-bold text-emerald-400 text-sm bg-slate-900 px-2.5 py-0.5 rounded border border-slate-800">
                    {varG.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="1"
                  value={varG}
                  onChange={(e) => setVarG(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                />
              </div>

              {/* Slider 2: Residual Environmental Variance */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-300">Variância Residual ($\sigma^2_e$):</span>
                  <span className="font-mono font-bold text-amber-400 text-sm bg-slate-900 px-2.5 py-0.5 rounded border border-slate-800">
                    {varE.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="200"
                  step="2"
                  value={varE}
                  onChange={(e) => setVarE(Number(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              {/* Preset buttons */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                <span className="text-[10px] text-slate-400 font-bold uppercase block w-full">Presets Rápidos:</span>
                <button
                  onClick={() => { setVarG(10); setVarE(90); }}
                  className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded text-[10px] font-mono text-slate-200 cursor-pointer"
                >
                  h² Baixa (0.10) → α = 9.0
                </button>
                <button
                  onClick={() => { setVarG(25); setVarE(75); }}
                  className="px-2.5 py-1 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-800 rounded text-[10px] font-mono text-indigo-300 cursor-pointer"
                >
                  h² Média (0.25) → α = 3.0
                </button>
                <button
                  onClick={() => { setVarG(50); setVarE(50); }}
                  className="px-2.5 py-1 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 rounded text-[10px] font-mono text-emerald-300 cursor-pointer"
                >
                  h² Alta (0.50) → α = 1.0
                </button>
              </div>
            </div>

            {/* Live Calculation Results */}
            <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-4 flex flex-col justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-indigo-400" /> Resultados Derivados do MME
              </h4>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block">
                    Herdabilidade (h²)
                  </span>
                  <span className="text-xl font-black font-mono text-emerald-400">
                    {(h2 * 100).toFixed(1)}%
                  </span>
                  <span className="text-[9px] text-slate-500 font-mono block">
                    {"σ²a / (σ²a + σ²e)"}
                  </span>
                </div>

                <div className="p-3 bg-indigo-950/80 rounded-xl border border-indigo-800/80 space-y-1">
                  <span className="text-[10px] uppercase tracking-widest text-indigo-300 font-bold block">
                    Razão de Penalização (α)
                  </span>
                  <span className="text-xl font-black font-mono text-indigo-200">
                    {alpha.toFixed(2)}
                  </span>
                  <span className="text-[9px] text-indigo-400 font-mono block">
                    {"σ²e / σ²a = (1 - h²) / h²"}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 text-[11px] text-slate-300 leading-relaxed space-y-1">
                <strong className="text-amber-400 block font-semibold">Interpretação Didática:</strong>
                <p>
                  Quando a herdabilidade é baixa (h² → 0), o ruído residual (σ²e) é muito maior do que a sinalização genética aditiva (σ²a).
                  O valor de <strong>α cresce significativamente</strong>, aumentando a penalização na diagonal do MME e <em>encolhendo (shrinkage)</em> as DEPs em direção à média.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: RELATIONSHIP MATRIX A AND HENDERSON'S INVERSE A^-1 */}
      {currentStep === 3 && (
        <div className="bg-[#0F172A]/90 rounded-2xl border border-slate-800/90 p-6 space-y-6 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="p-2.5 bg-indigo-950 rounded-xl border border-indigo-800 text-indigo-400">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Etapa 3: Matriz de Parentesco $A$ e Inversa de Henderson $A^{-1}$</h3>
              <p className="text-xs text-slate-400">
                Visualize a matriz direta de parentesco aditivo $A$, os coeficientes de consanguinidade $F_i$, e a matriz inversa $A^{-1}$ multiplicada pelo termo $\alpha$.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Matrix A */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-slate-200 font-mono flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                  Matriz de Parentesco Aditivo A [n × n]
                </h4>
                <span className="text-[10px] font-mono text-slate-400">
                  Diagonais A_ii = 1 + F_i
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 max-h-72">
                <table className="w-full text-center font-mono text-[10px] text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="p-1 text-left">ID</th>
                      {pedigreeData.ids.map((id) => (
                        <th key={id} className="p-1 font-bold text-emerald-400">{id}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pedigreeData.A.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-slate-900 hover:bg-slate-900/60">
                        <td className="p-1 text-left font-bold text-emerald-400">{pedigreeData.ids[rIdx]}</td>
                        {row.map((val, cIdx) => {
                          const isDiag = rIdx === cIdx;
                          return (
                            <td
                              key={cIdx}
                              className={`p-1.5 font-bold ${
                                isDiag
                                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 rounded'
                                  : val > 0
                                  ? 'text-slate-200'
                                  : 'text-slate-600'
                              }`}
                            >
                              {val.toFixed(2)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Matrix A^-1 * alpha */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold text-slate-200 font-mono flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block"></span>
                  Inversa Penalizada A⁻¹ · α (α = {alpha.toFixed(2)})
                </h4>
                <span className="text-[10px] font-mono text-indigo-300 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800">
                  Henderson (1976)
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3 max-h-72">
                <table className="w-full text-center font-mono text-[10px] text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="p-1 text-left">ID</th>
                      {pedigreeData.ids.map((id) => (
                        <th key={id} className="p-1 font-bold text-indigo-400">{id}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {mmeAssembly.AInvAlpha.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-slate-900 hover:bg-slate-900/60">
                        <td className="p-1 text-left font-bold text-indigo-400">{pedigreeData.ids[rIdx]}</td>
                        {row.map((val, cIdx) => {
                          const isDiag = rIdx === cIdx;
                          return (
                            <td
                              key={cIdx}
                              className={`p-1.5 font-bold ${
                                isDiag
                                  ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/60 rounded'
                                  : val !== 0
                                  ? 'text-amber-300'
                                  : 'text-slate-600'
                              }`}
                            >
                              {val !== 0 ? val.toFixed(2) : '0'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Explanation banner for Henderson rules */}
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-2">
            <h5 className="font-bold text-indigo-300 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-indigo-400" />
              Como a Inversa de Henderson (A⁻¹) é Construída Sem Inverter A:
            </h5>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Para cada animal i com pai s e mãe d, calcula-se a variância da amostragem mendeliana d_i = 1 - 0.25*(A_ss + A_dd).
              Adiciona-se d_i⁻¹ no elemento (i,i), -0.5*d_i⁻¹ nas posições do animal com os pais (i,s) e (i,d), e +0.25*d_i⁻¹ nas posições dos pais.
            </p>
          </div>
        </div>
      )}

      {/* STEP 4: MME COEFFICIENT MATRIX (LHS ASSEMBLY) */}
      {currentStep === 4 && (
        <div className="bg-[#0F172A]/90 rounded-2xl border border-slate-800/90 p-6 space-y-6 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="p-2.5 bg-indigo-950 rounded-xl border border-indigo-800 text-indigo-400">
              <Grid className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Etapa 4: Montagem do Lado Esquerdo (LHS) do MME</h3>
              <p className="text-xs text-slate-400">
                A matriz de coeficientes do MME unifica as submatrizes de incidência dos Efeitos Fixos (X) e Efeitos Aleatórios (Z) com a penalização do pedigree (A⁻¹α).
              </p>
            </div>
          </div>

          {/* Structural Block Formula */}
          <div className="p-4 bg-slate-950 rounded-xl border border-indigo-900/50 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs font-mono font-bold text-indigo-300">
              {"LHS = [ X'X  X'Z ; Z'X  Z'Z + A⁻¹α ]"}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              Dimensão Total: <strong className="text-white">{mmeAssembly.totalDim} × {mmeAssembly.totalDim}</strong> ({mmeAssembly.nFixed} Efeitos Fixos + {mmeAssembly.nAnim} Animais)
            </div>
          </div>

          {/* LHS Matrix Full Display */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-300 font-mono">
              Matriz de Coeficientes LHS Resultante
            </h4>

            <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 max-h-80">
              <table className="w-full text-center font-mono text-[9.5px] text-slate-300">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="p-1 text-left">Sub-bloco</th>
                    {mmeAssembly.gcList.map((gc, i) => (
                      <th key={i} className="p-1 font-bold text-indigo-400">FIX:{gc}</th>
                    ))}
                    {mmeAssembly.animIds.map((id) => (
                      <th key={id} className="p-1 font-bold text-emerald-400">ANIM:{id}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {mmeAssembly.LHS.map((row, rIdx) => {
                    const isFixedRow = rIdx < mmeAssembly.nFixed;
                    const rowLabel = isFixedRow
                      ? `FIX:${mmeAssembly.gcList[rIdx]}`
                      : `ANIM:${mmeAssembly.animIds[rIdx - mmeAssembly.nFixed]}`;

                    return (
                      <tr key={rIdx} className="border-b border-slate-900 hover:bg-slate-900/60">
                        <td className="p-1 text-left font-bold text-slate-400 whitespace-nowrap">
                          {rowLabel}
                        </td>
                        {row.map((val, cIdx) => {
                          const isFixedCol = cIdx < mmeAssembly.nFixed;
                          const isRandomBlock = !isFixedRow && !isFixedCol;

                          let bgStyle = 'text-slate-600';
                          if (val !== 0) {
                            if (isFixedRow && isFixedCol) bgStyle = 'text-indigo-400 font-bold bg-indigo-950/40';
                            else if (isFixedRow || isFixedCol) bgStyle = 'text-slate-300 bg-slate-900/50';
                            else if (isRandomBlock) bgStyle = 'text-emerald-400 font-bold bg-emerald-950/40';
                          }

                          return (
                            <td key={cIdx} className={`p-1.5 font-mono ${bgStyle}`}>
                              {val !== 0 ? val.toFixed(2) : '0'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STEP 5: RHS VECTOR & SYSTEM SOLUTION */}
      {currentStep === 5 && (
        <div className="bg-[#0F172A]/90 rounded-2xl border border-slate-800/90 p-6 space-y-6 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="p-2.5 bg-indigo-950 rounded-xl border border-indigo-800 text-indigo-400">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Etapa 5: Vetor RHS e Soluções das Equações (β̂ e û)</h3>
              <p className="text-xs text-slate-400">
                Multiplique o vetor do lado direito (RHS) pela inversa do lado esquerdo (LHS⁻¹) para obter as estimativas de efeitos fixos e os valores genéticos BLUP.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Vector RHS */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 font-mono flex items-center gap-1.5">
                Vetor RHS = [X'y ; Z'y]
              </h4>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5 font-mono text-xs">
                {mmeAssembly.RHS.map((val, idx) => {
                  const isFixed = idx < mmeAssembly.nFixed;
                  const label = isFixed
                    ? `X'y (${mmeAssembly.gcList[idx]})`
                    : `Z'y (${mmeAssembly.animIds[idx - mmeAssembly.nFixed]})`;

                  return (
                    <div key={idx} className="flex justify-between p-2 bg-slate-900 rounded border border-slate-800/80">
                      <span className="text-slate-400 text-[11px]">{label}</span>
                      <span className="font-bold text-emerald-400">{val.toFixed(1)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Results Table Solutions & Accuracies */}
            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-bold text-slate-300 font-mono flex items-center gap-1.5">
                Soluções e Acurácias Analíticas Resultantes (û e DEP)
              </h4>

              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-1">
                <table className="w-full text-left font-mono text-xs text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900 text-slate-400 text-[11px]">
                      <th className="p-2.5">ID Animal</th>
                      <th className="p-2.5 text-right">EBV (û)</th>
                      <th className="p-2.5 text-right">DEP (û/2)</th>
                      <th className="p-2.5 text-right">PEV</th>
                      <th className="p-2.5 text-right">Acurácia (r)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {mmeAssembly.animalResults.map((res) => (
                      <tr key={res.id} className="hover:bg-slate-900/50">
                        <td className="p-2.5 font-bold text-emerald-400">{res.id}</td>
                        <td className="p-2.5 text-right font-bold text-slate-200">
                          {res.ebv > 0 ? `+${res.ebv.toFixed(3)}` : res.ebv.toFixed(3)}
                        </td>
                        <td className="p-2.5 text-right font-bold text-indigo-300">
                          {res.dep > 0 ? `+${res.dep.toFixed(3)}` : res.dep.toFixed(3)}
                        </td>
                        <td className="p-2.5 text-right text-slate-400">{res.pev.toFixed(2)}</td>
                        <td className="p-2.5 text-right font-bold text-sky-400">
                          {(res.acc * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 6: SHRINKAGE COMPARATOR SIMULATOR */}
      {currentStep === 6 && (
        <div className="bg-[#0F172A]/90 rounded-2xl border border-slate-800/90 p-6 space-y-6 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
            <div className="p-2.5 bg-indigo-950 rounded-xl border border-indigo-800 text-indigo-400">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Etapa 6: Simulador do Efeito de Encolhimento (Shrinkage)</h3>
              <p className="text-xs text-slate-400">
                Compare lado a lado o comportamento do BLUP em um cenário de Alta Herdabilidade vs Baixa Herdabilidade.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-1">
            <table className="w-full text-left font-mono text-xs text-slate-300">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900 text-slate-400 text-[11px]">
                  <th className="p-2.5">ID Animal</th>
                  <th className="p-2.5 text-center bg-emerald-950/50 text-emerald-300 border-x border-slate-800">
                    Cenário A: h² = 0.50 (α = 1.0) <br />
                    <span className="text-[9px] font-normal text-slate-400">Baixo encolhimento</span>
                  </th>
                  <th className="p-2.5 text-center bg-amber-950/50 text-amber-300 border-x border-slate-800">
                    Cenário B: h² = 0.10 (α = 9.0) <br />
                    <span className="text-[9px] font-normal text-slate-400">Alto encolhimento</span>
                  </th>
                  <th className="p-2.5 text-right">Taxa de Retenção de DEP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {comparisonData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-900/50">
                    <td className="p-2.5 font-bold text-indigo-400">{row.id} - {row.name}</td>
                    
                    {/* Scenario A */}
                    <td className="p-2.5 text-center border-x border-slate-800">
                      <span className="font-bold text-emerald-400 block">
                        DEP: {row.scenA_dep > 0 ? `+${row.scenA_dep.toFixed(3)}` : row.scenA_dep.toFixed(3)}
                      </span>
                      <span className="text-[10px] text-sky-400 font-normal block">
                        Acurácia: {(row.scenA_acc * 100).toFixed(1)}%
                      </span>
                    </td>

                    {/* Scenario B */}
                    <td className="p-2.5 text-center border-x border-slate-800">
                      <span className="font-bold text-amber-400 block">
                        DEP: {row.scenB_dep > 0 ? `+${row.scenB_dep.toFixed(3)}` : row.scenB_dep.toFixed(3)}
                      </span>
                      <span className="text-[10px] text-sky-400 font-normal block">
                        Acurácia: {(row.scenB_acc * 100).toFixed(1)}%
                      </span>
                    </td>

                    {/* Shrinkage ratio */}
                    <td className="p-2.5 text-right font-bold text-slate-200">
                      {(row.shrinkageRatio * 100).toFixed(0)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
