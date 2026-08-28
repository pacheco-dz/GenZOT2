/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Calendar, Scale, Sparkles, BookOpen, GraduationCap, Calculator, ArrowRight, CheckCircle2, Info, Layers, RefreshCw } from 'lucide-react';
import { calculateAgeInDays } from '../utils/weightStandardization';

interface TeachingModulesSectionProps {
  onNavigateToData?: () => void;
}

export default function TeachingModulesSection({ onNavigateToData }: TeachingModulesSectionProps) {
  const [activeModule, setActiveModule] = useState<'standardization' | 'safra'>('standardization');

  // Interactive Calculator State for Module 1 (Standardization)
  const [calcBirthDate, setCalcBirthDate] = useState('2024-10-01');
  const [calcWeighDate, setCalcWeighDate] = useState('2025-05-15');
  const [calcUsePn, setCalcUsePn] = useState<boolean>(true);
  const [calcPn, setCalcPn] = useState<number>(32);
  const [calcPobs, setCalcPobs] = useState<number>(215);
  const [calcTargetAge, setCalcTargetAge] = useState<number>(205); // 205 (desmame), 550 (sobreano), etc.

  // Real-time calculations for interactive lab
  const effectivePn = calcUsePn ? calcPn : 0;
  const realAgeInDays = calculateAgeInDays(calcBirthDate, calcWeighDate, calcTargetAge);
  const totalGain = Math.max(0, calcPobs - effectivePn);
  const gmdKg = realAgeInDays > 0 ? totalGain / realAgeInDays : 0;
  const gmdGrams = gmdKg * 1000;
  const standardizedWeight = (gmdKg * calcTargetAge) + effectivePn;

  // Interactive Simulator State for Module 2 (Safra & Contemporaries)
  const [simSafra1Weight, setSimSafra1Weight] = useState<number>(185); // Safra Seca
  const [simSafra1Mean, setSimSafra1Mean] = useState<number>(170);   // Média do GC Seca
  const [simSafra2Weight, setSimSafra2Weight] = useState<number>(230); // Safra Favorável
  const [simSafra2Mean, setSimSafra2Mean] = useState<number>(235);   // Média do GC Favorável

  const deviance1 = simSafra1Weight - simSafra1Mean; // +15 kg acima da média do GC
  const deviance2 = simSafra2Weight - simSafra2Mean; // -5 kg abaixo da média do GC

  return (
    <div className="space-y-6 animate-fade-in text-slate-100">
      {/* Top Banner Navigation */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 border border-indigo-800/80 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <GraduationCap className="w-56 h-56 text-indigo-400" />
        </div>

        <div className="relative z-10 space-y-3 max-w-4xl">
          <div className="inline-flex items-center gap-1.5 bg-indigo-500/20 text-indigo-300 text-[10px] font-bold px-3 py-1 rounded-full border border-indigo-500/40 uppercase tracking-widest">
            <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
            Módulos de Ensino Zootécnico & Didática Aplicada
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
            Ajuste de Idades, Padronização de Pesos e Avaliação Genética por Safra
          </h2>
          <p className="text-xs md:text-sm text-slate-300 leading-relaxed">
            Aprenda como o GenZootec ajusta os desempenhos ponderais dos animais para idades padrão e entenda o conceito científico de <strong>Grupo de Contemporâneos (GC)</strong> na avaliação genética por safra.
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActiveModule('standardization')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeModule === 'standardization'
                  ? 'bg-indigo-600 text-white border border-indigo-400 shadow-lg ring-2 ring-indigo-500/30'
                  : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Scale className="w-4 h-4 text-indigo-300" />
              1. Padronização de Pesos & Ajuste por Data da Pesagem
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('safra')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeModule === 'safra'
                  ? 'bg-indigo-600 text-white border border-indigo-400 shadow-lg ring-2 ring-indigo-500/30'
                  : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              <Calendar className="w-4 h-4 text-indigo-300" />
              2. Avaliação Genética por Safra & Grupos Contemporâneos
            </button>
          </div>
        </div>
      </div>

      {/* MODULE 1: WEIGHT STANDARDIZATION & WEIGHING DATES */}
      {activeModule === 'standardization' && (
        <div className="space-y-6">
          {/* Concept explanation block */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Scale className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                Conceito: Por que padronizar pesos para idades fixas?
              </h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Em um manejo prático de campo, bezerros nascidos em datas diferentes (ao longo de uma estação de monta de 90 a 120 dias) são desmamados no mesmo dia. Se compararmos os pesos brutos medidos na balança, os bezerros mais velhos parecerão superiores aos mais novos, gerando um <strong>vício de idade</strong>.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-2">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">Método 1: Data de Pesagem vs Nascimento</span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Quando o usuário preenche a <strong>Data da Aferição/Pesagem</strong> e a <strong>Data de Nascimento</strong>, o sistema calcula a idade exata em dias:
                </p>
                <div className="bg-slate-900 p-2 rounded text-[10px] font-mono text-indigo-300 border border-slate-800">
                  Idade = Data Pesagem - Data Nascimento
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-2">
                <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block">Método 2: Idade Direta (Dias)</span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Caso a data de pesagem não esteja disponível, o usuário pode preencher diretamente o campo <strong>Idade Desmame (dias)</strong> ou <strong>Idade Sobreano (dias)</strong>.
                </p>
                <div className="bg-slate-900 p-2 rounded text-[10px] font-mono text-sky-300 border border-slate-800">
                  Ex: 215 dias
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-2">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Fórmula de Padronização (P205, P550)</span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Subtrai-se o Peso ao Nascimento (PN) para isolar o ganho de peso pós-nascimento e multiplica-se pela idade alvo:
                </p>
                <div className="bg-slate-900 p-2 rounded text-[9.5px] font-mono text-emerald-300 border border-slate-800">
                  P_alvo = ((P_obs - PN) / Idade) * Idade_Alvo + PN
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Lab Calculator */}
          <div className="bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-800/80 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-indigo-900/60 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">Laboratório Interativo de Padronização de Peso</h3>
                  <p className="text-[10px] text-indigo-300">Modifique as datas e pesos abaixo para ver a padronização sendo calculada passo a passo.</p>
                </div>
              </div>

              <span className="bg-indigo-900/80 text-indigo-200 text-[10px] font-mono px-3 py-1 rounded-full border border-indigo-700 font-bold">
                GenZootec Standard Engine
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-indigo-300 mb-1">Data Nascimento</label>
                <input
                  type="date"
                  value={calcBirthDate}
                  onChange={e => setCalcBirthDate(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-indigo-300 mb-1">Data da Pesagem</label>
                <input
                  type="date"
                  value={calcWeighDate}
                  onChange={e => setCalcWeighDate(e.target.value)}
                  className="w-full text-xs p-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-indigo-300 mb-1">Considerar PN?</label>
                <select
                  value={calcUsePn ? 'yes' : 'no'}
                  onChange={e => setCalcUsePn(e.target.value === 'yes')}
                  className="w-full text-xs p-2 rounded-lg bg-slate-950 border border-slate-800 text-indigo-200 focus:border-indigo-500 font-bold cursor-pointer"
                >
                  <option value="yes">Com PN (Desconta PN)</option>
                  <option value="no">Sem PN (Ganho Direto)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-indigo-300 mb-1">Peso Nasc. (PN kg)</label>
                <input
                  type="number"
                  step="0.5"
                  disabled={!calcUsePn}
                  value={calcPn}
                  onChange={e => setCalcPn(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:border-indigo-500 font-mono disabled:opacity-40 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-indigo-300 mb-1">Peso Observado (kg)</label>
                <input
                  type="number"
                  step="1"
                  value={calcPobs}
                  onChange={e => setCalcPobs(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:border-indigo-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-indigo-300 mb-1">Idade Alvo (Dias)</label>
                <select
                  value={calcTargetAge}
                  onChange={e => setCalcTargetAge(Number(e.target.value))}
                  className="w-full text-xs p-2 rounded-lg bg-slate-950 border border-slate-800 text-indigo-200 focus:border-indigo-500 font-bold cursor-pointer"
                >
                  <option value={205}>205 Dias (P205)</option>
                  <option value={120}>120 Dias (P120)</option>
                  <option value={240}>240 Dias (P240)</option>
                  <option value={365}>365 Dias (P365)</option>
                  <option value={550}>550 Dias (P550)</option>
                </select>
              </div>
            </div>

            {/* Live Calculation Results Breakdown */}
            <div className="bg-slate-950 p-5 rounded-xl border border-indigo-900/60 space-y-4">
              <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Resolução Matemática do Ajuste {calcUsePn ? '(Com PN)' : '(Sem PN)'}
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-center">
                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">1. Idade Real Decorrida</span>
                  <strong className="text-lg font-mono text-white">{realAgeInDays} <span className="text-xs font-normal text-slate-400">dias</span></strong>
                </div>

                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">{calcUsePn ? '2. Ganho Pós-Nascimento' : '2. Ganho Total Bruto'}</span>
                  <strong className="text-lg font-mono text-sky-400">{totalGain.toFixed(1)} <span className="text-xs font-normal text-slate-400">kg</span></strong>
                </div>

                <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">3. Ganho Médio Diário (GMD)</span>
                  <strong className="text-lg font-mono text-amber-400">{gmdGrams.toFixed(1)} <span className="text-xs font-normal text-slate-400">g/dia</span></strong>
                </div>

                <div className="bg-indigo-950/90 p-3 rounded-lg border border-indigo-700">
                  <span className="text-[10px] text-indigo-300 block uppercase font-bold">4. Peso Padronizado (P_{calcTargetAge})</span>
                  <strong className="text-xl font-mono text-emerald-400 font-extrabold">{standardizedWeight.toFixed(1)} <span className="text-xs font-normal text-slate-300">kg</span></strong>
                </div>
              </div>

              {/* Step by step formula substitution */}
              <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-800 text-[11px] font-mono leading-relaxed space-y-1.5 text-slate-300">
                <div className="text-indigo-400 font-bold">Substituição Exata na Fórmula Zootécnica:</div>
                {calcUsePn ? (
                  <>
                    <div>P_{calcTargetAge} = [ ({calcPobs} - {calcPn}) / {realAgeInDays} ] × {calcTargetAge} + {calcPn}</div>
                    <div>P_{calcTargetAge} = [ {totalGain.toFixed(1)} / {realAgeInDays} ] × {calcTargetAge} + {calcPn} = ({gmdKg.toFixed(4)} × {calcTargetAge}) + {calcPn} = <span className="font-extrabold text-emerald-400 font-mono">{standardizedWeight.toFixed(2)} kg</span></div>
                  </>
                ) : (
                  <>
                    <div>P_{calcTargetAge} = [ {calcPobs} / {realAgeInDays} ] × {calcTargetAge}</div>
                    <div>P_{calcTargetAge} = ({gmdKg.toFixed(4)} × {calcTargetAge}) = <span className="font-extrabold text-emerald-400 font-mono">{standardizedWeight.toFixed(2)} kg</span></div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 2: SAFRA & CONTEMPORARY GROUPS */}
      {activeModule === 'safra' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Calendar className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                Conceito: O que é 'Avaliação por Safra' e Grupo de Contemporâneos?
              </h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              O conceito de <strong>Safra (ou Ano Agrícola)</strong> agrupa os animais nascidos no mesmo ciclo de parição/estação de monta. Como o ambiente (pluviometria, qualidade das pastagens, temperatura) varia drasticamente entre safras, não podemos comparar diretamente o peso bruto de um bezerro da Safra 2021 (ano de seca) com um bezerro da Safra 2022 (ano de chuva abundante).
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-indigo-300 text-xs flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  Composição do Grupo de Contemporâneos (GC)
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Para isolar o ambiente, o GenZootec agrupa os animais sob a seguinte equação de manejo:
                </p>
                <div className="bg-slate-900 p-2.5 rounded font-mono text-[10.5px] text-indigo-200 border border-slate-800">
                  GC = Fazenda/Rebanho + Safra/Ano + Sexo + Grupo de Manejo
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <h4 className="font-bold text-emerald-400 text-xs flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Isolamento do Efeito de Safra no BLUP
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Nas equações mistas y = Xβ + Zu + e, o vetor de efeitos fixos β absorve a média do GC da Safra. A DEP do animal (u/2) é calculada com base no seu <strong>desvio em relação à média do seu próprio GC</strong>!
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Safra Comparison Simulator */}
          <div className="bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-800/80 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="border-b border-indigo-900/60 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-400" />
                Simulador Interativo: Bezerro em Safra Seca vs Bezerro em Safra Favorável
              </h3>
              <p className="text-[11px] text-indigo-300">
                Veja por que um animal mais leve em uma safra ruim pode ter um valor genético (DEP) superior ao de um animal mais pesado nascido em uma safra excelente!
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Animal A (Safra Seca) */}
              <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <span className="font-bold text-xs text-amber-400 uppercase">Bezerro A (Safra 2021 - Seca)</span>
                  <span className="text-[10px] bg-amber-950 text-amber-300 px-2 py-0.5 rounded border border-amber-800">Ambiente Adverso</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-[10px] text-slate-400 block font-bold">Peso Padronizado Desmame (kg):</label>
                    <input
                      type="number"
                      value={simSafra1Weight}
                      onChange={e => setSimSafra1Weight(Number(e.target.value))}
                      className="w-full p-2 bg-slate-900 border border-slate-800 rounded text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block font-bold">Média do GC na Safra Seca (kg):</label>
                    <input
                      type="number"
                      value={simSafra1Mean}
                      onChange={e => setSimSafra1Mean(Number(e.target.value))}
                      className="w-full p-2 bg-slate-900 border border-slate-800 rounded text-white font-mono"
                    />
                  </div>

                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-center space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase block font-bold">Desvio em Relação à Safra:</span>
                    <strong className={`text-base font-mono ${deviance1 >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {deviance1 >= 0 ? '+' : ''}{deviance1.toFixed(1)} kg
                    </strong>
                  </div>
                </div>
              </div>

              {/* Animal B (Safra Fartura) */}
              <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <span className="font-bold text-xs text-sky-400 uppercase">Bezerro B (Safra 2022 - Favorável)</span>
                  <span className="text-[10px] bg-sky-950 text-sky-300 px-2 py-0.5 rounded border border-sky-800">Ambiente Excelente</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-[10px] text-slate-400 block font-bold">Peso Padronizado Desmame (kg):</label>
                    <input
                      type="number"
                      value={simSafra2Weight}
                      onChange={e => setSimSafra2Weight(Number(e.target.value))}
                      className="w-full p-2 bg-slate-900 border border-slate-800 rounded text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block font-bold">Média do GC na Safra Favorável (kg):</label>
                    <input
                      type="number"
                      value={simSafra2Mean}
                      onChange={e => setSimSafra2Mean(Number(e.target.value))}
                      className="w-full p-2 bg-slate-900 border border-slate-800 rounded text-white font-mono"
                    />
                  </div>

                  <div className="bg-slate-900 p-3 rounded-lg border border-slate-800 text-center space-y-1">
                    <span className="text-[10px] text-slate-400 uppercase block font-bold">Desvio em Relação à Safra:</span>
                    <strong className={`text-base font-mono ${deviance2 >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {deviance2 >= 0 ? '+' : ''}{deviance2.toFixed(1)} kg
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Verdict Box */}
            <div className="bg-indigo-950/80 p-4 rounded-xl border border-indigo-700 space-y-2 text-xs leading-relaxed">
              <span className="text-[10px] font-black uppercase text-indigo-300 block tracking-wider">
                💡 Diagnóstico de Seleção Genética Intra e Inter-Safra:
              </span>
              <p className="text-slate-200">
                Apesar de o Bezerro B pesar <strong className="text-white font-mono">{simSafra2Weight} kg</strong> na balança contra <strong className="text-white font-mono">{simSafra1Weight} kg</strong> do Bezerro A, o <strong>Bezerro A superou a sua safra por {deviance1 > 0 ? `+${deviance1.toFixed(1)} kg` : `${deviance1.toFixed(1)} kg`}</strong>, enquanto o Bezerro B ficou {deviance2 >= 0 ? `+${deviance2.toFixed(1)} kg em relação à média de um ano ótimo` : `${deviance2.toFixed(1)} kg abaixo da média de seu grupo`}.
              </p>
              <p className="text-emerald-300 font-bold">
                O modelo BLUP zootécnico recompensa o Bezerro A com uma DEP superior, demonstrando a importância de não selecionar animais apenas pelo peso absoluto medido na balança!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
