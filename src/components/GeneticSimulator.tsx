import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Target, TrendingUp, HelpCircle, AlertCircle, GraduationCap, Award, RotateCcw, CheckCircle2, XCircle, BookOpen, Sliders, Clock } from 'lucide-react';
import { Animal, Species } from '../types';

interface GeneticSimulatorProps {
  evaluationEstimates: { [trait: string]: { [id: string]: { dep: number; acc: number } } };
  animals: Animal[];
}

export const SIMULATOR_TRAITS = [
  { key: 'pesoDesmame', label: 'Peso ao Desmame (PD)', h2: 0.28, sigmaP: 18.5, unit: 'kg', icon: '⚖️', desc: 'Massa corporal aos 205 dias' },
  { key: 'pesoSobreano', label: 'Peso ao Sobreano (PS)', h2: 0.35, sigmaP: 28.0, unit: 'kg', icon: '📈', desc: 'Massa aos 550 dias' },
  { key: 'ganhoPeso', label: 'Ganho Pós-Desmame (GPD)', h2: 0.32, sigmaP: 120.0, unit: 'g/dia', icon: '⚡', desc: 'Ganho diário em confinamento/pasto' },
  { key: 'pe', label: 'Perímetro Escrotal (PE)', h2: 0.42, sigmaP: 2.3, unit: 'cm', icon: '📐', desc: 'Precocidade sexual e fertilidade' },
  { key: 'aol', label: 'Área de Olho de Lombo (AOL)', h2: 0.35, sigmaP: 6.8, unit: 'cm²', icon: '🥩', desc: 'Musculatura e rendimento de carcaça' },
  { key: 'egs', label: 'Espessura de Gordura (EGS)', h2: 0.38, sigmaP: 1.5, unit: 'mm', icon: '🥓', desc: 'Acabamento e precocidade de terminação' },
  { key: 'marmoreio', label: 'Marmoreio (MARM)', h2: 0.30, sigmaP: 0.95, unit: '%', icon: '🍖', desc: 'Gordura entremeada e suculência' },
  { key: 'musculatura', label: 'Musculatura (MUSC)', h2: 0.29, sigmaP: 1.2, unit: 'pts', icon: '💪', desc: 'Conformação visual de carcaça' },
  { key: 'habilidadeMaterna', label: 'Habilidade Materna (HM)', h2: 0.18, sigmaP: 8.5, unit: 'kg', icon: '🥛', desc: 'Produção leiteira da matriz' },
  { key: 'resistenciaCarrapato', label: 'Resistência Carrapatos (RC)', h2: 0.22, sigmaP: 1.4, unit: 'escore', icon: '🛡️', desc: 'Resistência a ectoparasitas' },
  { key: 'index', label: 'Índice Geral de Seleção', h2: 0.25, sigmaP: 15.0, unit: 'pts', icon: '⭐', desc: 'Índice ponderado multicaracterística' },
  { key: 'custom', label: 'Personalizado', h2: 0.25, sigmaP: 15.0, unit: 'unid', icon: '⚙️', desc: 'Ajuste livre de parâmetros' }
];

export default function GeneticSimulator({ evaluationEstimates, animals }: GeneticSimulatorProps) {
  const [traitKey, setTraitKey] = useState('pesoDesmame');
  const [heritability, setHeritability] = useState(0.28);
  const [phenoStdDev, setPhenoStdDev] = useState(18.5); // kg or cm
  
  const currentTraitMeta = useMemo(() => {
    return SIMULATOR_TRAITS.find(t => t.key === traitKey) || SIMULATOR_TRAITS[0];
  }, [traitKey]);

  const handleSelectTrait = (key: string) => {
    setTraitKey(key);
    const trait = SIMULATOR_TRAITS.find(t => t.key === key);
    if (trait && key !== 'custom') {
      setHeritability(trait.h2);
      setPhenoStdDev(trait.sigmaP);
    }
  };
  
  const [selectionProportion, setSelectionProportion] = useState(5); // 5% (Top)
  const [intervalSource, setIntervalSource] = useState<'calculated' | 'slider'>('slider');
  const [generationInterval, setGenerationInterval] = useState(4.0); // years
  const [generations, setGenerations] = useState(5); // number of generations
  const [inbreedingRate, setInbreedingRate] = useState(1.0); // % of inbreeding increase per generation (ΔF)

  // Quiz state for Simulator
  const [simQuizAnswers, setSimQuizAnswers] = useState<{ [key: number]: number }>({});
  const [simQuizSubmitted, setSimQuizSubmitted] = useState(false);

  const simulatorQuizQuestions = [
    {
      id: 1,
      question: 'De acordo com a Equação do Criador (ΔG = (i × h² × σP) / L), qual é a estratégia ideal para acelerar o ganho genético ANUAL sem aumentar os custos da fazenda?',
      options: [
        'Reduzir o Intervalo de Gerações (L) utilizando touros jovens provados e fêmeas precoces, mantendo alta intensidade de seleção (i)',
        'Aumentar a idade dos touros reprodutores para mais de 12 anos em serviço',
        'Cruzar apenas animais consanguíneos do mesmo pai',
        'Aumentar a taxa de retenção de fêmeas para 95% do rebanho'
      ],
      correct: 0,
      explanation: 'Exato! Como o Intervalo de Gerações (L) fica no denominador da equação de ganho anual (ΔG/ano = ΔG/L), reduzir L faz a taxa de ganho anual disparar, girando mais rápido a genética provada no plantel!'
    },
    {
      id: 2,
      question: 'Se a fazenda passa a selecionar apenas o Top 5% dos machos (intensidade i = 2.06) em vez do Top 30% (i = 1.16), qual é o impacto no progresso genético por geração?',
      options: [
        'O ganho genético por geração aumenta em aproximadamente 77% (2.06 / 1.16 = 1.77x), pois a superioridade dos reprodutores mantidos é muito maior',
        'Nenhum impacto, pois a intensidade de seleção não altera o valor genético dos touros',
        'O ganho reduz à metade devido ao estresse dos machos',
        'A herdabilidade da característica cai para zero'
      ],
      correct: 0,
      explanation: 'Perfeito! Reter apenas os animais de topo (menor porcentagem de retenção = maior intensidade i) aumenta significativamente a superioridade média dos genitores em relação ao rebanho.'
    },
    {
      id: 3,
      question: 'O que ocorre quando a taxa de consanguinidade por geração (ΔF) ultrapassa o limite recomendado pela FAO (1.0% a 1.5% ao ano)?',
      options: [
        'Ocorre depressão endogâmica com perda real de desempenho no peso, habilidade materna, fertilidade e imunidade dos bezerros',
        'Aumenta a resistência biológica do rebanho contra ectoparasitas',
        'A herdabilidade da característica sobe automaticamente para 100%',
        'O peso ao nascer dos bezerros dobra de valor'
      ],
      correct: 0,
      explanation: 'Correto! A consanguinidade excessiva eleva a probabilidade de homozigose para alelos deletérios recessivos, provocando perdas físicas reais no peso ao desmame (-0.45kg por 1% F) e na taxa de prenhez.'
    },
    {
      id: 4,
      question: 'Como é calculado o Intervalo de Gerações (L) no manejo reprodutivo bovino?',
      options: [
        'Pela idade média dos pais no momento exato do nascimento dos filhos que efetivamente os substituirão na reprodução',
        'Pela média de peso ao desmame de todos os animais da fazenda',
        'Multiplicando o número de touros pelo número de vacas em serviço',
        'Pela duração exata do período de gestação (9 meses)'
      ],
      correct: 0,
      explanation: 'Exato! L representa a idade média com que touros e matrizes deixam descendentes que entram no plantel de reprodutores. Em gado de corte, L costuma variar de 3.5 a 6.0 anos.'
    }
  ];

  // Calculate actual Generation Interval (L) from collected animals database
  const generationIntervalStats = useMemo(() => {
    if (!animals || animals.length === 0) {
      return { average: 4.0, count: 0 };
    }
    
    let totalYears = 0;
    let count = 0;
    const animalMap = new Map(animals.map(a => [a.id, a]));
    
    for (const animal of animals) {
      if (animal.sireId) {
        const sire = animalMap.get(animal.sireId);
        if (sire && sire.birthYear && animal.birthYear) {
          const age = animal.birthYear - sire.birthYear;
          if (age > 0 && age < 25) { // reasonable age limit for bovines
            totalYears += age;
            count++;
          }
        }
      }
      if (animal.damId) {
        const dam = animalMap.get(animal.damId);
        if (dam && dam.birthYear && animal.birthYear) {
          const age = animal.birthYear - dam.birthYear;
          if (age > 0 && age < 25) { // reasonable age limit for bovines
            totalYears += age;
            count++;
          }
        }
      }
    }
    
    if (count > 0) {
      return { average: Number((totalYears / count).toFixed(2)), count };
    }
    return { average: 4.0, count: 0 };
  }, [animals]);

  const activeGenerationInterval = intervalSource === 'calculated' ? generationIntervalStats.average : generationInterval;

  // Approximation of selection intensity (i) given proportion selected (p%)
  // Based on normal distribution integrals for truncation selection
  const getIntensity = (p: number) => {
    const pFrac = p / 100;
    if (pFrac >= 1) return 0;
    if (p <= 1) return 2.66;
    if (p <= 5) return 2.06;
    if (p <= 10) return 1.75;
    if (p <= 20) return 1.40;
    if (p <= 30) return 1.16;
    if (p <= 40) return 0.97;
    if (p <= 50) return 0.80;
    if (p <= 60) return 0.64;
    return 0.50;
  };

  const currentI = getIntensity(selectionProportion);
  
  // Delta G computations
  // Response per generation = i * h² * σ_p
  const responsePerGen = currentI * heritability * phenoStdDev;
  const responsePerYear = responsePerGen / activeGenerationInterval;

  // Inbreeding Depression per Generation based on Burrow (1993, 1998)
  // Estimated at 3.0% of standard deviation per 1% of inbreeding (ΔF)
  const depressionFactor = 0.03 * phenoStdDev;

  const simulationData = useMemo(() => {
    const data = [];
    let currentIdealGain = 0;
    
    for (let gen = 0; gen <= generations; gen++) {
      const currentF = gen * inbreedingRate; // Accumulated inbreeding F%
      const currentDepression = currentF * depressionFactor;
      const currentRealGain = currentIdealGain - currentDepression;

      data.push({
        generation: `Geração ${gen}`,
        year: gen * activeGenerationInterval,
        idealGain: Number(currentIdealGain.toFixed(2)),
        realGain: Number(currentRealGain.toFixed(2)),
        depression: Number(currentDepression.toFixed(2)),
        inbreeding: Number(currentF.toFixed(2)),
      });
      currentIdealGain += responsePerGen;
    }
    return data;
  }, [selectionProportion, heritability, phenoStdDev, generations, activeGenerationInterval, responsePerGen, inbreedingRate, depressionFactor]);

  // Calculations for dynamic visual accumulated genetic gain progress bar
  const lastGenData = simulationData[simulationData.length - 1];
  const totalRealGain = lastGenData ? lastGenData.realGain : 0;
  const totalIdealGain = lastGenData ? lastGenData.idealGain : 0;
  const totalLoss = lastGenData ? lastGenData.depression : 0;
  const totalInbreeding = lastGenData ? lastGenData.inbreeding : 0;
  const totalYears = lastGenData ? lastGenData.year : 0;

  // Benchmark goal is 1.5 standard deviations or the maximum simulated ideal gain
  const benchmarkGoal = Math.max(totalIdealGain, 1.5 * phenoStdDev, 10);
  const realPct = Math.min(100, Math.max(0, (totalRealGain / benchmarkGoal) * 100));
  const lossPct = Math.min(100 - realPct, Math.max(0, (totalLoss / benchmarkGoal) * 100));
  const efficiency = totalIdealGain > 0 ? (totalRealGain / totalIdealGain) * 100 : 100;

  const milestones = simulationData.map((d, idx) => {
    const pct = Math.min(100, Math.max(0, (d.realGain / benchmarkGoal) * 100));
    return {
      label: idx === 0 ? 'Base' : `G${idx}`,
      pct,
      gain: d.realGain,
    };
  });

  return (
    <div className="bg-[#0F172A] rounded-2xl border border-slate-800 text-slate-100 p-6 space-y-6 animate-fadeIn">
      
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 px-6 py-5 rounded-2xl border border-indigo-800/60 shadow-xl flex flex-col md:flex-row items-start md:items-center gap-4">
        <div className="p-3 bg-emerald-600/30 rounded-xl border border-emerald-500/40 text-emerald-300 shrink-0">
          <Target className="w-8 h-8 opacity-90" />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-white tracking-wide">Simulador de Progresso Genético Esperado (ΔG)</h2>
          <p className="text-xs text-slate-300 opacity-90 mt-1 max-w-4xl leading-relaxed">
            A resposta à seleção mede o avanço genético alcançado pelo rebanho ao longo das gerações. Com base na clássica <strong className="text-emerald-400">Equação do Criador (Lush, 1937)</strong>, este simulador prevê a taxa anual de retorno de acordo com as decisões de retenção e as herdabilidades populacionais.
          </p>
        </div>
      </div>

      {/* Amplified Educational Breeder's Equation Guide */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 text-slate-200 flex gap-3">
        <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-[11px] space-y-1.5 leading-relaxed">
          <p className="font-bold text-indigo-300 uppercase tracking-wide">Como é calculated o Progresso Genético (ΔG)?</p>
          <p className="text-slate-300">
            O avanço genético por geração é regido pela fórmula: <strong className="text-indigo-400 font-mono text-xs">ΔG = i × h² × σp</strong>.
          </p>
          <ul className="list-disc ml-4 space-y-1 mt-1 text-slate-300">
            <li><strong>Intensidade de Seleção (i)</strong>: Representa quão superior são os animais escolhidos em relação à média geral. Se você seleciona apenas o <span className="font-bold text-emerald-300">Top 5%</span> (alta intensidade), o ganho será muito maior do que se selecionar o Top 30%.</li>
            <li><strong>Herdabilidade (h²)</strong>: Proporção da variabilidade fenotípica que é herdável (genética aditiva). Traços como AOL e EGS possuem herdabilidade moderada/alta (~0.25 a 0.40), respondendo rápido à seleção.</li>
            <li><strong>Desvio Padrão Fenotípico (σp)</strong>: A quantidade de dispersão física real que existe para aquele traço na fazenda.</li>
            <li><strong>Intervalo de Gerações (L)</strong>: A idade média dos pais quando sua progênie nasce. Dividir o progresso genético por L nos dá o <strong className="text-emerald-400">Avanço Genético Anual (ΔG/ano)</strong>. Reduzir L acelera o ganho por ano!</li>
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Settings Panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-5 shadow-lg">
            <div className="border-b border-slate-800 pb-2.5 mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                Parâmetros Populacionais
              </h3>
              <span className="text-[9px] font-mono text-indigo-300 bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-800 font-bold">
                {currentTraitMeta.unit}
              </span>
            </div>

            {/* Trait Presets */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-300 block">
                Escolha a Característica Zootécnica:
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SIMULATOR_TRAITS.slice(0, 10).map(t => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => handleSelectTrait(t.key)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[9.5px] font-bold text-left transition border cursor-pointer ${
                      traitKey === t.key
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <span>{t.icon}</span>
                    <span className="truncate">{t.label.split(' (')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
            
            <div>
               <label 
                 className="text-xs font-bold text-slate-200 flex justify-between cursor-help border-b border-dashed border-slate-700 pb-0.5"
                 title="Mede a proporção da variação fenotípica que é herdada (genética aditiva). Quanto maior, mais rápida é a resposta à seleção."
               >
                 <span className="flex items-center gap-1">
                   Herdabilidade (h²)
                   <HelpCircle className="w-3 h-3 text-slate-400 inline" />
                 </span>
                 <span className="text-indigo-400 font-mono font-bold">{heritability.toFixed(2)}</span>
               </label>
               <input
                 type="range" min="0.05" max="0.60" step="0.05"
                 value={heritability} onChange={e => {
                   setHeritability(Number(e.target.value));
                   setTraitKey('custom');
                 }}
                 className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
               />
               <p className="text-[10px] text-slate-400 mt-1">A proporção de variação fenotípica que é estritamente genética aditiva.</p>
            </div>

            <div>
               <label 
                 className="text-xs font-bold text-slate-200 flex justify-between cursor-help border-b border-dashed border-slate-700 pb-0.5"
                 title="Desvio padrão da característica física real na população. Define o nível de variação absoluta disponível para seleção."
               >
                 <span className="flex items-center gap-1">
                   Desvio Padrão Fenotípico (σp)
                   <HelpCircle className="w-3 h-3 text-slate-400 inline" />
                 </span>
                 <span className="text-indigo-400 font-mono font-bold">{phenoStdDev.toFixed(1)} {currentTraitMeta.unit}</span>
               </label>
               <input
                 type="range" min="0.5" max="150" step="0.5"
                 value={phenoStdDev} onChange={e => {
                   setPhenoStdDev(Number(e.target.value));
                   setTraitKey('custom');
                 }}
                 className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
               />
               <p className="text-[10px] text-slate-400 mt-1">A variação absoluta na característica dentro da população ({currentTraitMeta.unit}).</p>
            </div>
          </div>

          <div className="bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-5 shadow-lg">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300 border-b border-slate-800 pb-2 mb-3">
              Decisões de Manejo (Fazenda)
            </h3>

            <div>
               <label 
                 className="text-xs font-bold text-slate-200 flex justify-between cursor-help border-b border-dashed border-slate-700 pb-0.5"
                 title="Porcentagem dos melhores animais do rebanho mantidos para reprodução. Reter uma fatia menor (ex: 5%) aumenta a superioridade genética da progênie."
               >
                 <span className="flex items-center gap-1">
                   Intensidade de Seleção (Retenção)
                   <HelpCircle className="w-3 h-3 text-slate-400 inline" />
                 </span>
                 <span className="text-rose-400 font-mono font-bold">Top {selectionProportion}%</span>
               </label>
               <input
                 type="range" min="1" max="50" step="1"
                 value={selectionProportion} onChange={e => setSelectionProportion(Number(e.target.value))}
                 className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500 mt-2"
               />
               <div className="text-[10px] bg-slate-900 border border-slate-800 rounded-xl p-2.5 mt-2 flex gap-2 items-center">
                 <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                 <span className="text-slate-300">Intensidade (i) calculada: <strong className="text-white font-mono">{currentI.toFixed(2)}</strong></span>
               </div>
            </div>

            <div>
               <label 
                 className="text-xs font-bold text-slate-200 flex justify-between cursor-help border-b border-dashed border-slate-700 pb-0.5"
                 title="Taxa com que a consanguinidade aumenta por geração. Recomenda-se manter abaixo de 1.0% para evitar prejuízos graves por depressão endogâmica."
               >
                 <span className="flex items-center gap-1">
                   Taxa de Endogamia p/ Geração (ΔF)
                   <HelpCircle className="w-3 h-3 text-slate-400 inline" />
                 </span>
                 <span className={`${inbreedingRate >= 1.5 ? 'text-rose-400 font-bold' : 'text-indigo-400'} font-mono font-bold`}>{inbreedingRate.toFixed(1)}%</span>
               </label>
               <input
                 type="range" min="0" max="8" step="0.2"
                 value={inbreedingRate} onChange={e => setInbreedingRate(Number(e.target.value))}
                 className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
               />
               <p className="text-[10px] text-slate-400 mt-1">
                 O acúmulo de consanguinidade por geração. A FAO recomenda manter ΔF abaixo de 1.0% para mitigar depressão endogâmica.
               </p>
            </div>

             <div className="space-y-3">
                <label 
                  className="text-xs font-bold text-slate-200 flex justify-between cursor-help border-b border-dashed border-slate-700 pb-1"
                  title="Idade média dos pais no nascimento da progênie que os substituirá. Intervalos de gerações menores aceleram o ganho genético anual."
                >
                  <span className="flex items-center gap-1">
                    Intervalo de Gerações (Anos)
                    <HelpCircle className="w-3 h-3 text-slate-400 inline" />
                  </span>
                  <span className="text-rose-400 font-extrabold font-mono">{activeGenerationInterval.toFixed(2)} anos</span>
                </label>
                
                {/* Switcher Option button group */}
                <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIntervalSource('calculated')}
                    className={`text-[10px] font-extrabold py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                      intervalSource === 'calculated'
                        ? 'bg-indigo-600 text-white shadow-md border border-indigo-500'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    📊 Obter dos Dados
                  </button>
                  <button
                    type="button"
                    onClick={() => setIntervalSource('slider')}
                    className={`text-[10px] font-extrabold py-1.5 px-2 rounded-lg transition-all cursor-pointer ${
                      intervalSource === 'slider'
                        ? 'bg-indigo-600 text-white shadow-md border border-indigo-500'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🎚️ Ajustar Manual (Régua)
                  </button>
                </div>

                {intervalSource === 'calculated' ? (
                  <div className="bg-slate-900 border border-emerald-900/60 rounded-xl p-3 space-y-1.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Cálculo Automático</span>
                      <span className="text-xs font-black text-emerald-300 font-mono bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                        {generationIntervalStats.average} anos
                      </span>
                    </div>
                    {generationIntervalStats.count > 0 ? (
                      <p className="text-[10px] text-slate-300 leading-relaxed">
                        Obtido a partir de <strong className="text-emerald-400">{generationIntervalStats.count}</strong> pares de ascendência (pais/mães e filhos com nascimento registrado no banco).
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        ⚠️ Sem dados suficientes de nascimento de pais e filhos. Utilizando valor de referência padrão de <strong className="text-slate-200">4.0 anos</strong>.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <input
                      type="range" min="2" max="8" step="0.5"
                      value={generationInterval} onChange={e => setGenerationInterval(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500 mt-1"
                    />
                    <p className="text-[10px] text-slate-400 leading-tight">Tempo médio ajustado manualmente para a renovação geracional.</p>
                  </div>
                )}
             </div>
            
            <div>
               <label 
                 className="text-xs font-bold text-slate-200 flex justify-between cursor-help border-b border-dashed border-slate-700 pb-0.5"
                 title="Número de gerações estimadas para a simulação de longo prazo."
               >
                 <span className="flex items-center gap-1">
                   <Clock className="w-3.5 h-3.5 text-indigo-400" /> Horizonte de Gerações:
                 </span>
                 <span className="font-mono font-black text-indigo-300 text-sm">{generations}</span>
               </label>
               <input
                 type="range" min="2" max="15" step="1"
                 value={generations} onChange={e => setGenerations(Number(e.target.value))}
                 className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
               />
            </div>
          </div>
        </div>

        {/* Chart and Progress Panel */}
        <div className="lg:col-span-2 flex flex-col space-y-6">
          
          {/* Chart Card */}
          <div className="bg-[#0F172A] rounded-2xl border border-slate-800 p-6 flex-1 flex flex-col relative shadow-xl">
            <div className="absolute top-4 right-4 text-right flex flex-col sm:flex-row gap-2 justify-end">
              <div 
                className="bg-indigo-950/80 text-indigo-300 px-3 py-1.5 rounded-xl border border-indigo-800 text-[11px] font-semibold text-center leading-snug cursor-help"
                title="Ganho genético puro por geração calculado através da equação do criador: i * h² * σp."
              >
                <span className="text-[9px] font-bold block opacity-75 uppercase">Ganho Aditivo (ΔG) / Geração</span>
                <span className="text-sm font-black text-indigo-300 font-mono">+{responsePerGen.toFixed(2)} {currentTraitMeta.unit}</span>
              </div>
              <div 
                className="bg-rose-950/80 text-rose-300 px-3 py-1.5 rounded-xl border border-rose-800 text-[11px] font-semibold text-center leading-snug cursor-help"
                title="Redução física estimada no desempenho decorrente de homozigose por consanguinidade (ΔF × 0.03 × σp)."
              >
                <span className="text-[9px] font-bold block opacity-75 uppercase">Perda Depos. (p/Geração de ΔF)</span>
                <span className="text-sm font-black text-rose-300 font-mono">-{(inbreedingRate * depressionFactor).toFixed(2)} {currentTraitMeta.unit}</span>
              </div>
            </div>

            <div className="border-b border-slate-800 pb-3 mb-6 mt-14 sm:mt-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Retorno Fenotípico Líquido ({currentTraitMeta.label})
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">Comparativo entre o progresso aditivo teórico e a resposta real mitigada pela depressão endogâmica.</p>
            </div>

            <div className="w-full flex-1 min-h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={simulationData} margin={{ top: 10, right: 10, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} vertical={false} />
                  <XAxis 
                    dataKey="generation" 
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                  />
                  <YAxis 
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    label={{ value: `Avanço Acumulado (${currentTraitMeta.unit})`, angle: -90, position: 'insideLeft', fontSize: 11, fill: '#94a3b8' }}
                  />
                  <Tooltip 
                    content={({ payload, active }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl shadow-xl text-white text-[11px] space-y-1.5 max-w-[260px]">
                            <p className="text-xs font-bold border-b border-slate-800 pb-1 text-slate-200">{data.generation}</p>
                            <p className="text-slate-400">Tempo Decorrido: ~{data.year.toFixed(1)} anos</p>
                            <div className="space-y-1 pt-1">
                              <p className="flex justify-between gap-4">
                                <span className="text-slate-400">Progresso Teórico:</span>
                                <span className="font-bold font-mono text-slate-100">+{data.idealGain} {currentTraitMeta.unit}</span>
                              </p>
                              <p className="flex justify-between gap-4">
                                <span className="text-rose-400">Consanguinidade:</span>
                                <span className="font-bold font-mono text-rose-300">F = {data.inbreeding.toFixed(1)}%</span>
                              </p>
                              <p className="flex justify-between gap-4">
                                <span className="text-rose-400">Depressão Endogâmica:</span>
                                <span className="font-bold font-mono text-rose-300">-{data.depression} {currentTraitMeta.unit}</span>
                              </p>
                              <div className="border-t border-slate-800 pt-1 mt-1 font-extrabold text-emerald-400 flex justify-between gap-4">
                                <span>Retorno Líquido Real:</span>
                                <span className="font-mono">+{data.realGain} {currentTraitMeta.unit}</span>
                              </div>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="idealGain" 
                    name="Teórico (Sem Endogamia)"
                    stroke="#64748b" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3, fill: '#0f172a', stroke: '#64748b', strokeWidth: 1 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="realGain" 
                    name="Real (Com Endogamia)"
                    stroke="#6366f1" 
                    strokeWidth={4}
                    dot={{ r: 5, fill: '#6366f1', stroke: '#312e81', strokeWidth: 2 }}
                    activeDot={{ r: 7, fill: '#818cf8', stroke: '#ffffff', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Custom chart legend to match styles exactly */}
            <div className="flex justify-center gap-6 text-[10px] mt-2 border-t border-slate-800 pt-3 text-slate-400">
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 border-t border-dashed border-slate-400"></span>
                <span>Avanço Genético Teórico (Sem Endogamia)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-1 bg-indigo-500 rounded"></span>
                <span>Retorno Real na Fazenda (Deduzida a Depressão Endogâmica)</span>
              </div>
            </div>
            
            <div className="mt-4 bg-amber-950/40 p-4 rounded-xl border border-amber-800/80 flex gap-2">
              <HelpCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-[11px] text-amber-200 leading-relaxed font-normal">
                <strong className="text-amber-300">O impacto real da Endogamia:</strong> 
                <p className="mt-1 text-slate-300">
                  Enquanto a seleção direcionada eleva o valor genético aditivo (<span className="font-bold text-slate-100">Teórico</span>), o acasalamento consanguíneo descontrolado reduz o desempenho físico real (<span className="font-bold text-slate-100">Real</span>). Isso ocorre porque a endogamia eleva a homozigose de alelos deletérios recessivos, reduzindo a eficiência metabólica, imunidade e reprodução do rebanho, processo conhecido na zootecnia como <strong className="text-amber-300">Depressão por Endogamia</strong> (Burrow, 1993).
                </p>
              </div>
            </div>

          </div>

          {/* Card: Barra de Progresso do Ganho Genético Acumulado (ΔG) */}
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 rounded-xl p-5 text-white shadow-md border border-slate-800 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-indigo-900/40 pb-3">
              <div>
                <span className="text-[10px] font-bold tracking-widest text-emerald-400 bg-emerald-950/60 border border-emerald-900/60 px-2.5 py-0.5 rounded-full uppercase">
                  Ganho Realizado Acumulado (ΔG Total)
                </span>
                <h3 className="text-sm font-extrabold tracking-tight mt-1">
                  Evolução do Rebanho em {generations} Gerações (~{totalYears.toFixed(0)} Anos)
                </h3>
              </div>
              <div className="text-right flex flex-col sm:items-end">
                <span className="text-[9px] font-medium text-slate-400 uppercase">Eficiência Genômica Aditiva</span>
                <span className={`text-sm font-black ${efficiency > 85 ? 'text-emerald-400' : efficiency > 70 ? 'text-amber-400' : 'text-rose-400'}`}>
                  {efficiency.toFixed(0)}% Utilizado
                </span>
              </div>
            </div>

            {/* Main Multi-segment Progress Bar */}
            <div className="relative mt-2 mb-10 mx-1">
              {/* Labels for baseline and milestone targets */}
              <div className="flex justify-between text-[9px] font-bold text-slate-400 mb-2 font-mono">
                <span>REBANHO BASE (0.00 {currentTraitMeta.unit})</span>
                <span>META ZOOTÉCNICA PROGRESSIVA (+{benchmarkGoal.toFixed(1)} {currentTraitMeta.unit})</span>
              </div>

              {/* Progress Container Track */}
              <div className="h-6 bg-slate-800 rounded-full overflow-hidden flex relative border border-slate-700/60 shadow-inner">
                {/* Realized Genetic Gain (Active Green gradient) */}
                <div 
                  className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all duration-300 relative flex items-center pl-3"
                  style={{ width: `${realPct}%` }}
                >
                  {realPct > 12 && (
                    <span className="text-[10px] font-black text-white whitespace-nowrap tracking-wider">
                      +{totalRealGain.toFixed(2)} {currentTraitMeta.unit}
                    </span>
                  )}
                </div>

                {/* Lost Potential due to Inbreeding (Amber/Red Hatched bar) */}
                <div 
                  className="h-full transition-all duration-300 bg-rose-700/95 flex items-center pr-3 justify-end border-l border-rose-500/30 cursor-help"
                  style={{ 
                    width: `${lossPct}%`,
                    backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255, 255, 255, 0.15) 4px, rgba(255, 255, 255, 0.15) 8px)' 
                  }}
                  title={`Perda acumulada por endogamia: -${totalLoss.toFixed(2)} ${currentTraitMeta.unit} devido a ${totalInbreeding.toFixed(2)}% de consanguinidade média acumulada.`}
                >
                  {lossPct > 12 && (
                    <span className="text-[9px] font-black text-rose-100 whitespace-nowrap">
                      -{totalLoss.toFixed(2)} {currentTraitMeta.unit} (Endogamia)
                    </span>
                  )}
                </div>
              </div>

              {/* Generation Milestones Markers on the Track */}
              <div className="absolute top-10 w-full">
                {milestones.map((m, idx) => {
                  const isLast = idx === milestones.length - 1;
                  return (
                    <div 
                      key={idx}
                      className="absolute transition-all duration-300 flex flex-col items-center"
                      style={{ 
                        left: `${m.pct}%`, 
                        transform: 'translateX(-50%)',
                        zIndex: 10 + idx 
                      }}
                    >
                      {/* Interactive indicator dot */}
                      <span className={`w-2.5 h-2.5 rounded-full border ${idx === 0 ? 'bg-slate-400 border-slate-600' : isLast ? 'bg-indigo-400 border-white animate-bounce' : 'bg-emerald-400 border-emerald-950'} shadow-md`}></span>
                      <span className="text-[9px] font-bold text-slate-300 mt-1 font-mono">{m.label}</span>
                      <span className="text-[8px] font-semibold text-slate-500 font-mono">
                        +{m.gain.toFixed(1)} {currentTraitMeta.unit}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Details and metrics matrix */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2 pt-3 border-t border-indigo-900/20">
              <div 
                className="bg-slate-900/40 p-2.5 rounded-lg border border-indigo-900/10 cursor-help"
                title="Ganho genético líquido realmente manifestado, descontada a depressão por endogamia."
              >
                <span className="text-[9px] font-bold text-slate-400 uppercase block">Ganho Líquido Real</span>
                <span className="text-xs font-black text-emerald-400 font-mono">+{totalRealGain.toFixed(2)} {currentTraitMeta.unit}</span>
                <span className="text-[8px] text-slate-500 block mt-0.5">Resposta física corrigida</span>
              </div>
              <div 
                className="bg-slate-900/40 p-2.5 rounded-lg border border-indigo-900/10 cursor-help"
                title="A resposta à seleção teórica acumulada se não houvesse consanguinidade."
              >
                <span className="text-[9px] font-bold text-slate-400 uppercase block">Potencial Teórico</span>
                <span className="text-xs font-black text-slate-300 font-mono">+{totalIdealGain.toFixed(2)} {currentTraitMeta.unit}</span>
                <span className="text-[8px] text-slate-500 block mt-0.5">Sem depressão endogâmica</span>
              </div>
              <div 
                className="bg-slate-900/40 p-2.5 rounded-lg border border-indigo-900/10 cursor-help"
                title="A soma da perda no desempenho devido à depressão endogâmica nas gerações."
              >
                <span className="text-[9px] font-bold text-slate-400 uppercase block">Perda por Endogamia</span>
                <span className="text-xs font-black text-rose-400 font-mono">-{totalLoss.toFixed(2)} {currentTraitMeta.unit}</span>
                <span className="text-[8px] text-slate-500 block mt-0.5">Capacidade perdida</span>
              </div>
              <div 
                className="bg-slate-900/40 p-2.5 rounded-lg border border-indigo-900/10 cursor-help"
                title="Taxa de inbreeding (F) média projetada e acumulada ao final do período."
              >
                <span className="text-[9px] font-bold text-slate-400 uppercase block">Consanguinidade</span>
                <span className="text-xs font-black text-amber-400 font-mono">{totalInbreeding.toFixed(1)}% F</span>
                <span className="text-[8px] text-slate-500 block mt-0.5">Acúmulo consanguíneo total</span>
              </div>
            </div>
          </div>

          {/* DESAFIO ACADÊMICO: QUIZ DO SIMULADOR DE GANHO GENÉTICO */}
          <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <div className="bg-emerald-500/20 p-2 rounded-xl border border-emerald-500/30">
                  <GraduationCap className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">Quiz Zootécnico: Progresso Genético (ΔG) e Equação do Criador</h3>
                  <p className="text-[10px] text-slate-400">Teste o entendimento sobre Intensidade de Seleção (i), Intervalo de Gerações (L) e Depressão Endogâmica.</p>
                </div>
              </div>

              {simQuizSubmitted && (
                <button
                  type="button"
                  onClick={() => {
                    setSimQuizAnswers({});
                    setSimQuizSubmitted(false);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold border border-slate-700 cursor-pointer transition shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-indigo-400" /> Refazer Quiz
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {simulatorQuizQuestions.map((q, idx) => {
                const selectedOpt = simQuizAnswers[q.id];
                const isCorrect = selectedOpt === q.correct;

                return (
                  <div key={q.id} className="p-4 bg-slate-950/80 border border-slate-800/90 rounded-xl space-y-3 shadow-md">
                    <div className="flex items-start gap-2.5">
                      <span className="flex items-center justify-center w-5 h-5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-extrabold text-[10px] shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <h4 className="text-xs font-bold text-slate-200 leading-snug">
                        {q.question}
                      </h4>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      {q.options.map((opt, oIdx) => {
                        let btnStyle = 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800';
                        if (selectedOpt === oIdx) {
                          btnStyle = 'bg-indigo-950/90 text-indigo-200 border-indigo-600 ring-1 ring-indigo-500/50 font-bold';
                        }

                        if (simQuizSubmitted) {
                          if (oIdx === q.correct) {
                            btnStyle = 'bg-emerald-950/90 text-emerald-200 border-emerald-500 ring-1 ring-emerald-500/50 font-bold';
                          } else if (selectedOpt === oIdx && oIdx !== q.correct) {
                            btnStyle = 'bg-rose-950/90 text-rose-200 border-rose-600 opacity-90';
                          } else {
                            btnStyle = 'bg-slate-900/40 text-slate-500 border-slate-800/50 opacity-50';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={simQuizSubmitted}
                            onClick={() => setSimQuizAnswers(prev => ({ ...prev, [q.id]: oIdx }))}
                            className={`w-full text-left p-2.5 rounded-lg border text-[10.5px] leading-relaxed transition duration-150 flex items-start gap-2 ${btnStyle} ${!simQuizSubmitted ? 'cursor-pointer' : ''}`}
                          >
                            <span className="font-bold shrink-0 text-[9px] uppercase opacity-70">
                              {String.fromCharCode(65 + oIdx)})
                            </span>
                            <span className="flex-1">{opt}</span>
                            {simQuizSubmitted && oIdx === q.correct && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                            {simQuizSubmitted && selectedOpt === oIdx && oIdx !== q.correct && (
                              <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {simQuizSubmitted && selectedOpt !== undefined && (
                      <div className={`p-2.5 rounded-lg border text-[10px] leading-relaxed ${
                        isCorrect ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200' : 'bg-rose-950/40 border-rose-800/60 text-rose-200'
                      }`}>
                        <strong>{isCorrect ? '✅ Resposta Correta!' : '❌ Incorreto!'}</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              {!simQuizSubmitted ? (
                <button
                  type="button"
                  onClick={() => setSimQuizSubmitted(true)}
                  disabled={Object.keys(simQuizAnswers).length < simulatorQuizQuestions.length}
                  className="w-full sm:w-auto px-6 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black rounded-xl cursor-pointer transition uppercase tracking-wider shadow-md"
                >
                  Corrigir Quiz do Simulador 📝
                </button>
              ) : (
                <div className="flex items-center gap-2.5 text-xs font-bold text-slate-200">
                  <Award className="w-5 h-5 text-amber-400" />
                  <span>
                    Pontuação Final: <strong className="text-emerald-400 text-sm font-mono">{Object.keys(simQuizAnswers).filter(id => simQuizAnswers[Number(id)] === simulatorQuizQuestions.find(q => q.id === Number(id))?.correct).length}</strong> de <strong className="text-indigo-400 text-sm font-mono">{simulatorQuizQuestions.length}</strong> acertos!
                  </span>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
