import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { 
  X, Filter, Download, Printer, Search, TrendingUp, Percent, Dna, 
  Layers, CheckSquare, Square, FileText, Info, Award, UserCheck,
  RefreshCw, Copy, Check, ArrowUpDown, Sliders, ShieldAlert, Sparkles
} from 'lucide-react';
import { Animal, SelectionIndexConfig, Species } from '../types';
import { calculateSelectionIndex } from '../utils/math';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  animals: Animal[];
  indexConfig: SelectionIndexConfig;
  evaluationEstimates: { [trait: string]: { [id: string]: { dep: number; acc: number } } };
  currentSpecies: Species;
}

export default function ReportModal({
  isOpen,
  onClose,
  animals,
  indexConfig,
  evaluationEstimates,
  currentSpecies
}: ReportModalProps) {
  if (!isOpen) return null;

  // Preset Report Mode
  const [reportPreset, setReportPreset] = useState<'geral' | 'touros_matrizes' | 'consanguinidade' | 'fenotipos' | 'custom'>('geral');

  // Search and Filter states
  const [sexFilter, setSexFilter] = useState<'M' | 'F' | 'all'>('all');
  const [generationFilter, setGenerationFilter] = useState<'all' | 'founders' | 'descendants'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Sorting controls
  const [sortBy, setSortBy] = useState<'index' | 'inbreeding' | 'heterozygosity' | 'id' | 'name' | 'birthYear' | 'depDesmame' | 'depSobreano' | 'depPE' | 'depAOL' | 'depEGS'>('index');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [copied, setCopied] = useState(false);

  // Dynamic collections based on actual data
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    animals.forEach(a => {
      if (a.birthYear) years.add(a.birthYear);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [animals]);

  const availableHerds = useMemo(() => {
    const herds = new Set<string>();
    animals.forEach(a => {
      if (a.rebanho) herds.add(a.rebanho);
    });
    return Array.from(herds).sort();
  }, [animals]);

  const availableBreeds = useMemo(() => {
    const breeds = new Set<string>();
    animals.forEach(a => {
      Object.keys(a.breedComp || {}).forEach(bName => breeds.add(bName));
    });
    return Array.from(breeds).sort();
  }, [animals]);

  const [yearFilter, setYearFilter] = useState<string>('all');
  const [herdFilter, setHerdFilter] = useState<string>('all');
  const [breedFilter, setBreedFilter] = useState<string>('all');
  const [inbreedingFilter, setInbreedingFilter] = useState<string>('all');
  const [rankFilter, setRankFilter] = useState<string>('all');

  // Column Visibility Toggles
  const [columns, setColumns] = useState({
    id: true,
    name: true,
    species: false,
    sex: true,
    sireDam: true,
    birthDate: true,
    rebanho: true,
    manejo: true,
    rfid: false,
    breedComp: true,
    inbreeding: true,
    heterozygosity: true,
    depDesmame: true,
    accDesmame: false,
    depSobreano: true,
    accSobreano: false,
    depPE: true,
    accPE: false,
    depAOL: true,
    accAOL: false,
    depEGS: true,
    accEGS: false,
    index: true
  });

  // Toggle helper
  const toggleColumn = (key: keyof typeof columns) => {
    setColumns(prev => ({ ...prev, [key]: !prev[key] }));
    setReportPreset('custom');
  };

  // Preset Selection Helper
  const applyPreset = (preset: 'geral' | 'touros_matrizes' | 'consanguinidade' | 'fenotipos') => {
    setReportPreset(preset);
    if (preset === 'geral') {
      setColumns({
        id: true, name: true, species: false, sex: true, sireDam: true, birthDate: true,
        rebanho: true, manejo: true, rfid: false, breedComp: true, inbreeding: true,
        heterozygosity: true, depDesmame: true, accDesmame: false, depSobreano: true,
        accSobreano: false, depPE: true, accPE: false, depAOL: true, accAOL: false,
        depEGS: true, accEGS: false, index: true
      });
      setSortBy('index');
      setSortOrder('desc');
      setInbreedingFilter('all');
      setRankFilter('all');
    } else if (preset === 'touros_matrizes') {
      setColumns({
        id: true, name: true, species: false, sex: true, sireDam: true, birthDate: false,
        rebanho: true, manejo: true, rfid: true, breedComp: true, inbreeding: false,
        heterozygosity: false, depDesmame: true, accDesmame: true, depSobreano: true,
        accSobreano: true, depPE: true, accPE: true, depAOL: true, accAOL: true,
        depEGS: true, accEGS: true, index: true
      });
      setSortBy('index');
      setSortOrder('desc');
      setRankFilter('top25');
    } else if (preset === 'consanguinidade') {
      setColumns({
        id: true, name: true, species: false, sex: true, sireDam: true, birthDate: true,
        rebanho: true, manejo: false, rfid: false, breedComp: true, inbreeding: true,
        heterozygosity: true, depDesmame: false, accDesmame: false, depSobreano: false,
        accSobreano: false, depPE: false, accPE: false, depAOL: false, accAOL: false,
        depEGS: false, accEGS: false, index: true
      });
      setSortBy('inbreeding');
      setSortOrder('desc');
      setInbreedingFilter('inbred');
    } else if (preset === 'fenotipos') {
      setColumns({
        id: true, name: true, species: false, sex: true, sireDam: true, birthDate: true,
        rebanho: true, manejo: true, rfid: false, breedComp: true, inbreeding: false,
        heterozygosity: false, depDesmame: true, accDesmame: false, depSobreano: true,
        accSobreano: false, depPE: true, accPE: false, depAOL: true, accAOL: false,
        depEGS: true, accEGS: false, index: true
      });
      setSortBy('index');
      setSortOrder('desc');
    }
  };

  // Helper to fetch DEP of animal
  const getDEP = (animalId: string, trait: string): number => {
    return evaluationEstimates[trait]?.[animalId]?.dep ?? 0;
  };

  const getAcc = (animalId: string, trait: string): number => {
    return evaluationEstimates[trait]?.[animalId]?.acc ?? 0;
  };

  // Compute Selection Index scores for all animals first
  const animalsWithScores = useMemo(() => {
    return animals.map(a => {
      const score = calculateSelectionIndex(a, indexConfig, evaluationEstimates);
      return {
        ...a,
        selectionIndexScore: score
      };
    });
  }, [animals, indexConfig, evaluationEstimates]);

  // Calculate full population average for Rank Filtering
  const avgIndexScore = useMemo(() => {
    if (animalsWithScores.length === 0) return 100;
    const sum = animalsWithScores.reduce((acc, a) => acc + a.selectionIndexScore, 0);
    return sum / animalsWithScores.length;
  }, [animalsWithScores]);

  // Sorting threshold for Top Percentiles
  const percentileThresholds = useMemo(() => {
    const sortedScores = [...animalsWithScores]
      .map(a => a.selectionIndexScore)
      .sort((a, b) => b - a);
    
    if (sortedScores.length === 0) return { top10: 100, top25: 100, top50: 100 };
    
    const getAtPercentile = (p: number) => {
      const idx = Math.floor(sortedScores.length * p);
      return sortedScores[Math.min(idx, sortedScores.length - 1)];
    };

    return {
      top10: getAtPercentile(0.10),
      top25: getAtPercentile(0.25),
      top50: getAtPercentile(0.50)
    };
  }, [animalsWithScores]);

  // Filtered Animals selection
  const filteredAnimals = useMemo(() => {
    return animalsWithScores.filter(a => {
      // 1. Sex Filter
      if (sexFilter !== 'all' && a.sex !== sexFilter) return false;

      // 2. Generation / Founders Check
      if (generationFilter === 'founders') {
        const hasSire = a.sireId && a.sireId !== '0' && a.sireId !== '';
        const hasDam = a.damId && a.damId !== '0' && a.damId !== '';
        if (hasSire || hasDam) return false;
      } else if (generationFilter === 'descendants') {
        const hasSire = a.sireId && a.sireId !== '0' && a.sireId !== '';
        const hasDam = a.damId && a.damId !== '0' && a.damId !== '';
        if (!hasSire && !hasDam) return false;
      }

      // 3. Year Filter
      if (yearFilter !== 'all' && a.birthYear.toString() !== yearFilter) return false;

      // 4. Herd Filter
      if (herdFilter !== 'all' && a.rebanho !== herdFilter) return false;

      // 5. Breed Filter
      if (breedFilter !== 'all') {
        const share = a.breedComp?.[breedFilter] || 0;
        if (share === 0) return false;
      }

      // 6. Inbreeding Filter
      const fValue = a.f_inbreeding || 0;
      if (inbreedingFilter === 'zero' && fValue > 0) return false;
      if (inbreedingFilter === 'inbred' && fValue === 0) return false;
      if (inbreedingFilter === 'moderate' && fValue < 0.03125) return false;
      if (inbreedingFilter === 'high' && fValue < 0.0625) return false;
      if (inbreedingFilter === 'critical' && fValue < 0.125) return false;

      // 7. Rank Selection Index Filter
      const indexScore = a.selectionIndexScore;
      if (rankFilter === 'top10' && indexScore < percentileThresholds.top10) return false;
      if (rankFilter === 'top25' && indexScore < percentileThresholds.top25) return false;
      if (rankFilter === 'top50' && indexScore < percentileThresholds.top50) return false;
      if (rankFilter === 'below_avg' && indexScore >= avgIndexScore) return false;

      // 8. Free text search query (ID or Name or Management Group)
      if (searchQuery.trim() !== '') {
        const search = searchQuery.toLowerCase();
        const matchesId = a.id.toLowerCase().includes(search);
        const matchesName = a.name.toLowerCase().includes(search);
        const matchesManejo = a.manejo.toLowerCase().includes(search);
        const matchesRebanho = a.rebanho.toLowerCase().includes(search);
        const matchesSire = (a.sireId || '').toLowerCase().includes(search);
        const matchesDam = (a.damId || '').toLowerCase().includes(search);
        if (!matchesId && !matchesName && !matchesManejo && !matchesRebanho && !matchesSire && !matchesDam) return false;
      }

      return true;
    });
  }, [
    animalsWithScores, sexFilter, generationFilter, 
    yearFilter, herdFilter, breedFilter, inbreedingFilter, rankFilter, 
    searchQuery, percentileThresholds, avgIndexScore
  ]);

  // Sorted Animals selection
  const sortedAnimals = useMemo(() => {
    const list = [...filteredAnimals];
    list.sort((a, b) => {
      let valA: number | string = 0;
      let valB: number | string = 0;

      switch (sortBy) {
        case 'index':
          valA = a.selectionIndexScore;
          valB = b.selectionIndexScore;
          break;
        case 'inbreeding':
          valA = a.f_inbreeding || 0;
          valB = b.f_inbreeding || 0;
          break;
        case 'heterozygosity':
          valA = a.heterozygosity || 0;
          valB = b.heterozygosity || 0;
          break;
        case 'id':
          valA = a.id;
          valB = b.id;
          break;
        case 'name':
          valA = a.name;
          valB = b.name;
          break;
        case 'birthYear':
          valA = a.birthYear || 0;
          valB = b.birthYear || 0;
          break;
        case 'depDesmame':
          valA = getDEP(a.id, 'pesoDesmame');
          valB = getDEP(b.id, 'pesoDesmame');
          break;
        case 'depSobreano':
          valA = getDEP(a.id, 'pesoSobreano');
          valB = getDEP(b.id, 'pesoSobreano');
          break;
        case 'depPE':
          valA = getDEP(a.id, 'pe');
          valB = getDEP(b.id, 'pe');
          break;
        case 'depAOL':
          valA = getDEP(a.id, 'aol');
          valB = getDEP(b.id, 'aol');
          break;
        case 'depEGS':
          valA = getDEP(a.id, 'egs');
          valB = getDEP(b.id, 'egs');
          break;
      }

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortOrder === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
    });
    return list;
  }, [filteredAnimals, sortBy, sortOrder]);

  // Dynamic Statistics of the current selection
  const statistics = useMemo(() => {
    const total = sortedAnimals.length;
    if (total === 0) {
      return {
        total: 0,
        avgF: 0,
        avgH: 0,
        avgIndex: 100,
        avgDepDesmame: 0,
        avgDepSobreano: 0,
        avgDepPE: 0,
        avgDepAOL: 0,
        avgDepEGS: 0,
        malePercent: 0,
        femalePercent: 0,
        highInbreedingCount: 0
      };
    }

    let sumF = 0;
    let sumH = 0;
    let sumIndex = 0;
    let sumDepDesmame = 0;
    let sumDepSobreano = 0;
    let sumDepPE = 0;
    let sumDepAOL = 0;
    let sumDepEGS = 0;
    let malesCount = 0;
    let highInbred = 0;

    sortedAnimals.forEach(a => {
      const fVal = a.f_inbreeding || 0;
      sumF += fVal;
      sumH += a.heterozygosity || 0;
      sumIndex += a.selectionIndexScore;
      sumDepDesmame += getDEP(a.id, 'pesoDesmame');
      sumDepSobreano += getDEP(a.id, 'pesoSobreano');
      sumDepPE += getDEP(a.id, 'pe');
      sumDepAOL += getDEP(a.id, 'aol');
      sumDepEGS += getDEP(a.id, 'egs');
      if (a.sex === 'M') malesCount++;
      if (fVal > 0.0625) highInbred++;
    });

    return {
      total,
      avgF: (sumF / total) * 100,
      avgH: (sumH / total) * 100,
      avgIndex: sumIndex / total,
      avgDepDesmame: sumDepDesmame / total,
      avgDepSobreano: sumDepSobreano / total,
      avgDepPE: sumDepPE / total,
      avgDepAOL: sumDepAOL / total,
      avgDepEGS: sumDepEGS / total,
      malePercent: (malesCount / total) * 100,
      femalePercent: ((total - malesCount) / total) * 100,
      highInbreedingCount: highInbred
    };
  }, [sortedAnimals]);

  // Copy table content to Clipboard
  const handleCopyToClipboard = () => {
    if (sortedAnimals.length === 0) return;
    const headers = [];
    if (columns.id) headers.push('ID');
    if (columns.name) headers.push('Nome');
    if (columns.sex) headers.push('Sexo');
    if (columns.sireDam) headers.push('Pai / Mãe');
    if (columns.rebanho) headers.push('Rebanho');
    if (columns.manejo) headers.push('Manejo');
    if (columns.inbreeding) headers.push('F (%)');
    if (columns.heterozygosity) headers.push('H (%)');
    if (columns.depDesmame) headers.push('DEP Desmame');
    if (columns.depSobreano) headers.push('DEP Sobreano');
    if (columns.depPE) headers.push('DEP PE');
    if (columns.depAOL) headers.push('DEP AOL');
    if (columns.depEGS) headers.push('DEP EGS');
    if (columns.index) headers.push('Índice Hazel');

    const rows = sortedAnimals.map(a => {
      const r = [];
      if (columns.id) r.push(a.id);
      if (columns.name) r.push(a.name);
      if (columns.sex) r.push(a.sex === 'M' ? 'Macho' : 'Fêmea');
      if (columns.sireDam) r.push(`${a.sireId || '-'} x ${a.damId || '-'}`);
      if (columns.rebanho) r.push(a.rebanho);
      if (columns.manejo) r.push(a.manejo);
      if (columns.inbreeding) r.push(((a.f_inbreeding || 0) * 100).toFixed(2));
      if (columns.heterozygosity) r.push(((a.heterozygosity || 0) * 100).toFixed(2));
      if (columns.depDesmame) r.push(getDEP(a.id, 'pesoDesmame').toFixed(3));
      if (columns.depSobreano) r.push(getDEP(a.id, 'pesoSobreano').toFixed(3));
      if (columns.depPE) r.push(getDEP(a.id, 'pe').toFixed(3));
      if (columns.depAOL) r.push(getDEP(a.id, 'aol').toFixed(3));
      if (columns.depEGS) r.push(getDEP(a.id, 'egs').toFixed(3));
      if (columns.index) r.push(a.selectionIndexScore.toFixed(2));
      return r.join('\t');
    });

    const text = [headers.join('\t'), ...rows].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Export dynamically to EXCEL (Multi-Sheet Workbook)
  const exportToExcel = () => {
    if (sortedAnimals.length === 0) {
      alert("Nenhum animal filtrado para exportar!");
      return;
    }

    const stamp = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').slice(0, 19);
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Resumo Executivo
    const summaryRows = [
      ["GenZOT - CENTRO DE RELATÓRIOS E AVALIAÇÃO GENÉTICA DE ANIMIS"],
      ["Universidade Federal de Santa Maria (UFSM)"],
      ["Emitido em:", new Date().toLocaleString('pt-BR')],
      [],
      ["PARAMETROS E FILTROS APLICADOS"],
      ["Modo de Relatório:", reportPreset.toUpperCase()],
      ["Total de Animais Filtrados:", statistics.total],
      ["Filtro de Sexo:", sexFilter === 'all' ? 'Ambos' : sexFilter === 'M' ? 'Apenas Machos' : 'Apenas Fêmeas'],
      ["Rebanho:", herdFilter === 'all' ? 'Todos os Rebanhos' : herdFilter],
      ["Safra / Ano:", yearFilter === 'all' ? 'Todas as Safras' : yearFilter],
      ["Consanguinidade (F):", inbreedingFilter === 'all' ? 'Sem restrição' : inbreedingFilter],
      ["Rank de Seleção:", rankFilter === 'all' ? 'População Completa' : rankFilter],
      ["Ordenação por:", sortBy.toUpperCase(), sortOrder === 'desc' ? '(Decrescente)' : '(Crescente)'],
      [],
      ["MÉDIAS POPULACIONAIS DA SELEÇÃO"],
      ["Média Consanguinidade F (%):", Number(statistics.avgF.toFixed(3))],
      ["Média Heterozigose H (%):", Number(statistics.avgH.toFixed(2))],
      ["Média Índice Hazel:", Number(statistics.avgIndex.toFixed(2))],
      ["DEP Média Peso Desmame (kg):", Number(statistics.avgDepDesmame.toFixed(3))],
      ["DEP Média Peso Sobreano (kg):", Number(statistics.avgDepSobreano.toFixed(3))],
      ["DEP Média C. Escrotal PE (cm):", Number(statistics.avgDepPE.toFixed(3))],
      ["DEP Média Área Olho Lombo AOL (cm²):", Number(statistics.avgDepAOL.toFixed(3))],
      ["DEP Média Espessura Gordura EGS (mm):", Number(statistics.avgDepEGS.toFixed(3))],
      [],
      ["PESOS ECONÔMICOS DO ÍNDICE HAZEL (1943)"],
      ["Peso Desmame:", indexConfig.weight_pesoDesmame],
      ["Peso Sobreano:", indexConfig.weight_pesoSobreano],
      ["Perímetro Escrotal:", indexConfig.weight_pe],
      ["Área de Olho de Lombo:", indexConfig.weight_aol],
      ["Espessura Gordura Subcutânea:", indexConfig.weight_egs]
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(workbook, wsSummary, "Resumo Executivo");

    // Sheet 2: Data Table of Filtered Animals
    const wsData = sortedAnimals.map((a, idx) => {
      const breedsString = Object.entries(a.breedComp || {})
        .map(([b, w]) => `${b}: ${(Number(w) * 100).toFixed(0)}%`)
        .join(', ');

      const record: Record<string, any> = {};
      record['Rank'] = idx + 1;
      if (columns.id) record['ID / Registro'] = a.id;
      if (columns.name) record['Nome Oficial'] = a.name;
      if (columns.species) record['Espécie'] = 'Bovino';
      if (columns.sex) record['Sexo'] = a.sex === 'M' ? 'Macho' : 'Fêmea';
      if (columns.sireDam) {
        record['Pai (Sire)'] = a.sireId || 'Desconhecido';
        record['Mãe (Dam)'] = a.damId || 'Desconhecida';
      }
      if (columns.birthDate) record['Nascimento'] = a.birthDate;
      if (columns.rebanho) record['Rebanho/Fazenda'] = a.rebanho;
      if (columns.manejo) record['Manejo'] = a.manejo;
      if (columns.rfid) record['RFID / Brinco Eletrônico'] = a.rfid || '-';
      if (columns.breedComp) record['Composição de Raça'] = breedsString;
      if (columns.inbreeding) record['Consanguinidade - F (%)'] = Number(((a.f_inbreeding || 0) * 100).toFixed(2));
      if (columns.heterozygosity) record['Heterozigose - H (%)'] = Number(((a.heterozygosity || 0) * 100).toFixed(2));
      
      // DEPs as numbers
      if (columns.depDesmame) {
        record['DEP Peso Desmame (kg)'] = Number(getDEP(a.id, 'pesoDesmame').toFixed(3));
      }
      if (columns.accDesmame) {
        record['Acurácia Desmame (%)'] = Number((getAcc(a.id, 'pesoDesmame') * 100).toFixed(0));
      }
      if (columns.depSobreano) {
        record['DEP Peso Sobreano (kg)'] = Number(getDEP(a.id, 'pesoSobreano').toFixed(3));
      }
      if (columns.accSobreano) {
        record['Acurácia Sobreano (%)'] = Number((getAcc(a.id, 'pesoSobreano') * 100).toFixed(0));
      }
      if (columns.depPE) {
        record['DEP PE (cm)'] = Number(getDEP(a.id, 'pe').toFixed(3));
      }
      if (columns.accPE) {
        record['Acurácia PE (%)'] = Number((getAcc(a.id, 'pe') * 100).toFixed(0));
      }
      if (columns.depAOL) {
        record['DEP AOL (cm²)'] = Number(getDEP(a.id, 'aol').toFixed(3));
      }
      if (columns.accAOL) {
        record['Acurácia AOL (%)'] = Number((getAcc(a.id, 'aol') * 100).toFixed(0));
      }
      if (columns.depEGS) {
        record['DEP EGS (mm)'] = Number(getDEP(a.id, 'egs').toFixed(3));
      }
      if (columns.accEGS) {
        record['Acurácia EGS (%)'] = Number((getAcc(a.id, 'egs') * 100).toFixed(0));
      }
      if (columns.index) record['Índice Hazel'] = Number(a.selectionIndexScore.toFixed(2));

      return record;
    });

    const worksheet = XLSX.utils.json_to_sheet(wsData);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Animais Avaliados");
    
    // Export file
    XLSX.writeFile(workbook, `Relatorio_GenZOT_${reportPreset}_${stamp}.xlsx`);
  };

  // Trigger high-fidelity PDF/Print generation using native window API
  const handlePrintPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Por favor, permita popups para gerar e imprimir o PDF!");
      return;
    }

    const title = `Relatório Técnico de Avaliação Genética - GenZOT`;
    const stamp = new Date().toLocaleString('pt-BR');
    
    // Build headers
    const headersHTML = `
      <tr>
        <th style="text-align: center; padding: 6px; border-bottom: 2px solid #1e293b; width: 35px;">#</th>
        ${columns.id ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">ID</th>' : ''}
        ${columns.name ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">Nome Oficial</th>' : ''}
        ${columns.sex ? '<th style="text-align: center; padding: 6px; border-bottom: 2px solid #1e293b;">Sexo</th>' : ''}
        ${columns.sireDam ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">Pai x Mãe</th>' : ''}
        ${columns.birthDate ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">Nasc.</th>' : ''}
        ${columns.rebanho ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">Rebanho</th>' : ''}
        ${columns.manejo ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">Manejo</th>' : ''}
        ${columns.rfid ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">RFID</th>' : ''}
        ${columns.breedComp ? '<th style="text-align: left; padding: 6px; border-bottom: 2px solid #1e293b;">Raças</th>' : ''}
        ${columns.inbreeding ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">F (%)</th>' : ''}
        ${columns.heterozygosity ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">H (%)</th>' : ''}
        ${columns.depDesmame ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">DEP Desm.</th>' : ''}
        ${columns.accDesmame ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">Acur. Desm.</th>' : ''}
        ${columns.depSobreano ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">DEP Sobr.</th>' : ''}
        ${columns.accSobreano ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">Acur. Sobr.</th>' : ''}
        ${columns.depPE ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">DEP PE</th>' : ''}
        ${columns.accPE ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">Acur. PE</th>' : ''}
        ${columns.depAOL ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">DEP AOL</th>' : ''}
        ${columns.accAOL ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">Acur. AOL</th>' : ''}
        ${columns.depEGS ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">DEP EGS</th>' : ''}
        ${columns.accEGS ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b;">Acur. EGS</th>' : ''}
        ${columns.index ? '<th style="text-align: right; padding: 6px; border-bottom: 2px solid #1e293b; font-weight: bold; background-color: #f1f5f9;">Índice Hazel</th>' : ''}
      </tr>
    `;

    const rowsHTML = sortedAnimals.map((a, idx) => {
      const breedsString = Object.entries(a.breedComp || {})
        .map(([b, w]) => `${b}: ${(Number(w) * 100).toFixed(0)}%`)
        .join(', ');

      const fVal = a.f_inbreeding || 0;
      const fStyle = fVal > 0.0625 ? 'color: #dc2626; font-weight: bold;' : fVal > 0.03125 ? 'color: #d97706;' : 'color: #0f172a;';

      return `
        <tr style="border-bottom: 1px solid #e2e8f0; font-size: 10px;">
          <td style="padding: 5px; text-align: center; color: #64748b; font-weight: bold;">${idx + 1}</td>
          ${columns.id ? `<td style="padding: 5px; font-family: monospace; font-weight: bold; color: #1e293b;">${a.id}</td>` : ''}
          ${columns.name ? `<td style="padding: 5px; font-weight: 600;">${a.name}</td>` : ''}
          ${columns.sex ? `<td style="padding: 5px; text-align: center;">${a.sex === 'M' ? 'Macho' : 'Fêmea'}</td>` : ''}
          ${columns.sireDam ? `<td style="padding: 5px; font-size: 9px; color: #475569; font-family: monospace;">P: ${a.sireId || '-'}<br/>M: ${a.damId || '-'}</td>` : ''}
          ${columns.birthDate ? `<td style="padding: 5px; white-space: nowrap;">${a.birthDate}</td>` : ''}
          ${columns.rebanho ? `<td style="padding: 5px;">${a.rebanho}</td>` : ''}
          ${columns.manejo ? `<td style="padding: 5px; font-family: monospace;">${a.manejo}</td>` : ''}
          ${columns.rfid ? `<td style="padding: 5px; font-family: monospace;">${a.rfid || '-'}</td>` : ''}
          ${columns.breedComp ? `<td style="padding: 5px; font-size: 9px; color: #475569;">${breedsString}</td>` : ''}
          ${columns.inbreeding ? `<td style="padding: 5px; text-align: right; ${fStyle}">${(fVal * 100).toFixed(2)}%</td>` : ''}
          ${columns.heterozygosity ? `<td style="padding: 5px; text-align: right; color: #16a34a; font-weight: 600;">${((a.heterozygosity || 0) * 100).toFixed(2)}%</td>` : ''}
          ${columns.depDesmame ? `<td style="padding: 5px; text-align: right; font-family: monospace;">${getDEP(a.id, 'pesoDesmame').toFixed(3)}</td>` : ''}
          ${columns.accDesmame ? `<td style="padding: 5px; text-align: right; color: #64748b;">${Math.round(getAcc(a.id, 'pesoDesmame')*100)}%</td>` : ''}
          ${columns.depSobreano ? `<td style="padding: 5px; text-align: right; font-family: monospace;">${getDEP(a.id, 'pesoSobreano').toFixed(3)}</td>` : ''}
          ${columns.accSobreano ? `<td style="padding: 5px; text-align: right; color: #64748b;">${Math.round(getAcc(a.id, 'pesoSobreano')*100)}%</td>` : ''}
          ${columns.depPE ? `<td style="padding: 5px; text-align: right; font-family: monospace;">${getDEP(a.id, 'pe').toFixed(3)}</td>` : ''}
          ${columns.accPE ? `<td style="padding: 5px; text-align: right; color: #64748b;">${Math.round(getAcc(a.id, 'pe')*100)}%</td>` : ''}
          ${columns.depAOL ? `<td style="padding: 5px; text-align: right; font-family: monospace;">${getDEP(a.id, 'aol').toFixed(3)}</td>` : ''}
          ${columns.accAOL ? `<td style="padding: 5px; text-align: right; color: #64748b;">${Math.round(getAcc(a.id, 'aol')*100)}%</td>` : ''}
          ${columns.depEGS ? `<td style="padding: 5px; text-align: right; font-family: monospace;">${getDEP(a.id, 'egs').toFixed(3)}</td>` : ''}
          ${columns.accEGS ? `<td style="padding: 5px; text-align: right; color: #64748b;">${Math.round(getAcc(a.id, 'egs')*100)}%</td>` : ''}
          ${columns.index ? `<td style="padding: 5px; text-align: right; font-weight: bold; background-color: #f8fafc; color: #4338ca;">${a.selectionIndexScore.toFixed(2)}</td>` : ''}
        </tr>
      `;
    }).join('');

    const formattedIndexConfig = `
      PD: ${indexConfig.weight_pesoDesmame}x | 
      PS: ${indexConfig.weight_pesoSobreano}x | 
      PE: ${indexConfig.weight_pe}x | 
      AOL: ${indexConfig.weight_aol}x | 
      EGS: ${indexConfig.weight_egs}x
    `;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${title}</title>
          <style>
            body {
              font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
              color: #0f172a;
              margin: 30px;
              line-height: 1.4;
              background-color: #ffffff;
            }
            .header-table {
              width: 100%;
              border-bottom: 3px double #0f172a;
              padding-bottom: 10px;
              margin-bottom: 15px;
            }
            .logo-text {
              font-size: 26px;
              font-weight: 900;
              color: #d97706;
              margin: 0;
              letter-spacing: -0.5px;
            }
            .subtitle {
              font-size: 11px;
              color: #475569;
              margin: 2px 0 0 0;
              font-weight: 600;
            }
            .report-title {
              text-align: center;
              font-size: 16px;
              font-weight: 800;
              color: #0f172a;
              margin: 15px 0 12px 0;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .meta-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 12px;
              background-color: #f8fafc;
              border: 1px solid #e2e8f0;
              padding: 10px 14px;
              border-radius: 8px;
              font-size: 10.5px;
              margin-bottom: 15px;
            }
            .stat-badge-grid {
              display: grid;
              grid-template-columns: repeat(5, 1fr);
              gap: 8px;
              margin-bottom: 20px;
            }
            .stat-badge {
              border: 1px solid #cbd5e1;
              background-color: #ffffff;
              padding: 8px;
              border-radius: 6px;
              text-align: center;
            }
            .stat-badge .value {
              font-size: 15px;
              font-weight: 800;
              color: #1e3a8a;
            }
            .stat-badge .label {
              font-size: 8.5px;
              text-transform: uppercase;
              font-weight: 700;
              color: #64748b;
              margin-top: 2px;
            }
            table.data-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }
            table.data-table th {
              background-color: #f1f5f9;
              color: #0f172a;
              font-size: 9.5px;
              font-weight: 800;
              text-transform: uppercase;
            }
            table.data-table tr:nth-child(even) {
              background-color: #f8fafc;
            }
            .footer-signals {
              margin-top: 40px;
              page-break-inside: avoid;
              display: flex;
              justify-content: space-around;
              padding-top: 25px;
              border-top: 1px solid #cbd5e1;
            }
            .sig-box {
              text-align: center;
              font-size: 10.5px;
              width: 240px;
            }
            .sig-line {
              border-top: 1px solid #1e293b;
              margin-bottom: 6px;
              width: 120px;
              margin: 0 auto 6px auto;
            }
            @media print {
              body { margin: 15px; }
              @page { size: A4 landscape; margin: 1cm; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <table class="header-table">
            <tr>
              <td>
                <h1 class="logo-text">Gen<span style="color: #d97706;">ZOT</span></h1>
                <p class="subtitle">Predição Genética para Animais • Ciência Acadêmica a Serviço da Zootecnia</p>
              </td>
              <td style="text-align: right; font-size: 10.5px; color: #475569; vertical-align: bottom;">
                <strong>Universidade Federal de Santa Maria (UFSM)</strong><br />
                Modelos de Mista de Henderson (BLUP / MME) • Emitido em: ${stamp}
              </td>
            </tr>
          </table>

          <h2 class="report-title">RELATÓRIO TÉCNICO DE AVALIAÇÃO GENÉTICA DE REBANHO</h2>

          <div class="meta-grid">
            <div>
              <strong>Filtros & Configuração Populacional:</strong><br />
              • Modo: ${reportPreset.toUpperCase()} | Sexo: ${sexFilter === 'all' ? 'Ambos' : sexFilter === 'M' ? 'Machos' : 'Fêmeas'}<br />
              • Rebanho: ${herdFilter === 'all' ? 'Todos os Rebanhos' : herdFilter} | Safra: ${yearFilter === 'all' ? 'Todas' : yearFilter}<br />
              • Consanguinidade: ${inbreedingFilter === 'all' ? 'Sem limite' : inbreedingFilter} | Rank: ${rankFilter === 'all' ? 'Todos' : rankFilter}
            </div>
            <div>
              <strong>Critérios de Seleção & Ordenação:</strong><br />
              • Pesos do Índice Hazel (1943): <span style="font-family: monospace;">${formattedIndexConfig}</span><br />
              • Ordenação Ativa: <strong>${sortBy.toUpperCase()}</strong> (${sortOrder === 'desc' ? 'Maior para Menor' : 'Menor para Maior'})<br />
              • Total Avaliado: <strong>${statistics.total} animais</strong> (${statistics.malePercent.toFixed(0)}% Machos / ${statistics.femalePercent.toFixed(0)}% Fêmeas)
            </div>
          </div>

          <div class="stat-badge-grid">
            <div class="stat-badge">
              <div class="value">${statistics.total}</div>
              <div class="label">Animais Listados</div>
            </div>
            <div class="stat-badge">
              <div class="value" style="color: ${statistics.avgF > 3 ? '#dc2626' : '#1e3a8a'}">${statistics.avgF.toFixed(3)}%</div>
              <div class="label">Média F (Endogamia)</div>
            </div>
            <div class="stat-badge">
              <div class="value" style="color: #16a34a;">${statistics.avgH.toFixed(2)}%</div>
              <div class="label">Média H (Heterozigose)</div>
            </div>
            <div class="stat-badge">
              <div class="value" style="color: #d97706;">${statistics.avgIndex.toFixed(2)}</div>
              <div class="label">Média Índice Hazel</div>
            </div>
            <div class="stat-badge">
              <div class="value" style="color: #2563eb;">${statistics.avgDepDesmame >= 0 ? '+' : ''}${statistics.avgDepDesmame.toFixed(2)} kg</div>
              <div class="label">DEP Média Desmame</div>
            </div>
          </div>

          <table class="data-table">
            <thead>
              ${headersHTML}
            </thead>
            <tbody>
              ${rowsHTML}
            </tbody>
          </table>

          <div class="footer-signals">
            <div class="sig-box">
              <div style="height: 40px;"></div>
              <div class="sig-line"></div>
              <strong>Prof. Paulo Pacheco</strong><br />
              Coordenador de Zootecnia Aplicada
            </div>
            <div class="sig-box">
              <div style="height: 40px;"></div>
              <div class="sig-line"></div>
              <strong>Profa. Thaise Melo</strong><br />
              Melhoramento Genético Animal / UFSM
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 400);
            }
          </script>
        </body>
      </html>
    `);
    
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-5 transition-all animate-fade-in">
      <div className="bg-[#0F172A] rounded-2xl shadow-2xl w-full max-w-7xl max-h-[92vh] overflow-hidden flex flex-col border border-slate-800 text-slate-100">
        
        {/* Header */}
        <div className="bg-[#080D1A] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 text-slate-950 p-2.5 rounded-xl font-bold shadow-lg ring-2 ring-amber-400/40">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                Centro de Relatórios Avançados e Seleção
                <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-0.5 rounded-full border border-amber-400/40 font-mono font-bold">
                  UFSM
                </span>
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">
                Exportações de DEPs, Acurácias, Heterozigose, Consanguinidade e Índices de Seleção • Gen<span className="text-amber-400 font-bold">ZOT</span>
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800/80 p-2 rounded-xl transition-all cursor-pointer"
            title="Fechar Relatório"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preset Modes Selector Header Bar */}
        <div className="bg-slate-900/90 border-b border-slate-800 px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Modos de Relatório:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => applyPreset('geral')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                reportPreset === 'geral'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Geral & Índice Hazel
            </button>
            <button
              onClick={() => applyPreset('touros_matrizes')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                reportPreset === 'touros_matrizes'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Sumário de DEPs (Acurácias)
            </button>
            <button
              onClick={() => applyPreset('consanguinidade')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                reportPreset === 'consanguinidade'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Consanguinidade & Parentesco
            </button>
            <button
              onClick={() => applyPreset('fenotipos')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                reportPreset === 'fenotipos'
                  ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Fenótipos de Campo
            </button>
          </div>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col lg:flex-row gap-6 bg-[#080D1A]/50">
          
          {/* Left panel: Filters, Sorting & Column selections */}
          <div className="w-full lg:w-80 shrink-0 space-y-5">
            
            {/* Sorting Box */}
            <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg space-y-3">
              <h3 className="text-xs font-extrabold text-slate-200 flex items-center justify-between border-b border-slate-800 pb-2 uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400" />
                  Ordenação dos Dados
                </span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1 col-span-2">
                  <label className="text-[10px] text-slate-400 font-bold uppercase">Ordenar por</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none focus:border-indigo-500 font-medium"
                  >
                    <option value="index">Índice Hazel (Hazel Score)</option>
                    <option value="inbreeding">Consanguinidade (F)</option>
                    <option value="heterozygosity">Heterozigose (H)</option>
                    <option value="depDesmame">DEP Peso Desmame</option>
                    <option value="depSobreano">DEP Peso Sobreano</option>
                    <option value="depPE">DEP Perímetro Escrotal</option>
                    <option value="depAOL">DEP Área de Olho de Lombo</option>
                    <option value="depEGS">DEP Espessura Gordura</option>
                    <option value="id">ID do Animal</option>
                    <option value="name">Nome do Animal</option>
                    <option value="birthYear">Ano de Nascimento</option>
                  </select>
                </div>
                <div className="space-y-1 col-span-2 flex items-center justify-between bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-[11px] text-slate-300 font-medium">Ordem:</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setSortOrder('desc')}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition ${
                        sortOrder === 'desc'
                          ? 'bg-indigo-600 text-white font-extrabold'
                          : 'bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      Decrescente (⬇)
                    </button>
                    <button
                      onClick={() => setSortOrder('asc')}
                      className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition ${
                        sortOrder === 'asc'
                          ? 'bg-indigo-600 text-white font-extrabold'
                          : 'bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      Crescente (⬆)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Filters Box */}
            <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg space-y-3.5">
              <h3 className="text-xs font-extrabold text-slate-200 flex items-center gap-2 border-b border-slate-800 pb-2 uppercase tracking-wider">
                <Filter className="w-3.5 h-3.5 text-amber-400" />
                Filtros Populacionais
              </h3>

              {/* Sex Filter */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Sexo</label>
                <div className="grid grid-cols-3 gap-1">
                  {(['all', 'M', 'F'] as const).map(sx => (
                    <button
                      key={sx}
                      onClick={() => setSexFilter(sx)}
                      className={`py-1 px-2 text-[10px] rounded-md font-bold border transition-all cursor-pointer ${
                        sexFilter === sx
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {sx === 'all' ? 'Ambos' : sx === 'M' ? 'Machos' : 'Fêmeas'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Filter */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Origem / Categoria</label>
                <select
                  value={generationFilter}
                  onChange={(e) => setGenerationFilter(e.target.value as any)}
                  className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none focus:border-indigo-500 font-medium"
                >
                  <option value="all">Todas as Categorias</option>
                  <option value="founders">Fundadores (Sem Genealogia Inicial)</option>
                  <option value="descendants">Descendentes (Com Geração Calculada)</option>
                </select>
              </div>

              {/* Year Filter */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Ano de Nascimento / Safra</label>
                <select
                  value={yearFilter}
                  onChange={(e) => setYearFilter(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none focus:border-indigo-500 font-medium"
                >
                  <option value="all">Todas as Safras</option>
                  {availableYears.map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>

              {/* Herd Filter */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Rebanho / Fazenda</label>
                <select
                  value={herdFilter}
                  onChange={(e) => setHerdFilter(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none focus:border-indigo-500 font-medium"
                >
                  <option value="all">Todos os Rebanhos</option>
                  {availableHerds.map(herd => (
                    <option key={herd} value={herd}>{herd}</option>
                  ))}
                </select>
              </div>

              {/* Inbreeding filter coefficient */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Coeficiente Consanguinidade (F)</label>
                <select
                  value={inbreedingFilter}
                  onChange={(e) => setInbreedingFilter(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none focus:border-indigo-500 font-medium"
                >
                  <option value="all">Qualquer taxa de F</option>
                  <option value="zero">F = 0% (Livre de Endogamia)</option>
                  <option value="inbred">F &gt; 0% (Endogâmicos)</option>
                  <option value="moderate">F &ge; 3.12% (Início de limitação reprodutiva)</option>
                  <option value="high">F &ge; 6.25% (Atenção - risco de depressão)</option>
                  <option value="critical">F &ge; 12.50% (Crítico - parentesco direto)</option>
                </select>
              </div>

              {/* Rank Filter Selection Index */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Percentil / Rank de Seleção</label>
                <select
                  value={rankFilter}
                  onChange={(e) => setRankFilter(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none focus:border-indigo-500 font-medium"
                >
                  <option value="all">Todos os Animais</option>
                  <option value="top10">Top 10% Melhores Índices</option>
                  <option value="top25">Top 25% Melhores Índices</option>
                  <option value="top50">Top 50% Melhores Índices</option>
                  <option value="below_avg">Abaixo da Média Populacional</option>
                </select>
              </div>

              {/* Specific Breed Composition Selector */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Filtro de Raça Ativa</label>
                <select
                  value={breedFilter}
                  onChange={(e) => setBreedFilter(e.target.value)}
                  className="w-full text-xs p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 outline-none focus:border-indigo-500 font-medium"
                >
                  <option value="all">Qualquer Linhagem</option>
                  {availableBreeds.map(breed => (
                    <option key={breed} value={breed}>{breed}</option>
                  ))}
                </select>
              </div>

            </div>

            {/* Column togglers */}
            <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg">
              <h3 className="text-xs font-extrabold text-slate-200 flex items-center justify-between border-b border-slate-800 pb-2 uppercase tracking-wider mb-3">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  Colunas Exibidas
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {Object.values(columns).filter(Boolean).length} ativas
                </span>
              </h3>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                {Object.keys(columns).map(colKey => {
                  const labelMap: Record<string, string> = {
                    id: 'ID Animal', name: 'Nome Oficial', species: 'Espécie', sex: 'Sexo', 
                    sireDam: 'Pai x Mãe', birthDate: 'Nasc.', rebanho: 'Rebanho', manejo: 'Manejo', 
                    rfid: 'RFID Brinco', breedComp: 'Raças', inbreeding: 'Endogamia (F)', 
                    heterozygosity: 'Heterozigose (H)',
                    depDesmame: 'DEP Desmame', accDesmame: 'Acur. Desmame',
                    depSobreano: 'DEP Sobreano', accSobreano: 'Acur. Sobreano',
                    depPE: 'DEP PE', accPE: 'Acur. PE',
                    depAOL: 'DEP AOL', accAOL: 'Acur. AOL',
                    depEGS: 'DEP EGS', accEGS: 'Acur. EGS',
                    index: 'Índice Hazel'
                  };
                  const active = columns[colKey as keyof typeof columns];
                  return (
                    <button
                      key={colKey}
                      onClick={() => toggleColumn(colKey as keyof typeof columns)}
                      className="flex items-center gap-1.5 text-left text-slate-300 hover:text-white cursor-pointer"
                    >
                      {active ? (
                        <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                      )}
                      <span className="truncate">{labelMap[colKey] || colKey}</span>
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right panel: Live statistics & Preview of Table */}
          <div className="flex-1 flex flex-col gap-5 min-w-0">
            
            {/* Real-time stats header card row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">População Selecionada</span>
                <span className="text-2xl font-black text-white mt-1">{statistics.total} <span className="text-xs font-normal text-slate-400">animais</span></span>
                <span className="text-[10px] text-slate-400 mt-1">M: {statistics.malePercent.toFixed(0)}% | F: {statistics.femalePercent.toFixed(0)}%</span>
              </div>

              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Endogamia Média</span>
                <span className={`text-2xl font-black mt-1 ${statistics.avgF > 3 ? 'text-rose-400' : 'text-slate-100'}`}>
                  {statistics.avgF.toFixed(3)}%
                </span>
                <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-1">
                  <Percent className="w-3 h-3 text-rose-400" />
                  <span>{statistics.highInbreedingCount} animais F &gt; 6.25%</span>
                </div>
              </div>

              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between">
                <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Heterozigose Média</span>
                <span className="text-2xl font-black text-emerald-400 mt-1">{statistics.avgH.toFixed(2)}%</span>
                <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-1">
                  <Dna className="w-3 h-3 text-emerald-400" />
                  <span>Vigor Híbrido Médio</span>
                </div>
              </div>

              <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg flex flex-col justify-between bg-gradient-to-br from-indigo-950/60 to-slate-900">
                <span className="text-[10px] text-indigo-300 font-extrabold uppercase tracking-wider">Média Índice Hazel</span>
                <span className="text-2xl font-black text-indigo-300 mt-1">{statistics.avgIndex.toFixed(2)}</span>
                <div className="flex items-center gap-1 text-[9px] text-indigo-400 mt-1">
                  <Award className="w-3 h-3 text-indigo-400" />
                  <span>Hazel Score (Base 100)</span>
                </div>
              </div>
            </div>

            {/* Trait DEPs summary card */}
            <div className="bg-[#0F172A] p-4 rounded-xl border border-slate-800 shadow-lg">
              <h4 className="text-[10.5px] font-extrabold text-slate-400 uppercase tracking-widest mb-2.5">
                Médias de DEPs da Seleção Corrente
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase mb-1">Desmame (PD)</span>
                  <span className={`text-xs font-mono font-bold ${statistics.avgDepDesmame >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {statistics.avgDepDesmame >= 0 ? '+' : ''}{statistics.avgDepDesmame.toFixed(3)} kg
                  </span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase mb-1">Sobreano (PS)</span>
                  <span className={`text-xs font-mono font-bold ${statistics.avgDepSobreano >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {statistics.avgDepSobreano >= 0 ? '+' : ''}{statistics.avgDepSobreano.toFixed(3)} kg
                  </span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase mb-1">C. Escrotal (PE)</span>
                  <span className={`text-xs font-mono font-bold ${statistics.avgDepPE >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {statistics.avgDepPE >= 0 ? '+' : ''}{statistics.avgDepPE.toFixed(3)} cm
                  </span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase mb-1">Área Olho Lombo (AOL)</span>
                  <span className={`text-xs font-mono font-bold ${statistics.avgDepAOL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {statistics.avgDepAOL >= 0 ? '+' : ''}{statistics.avgDepAOL.toFixed(3)} cm²
                  </span>
                </div>
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-center col-span-2 sm:col-span-1">
                  <span className="text-[9px] text-slate-400 font-bold block uppercase mb-1">Gordura (EGS)</span>
                  <span className={`text-xs font-mono font-bold ${statistics.avgDepEGS >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {statistics.avgDepEGS >= 0 ? '+' : ''}{statistics.avgDepEGS.toFixed(3)} mm
                  </span>
                </div>
              </div>
            </div>

            {/* List and Actions Table Container */}
            <div className="bg-[#0F172A] rounded-xl border border-slate-800 shadow-xl flex-1 flex flex-col min-h-[320px] overflow-hidden">
              
              {/* Table Toolbar & Actions */}
              <div className="p-3.5 border-b border-slate-800 flex flex-col sm:flex-row items-center gap-3 justify-between shrink-0 bg-slate-950">
                <div className="relative w-full sm:w-72">
                  <span className="absolute left-3 top-2.5 text-slate-500">
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    placeholder="Buscar por ID, Nome, Pai, Mãe, Rebanho..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-1.5 border border-slate-800 rounded-lg text-xs bg-slate-900 text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Export Buttons Group */}
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    onClick={handleCopyToClipboard}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold cursor-pointer transition-all border border-slate-700"
                    title="Copiar tabela formatada para a área de transferência (TSV)"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-300" />
                        <span>Copiar Dados</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={exportToExcel}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 rounded-lg text-xs font-extrabold cursor-pointer transition-all shadow-md border border-emerald-400/50"
                    title="Exportar planilha Excel (.xlsx) com aba de Resumo Executivo e Tabela Formatada"
                  >
                    <Download className="w-4 h-4" />
                    <span>Exportar XLSX</span>
                  </button>

                  <button
                    onClick={handlePrintPDF}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-extrabold cursor-pointer transition-all shadow-md border border-indigo-400/50"
                    title="Gerar e imprimir documento de Relatório Técnico em PDF"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir / PDF</span>
                  </button>
                </div>
              </div>

              {/* Data Table Preview */}
              <div className="flex-1 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 uppercase text-[9.5px] font-extrabold tracking-wider border-b border-slate-800">
                      <th className="py-2.5 px-3 text-center w-8">#</th>
                      {columns.id && <th className="py-2.5 px-3">ID</th>}
                      {columns.name && <th className="py-2.5 px-3">Nome Oficial</th>}
                      {columns.sex && <th className="py-2.5 px-3 text-center">Sexo</th>}
                      {columns.sireDam && <th className="py-2.5 px-3">Pai x Mãe</th>}
                      {columns.birthDate && <th className="py-2.5 px-3">Nascimento</th>}
                      {columns.rebanho && <th className="py-2.5 px-3">Rebanho</th>}
                      {columns.manejo && <th className="py-2.5 px-3">Manejo</th>}
                      {columns.rfid && <th className="py-2.5 px-3">RFID</th>}
                      {columns.breedComp && <th className="py-2.5 px-3">Composição</th>}
                      {columns.inbreeding && <th className="py-2.5 px-3 text-right">F (%)</th>}
                      {columns.heterozygosity && <th className="py-2.5 px-3 text-right">H (%)</th>}
                      {columns.depDesmame && <th className="py-2.5 px-3 text-right">DEP Desmame</th>}
                      {columns.accDesmame && <th className="py-2.5 px-3 text-right">Acur. Desmame</th>}
                      {columns.depSobreano && <th className="py-2.5 px-3 text-right">DEP Sobreano</th>}
                      {columns.accSobreano && <th className="py-2.5 px-3 text-right">Acur. Sobreano</th>}
                      {columns.depPE && <th className="py-2.5 px-3 text-right">DEP PE</th>}
                      {columns.accPE && <th className="py-2.5 px-3 text-right">Acur. PE</th>}
                      {columns.depAOL && <th className="py-2.5 px-3 text-right">DEP AOL</th>}
                      {columns.accAOL && <th className="py-2.5 px-3 text-right">Acur. AOL</th>}
                      {columns.depEGS && <th className="py-2.5 px-3 text-right">DEP EGS</th>}
                      {columns.accEGS && <th className="py-2.5 px-3 text-right">Acur. EGS</th>}
                      {columns.index && <th className="py-2.5 px-3 text-right bg-indigo-950/80 font-black text-indigo-300 border-l border-indigo-900/60">Índice</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-[11px] font-normal text-slate-300">
                    {sortedAnimals.length === 0 ? (
                      <tr>
                        <td colSpan={25} className="py-12 text-center text-slate-500 font-medium bg-slate-900/30">
                          Nenhum animal atende aos critérios de filtro selecionados.
                        </td>
                      </tr>
                    ) : (
                      sortedAnimals.map((a, idx) => {
                        const breedsString = Object.entries(a.breedComp || {})
                          .map(([b, w]) => `${b}: ${(Number(w) * 100).toFixed(0)}%`)
                          .join(', ');
                        
                        const fVal = a.f_inbreeding || 0;

                        return (
                          <tr key={a.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="py-2 px-3 text-center text-slate-500 font-mono font-bold text-[10px]">
                              {idx + 1}
                            </td>
                            {columns.id && <td className="py-2 px-3 font-mono text-slate-200 font-bold">{a.id}</td>}
                            {columns.name && <td className="py-2 px-3 font-semibold text-white">{a.name}</td>}
                            {columns.sex && (
                              <td className="py-2 px-3 text-center">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                  a.sex === 'M' ? 'bg-blue-950 text-blue-300 border border-blue-800/60' : 'bg-pink-950 text-pink-300 border border-pink-800/60'
                                }`}>
                                  {a.sex === 'M' ? 'Macho' : 'Fêmea'}
                                </span>
                              </td>
                            )}
                            {columns.sireDam && (
                              <td className="py-2 px-3 text-[10px] text-slate-400 font-mono">
                                <div>P: {a.sireId || '-'}</div>
                                <div>M: {a.damId || '-'}</div>
                              </td>
                            )}
                            {columns.birthDate && <td className="py-2 px-3 whitespace-nowrap text-slate-400">{a.birthDate}</td>}
                            {columns.rebanho && <td className="py-2 px-3 truncate max-w-[100px]">{a.rebanho}</td>}
                            {columns.manejo && <td className="py-2 px-3 font-mono text-slate-400">{a.manejo}</td>}
                            {columns.rfid && <td className="py-2 px-3 font-mono text-slate-400">{a.rfid || '-'}</td>}
                            {columns.breedComp && <td className="py-2 px-3 truncate max-w-[150px] font-medium text-slate-400" title={breedsString}>{breedsString}</td>}
                            
                            {columns.inbreeding && (
                              <td className={`py-2 px-3 text-right font-mono ${fVal > 0.0625 ? 'text-rose-400 font-bold bg-rose-950/40' : fVal > 0.03125 ? 'text-amber-400 font-bold' : 'text-slate-300'}`}>
                                {(fVal * 100).toFixed(2)}%
                              </td>
                            )}
                            {columns.heterozygosity && (
                              <td className="py-2 px-3 text-right font-mono text-emerald-400 font-semibold">
                                {((a.heterozygosity || 0) * 100).toFixed(2)}%
                              </td>
                            )}

                            {columns.depDesmame && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                                <span className={getDEP(a.id, 'pesoDesmame') >= 0 ? 'text-slate-200' : 'text-rose-400'}>
                                  {getDEP(a.id, 'pesoDesmame').toFixed(3)}
                                </span>
                              </td>
                            )}
                            {columns.accDesmame && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap text-slate-500">
                                {Math.round(getAcc(a.id, 'pesoDesmame')*100)}%
                              </td>
                            )}
                            {columns.depSobreano && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                                <span className={getDEP(a.id, 'pesoSobreano') >= 0 ? 'text-slate-200' : 'text-rose-400'}>
                                  {getDEP(a.id, 'pesoSobreano').toFixed(3)}
                                </span>
                              </td>
                            )}
                            {columns.accSobreano && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap text-slate-500">
                                {Math.round(getAcc(a.id, 'pesoSobreano')*100)}%
                              </td>
                            )}
                            {columns.depPE && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                                <span className={getDEP(a.id, 'pe') >= 0 ? 'text-slate-200' : 'text-rose-400'}>
                                  {getDEP(a.id, 'pe').toFixed(3)}
                                </span>
                              </td>
                            )}
                            {columns.accPE && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap text-slate-500">
                                {Math.round(getAcc(a.id, 'pe')*100)}%
                              </td>
                            )}
                            {columns.depAOL && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                                <span className={getDEP(a.id, 'aol') >= 0 ? 'text-slate-200' : 'text-rose-400'}>
                                  {getDEP(a.id, 'aol').toFixed(3)}
                                </span>
                              </td>
                            )}
                            {columns.accAOL && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap text-slate-500">
                                {Math.round(getAcc(a.id, 'aol')*100)}%
                              </td>
                            )}
                            {columns.depEGS && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap">
                                <span className={getDEP(a.id, 'egs') >= 0 ? 'text-slate-200' : 'text-rose-400'}>
                                  {getDEP(a.id, 'egs').toFixed(3)}
                                </span>
                              </td>
                            )}
                            {columns.accEGS && (
                              <td className="py-2 px-3 text-right font-mono whitespace-nowrap text-slate-500">
                                {Math.round(getAcc(a.id, 'egs')*100)}%
                              </td>
                            )}

                            {columns.index && (
                              <td className="py-2 px-3 text-right font-bold bg-indigo-950/60 text-indigo-300 font-mono border-l border-indigo-900/60">
                                {a.selectionIndexScore.toFixed(2)}
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>

        {/* Closing Footer of report */}
        <div className="bg-[#080D1A] border-t border-slate-800/90 px-6 py-3 shrink-0 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 gap-2">
          <div className="flex items-center gap-1.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              As DEPs e Valores Genéticos utilizam a matriz de parentesco de Wright (A) e as equações de MME de Henderson.
            </span>
          </div>
          <div className="flex items-center gap-2 font-bold text-slate-300 shrink-0">
            <span>Universidade Federal de Santa Maria (UFSM)</span>
          </div>
        </div>

      </div>
    </div>
  );
}
