import React from 'react';
import { 
  Dna, 
  ShieldCheck, 
  Database, 
  TrendingUp, 
  BookOpen, 
  FileText, 
  Sparkles, 
  Cpu, 
  Award, 
  Layers,
  HelpCircle,
  BarChart3,
  CheckCircle2
} from 'lucide-react';

export default function AboutSection() {
  return (
    <div className="space-y-6 text-slate-100 animate-fadeIn" id="about-app-section">
      {/* Hero Welcome Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900/90 to-emerald-950/40 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-20 top-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Zootecnia Quantitativa & Melhoramento Genético</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <span>Sobre o</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 font-mono">
              GenZOT
            </span>
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed font-normal">
            O <strong>GenZOT</strong> é uma plataforma computacional desenvolvida para transformar a avaliação genético-zootécnica de bovinos e ovinos. Unindo algoritmos estatísticos da matriz de parentesco aditivo e as <strong>Equações de Modelos Mistos (MME - Henderson, 1975)</strong>, o sistema entrega predições genéticas de alta precisão (DEPs e Acurácias) e planos de acasalamento que protegem seu rebanho contra a consanguinidade.
          </p>

          <div className="pt-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-400">
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/80">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Modelos Mistos de Henderson (BLUP)</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/80">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Inversão de Matriz A (Meuwissen & Luo, 1992)</span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/80">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Otimização Multiobjetivo (Kinghorn, 2011)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Objectives Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-3 text-amber-400">
            <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Objetivos Principais</h3>
          </div>
          <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
              <span><strong>Democratizar a Genética Quantitativa:</strong> Tornar a tecnologia de predição genômica e genotípica acessível para produtores rurais, consultores e acadêmicos, sem depender de softwares proprietários complexos.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
              <span><strong>Maximizar o Ganho Genético Aditivo:</strong> Identificar com rigor científico os melhores indivíduos do rebanho para características de crescimento, carcaça, reprodução e eficiência.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
              <span><strong>Mitigar a Depressão por Inbreeding:</strong> Calcular o coeficiente de consanguinidade (F) em tempo real e evitar perda de peso, fertilidade e imunidade no rebanho comercial e PO.</span>
            </li>
          </ul>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-3 text-emerald-400">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Metodologia e Motor Computacional</h3>
          </div>
          <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1.5" />
              <span><strong>Modelo Animal (BLUP):</strong> Montagem e resolução da equação matricial (X'R⁻¹X) β̂ + (X'R⁻¹Z) û = X'R⁻¹y, ajustando simultaneamente grupos contemporâneos e valores genéticos.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1.5" />
              <span><strong>Suporte Unirracial e Multirracial:</strong> Extensões para cálculo de heterozigose (H) e efeitos raciais diretos para animais cruzados (ex: F1 Angus x Nelore).</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1.5" />
              <span><strong>Parâmetros Calibrados:</strong> Utilização de herdabilidades (h²) e correlações genéticas consolidadas pela literatura zootécnica nacional e internacional.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Functionalities Breakdown Cards */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-400" />
          <span>Funcionalidades e Módulos do Sistema</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1 */}
          <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl space-y-2 hover:border-slate-700 transition">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
              <Database className="w-4 h-4 shrink-0" />
              <span>1. Coleta de Dados</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Gestão de matrizes, touros e crias. Leitura de dados de pedigree, raças e pesagens. Suporte ao download do Modelo Excel padrão (.xlsx) e importação em lote.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl space-y-2 hover:border-slate-700 transition">
            <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs">
              <BarChart3 className="w-4 h-4 shrink-0" />
              <span>2. Análise Genética</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Painel interativo com ranking de DEPs, Acurácias BIF, Percentis, Índices Econômicos de Seleção customizáveis e gráficos de distribuição do plantel.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl space-y-2 hover:border-slate-700 transition">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>3. Acasalamento Planejado</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Recomendação inteligente de touros para matrizes e lotes IATF, otimizando o progresso genético e penalizando o inbreeding através do controle de Lambda (λ).
            </p>
          </div>

          {/* Card 4 */}
          <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl space-y-2 hover:border-slate-700 transition">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
              <TrendingUp className="w-4 h-4 shrink-0" />
              <span>4. Simulação & Ensino</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Simulador de progresso genético anual (ΔG), ajuste didático de herdabilidades (h²) e biblioteca com literatura e equações clássicas da Zootecnia.
            </p>
          </div>
        </div>
      </div>

      {/* Authorship Footer Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/90 border border-slate-800 rounded-2xl p-5 text-center space-y-1 text-xs text-slate-400">
        <p className="font-bold text-slate-200">
          GenZOT — Sistema Zootécnico de Avaliação e Predição Genética
        </p>
        <p className="text-slate-400 text-[11px]">
          Desenvolvido com fundamentação científica zootécnica pelo <strong>Prof. Paulo Pacheco</strong> e <strong>Profa. Thaise Melo</strong>.
        </p>
      </div>
    </div>
  );
}
