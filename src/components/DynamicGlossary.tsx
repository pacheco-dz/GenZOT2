import React, { useState } from 'react';
import { Search, BookOpen, ExternalLink, Sparkles, Filter, Calculator, HelpCircle, Layers, ArrowRight } from 'lucide-react';

export interface GlossaryTerm {
  id: string;
  term: string;
  symbol?: string;
  category: 'Estatística Genética' | 'Álgebra Matricial' | 'Avaliadores BLUP' | 'Parâmetros Populacionais';
  shortDefinition: string;
  detailedDefinition: string;
  formula?: string;
  practicalExample: string;
  relatedTab: 'mme_lab' | 'mme' | 'pedigree' | 'formulas' | 'variances' | 'quiz';
  targetStep?: number;
  tags: string[];
}

interface DynamicGlossaryProps {
  onNavigate: (tab: 'mme_lab' | 'mme' | 'pedigree' | 'formulas' | 'variances' | 'quiz', step?: number) => void;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'herdabilidade',
    term: 'Herdabilidade',
    symbol: 'h²',
    category: 'Parâmetros Populacionais',
    shortDefinition: 'Proporção da variância fenotípica total explicada pela variância genética aditiva.',
    detailedDefinition: 'A herdabilidade no sentido restrito (h²) quantifica o grau em que os fenótipos dos pais são transmitidos à prole por meio de ação gênica aditiva. Varia de 0.0 a 1.0. Traços de alta herdabilidade (ex: carcaça, h² > 0.40) respondem rapidamente à seleção individual, enquanto traços de baixa herdabilidade (ex: fertilidade, h² < 0.15) sofrem grande influência ambiental e exigem avaliações genéticas complexas (BLUP) com pedigree amplo.',
    formula: 'h² = σ²_a / (σ²_a + σ²_e) = σ²_a / σ²_p',
    practicalExample: 'No ganho de peso ao desmame (h² ≈ 0.25), 25% da variação observada entre bezerros de um mesmo lote é decorrente dos genes herdados e 75% decorre da alimentação, manejo e sanidade.',
    relatedTab: 'mme_lab',
    targetStep: 2,
    tags: ['variância', 'seleção', 'h2', 'ganho genético', 'fenótipo']
  },
  {
    id: 'alpha-penalty',
    term: 'Razão de Penalização (Fator Alpha)',
    symbol: 'α',
    category: 'Álgebra Matricial',
    shortDefinition: 'Razão entre a variância residual e a variância genética aditiva adicionada à diagonal do MME.',
    detailedDefinition: 'O fator α equilibra a ponderação entre a informação fenotípica individual e a informação de parentesco acumulada no pedigree. Quanto menor a herdabilidade (h²), maior o valor de α, o que aumenta a penalização na matriz de coeficientes (LHS) e encolhe (shrink) as estimativas dos animais com poucos dados em direção à média.',
    formula: 'α = σ²_e / σ²_a = (1 - h²) / h²',
    practicalExample: 'Se h² = 0.25, então α = (1 - 0.25) / 0.25 = 3.0. Esse valor 3.0 é multiplicado pela matriz inversa de parentesco A⁻¹ e adicionado ao bloco Z\'Z no MME.',
    relatedTab: 'mme_lab',
    targetStep: 2,
    tags: ['MME', 'alpha', 'variância', 'lss', 'shrinkage']
  },
  {
    id: 'blup',
    term: 'BLUP (Melhor Preditor Linear Não-Viesado)',
    symbol: 'û',
    category: 'Avaliadores BLUP',
    shortDefinition: 'Método estatístico ótimo que estimar valores genéticos minimizando o erro quadrático médio.',
    detailedDefinition: 'Proposto por C.R. Henderson, o BLUP simultaneamente ajusta os dados fenotípicos para efeitos fixos de ambiente (como grupo contemporâneo e idade) e prediz os valores genéticos aditivos (u) de todos os animais no pedigree, mesmo aqueles sem fenótipos próprios ou sem descendentes.',
    formula: 'LHS · [β̂ ; û] = RHS  ⇒  û = (Z\'MZ + A⁻¹α)⁻¹ Z\'My',
    practicalExample: 'Um touro jovem sem filhos mas com pai e irmãos bem avaliados recebe uma DEP BLUP acurada graças à matriz A⁻¹, sem sofrer viés do rebanho de origem.',
    relatedTab: 'mme_lab',
    targetStep: 5,
    tags: ['blup', 'henderson', 'ebv', 'dep', 'mme']
  },
  {
    id: 'matriz-a',
    term: 'Matriz de Parentesco Aditivo',
    symbol: 'A',
    category: 'Álgebra Matricial',
    shortDefinition: 'Matriz quadrada simétrica que contém os coeficientes de parentesco Wright entre todos os pares de indivíduos.',
    detailedDefinition: 'A matriz A (n × n) representa a probabilidade de dois indivíduos compartilharem alelos idênticos por descendência (IBD). A diagonal principal contém A_ii = 1 + F_i, onde F_i é o coeficiente de consanguinidade do animal i. Os elementos fora da diagonal A_ij contêm o parentesco aditivo entre o animal i e o animal j.',
    formula: 'A_ii = 1 + F_i ;  A_ij = 0.5 · (A_i,pai_j + A_i,mãe_j)',
    practicalExample: 'O parentesco entre pai e filho não-consanguíneo é A_ij = 0.50. Entre meios-irmãos paternos sem consanguinidade é A_ij = 0.25.',
    relatedTab: 'mme_lab',
    targetStep: 3,
    tags: ['parentesco', 'pedigree', 'wright', 'consanguinidade', 'matriz A']
  },
  {
    id: 'inversa-henderson',
    term: 'Inversa da Matriz de Parentesco (Henderson)',
    symbol: 'A⁻¹',
    category: 'Álgebra Matricial',
    shortDefinition: 'Método rápido e direto para construir a inversa A⁻¹ a partir do pedigree sem precisar inverter a matriz A.',
    detailedDefinition: 'Sir Charles Henderson (1976) descobriu que A⁻¹ pode ser montada diretamente adicionando contribuições simples (1, -0.5, 0.25) ponderadas pela variância da amostragem mendeliana (d_i⁻¹) para cada animal, com base na identificação dos seus pais. Essa descoberta revolucionou o melhoramento animal global ao permitir avaliar milhões de animais em computadores.',
    formula: 'd_i = 1 - 0.25·(A_pai,pai + A_mãe,mãe)',
    practicalExample: 'Para um animal com ambos os pais conhecidos e não consanguíneos, d_i = 0.5, e adiciona-se d_i⁻¹ = 2 na posição (i,i), -1 nas posições (i,pai) e (i,mãe), e +0.5 nas combinações de pais.',
    relatedTab: 'mme_lab',
    targetStep: 3,
    tags: ['henderson', 'inversa A', 'amostragem mendeliana', 'esparso']
  },
  {
    id: 'dep-ebv',
    term: 'DEP (Diferença Esperada na Prole) e EBV',
    symbol: 'DEP / EBV',
    category: 'Estatística Genética',
    shortDefinition: 'EBV é o valor genético total estimado (û); DEP é a metade do EBV (û/2), indicando o mérito transmitido aos filhos.',
    detailedDefinition: 'O Valor Genético Estimado (EBV ou û) representa o mérito aditivo total de um indivíduo para determinado traço. Como os reprodutores transmitem apenas uma amostra aleatória de metade de seus genes para cada descendente, a DEP é exatamente a metade do EBV (DEP = EBV / 2). A DEP expressa a superioridade ou inferioridade esperada na prole do reprodutor em relação à base genética da população.',
    formula: 'EBV = û  ⇒  DEP = û / 2',
    practicalExample: 'Um touro com DEP de Peso ao Desmame = +12 kg transmitirá, em média, +12 kg de peso aos seus bezerros ao desmame em comparação a um touro com DEP = 0 kg no mesmo rebanho e época.',
    relatedTab: 'mme_lab',
    targetStep: 5,
    tags: ['dep', 'ebv', 'valor genético', 'transmissão', 'prole']
  },
  {
    id: 'acuracia',
    term: 'Acurácia da Avaliação Genética',
    symbol: 'r_ti ou Acc',
    category: 'Estatística Genética',
    shortDefinition: 'Correlação entre o valor genético real (u) e o estimado (û), variando de 0.0 (0%) a 1.0 (100%).',
    detailedDefinition: 'Indica a confiabilidade da DEP estimada. É derivada da Variância do Erro de Predição (PEV), calculada diretamente dos elementos diagonais da matriz inversa do MME (C²²). Acurácias elevadas (> 80%) significam que a DEP do animal mudará muito pouco com o acréscimo de novos filhos avaliados.',
    formula: 'r = √(1 - PEV / σ²_a)  onde PEV = C²²_ii · σ²_e',
    practicalExample: 'Um jovem garrote recém-desmamado tem acurácia em torno de 25-35%. Após provar 50 filhos em múltiplos rebanhos, sua acurácia salta para > 90%.',
    relatedTab: 'mme_lab',
    targetStep: 5,
    tags: ['acurácia', 'pev', 'confiabilidade', 'erro de predição', 'C22']
  },
  {
    id: 'padronizacao-pesos',
    term: 'Padronização de Pesos por Idade Padrão',
    symbol: 'P_205 / P_550',
    category: 'Estatística Genética',
    shortDefinition: 'Ajuste do peso bruto observado para idades de referência (120, 205, 365, 550 dias) com base no GMD pós-nascimento.',
    detailedDefinition: 'Como os bezerros nascem em datas distintas ao longo da estação de parição mas são pesados na mesma data de aferição, a padronização remove o efeito da idade real do animal. No GenZootec, ao informar a Data de Pesagem e a Data de Nascimento, calcula-se a Idade Real decorrida em dias e projeta-se o ganho de peso pós-nascimento para a idade alvo.',
    formula: 'P_alvo = ((P_obs - PN) / Idade_dias) · Idade_alvo + PN',
    practicalExample: 'Dois bezerros desmamados no mesmo dia: Bezerro A (220 dias, 210 kg, PN 30kg -> P205 = 197.5kg) e Bezerro B (190 dias, 200 kg, PN 30kg -> P205 = 213.4kg). A padronização revela que o Bezerro B tem ganho diário superior.',
    relatedTab: 'mme_lab',
    targetStep: 1,
    tags: ['padronização', 'pesos', 'P205', 'P550', 'GMD', 'pesagem']
  },
  {
    id: 'avaliacao-safra',
    term: 'Avaliação Genética por Safra (Grupos Contemporâneos)',
    symbol: 'GC / Safra',
    category: 'Avaliadores BLUP',
    shortDefinition: 'Agrupamento de animais nascidos no mesmo ano/estação para isolar efeitos climáticos e alimentares no BLUP.',
    detailedDefinition: 'A Safra (ano/estação de nascimento) exerce forte impacto no desempenho fenotípico devido às variações pluviométricas e de pastagem. O Grupo de Contemporâneos (GC = Fazenda + Safra + Sexo + Manejo) é incluído como efeito fixo no vetor β do MME. Dessa forma, o BLUP avalia o mérito genético do animal medindo o seu desvio aditivo em relação à média do seu próprio grupo de contemporâneos.',
    formula: 'y = Xβ + Zu + e  ⇒  GC ⊂ β',
    practicalExample: 'Um bezerro da Safra 2021 (ano de seca severa) de 180kg pode ter uma DEP superior a um bezerro da Safra 2022 (fartura) de 230kg, se o primeiro superou a média do seu GC seco por +20kg e o segundo ficou abaixo da média do seu ano por -5kg.',
    relatedTab: 'mme_lab',
    targetStep: 1,
    tags: ['safra', 'grupo contemporâneo', 'GC', 'efeito fixo', 'BLUP']
  },
  {
    id: 'shrinkage',
    term: 'Efeito de Encolhimento (Shrinkage)',
    symbol: 'Shrinkage',
    category: 'Avaliadores BLUP',
    shortDefinition: 'Ajuste proporcional que puxa os valores genéticos de animais com pouca informação em direção à média do grupo.',
    detailedDefinition: 'O BLUP é regressivo por natureza. Quando um animal tem poucos ou nenhum dado fenotípico próprio e baixa acurácia de pedigree, a penalização α no MME puxa a sua DEP para próximo de 0 (ou para a média do seu grupo contemporâneo). À medida que acumula dados de filhos, a informação de dados supera a penalização α e a DEP assume seu valor genético real.',
    formula: 'û_regressivo = b · (y_médio - GC_médio)  onde  b = n / (n + α)',
    practicalExample: 'Um bezerro com peso exepcional mas sem parentes avaliados tem sua DEP "suavizada" para evitar que um desvio ambiental temporário seja confundido com superioridade genética real.',
    relatedTab: 'mme_lab',
    targetStep: 6,
    tags: ['shrinkage', 'encolhimento', 'regressão', 'regra de bayes', 'ponderação']
  },
  {
    id: 'grupo-contemporaneo',
    term: 'Grupo Contemporâneo (GC)',
    symbol: 'GC / Efeito Fixo β',
    category: 'Estatística Genética',
    shortDefinition: 'Conjunto de animais do mesmo sexo, nascidos na mesma época, criados no mesmo rebanho e sob o mesmo manejo.',
    detailedDefinition: 'O Grupo Contemporâneo é o principal efeito fixo (β) no modelo de avaliação genética. Ao agrupar animais submetidos às exatas mesmas condições ambientais e de alimentação, é possível remover as variações de ambiente não-genéticas (como seca, pastagem fraca ou fazendas diferentes) antes de comparar o valor genético aditivo (u).',
    formula: 'y_ij = GC_i + u_j + e_ij',
    practicalExample: 'Não se pode comparar diretamente o peso de um bezerro da Fazenda A (pasto seco) com o da Fazenda B (pasto irrigado com ração). O MME ajusta o efeito do GC_A e do GC_B no vetor β̂ para isolar a capacidade genética û.',
    relatedTab: 'mme_lab',
    targetStep: 1,
    tags: ['grupo contemporâneo', 'efeito fixo', 'ambiente', 'manejo', 'ajuste']
  },
  {
    id: 'consanguinidade',
    term: 'Coeficiente de Consanguinidade (Inbreeding)',
    symbol: 'F_i',
    category: 'Parâmetros Populacionais',
    shortDefinition: 'Probabilidade de um indivíduo possuir dois alelos idênticos por descendência (IBD) em um determinado locus.',
    detailedDefinition: 'Calculado a partir das diagonais da matriz de parentesco A_ii = 1 + F_i. Ocorre quando os pais do indivíduo são aparentados (compartilham ancestrais comuns). Níveis altos de consanguinidade (F > 6.25%) podem provocar depressão endogâmica (redução na fertilidade, sobrevivência e ganho de peso) e aumento da homozigose de alelos recessivos deletérios.',
    formula: 'F_i = 0.5 · A_pai_i, mãe_i',
    practicalExample: 'O acasalamento entre meio-irmão e meia-irmã (que compartilham o mesmo pai) gera uma prole com F = 12.5% de consanguinidade.',
    relatedTab: 'mme_lab',
    targetStep: 3,
    tags: ['consanguinidade', 'inbreeding', 'F', 'homozigose', 'depressão endogâmica']
  },
  {
    id: 'lhs-rhs',
    term: 'Matrizes LHS e Vetor RHS do MME',
    symbol: 'LHS / RHS',
    category: 'Álgebra Matricial',
    shortDefinition: 'LHS é a matriz de coeficientes do sistema MME; RHS é o vetor do lado direito contendo somatórias ajustadas.',
    detailedDefinition: 'As Equações de Modelo Misto (MME) formam o sistema linear [LHS] · [soluções] = [RHS]. O LHS unifica os blocos de soma de quadrados das matrizes de incidência X e Z, juntamente com a adição da matriz penalizada A⁻¹α no bloco Z\'Z. O RHS contém as somas dos valores observados y acumulados por grupo contemporâneo (X\'y) e por animal (Z\'y).',
    formula: 'LHS = [ X\'X , X\'Z ; Z\'X , Z\'Z + A⁻¹α ]   ;   RHS = [ X\'y ; Z\'y ]',
    practicalExample: 'A resolução do sistema invertendo o LHS (ou por métodos iterativos de Gauss-Seidel) fornece diretamente todas as estimativas do rebanho em uma única rodada computacional.',
    relatedTab: 'mme_lab',
    targetStep: 4,
    tags: ['LHS', 'RHS', 'matriz MME', 'coeficientes', 'sistema linear']
  },
  {
    id: 'pev',
    term: 'Variância do Erro de Predição (PEV)',
    symbol: 'PEV / Var(û - u)',
    category: 'Estatística Genética',
    shortDefinition: 'Incerteza associada ao valor genético estimado; quanto menor a PEV, maior a acurácia da avaliação.',
    detailedDefinition: 'A PEV mede a dispersão entre o verdadeiro valor genético desconhecido (u) e a estimativa obtida no MME (û). É obtida multiplicando os elementos da submatriz inversa da diagonal dos animais (C²²) no LHS⁻¹ pela variância residual σ²_e.',
    formula: 'PEV_i = C²²_ii · σ²_e',
    practicalExample: 'Animals com muitos descendentes com controle ponderal têm o elemento C²²_ii muito pequeno, reduzindo a PEV para próximo de zero e elevando a acurácia para quase 100%.',
    relatedTab: 'mme_lab',
    targetStep: 5,
    tags: ['PEV', 'erro de predição', 'C22', 'incerteza', 'acurácia']
  }
];

export default function DynamicGlossary({ onNavigate }: DynamicGlossaryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [expandedTermId, setExpandedTermId] = useState<string | null>('herdabilidade');

  const categories = ['Todos', 'Estatística Genética', 'Álgebra Matricial', 'Avaliadores BLUP', 'Parâmetros Populacionais'];

  const filteredTerms = GLOSSARY_TERMS.filter((item) => {
    const matchesSearch =
      item.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.symbol && item.symbol.toLowerCase().includes(searchTerm.toLowerCase())) ||
      item.shortDefinition.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.tags.some((t) => t.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = selectedCategory === 'Todos' || item.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-950/90 via-slate-900 to-slate-950 p-6 rounded-2xl border border-indigo-800/60 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="flex items-start gap-4 relative z-10">
          <div className="p-3 bg-indigo-600/30 rounded-xl border border-indigo-500/40 text-indigo-300">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-wide">Glossário Dinâmico de Melhoramento Animal</h2>
              <span className="text-[10px] uppercase font-mono tracking-widest px-2 py-0.5 rounded bg-indigo-900/80 text-indigo-300 border border-indigo-700">
                Interativo & Didático
              </span>
            </div>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Consulte termos teóricos e equações fundamentais do BLUP, MME, parentesco aditivo e parâmetros genéticos. Clique no botão de ação para navegar diretamente até as etapas interativas do laboratório MME.
            </p>
          </div>
        </div>
      </div>

      {/* Search and Category Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between bg-slate-950 p-3.5 rounded-xl border border-slate-800">
        {/* Search input */}
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar termo, símbolo ou fórmula (ex: h², BLUP, A⁻¹)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-900 text-xs text-white pl-9 pr-4 py-2 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-1 hidden lg:block" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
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
      </div>

      {/* Glossary Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTerms.map((item) => {
          const isExpanded = expandedTermId === item.id;

          return (
            <div
              key={item.id}
              className={`bg-[#0F172A]/90 rounded-xl border transition-all duration-200 overflow-hidden flex flex-col justify-between ${
                isExpanded
                  ? 'border-indigo-500/80 shadow-lg ring-1 ring-indigo-500/20'
                  : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
              }`}
            >
              {/* Card Header */}
              <div className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-white tracking-wide">{item.term}</h3>
                      {item.symbol && (
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-900 text-emerald-400 border border-emerald-900/60 font-bold">
                          {item.symbol}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 block mt-0.5">{item.category}</span>
                  </div>

                  <button
                    onClick={() => setExpandedTermId(isExpanded ? null : item.id)}
                    className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 transition shrink-0 underline decoration-indigo-500/40 underline-offset-2"
                  >
                    {isExpanded ? 'Recolher' : 'Ver Detalhes'}
                  </button>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed font-normal">{item.shortDefinition}</p>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="space-y-3 pt-3 border-t border-slate-800/80 animate-fadeIn">
                    <p className="text-xs text-slate-400 leading-relaxed">{item.detailedDefinition}</p>

                    {item.formula && (
                      <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 font-mono text-xs text-emerald-300 space-y-1">
                        <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold">Fórmula / Expressão</span>
                        <div className="font-bold">{item.formula}</div>
                      </div>
                    )}

                    <div className="p-2.5 bg-indigo-950/40 rounded-lg border border-indigo-900/50 space-y-1">
                      <span className="text-[10px] font-bold text-indigo-300 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-indigo-400" /> Aplicação Prática Zootécnica
                      </span>
                      <p className="text-[11px] text-slate-300 leading-relaxed">{item.practicalExample}</p>
                    </div>

                    {/* Tag Cloud */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {item.tags.map((tag) => (
                        <span key={tag} className="text-[9px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Card Footer Action */}
              <div className="px-4 py-2.5 bg-slate-950/80 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                  <Calculator className="w-3 h-3 text-indigo-400" /> Relacionado com Lab MME
                </span>

                <button
                  onClick={() => onNavigate(item.relatedTab, item.targetStep)}
                  className="px-2.5 py-1 rounded bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/50 text-indigo-200 text-[11px] font-bold transition flex items-center gap-1.5 group"
                >
                  <span>Ver no Laboratório</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform text-indigo-400" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTerms.length === 0 && (
        <div className="text-center py-12 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
          <HelpCircle className="w-8 h-8 text-slate-500 mx-auto" />
          <h4 className="text-sm font-bold text-white">Nenhum termo encontrado</h4>
          <p className="text-xs text-slate-400">Tente buscar por termos como "herdabilidade", "BLUP", "DEP" ou "MME".</p>
        </div>
      )}
    </div>
  );
}
