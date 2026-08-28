import React, { useMemo } from 'react';
import { Animal, SelectionIndexConfig } from '../types';
import { X, User, Heart, ShieldAlert, Sparkles, TrendingUp, AlertTriangle, Scale, Award, Zap } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, Legend, Tooltip as RechartsTooltip } from 'recharts';

interface ProgenyModalProps {
  sire: Animal;
  dam: Animal;
  animals: Animal[];
  indexConfig: SelectionIndexConfig;
  evaluationEstimates: { [trait: string]: { [id: string]: { dep: number; acc: number } } };
  fOffspringProj: number;
  riskStatus: 'safe' | 'warning' | 'high_risk';
  msiScore: number;
  indexProj: number;
  onClose: () => void;
}

const TRAITS_METADATA: Record<string, { label: string; unit: string; desc: string }> = {
  pesoNascimento: { label: 'Peso ao Nascimento', unit: 'kg', desc: 'Indica o potencial genético para o peso do bezerro ao nascer. Valores moderados evitam distocias (partos difíceis).' },
  pesoDesmame: { label: 'Peso ao Desmame', unit: 'kg', desc: 'Reflete o crescimento pré-desmame do bezerro. Altamente influenciado pelo potencial de crescimento aditivo.' },
  pesoSobreano: { label: 'Peso ao Sobreano', unit: 'kg', desc: 'Mede o potencial de ganho de peso pós-desmame aos 18 meses, refletindo a velocidade de acabamento.' },
  gmd: { label: 'Ganho Médio Diário', unit: 'g/dia', desc: 'Capacidade de conversão alimentar e ganho de peso diário em regime de confinamento ou pasto.' },
  pe: { label: 'Perímetro Escrotal', unit: 'cm', desc: 'Indicador direto de precocidade sexual e fertilidade, tanto no reprodutor quanto em suas filhas.' },
  aol: { label: 'Área de Olho de Lombo', unit: 'cm²', desc: 'Indicador de rendimento de carcaça e quantidade de carne nobre na carcaça do animal.' },
  egs: { label: 'Espessura de Gordura Subcutânea', unit: 'mm', desc: 'Indica a facilidade de acabamento e deposição de gordura, essencial para a qualidade da carcaça.' },
  marmoreio: { label: 'Marmoreio', unit: '%', desc: 'Gordura intramuscular que confere suculência, maciez e sabor gourmet à carne.' },
  cpm_C: { label: 'Conformação de Carcaça', unit: 'pts', desc: 'Avaliação visual da estrutura muscular, arqueamento de costelas e harmonia esquelética.' }
};

export default function ProgenyModal({
  sire,
  dam,
  animals,
  indexConfig,
  evaluationEstimates,
  fOffspringProj,
  riskStatus,
  msiScore,
  indexProj,
  onClose
}: ProgenyModalProps) {

  // Fetch ancestry for the mini-pedigree of the calf
  const findParentInfo = (id: string) => {
    if (!id || id === '0') return 'Desconhecido';
    const match = animals.find(a => a.id === id);
    return match ? `${match.name || match.id} (${Object.keys(match.breedComp).join('/')})` : `Reg: ${id}`;
  };

  const damSire = dam.sireId ? findParentInfo(dam.sireId) : 'Desconhecido';
  const damDam = dam.damId ? findParentInfo(dam.damId) : 'Desconhecido';
  const sireSire = sire.sireId ? findParentInfo(sire.sireId) : 'Desconhecido';
  const sireDam = sire.damId ? findParentInfo(sire.damId) : 'Desconhecido';

  // Compute expected breed composition for offspring
  const offspringBreedComp = useMemo(() => {
    const comp: Record<string, number> = {};
    Object.entries(dam.breedComp || {}).forEach(([b, f]) => comp[b] = (comp[b] || 0) + f * 0.5);
    Object.entries(sire.breedComp || {}).forEach(([b, f]) => comp[b] = (comp[b] || 0) + f * 0.5);
    return comp;
  }, [dam, sire]);

  // Exact Expected Direct Heterozygosity (Dickerson, 1969; VanRaden, 1992): H = 1 - sum(p_i_Sire * p_i_Dam)
  const expectedHeterozygosity = useMemo(() => {
    let sumIntersect = 0;
    const allBreeds = new Set([
      ...Object.keys(sire.breedComp || {}),
      ...Object.keys(dam.breedComp || {})
    ]);
    allBreeds.forEach(breed => {
      const pS = sire.breedComp?.[breed] || 0;
      const pD = dam.breedComp?.[breed] || 0;
      sumIntersect += pS * pD;
    });
    return Math.max(0, Math.min(1.0, 1.0 - sumIntersect));
  }, [sire, dam]);

  const breedCompStr = Object.entries(offspringBreedComp)
    .sort((a, b) => (b[1] as number) - (a[1] as number))
    .map(([b, f]) => `${b} ${((f as number) * 100).toFixed(0)}%`)
    .join(' / ');

  // Traits analysis
  const weights: Record<string, number> = {
    pesoDesmame: indexConfig.weight_pesoDesmame,
    pesoSobreano: indexConfig.weight_pesoSobreano,
    pe: indexConfig.weight_pe,
    aol: indexConfig.weight_aol,
    egs: indexConfig.weight_egs
  };

  const traitsToDisplay = Object.keys(weights).filter(w => weights[w] !== 0);

  const progenyTraits = useMemo(() => {
    return traitsToDisplay.map(key => {
      const sireEst = evaluationEstimates[key]?.[sire.id] || { dep: 0, acc: 0 };
      const damEst = evaluationEstimates[key]?.[dam.id] || { dep: 0, acc: 0 };
      const expectedDep = (sireEst.dep + damEst.dep) / 2;
      const avgAcc = (sireEst.acc + damEst.acc) / 2;
      
      const meta = TRAITS_METADATA[key] || { label: key, unit: '', desc: '' };
      
      return {
        key,
        label: meta.label,
        unit: meta.unit,
        desc: meta.desc,
        sireDep: sireEst.dep,
        damDep: damEst.dep,
        expectedDep,
        avgAcc
      };
    });
  }, [traitsToDisplay, sire, dam, evaluationEstimates]);

  // Radar Data
  const radarData = useMemo(() => {
    const traitScales: Record<string, number> = {
      pesoDesmame: 10, pesoSobreano: 15, pe: 2, aol: 4, egs: 1.5, gmd: 150, marmoreio: 1.5, pesoNascimento: 2.5, cpm_C: 2
    };

    const normalizeDep = (dep: number, name: string) => {
      const scale = traitScales[name] || 10;
      const normalized = ((dep + scale) / (2 * scale)) * 100;
      return Math.max(0, Math.min(100, normalized));
    };

    return progenyTraits.map(t => ({
      subject: t.label,
      Matriz: normalizeDep(t.damDep, t.key),
      Reprodutor: normalizeDep(t.sireDep, t.key),
      Cria: normalizeDep(t.expectedDep, t.key),
      sireVal: t.sireDep,
      damVal: t.damDep,
      progenyVal: t.expectedDep,
      unit: t.unit
    }));
  }, [progenyTraits]);

  // Risk visual parameters
  let riskBg = "bg-emerald-950/80 border-emerald-800 text-emerald-200";
  let riskText = "Excelente (Acasalamento Recomendado)";
  let riskPill = "bg-emerald-600";
  let riskDesc = "Genealogias limpas com coeficiente de consanguinidade basal. Máxima expressividade do vigor híbrido e viabilidade biológica.";

  if (riskStatus === 'high_risk') {
    riskBg = "bg-rose-950/80 border-rose-800 text-rose-200";
    riskText = "Crítico (Risco de Endogamia)";
    riskPill = "bg-rose-600";
    riskDesc = "Coeficiente F acima do limiar de segurança de 6.25%. Alto risco de aparecimento de genes recessivos deletérios e perda de fôlego reprodutivo (depressão por endogamia).";
  } else if (riskStatus === 'warning') {
    riskBg = "bg-amber-950/80 border-amber-800 text-amber-200";
    riskText = "Moderado (Monitoramento Ativo)";
    riskPill = "bg-amber-600";
    riskDesc = "Coeficiente F entre 3.1% e 6.25%. Cruzamento aceitável se as DEPs de compensação forem excepcionais, mas requer acompanhamento técnico rigoroso.";
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-800 text-slate-100">
        
        {/* Header */}
        <div className="bg-slate-950 text-white px-6 py-4 flex justify-between items-center shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-bold tracking-tight">Ficha de Progênie Projetada: Simulação de Cruzamento</h2>
              <p className="text-[10px] text-slate-400">Projeção matemática das qualidades hereditárias da futura cria baseada no acasalamento selecionado.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-1.5 rounded-lg transition-all"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-950">
          
          {/* Top Panel: Parents overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Matriz (Mãe) */}
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-orange-950/60 rounded-bl-full flex items-center justify-center translate-x-3 -translate-y-3">
                <span className="text-[10px] font-black text-orange-400 rotate-45 translate-x-1.5 -translate-y-1">MATRIZ</span>
              </div>
              <span className="text-[9px] uppercase font-black text-orange-400 tracking-wider">Linhagem Materna</span>
              <h3 className="font-bold text-slate-100 text-sm font-mono mt-1">{dam.id}</h3>
              <p className="text-xs text-slate-400 font-semibold">{dam.name}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-slate-950 p-1.5 rounded border border-slate-800">
                  <span className="text-slate-400 block font-medium">Composição:</span>
                  <span className="font-bold text-slate-200 truncate block">{Object.keys(dam.breedComp).join('/')}</span>
                </div>
                <div className="bg-slate-950 p-1.5 rounded border border-slate-800">
                  <span className="text-slate-400 block font-medium">Lote:</span>
                  <span className="font-bold text-slate-200 block">{dam.manejo || 'Sem Lote'}</span>
                </div>
              </div>
            </div>

            {/* Reprodutor (Pai) */}
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-purple-950/60 rounded-bl-full flex items-center justify-center translate-x-3 -translate-y-3">
                <span className="text-[10px] font-black text-purple-400 rotate-45 translate-x-1.5 -translate-y-1">TOURO</span>
              </div>
              <span className="text-[9px] uppercase font-black text-purple-400 tracking-wider">Linhagem Paterna</span>
              <h3 className="font-bold text-slate-100 text-sm font-mono mt-1">{sire.id}</h3>
              <p className="text-xs text-slate-400 font-semibold">{sire.name}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
                <div className="bg-slate-950 p-1.5 rounded border border-slate-800">
                  <span className="text-slate-400 block font-medium">Composição:</span>
                  <span className="font-bold text-slate-200 truncate block">{Object.keys(sire.breedComp).join('/')}</span>
                </div>
                <div className="bg-slate-950 p-1.5 rounded border border-slate-800">
                  <span className="text-slate-400 block font-medium">Origem:</span>
                  <span className="font-bold text-slate-200 block truncate">{sire.rebanho || 'Importado'}</span>
                </div>
              </div>
            </div>

            {/* Progenie Score Summary */}
            <div className="bg-indigo-950 text-white p-4 rounded-xl border border-indigo-900 shadow-md relative overflow-hidden flex flex-col justify-between">
              <div className="absolute bottom-0 right-0 opacity-10 translate-x-4 translate-y-4">
                <Award className="w-28 h-28" />
              </div>
              <div>
                <span className="text-[9px] uppercase font-black text-indigo-300 tracking-wider">Resultado da Simulação</span>
                <h3 className="text-xs font-black text-indigo-100 mt-1">PRODUTO ESTIMADO</h3>
                <div className="mt-2.5 flex items-baseline gap-2">
                  <span className="text-2xl font-black font-mono leading-none">{indexProj.toFixed(1)}</span>
                  <span className="text-[10px] text-indigo-300 font-bold">Índice Bioeconômico</span>
                </div>
              </div>
              <div className="text-[10px] text-indigo-300 mt-3 border-t border-indigo-900 pt-2 flex justify-between items-center">
                <span>Score de Acasalamento:</span>
                <span className="font-mono font-black bg-indigo-900/80 text-white px-2 py-0.5 rounded border border-indigo-800">{msiScore} pts</span>
              </div>
            </div>

          </div>

          {/* Genetic & Consanguinity Risk Panel */}
          <div className={`p-4 rounded-xl border ${riskBg} shadow-md flex flex-col md:flex-row items-start md:items-center gap-4`}>
            <div className={`p-2.5 rounded-lg text-white ${riskPill} shrink-0`}>
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-xs text-slate-200">Coeficiente de Consanguinidade da Cria (F_Cria):</span>
                <span className={`font-mono font-black text-xs px-2 py-0.5 rounded border ${riskStatus === 'high_risk' ? 'bg-rose-950 text-rose-300 border-rose-800' : riskStatus === 'warning' ? 'bg-amber-950 text-amber-300 border-amber-800' : 'bg-emerald-950 text-emerald-300 border-emerald-800'}`}>
                  {fOffspringProj}%
                </span>
                <span className="text-[10px] font-bold text-slate-300 uppercase">({riskText})</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">{riskDesc}</p>
            </div>
          </div>

          {/* Core Body: Pedigree and Radar plots */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Pedigree Tree of the Future Calf */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-md flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                  <User className="w-4 h-4 text-slate-400" /> Pedigree Projetado (3 Gerações)
                </h4>
                <p className="text-[10px] text-slate-400 mb-4">Verifique a genealogia combinada para atestar a diversidade genética do acasalamento.</p>
              </div>

              {/* Pedigree visual layout */}
              <div className="space-y-3 my-auto">
                <div className="flex items-center">
                  <div className="w-1/3 bg-indigo-950/80 border border-indigo-800 p-2 rounded-lg text-center font-bold text-[10px] text-indigo-200 font-mono shadow-sm">
                    FUTURO BEZERRO
                    <span className="block font-sans text-[8px] text-slate-400 font-normal mt-0.5">{breedCompStr}</span>
                  </div>
                  
                  <div className="w-8 h-0.5 bg-slate-800 relative"></div>
                  
                  <div className="w-2/3 space-y-4">
                    {/* Pai */}
                    <div className="flex items-center">
                      <div className="w-1/2 bg-purple-950/80 border border-purple-800 p-1.5 rounded-lg text-center font-bold text-[9px] text-purple-200 truncate" title={sire.name}>
                        PAI: {sire.name || sire.id}
                      </div>
                      <div className="w-4 h-0.5 bg-slate-800"></div>
                      <div className="w-1/2 space-y-1">
                        <div className="bg-slate-950 border border-slate-800 p-1 rounded text-[8px] text-slate-300 truncate" title={sireSire}>
                          Avô: {sireSire}
                        </div>
                        <div className="bg-slate-950 border border-slate-800 p-1 rounded text-[8px] text-slate-300 truncate" title={sireDam}>
                          Avó: {sireDam}
                        </div>
                      </div>
                    </div>

                    {/* Mãe */}
                    <div className="flex items-center">
                      <div className="w-1/2 bg-orange-950/80 border border-orange-800 p-1.5 rounded-lg text-center font-bold text-[9px] text-orange-200 truncate" title={dam.name}>
                        MÃE: {dam.name || dam.id}
                      </div>
                      <div className="w-4 h-0.5 bg-slate-800"></div>
                      <div className="w-1/2 space-y-1">
                        <div className="bg-slate-950 border border-slate-800 p-1 rounded text-[8px] text-slate-300 truncate" title={damSire}>
                          Avô: {damSire}
                        </div>
                        <div className="bg-slate-950 border border-slate-800 p-1 rounded text-[8px] text-slate-300 truncate" title={damDam}>
                          Avó: {damDam}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Informative advice & Heterozygosity Panel */}
              <div className="mt-4 bg-slate-950 p-3 rounded-xl text-[10px] text-slate-300 leading-tight border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-300 uppercase tracking-wider text-[9px] flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    Heterozigose Direta Esperada (H) & Retenção de Heterose:
                  </span>
                  <span className="font-mono font-black text-xs px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                    {(expectedHeterozygosity * 100).toFixed(0)}%
                  </span>
                </div>

                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400"
                    style={{ width: `${Math.max(4, Math.min(100, expectedHeterozygosity * 100))}%` }}
                  />
                </div>

                <p className="text-[9.5px] text-slate-400 leading-snug">
                  {expectedHeterozygosity >= 0.99 ? (
                    <span className="text-emerald-300">
                      <strong>100% Vigor Híbrido Máximo (F1 Direto):</strong> Choque racial pleno entre linhagens sem alelos coincidentes. Máxima manifestação de heterose para ganho de peso, fertilidade e adaptabilidade.
                    </span>
                  ) : expectedHeterozygosity >= 0.5 ? (
                    <span className="text-amber-300">
                      <strong>{(expectedHeterozygosity * 100).toFixed(0)}% Retenção de Heterose:</strong> Cruzamento com retenção substancial de vigor híbrido (ex: 3/4, Tricross ou F2), combinando ganhos genéticos aditivos e heterose.
                    </span>
                  ) : expectedHeterozygosity > 0 ? (
                    <span className="text-indigo-300">
                      <strong>{(expectedHeterozygosity * 100).toFixed(0)}% Retenção Parcial:</strong> Acasalamento com raças compartilhadas entre pai e mãe. Menor heterose, predominando o valor genético aditivo (DEPs).
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      <strong>0% Raça Pura / Linhagem Fechada:</strong> Acasalamento dentro da mesma raça pura. A resposta à seleção decorre 100% da genética aditiva das DEPs sem efeito de heterose de cruzamento.
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Radar Comparison Plot */}
            <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-md flex flex-col">
              <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-4 h-4 text-emerald-400" /> Perfil de Equilíbrio das DEPs
              </h4>
              <p className="text-[10px] text-slate-400 mb-3">Linha verde mostra as características normalizadas que serão herdadas pelo produto.</p>
              
              <div className="h-[240px] w-full my-auto">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                    <PolarGrid stroke="#334155" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 9, fontWeight: 'bold' }} />
                    <Radar name="Matriz (Laranja)" dataKey="Matriz" stroke="#ea580c" strokeWidth={2.5} fill="#ffedd5" fillOpacity={0.15} strokeDasharray="4 3"/>
                    <Radar name="Touro (Roxo)" dataKey="Reprodutor" stroke="#a855f7" fill="#f3e8ff" fillOpacity={0.1} strokeDasharray="3 3" />
                    <Radar name="Cria Projetada (Verde)" dataKey="Cria" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
                    <Legend wrapperStyle={{ fontSize: '9px', marginTop: '10px' }} />
                    <RechartsTooltip wrapperStyle={{ fontSize: '10px' }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* DEP Projection Table */}
          <div className="bg-slate-900 p-5 rounded-xl border border-slate-800 shadow-md">
            <h4 className="text-xs font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <Scale className="w-4 h-4 text-indigo-400" /> Tabela de Predição de Mérito Genético (DEPs)
            </h4>
            
            <div className="overflow-x-auto border border-slate-800 rounded-lg">
              <table className="min-w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-[9.5px] uppercase font-black text-slate-400 tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Característica</th>
                    <th className="py-2 px-3 text-center">DEP Matriz</th>
                    <th className="py-2 px-3 text-center">DEP Touro</th>
                    <th className="py-2 px-3 text-center bg-emerald-950/80 text-emerald-300 font-extrabold">DEP Cria Esperada</th>
                    <th className="py-2 px-3 text-center">Acurácia Esperada</th>
                    <th className="py-2 px-3">Explicação Zootécnica</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-medium">
                  {progenyTraits.map(t => (
                    <tr key={t.key} className="hover:bg-slate-950/50">
                      <td className="py-2 px-3 font-bold text-slate-100">{t.label} <span className="text-[10px] text-slate-400 font-mono">({t.unit})</span></td>
                      <td className="py-2 px-3 text-center font-mono text-slate-300">{t.damDep > 0 ? '+' : ''}{t.damDep.toFixed(2)}</td>
                      <td className="py-2 px-3 text-center font-mono text-slate-300">{t.sireDep > 0 ? '+' : ''}{t.sireDep.toFixed(2)}</td>
                      <td className="py-2 px-3 text-center bg-emerald-950/40 text-emerald-300 font-mono font-extrabold border-x border-slate-800">{t.expectedDep > 0 ? '+' : ''}{t.expectedDep.toFixed(2)}</td>
                      <td className="py-2 px-3 text-center font-mono text-indigo-300 font-bold">{(t.avgAcc * 100).toFixed(0)}%</td>
                      <td className="py-2 px-3 text-[10px] text-slate-400 leading-normal max-w-xs">{t.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-950 border-t border-slate-800 px-6 py-4 flex flex-col sm:flex-row justify-between items-center shrink-0 gap-3">
          <span className="text-[10px] text-slate-400 text-center sm:text-left">
            Modelo matemático baseado no Teorema de Transmissão Independente de Alelos e nas equações clássicas de acasalamento zootécnico (Lush, 1945).
          </span>
          <button 
            onClick={onClose}
            className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 text-white font-bold px-5 py-2 rounded-xl text-xs transition duration-150 cursor-pointer"
          >
            Fechar Diagnóstico
          </button>
        </div>

      </div>
    </div>
  );
}
