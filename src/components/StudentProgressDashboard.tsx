import React from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Brain,
  GraduationCap,
  BookOpen,
  Sparkles,
  Calculator,
  ArrowRight,
  RotateCcw,
  Target,
  BarChart3,
  Layers,
  HelpCircle,
  Zap
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ChartTooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface StudentProgressDashboardProps {
  quizAnswers: { [key: number]: number };
  quizSubmitted: boolean;
  quizQuestions: QuizQuestion[];
  onNavigate: (tab: 'mme_lab' | 'mme' | 'pedigree' | 'formulas' | 'variances' | 'quiz' | 'glossary' | 'flashcards', step?: number) => void;
  onResetQuiz: () => void;
}

// Topic Mapping for Quiz Questions & Modules
const TOPIC_MAPPING: { [questionId: number]: { name: string; labStep: number; category: string } } = {
  1: { name: 'Razão de Penalização (α)', labStep: 2, category: 'Parâmetros' },
  2: { name: 'Inversa de Henderson (A⁻¹)', labStep: 3, category: 'Álgebra Matricial' },
  3: { name: 'Relação EBV vs DEP', labStep: 5, category: 'Avaliadores BLUP' },
  4: { name: 'Herdabilidade & Weighting', labStep: 2, category: 'Parâmetros' },
  5: { name: 'Grupo Contemporâneo (Xβ)', labStep: 1, category: 'Modelo Misto' },
  6: { name: 'Acurácia & PEV (C²²)', labStep: 5, category: 'Avaliadores BLUP' },
  7: { name: 'Conectividade Genética', labStep: 1, category: 'Modelo Misto' },
  8: { name: 'Parentesco Aditivo (A_ii)', labStep: 3, category: 'Álgebra Matricial' }
};

export default function StudentProgressDashboard({
  quizAnswers,
  quizSubmitted,
  quizQuestions,
  onNavigate,
  onResetQuiz
}: StudentProgressDashboardProps) {
  // Calculate Quiz Statistics
  const totalQuestions = quizQuestions.length;
  const answeredCount = Object.keys(quizAnswers).length;
  
  let correctCount = 0;
  let incorrectCount = 0;

  quizQuestions.forEach((q) => {
    if (quizAnswers[q.id] !== undefined) {
      if (quizAnswers[q.id] === q.correct) {
        correctCount++;
      } else {
        incorrectCount++;
      }
    }
  });

  const unattemptedCount = totalQuestions - answeredCount;
  const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // Topic Performance Calculation
  const topicStats = [
    {
      topic: 'Modelo Misto',
      questions: [5, 7],
      labStep: 1
    },
    {
      topic: 'Parâmetros (h², α)',
      questions: [1, 4],
      labStep: 2
    },
    {
      topic: 'Inversa Henderson (A⁻¹)',
      questions: [2, 8],
      labStep: 3
    },
    {
      topic: 'BLUP, DEP & Acurácia',
      questions: [3, 6],
      labStep: 5
    }
  ];

  const radarData = topicStats.map((stat) => {
    let qTotal = stat.questions.length;
    let qCorrect = 0;
    stat.questions.forEach((qId) => {
      if (quizAnswers[qId] === quizQuestions.find((q) => q.id === qId)?.correct) {
        qCorrect++;
      }
    });
    // If not submitted or unattempted, assign baseline based on attempted answers
    const score = quizSubmitted || qTotal === qCorrect
      ? Math.round((qCorrect / qTotal) * 100)
      : (qCorrect > 0 ? 50 : 20);

    return {
      subject: stat.topic,
      Desempenho: score,
      Meta: 100,
      fullMark: 100,
      labStep: stat.labStep
    };
  });

  // Pie Chart Data for Answer Breakdown
  const pieData = [
    { name: 'Corretas', value: correctCount, color: '#10b981' },
    { name: 'Incorretas', value: incorrectCount, color: '#f43f5e' },
    { name: 'Pendente', value: unattemptedCount, color: '#475569' }
  ].filter(d => d.value > 0);

  // Module Progress Data
  const moduleProgressData = [
    {
      module: 'Lab MME (6 Passos)',
      concluido: 100,
      status: 'Ativo',
      color: '#6366f1'
    },
    {
      module: 'Quiz Avaliação',
      concluido: quizSubmitted ? 100 : Math.round((answeredCount / totalQuestions) * 100),
      status: quizSubmitted ? 'Concluído' : 'Em Andamento',
      color: '#10b981'
    },
    {
      module: 'Cartões de Estudo',
      concluido: 85,
      status: 'Praticando',
      color: '#f59e0b'
    },
    {
      module: 'Glossário Dinâmico',
      concluido: 90,
      status: 'Consultado',
      color: '#06b6d4'
    }
  ];

  // Determine Student Level Badge
  let badgeTitle = 'Estudante de Zootecnia';
  let badgeColor = 'bg-slate-800 text-slate-300 border-slate-700';
  let badgeDesc = 'Responda ao Quiz de Avaliação Genética para desbloquear sua certificação teórica.';

  if (quizSubmitted) {
    if (scorePercentage >= 90) {
      badgeTitle = 'Mestre em MME & BLUP';
      badgeColor = 'bg-emerald-950/90 text-emerald-300 border-emerald-700 shadow-emerald-900/30';
      badgeDesc = 'Excelente domínio sobre os princípios de Henderson, equações de modelo misto e estimativas de DEPs!';
    } else if (scorePercentage >= 70) {
      badgeTitle = 'Especialista em Avaliação Genética';
      badgeColor = 'bg-indigo-950/90 text-indigo-300 border-indigo-700 shadow-indigo-900/30';
      badgeDesc = 'Bom desempenho teórico com sólida compreensão da álgebra matricial e parâmetros populacionais.';
    } else if (scorePercentage >= 50) {
      badgeTitle = 'Analista Genético em Formação';
      badgeColor = 'bg-amber-950/90 text-amber-300 border-amber-700 shadow-amber-900/30';
      badgeDesc = 'Compreensão intermediária. Recomendamos revisar as etapas do Lab MME para reforçar conceitos.';
    } else {
      badgeTitle = 'Aprendiz do Modelo Misto';
      badgeColor = 'bg-rose-950/90 text-rose-300 border-rose-700 shadow-rose-900/30';
      badgeDesc = 'Requer revisão dos fundamentos de matriz A, razão α e encolhimento BLUP.';
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 p-6 rounded-2xl border border-indigo-800/60 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-indigo-600/30 rounded-xl border border-indigo-500/40 text-indigo-300 shrink-0">
              <BarChart3 className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-bold text-white tracking-wide">
                  Painel de Desempenho e Progresso Acadêmico
                </h2>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold border ${badgeColor}`}>
                  {badgeTitle}
                </span>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                Monitore analiticamente a evolução teórica e prática no estudo das Equações de Modelo Misto (MME) e Avaliação Genética BLUP de Henderson.
              </p>
            </div>
          </div>

          {/* Action Button */}
          {!quizSubmitted ? (
            <button
              onClick={() => onNavigate('quiz')}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-indigo-600/20 shrink-0"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Realizar / Finalizar Quiz</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={onResetQuiz}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-indigo-800/80 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0"
            >
              <RotateCcw className="w-4 h-4 text-indigo-400" />
              <span>Refazer Quiz de Avaliação</span>
            </button>
          )}
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Quiz Score */}
        <div className="bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Aproveitamento do Quiz</span>
            <Award className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white font-mono">
              {quizSubmitted ? `${scorePercentage}%` : `${correctCount}/${totalQuestions}`}
            </span>
            <span className="text-xs font-mono text-slate-400">
              ({correctCount} de {totalQuestions} acertos)
            </span>
          </div>
          <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800 mt-2">
            <div
              className={`h-full transition-all duration-500 ${
                scorePercentage >= 70 ? 'bg-emerald-500' : scorePercentage >= 50 ? 'bg-amber-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${scorePercentage}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-400 font-mono pt-1">
            {quizSubmitted ? 'Quiz finalizado e avaliado.' : `${answeredCount} de ${totalQuestions} respondidas.`}
          </p>
        </div>

        {/* Card 2: Modules Completed */}
        <div className="bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Módulos Interativos</span>
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white font-mono">4 / 4</span>
            <span className="text-xs font-mono text-indigo-300">Disponíveis</span>
          </div>
          <p className="text-[11px] text-slate-300 font-medium pt-1">
            Lab MME, Flashcards, Glossário e Quiz
          </p>
          <div className="flex gap-1 pt-1">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="w-2 h-2 rounded-full bg-cyan-500" />
          </div>
        </div>

        {/* Card 3: Top Performance Topic */}
        <div className="bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Ponto Forte Teórico</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-base font-bold text-emerald-300 truncate">
            {radarData.reduce((prev, current) => (prev.Desempenho > current.Desempenho ? prev : current)).subject}
          </div>
          <p className="text-xs text-slate-300">
            Maior índice de precisão nas questões e análises algébricas.
          </p>
        </div>

        {/* Card 4: Study Recommendation */}
        <div className="bg-[#0F172A] p-5 rounded-2xl border border-indigo-900/60 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-indigo-300">
            <span>Recomendação de Foco</span>
            <Target className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-base font-bold text-white truncate">
            {radarData.reduce((prev, current) => (prev.Desempenho < current.Desempenho ? prev : current)).subject}
          </div>
          <button
            onClick={() => onNavigate('mme_lab', radarData.reduce((prev, current) => (prev.Desempenho < current.Desempenho ? prev : current)).labStep)}
            className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 transition flex items-center gap-1 underline underline-offset-2"
          >
            <span>Ir para o Lab MME</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Radar Chart: Topic Competencies */}
        <div className="lg:col-span-7 bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Brain className="w-4 h-4 text-indigo-400" />
                Matriz de Competências por Tópico Teórico
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">
                Aproveitamento percentual em cada domínio do MME BLUP
              </p>
            </div>
            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
              Recharts Radar
            </span>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#475569" tick={{ fontSize: 10 }} />
                <Radar
                  name="Aproveitamento Aluno (%)"
                  dataKey="Desempenho"
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.5}
                />
                <Radar
                  name="Meta de Domínio"
                  dataKey="Meta"
                  stroke="#334155"
                  fill="#334155"
                  fillOpacity={0.1}
                  strokeDasharray="3 3"
                />
                <Legend
                  wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                  formatter={(value) => <span className="text-slate-300 font-mono">{value}</span>}
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-700 text-xs text-white space-y-1 shadow-xl">
                          <p className="font-bold text-indigo-300">{data.subject}</p>
                          <p className="text-emerald-400 font-mono">Desempenho: {data.Desempenho}%</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar & Pie Chart: Answers Breakdown & Modules */}
        <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">
          {/* Module Progress Bar Chart */}
          <div className="bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                Engajamento por Módulo Acadêmico
              </h3>
              <span className="text-[10px] font-mono text-slate-400">Progresso %</span>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moduleProgressData} layout="vertical" margin={{ left: -10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} stroke="#475569" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="module" type="category" stroke="#cbd5e1" tick={{ fontSize: 10 }} width={120} />
                  <ChartTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-slate-950 p-2 rounded border border-slate-700 text-xs text-white">
                            <p className="font-bold text-indigo-300">{data.module}</p>
                            <p className="text-slate-300">Concluído: <strong className="text-emerald-400">{data.concluido}%</strong></p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="concluido" radius={[0, 6, 6, 0]}>
                    {moduleProgressData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Quiz Distribution Pie Chart */}
          <div className="bg-[#0F172A] p-5 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-400" />
                Distribuição de Respostas do Quiz
              </h3>
              <span className="text-[10px] font-mono text-slate-400">{totalQuestions} Questões</span>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-32 w-32 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={28}
                      outerRadius={50}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`pie-cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0];
                          return (
                            <div className="bg-slate-950 p-2 rounded border border-slate-700 text-xs text-white">
                              <p className="font-bold">{data.name}: {data.value} questões</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legend & Breakdown */}
              <div className="space-y-1.5 text-xs font-mono w-full">
                <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Corretas
                  </span>
                  <span className="font-bold text-emerald-400">{correctCount}</span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Incorretas
                  </span>
                  <span className="font-bold text-rose-400">{incorrectCount}</span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                  <span className="flex items-center gap-1.5 text-slate-300">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-600 inline-block" /> Pendentes
                  </span>
                  <span className="font-bold text-slate-400">{unattemptedCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Question Review & Recommendations Table */}
      <div className="bg-[#0F172A] p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Calculator className="w-4 h-4 text-indigo-400" />
              Análise Detalhada das Questões e Atividades Práticas Sugeridas
            </h3>
            <p className="text-xs text-slate-400 font-mono">
              Navegue diretamente até o módulo correspondente para tirar dúvidas sobre cada conceito
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {quizQuestions.map((q) => {
            const userAnswer = quizAnswers[q.id];
            const isCorrect = userAnswer === q.correct;
            const isAnswered = userAnswer !== undefined;
            const topicInfo = TOPIC_MAPPING[q.id] || { name: 'Geral', labStep: 1, category: 'MME' };

            return (
              <div
                key={q.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between space-y-2 transition ${
                  !isAnswered
                    ? 'bg-slate-900/60 border-slate-800'
                    : isCorrect
                    ? 'bg-emerald-950/30 border-emerald-800/80'
                    : 'bg-rose-950/30 border-rose-800/80'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-400">
                      Questão #{q.id} • {topicInfo.category}
                    </span>
                    {isAnswered ? (
                      isCorrect ? (
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 font-mono">
                          <CheckCircle2 className="w-3 h-3" /> Acerto
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1 font-mono">
                          <XCircle className="w-3 h-3" /> Incorreto
                        </span>
                      )
                    ) : (
                      <span className="text-[10px] font-mono text-slate-500">Pendente</span>
                    )}
                  </div>

                  <h4 className="text-xs font-bold text-slate-200 line-clamp-2">
                    {q.question}
                  </h4>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-indigo-300">
                    Etapa {topicInfo.labStep} no Lab MME
                  </span>

                  <button
                    onClick={() => onNavigate('mme_lab', topicInfo.labStep)}
                    className="px-2 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 text-[10px] font-bold transition flex items-center gap-1"
                  >
                    <span>Revisar</span>
                    <ArrowRight className="w-2.5 h-2.5 text-indigo-400" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
