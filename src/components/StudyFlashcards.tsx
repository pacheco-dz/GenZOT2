import React, { useState } from 'react';
import { Sparkles, RotateCw, CheckCircle2, XCircle, HelpCircle, ArrowLeft, ArrowRight, Shuffle, Award, BookOpen, Layers, Zap, Calculator } from 'lucide-react';

export interface Flashcard {
  id: string;
  category: 'Modelo Linear Misto' | 'Parentesco & Henderson' | 'Parâmetros & Alpha' | 'BLUP, DEP & Acurácia';
  difficulty: 'Fácil' | 'Médio' | 'Avançado';
  question: string;
  scenarioHint?: string;
  answerTitle: string;
  explanation: string;
  formulaDetails?: string;
  practicalInsight: string;
  relatedTab: 'mme_lab' | 'mme' | 'pedigree' | 'formulas' | 'variances' | 'quiz';
  targetStep?: number;
}

export const FLASHCARDS_DATA: Flashcard[] = [
  {
    id: 'mme-eq-1',
    category: 'Modelo Linear Misto',
    difficulty: 'Fácil',
    question: 'Na equação de Modelo Linear Misto y = Xβ + Zu + e, qual é a diferença fundamental entre os vetores de efeitos β e u?',
    scenarioHint: 'Pense em quem é fixo (determinado por ambientes) e quem é aleatório (herdável no pedigree).',
    answerTitle: 'Efeitos Fixos (β) vs Efeitos Genéticos Aleatórios (u)',
    explanation: 'O vetor β contém EFEITOS FIXOS de ambiente (como Grupo Contemporâneo: Fazenda, Época de Nascimento, Sexo), assumidos com níveis fixos conhecidos. O vetor u contém EFEITOS ALEATÓRIOS genéticos aditivos dos animais, assumidos como variáveis aleatórias com distribuição u ~ N(0, A·σ²_a). O modelo ajusta os efeitos de ambiente β para poder isolar e comparar adequadamente o mérito genético u de cada animal.',
    formulaDetails: 'y = Xβ + Zu + e   |   Var(u) = A·σ²_a   |   Var(e) = I·σ²_e',
    practicalInsight: 'Se não ajustarmos o efeito fixo β de lote e fazenda, um bezerro medíocre criado com ração cara pareceria "melhor" do que um bezerro geneticamente superior criado em pasto fraco.',
    relatedTab: 'mme_lab',
    targetStep: 1
  },
  {
    id: 'henderson-a1',
    category: 'Parentesco & Henderson',
    difficulty: 'Avançado',
    question: 'Por que a descoberta da construção direta de A⁻¹ por Henderson (1976) permitiu a avaliação genética em larga escala?',
    scenarioHint: 'Pense na dificuldade computacional de inverter uma matriz A de dimensão 1.000.000 × 1.000.000.',
    answerTitle: 'Inversão Direta sem Inverter a Matriz A',
    explanation: 'A matriz de parentesco A é densa e sua inversão direta por métodos algébricos tradicionais exige O(n³) operações, o que era impossível para rebanhos com mais de algumas centenas de animais. Henderson provou que A⁻¹ pode ser construída diretamente varrendo o pedigree em ordem cronológica e adicionando contribuições simples (1, -0.5, 0.25) multiplicadas por d_i⁻¹ (amostragem mendeliana). A matriz A⁻¹ resultante é extremamente esparsa.',
    formulaDetails: 'd_i = 1 - 0.25·(A_pai,pai + A_mãe,mãe)  ⇒  Contribuições de +d_i⁻¹, -0.5d_i⁻¹ e +0.25d_i⁻¹',
    practicalInsight: 'Sem as regras de Henderson, programas de melhoramento genético como Nelore Brasil, ANCP e Holstein Internacional não conseguiriam avaliar milhões de bovinos simultaneamente.',
    relatedTab: 'mme_lab',
    targetStep: 3
  },
  {
    id: 'alpha-shrinkage',
    category: 'Parâmetros & Alpha',
    difficulty: 'Médio',
    question: 'O que acontece com o fator de penalização α = σ²_e / σ²_a e com as DEPs dos animais quando a herdabilidade (h²) cai de 0.50 para 0.10?',
    scenarioHint: 'Veja como a razão (1-h²)/h² reage quando a herdabilidade aproxima-se de zero.',
    answerTitle: 'Aumento do Alpha e Forte Encolhimento (Shrinkage) das DEPs',
    explanation: 'Quando h² = 0.50, α = (1-0.5)/0.5 = 1.0. Quando h² cai para 0.10, α = (1-0.1)/0.1 = 9.0! Um α maior (9.0) aumenta o peso adicionado na diagonal da matriz de coeficientes do MME (Z\'Z + A⁻¹α). Isso faz com que a informação individual seja penalizada e as DEPs de animais com pouca informação sofram forte "encolhimento" (shrinkage) em direção à média zero.',
    formulaDetails: 'α = σ²_e / σ²_a = (1 - h²) / h²  |  h²=0.50 ⇒ α=1.0  |  h²=0.10 ⇒ α=9.0',
    practicalInsight: 'Em traços de baixa herdabilidade (como taxa de prenhez), um animal precisa de dezenas de filhos avaliados para provar que sua DEP é realmente superior e não puro acaso ambiental.',
    relatedTab: 'mme_lab',
    targetStep: 2
  },
  {
    id: 'ebv-vs-dep',
    category: 'BLUP, DEP & Acurácia',
    difficulty: 'Fácil',
    question: 'Se a solução BLUP û (EBV) de um touro Nelore para Peso ao Sobreano for +24 kg, qual será a sua DEP e o que essa DEP significa na prática?',
    scenarioHint: 'Lembre-se da relação entre o genótipo total do indivíduo e a fração transmitida ao descendente.',
    answerTitle: 'DEP = EBV / 2 = +12 kg',
    explanation: 'O EBV (+24 kg) representa o valor genético aditivo total do touro em todas as suas cópias alélicas. Como o touro transmite apenas metade dos seus genes por meiose aos seus gametas, a Diferença Esperada na Prole (DEP) é exatamente metade do EBV: DEP = û / 2 = +12 kg. Essa DEP prevê que os filhos deste touro pesarão, em média, +12 kg a mais ao sobreano em relação à base da população.',
    formulaDetails: 'EBV = û = +24 kg   ⇒   DEP = û / 2 = +12 kg',
    practicalInsight: 'Produtores utilizam as DEPs (e não os EBVs) na hora de comprar sêmen ou touros, pois a DEP indica diretamente o ganho produtivo esperado no lote de bezerras e bezerros nascidos na fazenda.',
    relatedTab: 'mme_lab',
    targetStep: 5
  },
  {
    id: 'acuracia-pev',
    category: 'BLUP, DEP & Acurácia',
    difficulty: 'Médio',
    question: 'Como a Variância do Erro de Predição (PEV) é calculada no MME e qual a sua relação matemática com a Acurácia (r)?',
    scenarioHint: 'Observe os elementos diagonais da matriz inversa de coeficientes C²².',
    answerTitle: 'PEV = C²²_ii · σ²_e  e  r = √(1 - PEV / σ²_a)',
    explanation: 'A PEV do animal i é calculada multiplicando o elemento correspondente na diagonal da submatriz inversa do MME (C²²_ii) pela variância residual (σ²_e). Conforme o animal acumula registros próprios e de descendentes no MME, C²²_ii diminui, reduzindo a PEV. Quando PEV aproxima-se de 0, o termo PEV/σ²_a aproxima-se de 0 e a acurácia r = √(1 - PEV/σ²_a) aproxima-se de 1.0 (100%).',
    formulaDetails: 'LHS⁻¹ = [ C¹¹ C¹² ; C²¹ C²² ]  ⇒  PEV_i = C²²_ii · σ²_e  ⇒  r_i = √(1 - PEV_i / σ²_a)',
    practicalInsight: 'A acurácia reflete o risco do investimento em genômica/reprodutores. Touros jovens têm acurácia baixa (~30%), enquanto touros provados por progênie possuem acurácia alta (>90%).',
    relatedTab: 'mme_lab',
    targetStep: 5
  },
  {
    id: 'padronizacao-card',
    category: 'BLUP, DEP & Acurácia',
    difficulty: 'Fácil',
    question: 'Como a Data da Pesagem/Aferição e a Data de Nascimento são utilizadas para padronizar os pesos ao desmame (P205) e sobreano (P550)?',
    scenarioHint: 'Pense em como calcular a idade real decorrida e isolar o ganho de peso pós-nascimento.',
    answerTitle: 'Cálculo da Idade Real em Dias e Projeção do GMD Pós-Nascimento',
    explanation: 'O sistema calcula a idade real do animal em dias subtraindo a Data de Nascimento da Data da Pesagem: Idade = Data Pesagem - Data Nascimento. Em seguida, subtrai o Peso ao Nascimento (PN) para isolar o ganho de peso acumulado pós-nascimento, dividindo pela idade em dias para obter o Ganho Médio Diário (GMD). Esse GMD é multiplicado pela idade-alvo (ex: 205 dias para desmame, 550 dias para sobreano) e somado novamente ao PN.',
    formulaDetails: 'P_padronizado = ((P_observado - PN) / Idade_dias) * Idade_alvo + PN',
    practicalInsight: 'Dois bezerros desmamados juntos com 210kg parecem idênticos. Se um tinha 180 dias (P205 = 231kg) e o outro tinha 230 dias (P205 = 190kg), a padronização revela que o primeiro é muito superior geneticamente!',
    relatedTab: 'mme_lab',
    targetStep: 1
  },
  {
    id: 'safra-card',
    category: 'Modelo Linear Misto',
    difficulty: 'Médio',
    question: 'Qual é o conceito de "Avaliação Genética por Safra" e qual o papel dos Grupos de Contemporâneos (GC) no modelo BLUP?',
    scenarioHint: 'Pense nas diferenças de chuvas e pastagem de um ano de seca em relação a um ano chuvoso.',
    answerTitle: 'Isolamento dos Efeitos de Ano/Estação através do Vetor de Efeitos Fixos (β)',
    explanation: 'A Safra agrupa animais nascidos no mesmo ano e época de parição. O Grupo de Contemporâneos (GC = Safra + Fazenda + Sexo + Manejo) é alocado no vetor de efeitos fixos β das MME. Isso garante que o efeito do ambiente do ano/estação seja absorvido pelo efeito fixo, e o vetor u (DEP) meça exclusivamente o desvio genético aditivo do animal em relação aos seus companheiros do mesmo GC.',
    formulaDetails: 'y = Xβ + Zu + e  |  β absorve a média do GC da Safra  |  û mede o desvio genético intra-GC',
    practicalInsight: 'Permite comparar touros nascidos em safras diferentes ou criados sob intempéries climáticas distintas sem penalizar geneticamente os animais de anos secos.',
    relatedTab: 'mme_lab',
    targetStep: 1
  },
  {
    id: 'lhs-matrix-blocks',
    category: 'Modelo Linear Misto',
    difficulty: 'Avançado',
    question: 'Quais são os 4 blocos que compõem a matriz do Lado Esquerdo (LHS) do MME e onde entra a informação do pedigree?',
    scenarioHint: 'Monte mentalmente a matriz 2x2 de submatrizes [ X\'X ... ; ... ... ].',
    answerTitle: 'Blocos X\'X, X\'Z, Z\'X e Z\'Z + A⁻¹α',
    explanation: 'A matriz LHS é composta por: 1) Bloco X\'X (cruzamento de efeitos fixos x efeitos fixos); 2) Bloco X\'Z (cruzamento de efeitos fixos x efeitos aleatórios); 3) Bloco Z\'X (transposto de X\'Z); e 4) Bloco Z\'Z + A⁻¹α (onde o bloco aleatório Z\'Z é somado à matriz de parentesco inversa penalizada A⁻¹α). A informação do pedigree entra exclusivamente no bloco inferior direito!',
    formulaDetails: 'LHS = [ X\'X  X\'Z ; Z\'X  Z\'Z + A⁻¹α ]',
    practicalInsight: 'Essa estrutura permite que o MME "conecte" geneticamente animais de rebanhos e gerações diferentes através do pedigree (A⁻¹α), mesmo sem conexões diretas de ambiente.',
    relatedTab: 'mme_lab',
    targetStep: 4
  },
  {
    id: 'inbreeding-f',
    category: 'Parentesco & Henderson',
    difficulty: 'Médio',
    question: 'Se acasalarmos dois indivíduos cujo ancestral comum é o pai de ambos (meios-irmãos paternos), qual será o coeficiente de consanguinidade (F) do filho?',
    scenarioHint: 'Lembre-se que o parentesco aditivo A entre meios-irmãos é 0.25 e F_filho = 0.5 · A_pai,mãe.',
    answerTitle: 'Consanguinidade F = 12.5% (0.125)',
    explanation: 'O coeficiente de consanguinidade F do filho é igual à metade do parentesco aditivo entre seus pais: F_filho = 0.5 · A_pai,mãe. Como os pais são meios-irmãos paternos não consanguíneos, o parentesco aditivo entre eles é A = 0.25. Logo, F_filho = 0.5 · 0.25 = 0.125 ou 12.5%. A diagonal da matriz A para esse filho será A_ii = 1 + F = 1.125.',
    formulaDetails: 'A_pai,mãe = 0.25   ⇒   F_filho = 0.5 · 0.25 = 0.125 (12.5%)   ⇒   A_ii = 1.125',
    practicalInsight: 'Um F de 12.5% já é considerado alto em bovinos de corte e pode acarretar perda de peso ao desmame por depressão endogâmica e aumento do risco de anomalias genéticas.',
    relatedTab: 'mme_lab',
    targetStep: 3
  },
  {
    id: 'gc-bias',
    category: 'Modelo Linear Misto',
    difficulty: 'Fácil',
    question: 'O que é um Grupo Contemporâneo (GC) e por que colocar um único animal em um GC inviabiliza sua avaliação no BLUP?',
    scenarioHint: 'Se N = 1 no grupo contemporâneo, há como separar o ambiente do valor genético?',
    answerTitle: 'O Desafio do "Grupo Contemporâneo de Animal Único"',
    explanation: 'Um Grupo Contemporâneo (GC) reúne animais do mesmo sexo, lote de manejo, rebanho e época. Se um animal é criado sozinho em um GC (N = 1), o efeito fixo β_GC fica perfeitamente colinear com o registro fenotípico y do animal. É impossível para a álgebra matricial separar quanto do peso veio do ambiente do GC e quanto veio do gene (û). O animal perde o poder de comparação contemporânea.',
    formulaDetails: 'Sistemas exigem N_GC ≥ 3 a 5 animais contemporâneos para manter o GC na avaliação.',
    practicalInsight: 'Criadores devem evitar lotes de manejo com pouquíssimos bezerros. Juntar bezerros em lotes uniformes e maiores garante grupos contemporâneos robustos e DEPs mais acuradas.',
    relatedTab: 'mme_lab',
    targetStep: 1
  }
];

interface StudyFlashcardsProps {
  onNavigate: (tab: 'mme_lab' | 'mme' | 'pedigree' | 'formulas' | 'variances' | 'quiz', step?: number) => void;
}

export default function StudyFlashcards({ onNavigate }: StudyFlashcardsProps) {
  const [cards, setCards] = useState<Flashcard[]>(FLASHCARDS_DATA);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  
  // Progress tracking
  const [cardStatus, setCardStatus] = useState<{ [id: string]: 'mastered' | 'review' }>({});

  const filteredCards = cards.filter(
    (c) => selectedCategory === 'Todas' || c.category === selectedCategory
  );

  const currentCard = filteredCards[currentIndex] || filteredCards[0];

  const handleNext = () => {
    setIsFlipped(false);
    if (currentIndex < filteredCards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      setCurrentIndex(0); // loop
    }
  };

  const handlePrev = () => {
    setIsFlipped(false);
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else {
      setCurrentIndex(filteredCards.length - 1);
    }
  };

  const handleShuffle = () => {
    setIsFlipped(false);
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setCurrentIndex(0);
  };

  const handleMarkStatus = (status: 'mastered' | 'review') => {
    if (!currentCard) return;
    setCardStatus((prev) => ({ ...prev, [currentCard.id]: status }));
    handleNext();
  };

  const masteredCount = Object.values(cardStatus).filter((s) => s === 'mastered').length;
  const reviewCount = Object.values(cardStatus).filter((s) => s === 'review').length;
  const progressPercent = Math.round((Object.keys(cardStatus).length / cards.length) * 100);

  const categories = ['Todas', 'Modelo Linear Misto', 'Parentesco & Henderson', 'Parâmetros & Alpha', 'BLUP, DEP & Acurácia'];

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-indigo-950/90 via-slate-900 to-slate-950 p-6 rounded-2xl border border-indigo-800/60 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start gap-3.5">
            <div className="p-3 bg-indigo-600/30 rounded-xl border border-indigo-500/40 text-indigo-300 shrink-0">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-wide">Cartões de Estudo Interativos MME BLUP</h2>
                <span className="text-[10px] uppercase font-mono tracking-widest px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-800 font-bold">
                  Autoteste Teórico
                </span>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                Reforce os conceitos fundamentais do Modelo Misto de Henderson. Tente responder mentalmente ou em um rascunho antes de virar o cartão para conferir a justificativa teórica e matemática.
              </p>
            </div>
          </div>

          {/* Mini Scoreboard */}
          <div className="flex items-center gap-3 bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-xs shrink-0 w-full lg:w-auto justify-around">
            <div className="text-center">
              <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">Domínio</span>
              <span className="text-base font-bold text-emerald-400 font-mono">{masteredCount}</span>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div className="text-center">
              <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">A Revisar</span>
              <span className="text-base font-bold text-amber-400 font-mono">{reviewCount}</span>
            </div>
            <div className="h-6 w-px bg-slate-800" />
            <div className="text-center">
              <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">Progresso</span>
              <span className="text-base font-bold text-indigo-300 font-mono">{progressPercent}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter & Shuffle Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-slate-950 p-3.5 rounded-xl border border-slate-800">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-1 hidden lg:block" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setCurrentIndex(0);
                setIsFlipped(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white font-bold border border-indigo-400 shadow-sm'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          onClick={handleShuffle}
          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shrink-0"
        >
          <Shuffle className="w-3.5 h-3.5 text-indigo-400" />
          <span>Embaralhar Cartões</span>
        </button>
      </div>

      {/* Main Flashcard Interactive Area */}
      {currentCard ? (
        <div className="space-y-4 max-w-4xl mx-auto">
          {/* Card Position Indicator */}
          <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-mono">
            <span>
              Cartão <strong className="text-white">{currentIndex + 1}</strong> de <strong className="text-white">{filteredCards.length}</strong>
            </span>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 text-[10px] font-bold">
                {currentCard.category}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  currentCard.difficulty === 'Fácil'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    : currentCard.difficulty === 'Médio'
                    ? 'bg-amber-950 text-amber-300 border-amber-800'
                    : 'bg-rose-950 text-rose-300 border-rose-800'
                }`}
              >
                {currentCard.difficulty}
              </span>
            </div>
          </div>

          {/* The Flip Card Container */}
          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="cursor-pointer min-h-[360px] bg-[#0F172A] rounded-2xl border border-indigo-900/60 p-6 md:p-8 shadow-2xl relative flex flex-col justify-between hover:border-indigo-500/80 transition-all duration-300 group"
          >
            {/* Top Indicator */}
            <div className="flex justify-between items-center border-b border-slate-800/80 pb-4">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${isFlipped ? 'bg-emerald-400 animate-pulse' : 'bg-indigo-500'}`} />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                  {isFlipped ? 'Verso: Resposta & Teoria' : 'Frente: Pergunta / Desafio'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-indigo-400 group-hover:text-indigo-300 font-bold transition">
                <RotateCw className="w-3.5 h-3.5" />
                <span>Clique para Virar</span>
              </div>
            </div>

            {/* Card Content: FRONT */}
            {!isFlipped && (
              <div className="my-auto space-y-6 py-4 animate-fadeIn">
                <div className="space-y-3">
                  <span className="text-[10px] uppercase tracking-widest text-indigo-400 font-mono font-bold block">
                    Questão de Avaliação
                  </span>
                  <h3 className="text-lg md:text-xl font-bold text-white leading-relaxed">
                    {currentCard.question}
                  </h3>
                </div>

                {currentCard.scenarioHint && (
                  <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-1">
                    <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1 font-mono uppercase">
                      <HelpCircle className="w-3 h-3 text-amber-400" /> Dica de Raciocínio
                    </span>
                    <p className="text-xs text-slate-300 italic">{currentCard.scenarioHint}</p>
                  </div>
                )}
              </div>
            )}

            {/* Card Content: BACK */}
            {isFlipped && (
              <div className="my-auto space-y-5 py-4 animate-fadeIn">
                <div className="space-y-2">
                  <span className="text-[10px] uppercase tracking-widest text-emerald-400 font-mono font-bold block">
                    Fundamentação Teórica
                  </span>
                  <h3 className="text-base md:text-lg font-bold text-emerald-300">
                    {currentCard.answerTitle}
                  </h3>
                  <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
                    {currentCard.explanation}
                  </p>
                </div>

                {currentCard.formulaDetails && (
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-indigo-300 space-y-1">
                    <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold">
                      Expressão / Relação Algébrica
                    </span>
                    <div className="font-bold text-emerald-400">{currentCard.formulaDetails}</div>
                  </div>
                )}

                <div className="p-3 bg-indigo-950/40 rounded-xl border border-indigo-900/60 space-y-1">
                  <span className="text-[10px] font-bold text-indigo-300 flex items-center gap-1 font-mono uppercase">
                    <Zap className="w-3 h-3 text-indigo-400" /> Importância na Prática Zootécnica
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">{currentCard.practicalInsight}</p>
                </div>
              </div>
            )}

            {/* Bottom Card Footer */}
            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400 font-mono">
              <span>Modo Estudo Ativo</span>
              <span className="text-indigo-400 font-bold">Clique no cartão para alternar a visualização</span>
            </div>
          </div>

          {/* Controls: Evaluation & Navigation */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800">
            {/* Self Evaluation Buttons */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
              <button
                onClick={() => handleMarkStatus('review')}
                className="px-3.5 py-2 rounded-xl bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-800 text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <XCircle className="w-4 h-4 text-amber-400" />
                <span>Preciso Revisar</span>
              </button>

              <button
                onClick={() => handleMarkStatus('mastered')}
                className="px-3.5 py-2 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Dominei! / Acertei</span>
              </button>
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
              <button
                onClick={handlePrev}
                className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1"
              >
                <ArrowLeft className="w-4 h-4 text-slate-400" />
                <span>Anterior</span>
              </button>

              <button
                onClick={() => onNavigate(currentCard.relatedTab, currentCard.targetStep)}
                className="px-3 py-2 bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                title="Abrir no Laboratório MME"
              >
                <Calculator className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden md:inline">Ver no Lab MME</span>
              </button>

              <button
                onClick={handleNext}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white border border-indigo-400 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-md"
              >
                <span>Próximo</span>
                <ArrowRight className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
          <HelpCircle className="w-8 h-8 text-slate-500 mx-auto" />
          <h4 className="text-sm font-bold text-white">Nenhum cartão nesta categoria</h4>
          <p className="text-xs text-slate-400">Selecione outra categoria no filtro acima.</p>
        </div>
      )}
    </div>
  );
}
