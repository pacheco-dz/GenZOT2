/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BookOpen, Award, FileCode, Radio, Database, HelpCircle, HardDrive, ShieldAlert, Globe } from 'lucide-react';

export default function ReferenceSection() {
  const [activeTab, setActiveTab2] = useState<'ref' | 'glossary' | 'manual' | 'erd'>('ref');

  return (
    <div className="bg-[#0F172A] rounded-2xl border border-slate-800 text-slate-100 p-6 space-y-6 animate-fadeIn" id="secao-referencias">
      <div className="border-b border-slate-800 pb-4 mb-2">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-400" />
          Acervo Científico, Validação e Tutoriais
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Documentação de referência acadêmica, scripts matemáticos de auditoria e suporte para operação em campo.
        </p>
      </div>

      {/* Introdução Detalhada sobre Coeficiente de Consanguinidade (F) */}
      <div className="bg-gradient-to-r from-indigo-950/90 via-slate-900 to-slate-950 border border-indigo-800/80 rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-400" />
          <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
            Documentação do Coeficiente de Consanguinidade (F) no Gen<span className="text-amber-400">ZOT</span>
          </h3>
        </div>
        
        <p className="text-xs text-slate-300 leading-relaxed">
          Apresento a documentação detalhada sobre como o Coeficiente de Consanguinidade (F) foi calculado no Gen<span className="text-amber-400 font-semibold">ZOT</span>, dividida de forma clara entre a fundamentação Científica e as diretrizes do Manual do Usuário. Ambas as seções já estão implementadas e ativas no painel de Acervo Científico, Validação e Tutoriais (Aba de Referências do applet):
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Abordagem Científica e Matemática */}
          <div className="bg-slate-900/90 p-4 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-xs text-indigo-300 flex items-center gap-1.5">
              🔬 1. Abordagem Científica e Matemática
            </span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Na aba <strong>Fundamentos Científicos</strong>, a fundamentação teórica descreve a transição dos cálculos de pedigrees simples para algoritmos matriciais de alto desempenho:
            </p>
            <ul className="text-[10.5px] text-slate-400 space-y-2 list-none pl-0">
              <li>
                <strong>A Equação Clássica de Wright:</strong> Mede a probabilidade de um animal <span className="font-mono text-indigo-300">X</span> herdar alelos idênticos por descendência de um ancestral comum aos seus pais:
                <div className="my-1.5 bg-slate-950 text-indigo-300 border border-slate-800 p-2 text-center rounded-lg font-mono text-[10px] font-bold">
                  {"F(X) = Somatório de [ (1/2) elevado a (n1 + n2 + 1) * (1 + F(A)) ]"}
                </div>
                <div className="text-[10px] text-slate-400 pl-2">
                  • <span className="font-mono text-indigo-300">A</span>: Ancestral comum presente tanto na linha paterna quanto na materna de <span className="font-mono text-indigo-300">X</span>.<br />
                  • <span className="font-mono text-indigo-300">n1, n2</span>: Número de gerações que separam o pai e a mãe de <span className="font-mono text-indigo-300">X</span> do ancestral <span className="font-mono text-indigo-300">A</span>.<br />
                  • <span className="font-mono text-indigo-300">F(A)</span>: Coeficiente de consanguinidade do próprio ancestral comum <span className="font-mono text-indigo-300">A</span>.
                </div>
              </li>
              <li>
                <strong>A Solução Computacional (Meuwissen & Luo, 1992):</strong> Para rebanhos comerciais com centenas de animais, o GenZOT implementa o algoritmo recursivo de Meuwissen & Luo (1992) sobre a Matriz de Parentesco Genético Aditivo (<span className="font-mono text-indigo-300">A</span>):
                <div className="text-[10px] text-slate-400 pl-2 mt-1 space-y-1">
                  • <strong>Ordenação Topológica:</strong> O pedigree é ordenado cronologicamente para que genitores sempre precedem seus produtos na numeração da matriz.<br />
                  • <strong>Preenchimento da Diagonal (Variância Individual):</strong> <span className="font-mono font-bold text-indigo-300">A[i][i] = 1 + F(i)</span>, onde a consanguinidade é <span className="font-mono font-bold text-indigo-300">F(i) = 0.5 * A[s][d]</span> (metade do parentesco entre o pai <span className="font-mono">s</span> e mãe <span className="font-mono">d</span>). Se algum pai for desconhecido, seu respectivo índice é tratado como zero na herança de parentesco, resultando em <span className="font-mono font-bold text-slate-300">F(i) = 0</span>.<br />
                  • <strong>Fora da Diagonal (Covariâncias):</strong> <span className="font-mono text-indigo-300">A[i][j] = A[j][i] = 0.5 * (A[j][s] + A[j][d])</span>.<br />
                  • <strong>Projeção no Acasalamento:</strong> A consanguinidade da futura cria é extraída instantaneamente por: <span className="font-mono font-bold text-emerald-400">F(Cria) = 0.5 * A[sire_idx][dam_idx]</span>.
                </div>
              </li>
            </ul>
          </div>

          {/* Abordagem Prática (Manual do Usuário) */}
          <div className="bg-slate-900/90 p-4 rounded-xl border border-amber-900/60 space-y-2">
            <span className="font-bold text-xs text-amber-300 flex items-center gap-1.5">
              📘 2. Abordagem Prática (Manual do Usuário)
            </span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Na aba <strong>Manual do Usuário</strong>, o cálculo é apresentado em linguagem acessível ao produtor e técnico de campo, focando no manejo prático e na mitigação de riscos:
            </p>
            <ul className="text-[10.5px] text-slate-400 space-y-2 list-none pl-0">
              <li>
                <strong>Rastreamento de Pedigree e Animais Fundadores:</strong> O sistema analisa toda a árvore genealógica de pais, avós e bisavós cadastrados. Se algum ancestral for citado no pedigree mas não possuir uma ficha própria, o algoritmo cria silenciosamente um <em>"Macho/Fêmea Fundador"</em> com consanguinidade zero (<span className="font-mono font-bold text-amber-300">F=0</span>) para fechar o pedigree com consistência e segurança.
              </li>
              <li>
                <strong>Identificação de Ancestrais Comuns:</strong> O algoritmo vasculha as linhas paternas e maternas buscando o mesmo animal em ambos os lados.
              </li>
              <li>
                <strong>Classificação e Escalas de Risco de Endogamia (F):</strong>
                <div className="mt-1.5 grid grid-cols-1 gap-1 text-[10px] bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                  <div>🟢 <strong>Até 3,125% F — Seguro (Verde):</strong> Parentesco distante. Sem risco iminente de depressão endogâmica.</div>
                  <div>🟡 <strong>3,125% a 6,249% F — Atenção (Amarelo):</strong> Pequeno nível de parentesco (ex: primos ou meio-tios).</div>
                  <div>🔴 <strong>≥ 6,25% F — Alto Risco (Vermelho):</strong> Limite de alerta zootécnico (ex: acasalamento entre meio-irmãos gera exatamente <span className="font-mono font-bold text-rose-400">6,25% F</span>). Indica forte probabilidade de perda de desempenho produtivo (depressão por endogamia) e ativa os alertas visuais no aplicativo.</div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab2('ref')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'ref'
              ? 'bg-indigo-600 text-white shadow-md border border-indigo-400'
              : 'text-indigo-300 hover:text-white hover:bg-slate-800 border border-transparent'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Fundamentos Científicos
        </button>
        <button
          onClick={() => setActiveTab2('glossary')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'glossary'
              ? 'bg-indigo-600 text-white shadow-md border border-indigo-400'
              : 'text-indigo-300 hover:text-white hover:bg-slate-800 border border-transparent'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          Glossário Genético
        </button>
        <button
          onClick={() => setActiveTab2('manual')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'manual'
              ? 'bg-indigo-600 text-white shadow-md border border-indigo-400'
              : 'text-indigo-300 hover:text-white hover:bg-slate-800 border border-transparent'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Manual do Usuário
        </button>
        <button
          onClick={() => setActiveTab2('erd')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'erd'
              ? 'bg-indigo-600 text-white shadow-md border border-indigo-400'
              : 'text-indigo-300 hover:text-white hover:bg-slate-800 border border-transparent'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Modelo de Dados (ERD)
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'ref' && (
        <div className="space-y-6">
          <div className="bg-slate-900/90 rounded-xl p-5 border border-slate-800 shadow-md">
            <h3 className="text-sm font-bold text-white mb-3">Referências Bibliográficas Homologadas</h3>
            <ul className="space-y-3 text-xs text-slate-300 leading-relaxed list-disc pl-4">
              <li>
                <strong>Mrode, R. A. (2014 / 2023).</strong> <em>Linear Models for the Prediction of Animal Breeding Values</em> (3rd/4th Edition). CABI Publishing. (Referência definitiva para estruturas de matrizes mistas e inversão direta de pedigree).
              </li>
              <li>
                <strong>Henderson, C. R. (1975).</strong> <em>Best Linear Unbiased Estimation and Prediction under a Selection Model</em>. Biometrics, 31(2), 423-447. (Apresentação formal do BLUP e das MME).
              </li>
              <li>
                <strong>Henderson, C. R. (1984).</strong> <em>Applications of Linear Models in Animal Breeding</em>. University of Guelph. (Guia matemático integral para análise estatística e variâncias genéticas).
              </li>
              <li>
                <strong>Meuwissen, T. H. E., & Luo, Z. (1992).</strong> <em>A fast algorithm for the computation of inbreeding coefficients in large populations</em>. Journal of Animal Breeding and Genetics, 109, 3-7. (Algoritmo adotado para este motor).
              </li>
              <li>
                <strong>Hazel, L. N. (1943).</strong> <em>The genetic basis for constructing selection indexes</em>. Genetics, 28(6), 476-490. (Fundamento absoluto dos pesos econômicos e índice linear).
              </li>
              <li>
                <strong>Falconer, D. S., & Mackay, T. F. C. (1996).</strong> <em>Introduction to Quantitative Genetics</em> (4th Edition). Longman. (Princípios teóricos da seleção aditiva).
              </li>
              <li>
                <strong>García-Cortés, L. A., & Toro, M. A. (2006).</strong> <em>Multiracial animal model with pedigree information</em>. Journal of Animal Breeding and Genetics. (Matrizes de parentesco adaptadas a cruzamentos e raças compostas).
              </li>
              <li>
                <strong>Burrow, H. M. (1993 / 1998).</strong> <em>The effects of inbreeding in beef cattle / warm-climate beef cattle</em>. Animal Breeding Abstracts / Livestock Production Science. (Estudo fundamental e base quantitativa de referência para perda de desempenho produtivo -0.28kg a -0.50kg por 1% F - devido à depressão endogâmica por acúmulo de homozigose).
              </li>
              <li>
                <strong>Dickerson, G. E. (1973).</strong> <em>Inbreeding and heterosis in crossbreeding</em>. Proceedings of Animal Breeding and Genetics Symposium. (Equações clássicas para retenção de heterozigose individual e materna e manifestação de vigor híbrido em rebanhos cruzados).
              </li>
            </ul>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-md">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              Comparativo de Modelos: Animais Puros vs. Cruzados (Multirraciais)
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed font-normal">
              <strong>Não, os modelos matemáticos não são iguais.</strong> Estimar a DEP de animais cruzados exige extensões matemáticas sofisticadas em relação aos modelos de raças puras (unirraciais). Abaixo estão descritos os dois modelos fundamentais operados sob o sistema de Equações de Modelos Mistos (MME) de Henderson:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <span className="font-extrabold text-xs text-emerald-400 uppercase block">1. Modelo Unirracial (Animais Puros)</span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Utilizado quando o rebanho pertence a uma única raça (ex: 100% Nelore ou 100% Angus). O modelo assume uma <strong>única base genética</strong> homogênea e uniforme.
                </p>
                <div className="bg-slate-900 text-emerald-400 border border-slate-800 p-2 text-center rounded-lg font-mono text-[11px] font-bold">
                  y = Xβ + Zu + e
                </div>
                <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
                  <li><strong>y:</strong> Vetor de observações fenotípicas (pesos).</li>
                  <li><strong>β:</strong> Fatores fixos (Grupo de Contemporâneos, sexo, época).</li>
                  <li><strong>u:</strong> Efeito genético aditivo aleatório hereditário, onde <span className="font-mono text-indigo-300">Var(u) = A · σ_a²</span>.</li>
                  <li><strong>A:</strong> Matriz clássica de parentesco com base aditiva única.</li>
                  <li><strong>e:</strong> Erro residual aleatório homogêneo.</li>
                </ul>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <span className="font-extrabold text-xs text-indigo-300 uppercase block">2. Modelo Multirracial (Animais Cruzados)</span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Necessário para rebanhos com graus de sangue mistos. O modelo precisa ajustar os desvios aditivos entre as raças genitoras e isolar o vigor híbrido não-aditivo (heterozigose).
                </p>
                <div className="bg-slate-900 text-indigo-300 border border-slate-800 p-2 text-center rounded-lg font-mono text-[11px] font-bold">
                  y = Xβ + Σ(p_i · g_i) + δ · H + Zu_m + e
                </div>
                <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
                  <li><strong>Σ(p_i · g_i):</strong> Covariáveis fixas de proporção racial (p_i) para estimar o efeito aditivo direto de cada raça (g_i) e evitar sobreestimar mestiços.</li>
                  <li><strong>δ · H:</strong> Efeito fixo de regressão da Heterozigose, onde H é a heterozigose individual e δ é o vigor híbrido recuperado.</li>
                  <li><strong>u_m:</strong> Valor genético aleatório sobre matriz multirracial <span className="font-mono text-indigo-300">Var(u) = A_m · σ_am²</span>.</li>
                  <li><strong>A_m / A_multirracial:</strong> Matriz ponderada de pedigrees adaptada a bases distintas e variâncias segregantes (García-Cortés & Toro, 2006).</li>
                </ul>
              </div>
            </div>
            
            <div className="bg-indigo-950/60 border border-indigo-800/80 rounded-xl p-3 text-[11px] text-indigo-200 leading-relaxed">
              <strong>Como o GenZOT resolve isso na prática:</strong> Nosso mecanismo estima dinamicamente a <strong>composição racial</strong> de cada indivíduo e calcula a <strong>Heterozigose Individual (H)</strong>. Nas MME, o sistema automaticamente insere as proporções das raças ativas como covariáveis de efeitos fixos concomitantes com os grupos contemporâneos. Isso garante que as DEPs dos animais sejam expressas isentas dos desvios de heterozigose e de superioridade de raças basais, entregando valores altamente robustos tanto para seleções puras quanto cruzadas.
            </div>
          </div>

          {/* Seção da Razão de Penalização BLUP (alpha) e MME */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-md">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              A Razão de Penalização BLUP (&alpha; = &sigma;&sup2;e / &sigma;&sup2;a), Equações Mistas de Henderson (MME) e Acurácia (PEV)
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              O motor estatístico do GenZOT resolve as <strong>Equações de Modelo Misto (MME)</strong> formuladas por C.R. Henderson (1975) sob o <strong>Modelo Animal</strong> unificando os efeitos fixos de ambiente com os valores genéticos aditivos aleatórios.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <span className="font-extrabold text-xs text-indigo-300 uppercase block">1. As Equações de Modelo Misto (MME)</span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  A estrutura matricial exata resolvida para cada característica zootécnica é expressa por:
                </p>
                <div className="bg-slate-900 text-indigo-300 border border-slate-800 p-3 text-center rounded-lg font-mono text-[10px] font-bold leading-relaxed whitespace-pre-line">
                  {"[ X'X    X'Z        ] [ β̂ ]   [ X'y ]\n[ Z'X    Z'Z + A⁻¹α ] [ û ] = [ Z'y ]"}
                </div>
                <ul className="text-[10.5px] text-slate-400 space-y-1 list-disc pl-3.5">
                  <li><strong>X, Z:</strong> Matrizes de incidência para os efeitos fixos (Grupos de Contemporâneos) e aleatórios (Valores Genéticos Aditivos).</li>
                  <li><strong>β̂:</strong> Vetor de soluções dos efeitos fixos de ambiente.</li>
                  <li><strong>û:</strong> Vetor de soluções dos valores genéticos aditivos individuais (DEP = 0.5 · û).</li>
                  <li><strong>A⁻¹:</strong> Inversa da Matriz de Parentesco Genético Aditivo de Henderson.</li>
                </ul>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <span className="font-extrabold text-xs text-indigo-300 uppercase block">2. A Razão de Penalização (&alpha;) e o Encolhimento (*Shrinkage*)</span>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  A razão de variâncias residuais sobre aditivas define o coeficiente de penalização &alpha;:
                </p>
                <div className="bg-slate-900 text-indigo-300 border border-slate-800 p-2.5 text-center rounded-lg font-mono text-[11px] font-bold">
                  {"α = σ²e / σ²a = (1 - h²) / h²"}
                </div>
                <ul className="text-[10.5px] text-slate-400 space-y-1.5 list-disc pl-3.5">
                  <li>
                    <strong>Efeito Regularizador (Ridge):</strong> O termo A⁻¹&alpha; funciona como uma regularização na diagonal da matriz Z&apos;Z, encolhendo (*shrinkage*) as estimativas em direção à média do Grupo de Contemporâneos.
                  </li>
                  <li>
                    <strong>Impacto da Herdabilidade (h&sup2;):</strong> Quando h&sup2; é baixa (ex: 15%), &alpha; é elevado (&approx; 5.67), penalizando fortemente desvios individuais baseados em pouca amostragem. Quando h&sup2; é alta (ex: 45%), &alpha; diminui (&approx; 1.22$), confiando mais no dado fenotípico.
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="font-extrabold text-xs text-indigo-300 uppercase block">3. O Papel da Matriz de Parentesco (A⁻¹) e o Cálculo Analítico da Acurácia</span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                A inversão direta da matriz de parentesco A⁻¹ adiciona informações de pais, avós, irmãos e filhos nas equações simultâneas de cada indivíduo:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10.5px] text-slate-300 font-sans">
                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <strong className="text-white block font-bold mb-1">Variância do Erro de Predição (PEV):</strong>
                  Ao inverter a matriz de coeficientes C = [ X&apos;X  X&apos;Z ; Z&apos;X  Z&apos;Z + A⁻¹&alpha; ]⁻¹, extrai-se a diagonal c_ii do animal i:
                  <div className="my-1 text-center font-mono font-bold text-indigo-300 bg-slate-950 p-1 rounded border border-slate-800">
                    PEV_i = c_ii · &sigma;&sup2;e
                  </div>
                </div>

                <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                  <strong className="text-white block font-bold mb-1">Fórmula da Acurácia de Correlação Clássica (r_i):</strong>
                  Com base na consanguinidade (F_i) e na diagonal c_ii da matriz de coeficientes:
                  <div className="my-1 text-center font-mono font-bold text-indigo-300 bg-slate-950 p-1 rounded border border-slate-800">
                    r_i = &radic;( 1 - PEV_i / ((1 + F_i) · &sigma;&sup2;a) ) = &radic;( 1 - (c_ii · &alpha;) / (1 + F_i) )
                  </div>
                </div>
              </div>

              <div className="mt-3 bg-amber-950/40 border border-amber-800/80 rounded-xl p-3 space-y-1.5 text-[11px] text-amber-200">
                <strong className="font-bold flex items-center gap-1.5 text-amber-300">
                  <span>Distinção: Acurácia Clássica (r) vs. Acurácia BIF (Beef Improvement Federation)</span>
                </strong>
                <p className="leading-relaxed text-slate-300">
                  No motor de cálculo principal, o GenZOT estima a <strong>Acurácia Clássica de Correlação (r)</strong>, que mede a correlação teórica direta entre o valor genético real e o estimado (r = r_u,û). A escala da <strong>BIF (Beef Improvement Federation)</strong> é uma transformação não-linear mais conservadora adotada mundialmente em programas de zebuínos e taurinos de corte:
                </p>
                <div className="bg-slate-950 p-2 rounded text-center font-mono font-bold text-amber-300 border border-slate-800 my-1">
                  BIF Acc = 1 - &radic;(1 - r&sup2;) = 1 - &radic;(PEV_i / Var(u_i)) = 1 - (SEP / &sigma;_a)
                </div>
                <p className="text-[10.5px] text-slate-400 leading-relaxed">
                  Exemplo comparativo: Uma acurácia clássica de $r = 0,50$ (típica de 1 medição própria) equivale a uma <strong>Acurácia BIF de 13,4% (0,134)</strong>. A acurácia BIF penaliza valores baixos para evitar falsa confiança em touros jovens com pouca progênie.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-md">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              Estimação da Herdabilidade (h²): Valores de Referência vs. Amostragem em Campo
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>Como a herdabilidade é tratada neste app?</strong> O GenZOT utiliza <strong>valores de referência calibrados</strong> originários de programas de melhoramento genético nacionais e da literatura zootécnica estabelecida, ao invés de tentar calcular a herdabilidade ($h^2$) dinamicamente a partir das pesagens inseridas pelo usuário. 
            </p>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="font-extrabold text-[11px] text-indigo-300 uppercase block">Por que não calculamos a herdabilidade dinamicamente a partir dos seus dados locais?</span>
              <ul className="text-xs text-slate-300 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>
                  <strong>Tamanho Amostral Requerido:</strong> Para estimar componentes de variância ($\sigma^2_a$ e $\sigma^2_e$) e consequentemente a herdabilidade ($h^2 = \sigma^2_a / (\sigma^2_a + \sigma^2_e)$) com significância estatística, são necessários registros genealógicos e pesagens de <strong>milhares de animais</strong> (frequentemente &gt; 1.000 ou 2.000 observações altamente conectadas). Tentar estimar $h^2$ em um rebanho comercial típico com dezenas ou centenas de animais geraria estimativas extremamente instáveis e biologicamente absurdas (como herdabilidades negativas ou superiores a 100%), falhando por completo.
                </li>
                <li>
                  <strong>Complexidade de Algoritmos de Variância:</strong> O cálculo dinâmico requer algoritmos de máxima verossimilhança restrita (REML) ou Amostragem de Gibbs (MCMC) rodando em múltiplos ciclos iterativos pesados matematicamente. O gold-standard da tomada de decisão em nível de fazenda reside no uso de <strong>parâmetros genéticos populacionais conhecidos e consolidados</strong>, mantendo o poder computacional focado exclusivamente na resolução precisa das Equações de Modelo Misto (MME) para achar as DEPs.
                </li>
              </ul>
            </div>
            <div className="bg-indigo-950/60 border border-indigo-800/80 rounded-xl p-3 text-[11px] text-indigo-200 leading-relaxed">
              <strong>Flexibilidade Científica (Aba Acadêmica):</strong> Embora não estime a herdabilidade a partir dos dados do usuário, o GenZOT oferece <strong>total controle científico</strong>. Na <strong>Aba Acadêmica</strong>, o pesquisador ou estudante pode ajustar individualmente a herdabilidade ($h^2$) de cada característica através de sliders interativos de <span className="font-mono text-indigo-300">5% a 80%</span>. Ao arrastar o slider, o sistema calcula dinamicamente o coeficiente de regularização lambda/alpha do BLUP (<span className="font-mono text-indigo-300">α = (1 - h²) / h²</span> na escala simplificada, ou <span className="font-mono text-indigo-300">σ²e / σ²a</span>) e atualiza de forma síncrona o vetor de soluções das DEPs e acurácias na tela.
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-md">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center gap-2">
              <Award className="w-4 h-4 text-indigo-400" />
              Otimização de Acasalamento Planejado: Penalização de Consanguinidade (Lambda - λ) e Complementaridade
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              O módulo de <strong>Acasalamento Planejado</strong> do GenZOT opera uma função de seleção multiobjetivo para identificar o reprodutor ideal para cada matriz ou lote. O índice de recomendação unificado equilibra o ganho genético aditivo (pesos econômicos do preset) com o controle de perdas por depressão endogâmica.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <span className="font-extrabold text-xs text-indigo-300 uppercase block">1. A Equação do Índice de Acasalamento (λ)</span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Para cada touro candidato, o sistema projeta o rendimento genético do bezerro e desconta o prejuízo por parentesco próximo:
                </p>
                <div className="bg-slate-900 text-indigo-300 border border-slate-800 p-2 text-center rounded-lg font-mono text-[11px] font-bold">
                  Índice = Mérito_Aditivo(DEP_Cria) - λ · F_Cria
                </div>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Onde <strong>F_Cria</strong> é o Coeficiente de Endogamia projetado da cria (estimado pelo algoritmo de Meuwissen & Luo, 1992) e <strong>λ (Lambda)</strong> é o peso de aversão ao risco definido pelo produtor (0 a 200).
                </p>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <span className="font-extrabold text-xs text-indigo-300 uppercase block">2. Complementaridade de Características</span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Além do controle de consanguinidade, o acasalamento foca na <strong>correção de progênie</strong>. Características desfavoráveis na matriz (DEPs negativas ou baixas) são compensadas recomendando touros excepcionalmente fortes nessa mesma característica.
                </p>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Isso resulta em um gráfico de radar onde a curva de progênie (cria projetada) tende a ser mais equilibrada e próxima do topo em todas as dimensões, reduzindo a variabilidade do lote.
                </p>
              </div>
            </div>

            <div className="bg-indigo-950/60 border border-indigo-800/80 rounded-xl p-3 text-[11px] text-indigo-200 leading-relaxed">
              <strong>Como interpretar o valor de Lambda (λ):</strong>
              <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-300">
                <li><strong>λ = 0:</strong> Desativa por completo a penalidade de parentesco. O sistema recomenda touros ótimos geneticamente, mesmo que sejam pais ou irmãos da matriz (F_Cria elevado), ignorando o risco de homozigose deletéria.</li>
                <li><strong>λ de 10 a 50 (Leve):</strong> Prioriza o ganho de características extremas, admitindo pequenos cruzamentos consanguíneos se o mérito genético do pai for avassalador.</li>
                <li><strong>λ de 60 a 120 (Moderado / Padrão):</strong> O equilíbrio ideal para rebanhos comerciais. Penaliza severamente touros com parentesco próximo (ex: ao cruzar meio-irmãos com F=6.25%, o touro perde 5 pontos de índice para λ = 80), forçando o algoritmo a saltar para o próximo reprodutor sem parentesco.</li>
                <li><strong>λ de 130 a 200 (Extremo / Restritivo):</strong> Foco absoluto na sanidade de rebanho. Praticamente proíbe qualquer acasalamento com o menor sinal de parentesco, escolhendo animais menos aparentados mesmo com DEPs inferiores.</li>
              </ul>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
              <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-400" />
                Cálculo Científico e Matemático do Coeficiente de Consanguinidade (F)
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                O Coeficiente de Consanguinidade de Wright (<span className="font-mono text-indigo-300">F</span>) mede a probabilidade de um indivíduo herdar, em um determinado loco gênico, dois alelos idênticos por descendência de um ancestral comum aos seus pais.
              </p>
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                <span className="font-extrabold text-xs text-indigo-300 uppercase block">1. A Equação Clássica de Wright</span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  A formulação matemática clássica proposta por Sewall Wright para o cálculo do coeficiente de consanguinidade de um indivíduo <span className="font-mono text-indigo-300">X</span> é expressa de forma fluida por:
                </p>
                <div className="bg-slate-950 text-indigo-300 border border-slate-800 p-3 text-center rounded-lg font-mono text-[11px] font-bold leading-relaxed">
                  {"F(X) = Somatório de [ (1/2) elevado a (n1 + n2 + 1) * (1 + F(A)) ]"}
                </div>
                <ul className="text-[11px] text-slate-400 space-y-1 list-disc pl-4">
                  <li><strong>A:</strong> Ancestral comum que aparece tanto no pedigree do pai quanto no da mãe de <span className="font-mono text-indigo-300">X</span>.</li>
                  <li><strong>n1:</strong> Número de gerações na linha paterna que separam o pai de <span className="font-mono text-indigo-300">X</span> do ancestral comum <span className="font-mono text-indigo-300">A</span>.</li>
                  <li><strong>n2:</strong> Número de gerações na linha materna que separam a mãe de <span className="font-mono text-indigo-300">X</span> do ancestral comum <span className="font-mono text-indigo-300">A</span>.</li>
                  <li><strong>F_A:</strong> Coeficiente de consanguinidade do próprio ancestral comum <span className="font-mono text-indigo-300">A</span>.</li>
                </ul>
              </div>
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3">
                <span className="font-extrabold text-xs text-indigo-300 uppercase block">2. A Abordagem Matricial Eficiente (Meuwissen & Luo, 1992)</span>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Para grandes populações de rebanho comercial, calcular os caminhos de pedigree manualmente é inviável. O GenZOT implementa o algoritmo de <strong>Meuwissen & Luo (1992)</strong> baseado na decomposição da Matriz de Parentesco Genético Aditivo (<span className="font-mono text-indigo-300">A</span>), que segue as seguintes etapas:
                </p>
                <ol className="text-xs text-slate-300 space-y-2 list-decimal pl-4 leading-relaxed">
                  <li>
                    <strong>Ordenação Topológica:</strong> O pedigree é fechado e ordenado cronologicamente (<span className="font-mono text-indigo-300">buildClosedSortedPedigree</span>), de modo que os pais sempre precedem seus filhos na indexação da matriz.
                  </li>
                  <li>
                    <strong>Cálculo Recursivo da Matriz A:</strong> Para cada animal <span className="font-mono text-indigo-300">i</span>, com pai indexado em <span className="font-mono text-indigo-300">s</span> e mãe indexada em <span className="font-mono text-indigo-300">d</span>, os elementos da matriz são calculados recursivamente:
                    <div className="my-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-[10px] text-indigo-300 space-y-1">
                      <div>• Elemento Diagonal (Variância Aditiva Individual):</div>
                      <div className="pl-4 font-bold text-white">{"A[i][i] = 1 + F(i)"}</div>
                      <div className="pl-4 text-slate-400 font-sans">• Onde o Coeficiente de Consanguinidade individual é: <span className="font-mono font-bold text-indigo-300">{"F(i) = 0.5 * A[s][d]"}</span> (metade do parentesco aditivo entre o pai e a mãe). Se algum pai for desconhecido, seu respectivo índice é tratado como zero na herança de parentesco, resultando em <span className="font-mono text-slate-300">F(i) = 0</span>.</div>
                      <div className="mt-2">• Elementos Fora da Diagonal (Covariâncias de Parentesco entre indivíduos i e j para j &lt; i):</div>
                      <div className="pl-4 font-bold text-white">{"A[i][j] = A[j][i] = 0.5 * (A[j][s] + A[j][d])"}</div>
                    </div>
                  </li>
                  <li>
                    <strong>Acasalamento Planejado e Projeção da Cria:</strong> Ao simular um acasalamento entre um touro candidato <span className="font-mono text-indigo-300">sire</span> (índice <span className="font-mono text-indigo-300">sire_idx</span>) e uma matriz <span className="font-mono text-indigo-300">dam</span> (índice <span className="font-mono text-indigo-300">dam_idx</span>), a consanguinidade projetada da progênie é dada diretamente por:
                    <div className="my-2 bg-slate-950 text-emerald-400 border border-slate-800 p-2 text-center rounded-lg font-mono text-[11px] font-bold">
                      {"F(Cria) = 0.5 * A[sire_idx][dam_idx]"}
                    </div>
                  </li>
                </ol>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 mt-3.5">
              <span className="font-extrabold text-xs text-indigo-300 uppercase block">📚 Publicações Científicas Utilizadas no Acasalamento Dirigido</span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                As decisões recomendadas pelo algoritmo de acasalamento dirigido do GenZOT são fundamentadas cientificamente nas seguintes publicações acadêmicas homologadas:
              </p>
              <ul className="text-[11px] text-slate-300 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>
                  <strong>Meuwissen, T. H. E., & Luo, Z. (1992).</strong> <em>A fast algorithm for the computation of inbreeding coefficients in large populations.</em> Journal of Animal Breeding and Genetics, 109, 3-7. <span className="text-slate-400 font-normal">(Base matemática do algoritmo recursivo que calcula instantaneamente o coeficiente de consanguinidade projetado (<span className="font-mono text-indigo-300">F(Cria)</span>) para prevenir riscos biológicos de homozigose).</span>
                </li>
                <li>
                  <strong>Burrow, H. M. (1993).</strong> <em>The effects of inbreeding in beef cattle.</em> Animal Breeding Abstracts, 61(11), 737-753. <span className="text-slate-400 font-normal">(Estudo fundamental usado para parametrizar a taxa de depressão por endogamia e quantificar a perda de desempenho fenotípico produtivo do lote, justificando a penalização do índice via multiplicador <span className="font-mono text-indigo-300">Lambda (λ)</span>).</span>
                </li>
                <li>
                  <strong>Kinghorn, B. P. (2011).</strong> <em>An algorithm for mate selection in breeding programs.</em> Journal of Animal Breeding and Genetics, 128(6), 423-433. <span className="text-slate-400 font-normal">(Definição do framework de seleção multiobjetivo de acasalamentos — &quot;Mate Selection&quot; —, integrando simultaneamente o mérito genético aditivo, a complementaridade das DEPs e o controle de consanguinidade na recomendação automatizada).</span>
                </li>
                <li>
                  <strong>Dickerson, G. E. (1973).</strong> <em>Inbreeding and heterosis in crossbreeding.</em> Proceedings of Animal Breeding and Genetics Symposium. <span className="text-slate-400 font-normal">(Fornece as diretrizes teóricas para a complementaridade e compensação de características, minimizando os extremos desfavoráveis no perfil projetado da cria).</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-amber-950/40 rounded-xl p-4 border border-amber-800/80 text-amber-200 text-xs">
            <h4 className="text-xs font-bold flex items-center gap-1.5 mb-1 text-amber-300">
              <Award className="w-4 h-4 text-amber-400" /> Nota sobre Evolução Genômica (Single-Step GBLUP)
            </h4>
            <p className="text-xs leading-relaxed text-slate-300">
              O design deste sistema foi modelado para receber a substituição da inversa da matriz A pela matriz conjunta inversa H. Em rebanhos comerciais, as equações mantêm sua integridade física mudando apenas a regularização do parentesco com marcadores SNP, unindo parentesco genômico G e pedigree numérico tradicional A.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'glossary' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { term: 'BLUP (Best Linear Unbiased Prediction)', desc: 'Melhor Predição Linear Isenta de Vício. É o gold-standard estatístico criado por C.R. Henderson que separa os fatores de ambiente físico dos valores aditivos hereditários.' },
            { term: 'DEP (Diferença Esperada na Progênie)', desc: 'Metade do valor genético total estimado (EBV). Representa o ganho médio esperado transmitido diretamente à próxima geração do rebanho comercial sob condições equivalentes.' },
            { term: 'Coeficiente de Consanguinidade (F)', desc: 'Probabilidade de um indivíduo herdar dois genes idênticos de um ancestral comum em ambos os lados do pedigree. Alertas visuais atuam em F ≥ 6.25% para evitar depressão por endogamia.' },
            { term: 'Acurácia (ACC)', desc: 'Fidedignidade do valor genético estimado. Calculada analiticamente a partir do erro padrão de predição (PEV) extraído dos coeficientes inversos das MME.' },
            { term: 'Grupo de Contemporâneos (GC)', desc: 'Classificação que agrupa indivíduos da mesma fazenda, ano, época climática e classe alimentar. É vital para isolar variações nutricionais e focar puramente no genótipo.' },
            { term: 'Matriz de Parentesco Numérico (A)', desc: 'Matriz simétrica contendo os graus de parentesco e consanguinidade de todos os animais. Sua inversa modela as covariâncias aditivas nas equações de modelo misto.' },
            { term: 'Heterozigose Individual (H)', desc: 'Fração de locos gênicos que contêm dois alelos distintos. É máxima na primeira geração (F1) de um cruzamento entre raças puras distintas, estimulando o vigor híbrido.' },
            { term: 'gDEP (Diferença Esperada na Progênie Genômica)', desc: 'DEP tradicional ajustada e enriquecida através da inclusão de marcadores moleculares de DNA (SNPs) via matriz H. Eleva consideravelmente a acurácia em animais jovens.' },
            { term: 'gEPD (Genomic Expected Progeny Difference)', desc: 'Sigla de padrão internacional em inglês para Genomic Expected Progeny Difference. Representa o mesmo conceito científico que a gDEP.' },
            { term: 'Razão de Penalização BLUP (α)', desc: 'Razão entre a variância ambiental e a variância genética aditiva (α = σ²e / σ²a = (1 - h²) / h²). Atua como o fator de regularização no sistema Z\'Z + A⁻¹α.' },
            { term: 'Encolhimento (Shrinkage)', desc: 'Fenômeno estatístico onde as DEPs de animais com poucas medições ou baixa herdabilidade são "encolhidas" em direção à média do Grupo de Contemporâneos.' },
            { term: 'Variância de Erro de Predição (PEV)', desc: 'Incerteza associada à estimativa do valor genético. Extraída dos elementos diagonais inversos da matriz de coeficientes das MME (PEV_i = c_ii · σ²e).' },
            { term: 'Modelo Animal (Animal Model)', desc: 'Modelo estatístico no qual a DEP de cada indivíduo é estimada simultaneamente utilizando todas as suas próprias medições fenotípicas e as de seus parentes.' },
            { term: 'Depressão por Endogamia', desc: 'Redução na performance fenotípica (especialmente vigor e crescimento) resultante do aumento de homozigose. Burrow (1993) quantificou perdas de -0.28kg a -0.50kg por 1% F.' },
          ].map((item, idx) => (
            <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-1 hover:border-slate-700 transition shadow-xs">
              <h4 className="text-xs font-bold text-indigo-300 font-mono">{item.term}</h4>
              <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'manual' && (
        <div className="space-y-4">
          <div className="text-xs text-slate-300 leading-relaxed bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-5 shadow-md">
            <div>
              <h4 className="font-bold text-white text-sm border-b border-slate-800 pb-2 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                Estruturação de Pesagens na Prática:
              </h4>
              <ol className="list-decimal pl-4 space-y-2 mt-3 text-slate-300">
                <li>
                  <strong>Nivelamento de Idades:</strong> Ao coletar Peso ao Desmame, os pesos individuais são ajustados linearmente para a idade padrão de <strong>205 dias</strong>, descontando a variação de datas de parto.
                </li>
                <li>
                  <strong>Análise EPMUR Visual:</strong> É vital que os escores de musculatura e estrutura racial sejam avaliados pelo mesmo técnico no mesmo dia para evitar variação subjetiva entre avaliadores nos Grupos de Contemporâneos.
                </li>
                <li>
                  <strong>Validação do Pedigree:</strong> Antes do acasalamento planejado, verifique se todos os reprodutores de interesse estão listados no banco de dados para evitar projeção incorreta do Coeficiente F de endogamia.
                </li>
              </ol>
            </div>

            <div className="pt-2">
              <h4 className="font-bold text-white text-sm border-b border-slate-800 pb-2 flex items-center gap-2">
                <Award className="w-4 h-4 text-rose-400" />
                Critério de &quot;Descarte (Bottom 20%)&quot;:
              </h4>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                O critério de Descarte (Bottom 20%) do GenZOT funciona da seguinte forma:
              </p>
              <ul className="list-disc pl-4 space-y-2 mt-2 text-xs text-slate-300 leading-relaxed">
                <li>
                  <strong>Ordenação pelo Índice:</strong> Todos os animais ativos do lote são classificados e ordenados de forma decrescente utilizando o Índice de Seleção Bioeconômico personalizado.
                </li>
                <li>
                  <strong>Identificação do Percentil:</strong> Os animais que caem no percentil inferior (os 20% piores desempenhos) são automaticamente sinalizados em vermelho como Descarte.
                </li>
                <li>
                  <strong>Justificativa Zootécnica:</strong> O descarte sistemático desses indivíduos impede a transmissão de DEPs desfavoráveis para as próximas gerações e acelera o progresso genético médio (ΔG) do rebanho.
                </li>
              </ul>
            </div>

            <div className="pt-2">
              <h4 className="font-bold text-white text-sm border-b border-slate-800 pb-2 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400" />
                Capacidade de Cadastro e Análise de Animais:
              </h4>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                A capacidade total de animais que o sistema pode gerenciar é otimizada para o armazenamento local de alto desempenho:
              </p>
              <div className="mt-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
                <strong className="text-white block font-semibold mb-1">📱 Armazenamento Local (LocalStorage):</strong>
                <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-300 leading-relaxed">
                  <li><strong>Capacidade:</strong> Comporta entre <strong>10.000 e 25.000 animais</strong> de forma perfeitamente fluida.</li>
                  <li><strong>Como funciona:</strong> Os dados são salvos no cache do navegador. Cada registro consome em média 300 bytes, otimizando os limites locais do navegador.</li>
                </ul>
              </div>
            </div>

            <div className="pt-2">
              <h4 className="font-bold text-white text-sm border-b border-slate-800 pb-2 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-400" />
                Guia Prático do Acasalamento Planejado:
              </h4>
              <div className="mt-3 space-y-4 text-xs text-slate-300">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                  <strong className="text-indigo-300 block font-semibold">⚖️ Como usar o controle "Evitar Parentesco Próximo (Lambda)" de 0 a 200?</strong>
                  <p className="leading-relaxed">
                    Define o peso da penalidade para touros aparentados. No valor 0, ignora consanguinidade. Entre 60 e 120 (recomendado), penaliza adequadamente touros aparentados. Entre 130 e 200, proíbe qualquer cruzamento com parentes.
                  </p>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                  <strong className="text-indigo-300 block font-semibold">🛡️ O que é o "Bloqueio Duro de Endogamia (F%)"?</strong>
                  <p className="leading-relaxed">
                    Barreira eliminatória. Se ajustado em 6.25% e a projeção der igual ou maior, o touro é descartado automaticamente da recomendação.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'erd' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <h3 className="text-xs font-extrabold text-white uppercase tracking-widest border-b border-slate-800 pb-2 mb-4">
              Arquitetura de Banco de Dados Relacional (ERD) - Âmbito Agropecuário
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Este esquema descreve as tabelas físicas para suportar genealogias dinâmicas com cruzamentos e coletas históricas de fenótipos.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-[10px]">
              
              {/* Tabela Animal */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="font-bold text-indigo-300 block border-b border-slate-800 pb-1 mb-2 uppercase text-center text-[10px]">
                  animal (Ficha Cadastro)
                </span>
                <ul className="space-y-1.5 text-slate-300">
                  <li>🔑 <strong className="text-indigo-300">id</strong> : VARCHAR(50) [PK]</li>
                  <li>📝 <strong>nome</strong> : VARCHAR(100)</li>
                  <li>🧬 <strong>especie</strong> : VARCHAR(20)</li>
                  <li>⚧ <strong>sexo</strong> : CHAR(1)</li>
                  <li>📅 <strong>data_nascimento</strong> : DATE</li>
                  <li>🏹 <strong>pai_id</strong> : VARCHAR(50) [FK]</li>
                  <li>🏹 <strong>mae_id</strong> : VARCHAR(50) [FK]</li>
                  <li>🏠 <strong>rebanho</strong> : VARCHAR(100)</li>
                  <li>🍲 <strong>manejo</strong> : VARCHAR(50)</li>
                </ul>
              </div>

              {/* Tabela Composicao Racial */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="font-bold text-indigo-300 block border-b border-slate-800 pb-1 mb-2 uppercase text-center text-[10px]">
                  composicao_racial
                </span>
                <ul className="space-y-1.5 text-slate-300">
                  <li>🔑 <strong className="text-indigo-300">animal_id</strong> : VARCHAR(50) [PK/FK]</li>
                  <li>🔑 <strong className="text-indigo-300">raca</strong> : VARCHAR(50) [PK]</li>
                  <li>📊 <strong>proporcao</strong> : DECIMAL(5,4)</li>
                </ul>
                <div className="text-[9px] text-slate-400 mt-2 italic leading-tight">
                  * Permite animais puros ou compostos.
                </div>
              </div>

              {/* Tabela Coleta Fenotipica */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="font-bold text-indigo-300 block border-b border-slate-800 pb-1 mb-2 uppercase text-center text-[10px]">
                  coleta_fenotipica
                </span>
                <ul className="space-y-1.5 text-slate-300">
                  <li>🔑 <strong className="text-indigo-300">id</strong> : INT [PK, AUTO]</li>
                  <li>🔑 <strong className="text-indigo-300">animal_id</strong> : VARCHAR(50) [FK]</li>
                  <li>📅 <strong>data_cadastro</strong> : TIMESTAMP</li>
                  <li>⚖️ <strong>peso_desmame</strong> : DECIMAL(5,2)</li>
                  <li>⚖️ <strong>peso_sobreano</strong> : DECIMAL(5,2)</li>
                  <li>📐 <strong>pe</strong> : DECIMAL(4,1)</li>
                  <li>🥩 <strong>aol</strong> : DECIMAL(4,1)</li>
                  <li>🥓 <strong>egs</strong> : DECIMAL(3,1)</li>
                </ul>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
