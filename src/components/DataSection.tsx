/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Animal, Species, Sex, CustomTraitDefinition, WeightStandardizationSettings } from '../types';
import { generateContemporaryGroup } from '../utils/math';
import { DEFAULT_WEIGHT_STANDARDIZATION, getDisplayWeight, getAnimalWeaningAge, getAnimalSobreanoAge, calculateAgeInDays } from '../utils/weightStandardization';
import { Plus, Trash2, Pencil, Filter, Ruler, Info, RefreshCw, AlertTriangle, Search, FileSpreadsheet, Download, Upload, Radio, Scale, Dna, Sparkles, BookOpen, Award, HelpCircle, CheckCircle, TrendingUp, PlusCircle, Sliders, Camera, Image as ImageIcon, Video, Play, Film, UploadCloud, Eye, FileVideo, Maximize2, ExternalLink, Link, X, Check, CheckSquare, Square, Tv } from 'lucide-react';

import * as XLSX from 'xlsx';

interface DataSectionProps {
  animals: Animal[];
  onAddAnimal: (animal: Animal) => void;
  onDeleteAnimal: (id: string) => void;
  onResetData: () => void;
  onUpdateAnimal: (id: string, updatedAnimal: Animal) => void;
  selectedSpecies?: Species | 'all';
  onSelectedSpeciesChange?: (species: Species | 'all') => void;
  viewMode?: 'producer' | 'academic';
  weightConfig?: WeightStandardizationSettings;
  onUpdateWeightConfig?: (config: Partial<WeightStandardizationSettings>) => void;
}

export default function DataSection({ 
  animals, 
  onAddAnimal, 
  onDeleteAnimal, 
  onResetData, 
  onUpdateAnimal,
  selectedSpecies: propSelectedSpecies,
  onSelectedSpeciesChange,
  viewMode = 'producer',
  weightConfig = DEFAULT_WEIGHT_STANDARDIZATION,
  onUpdateWeightConfig
}: DataSectionProps) {
  const [localSpecies, setLocalSpecies] = useState<Species | 'all'>('all');
  const selectedSpecies = propSelectedSpecies !== undefined ? propSelectedSpecies : localSpecies;
  const setSelectedSpecies = onSelectedSpeciesChange !== undefined ? onSelectedSpeciesChange : setLocalSpecies;
  const [showAddForm, setShowAddForm] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  
  const [bypassPedigreeWarning, setBypassPedigreeWarning] = useState(false);
  const [bypassEditPedigreeWarning, setBypassEditPedigreeWarning] = useState(false);

  // Breeder's Equation (Equação do Criador) states
  const [breedersTrait, setBreedersTrait] = useState<'pd' | 'pe' | 'gmd' | 'custom'>('pd');
  const [breedersH2, setBreedersH2] = useState(0.25);
  const [breedersSD, setBreedersSD] = useState(30); // selection differential in kg or cm/cm2
  const [breedersL, setBreedersL] = useState(5.5); // generation interval in years
  const [breedersLMode, setBreedersLMode] = useState<'manual' | 'database'>('manual');

  // Calculate generation interval from registered animals in the database
  const { databaseL, databaseStats } = useMemo(() => {
    const sireAges: number[] = [];
    const damAges: number[] = [];
    const allAges: number[] = [];
    
    const animalMap = new Map<string, Animal>();
    animals.forEach(a => animalMap.set(a.id, a));

    animals.forEach(animal => {
      const oYear = animal.birthYear || (animal.birthDate ? new Date(animal.birthDate).getFullYear() : null);
      if (!oYear) return;

      if (animal.sireId && animalMap.has(animal.sireId)) {
        const sire = animalMap.get(animal.sireId)!;
        const pYear = sire.birthYear || (sire.birthDate ? new Date(sire.birthDate).getFullYear() : null);
        if (pYear && oYear > pYear) {
          const age = oYear - pYear;
          if (age > 0 && age < 25) {
            sireAges.push(age);
            allAges.push(age);
          }
        }
      }

      if (animal.damId && animalMap.has(animal.damId)) {
        const dam = animalMap.get(animal.damId)!;
        const pYear = dam.birthYear || (dam.birthDate ? new Date(dam.birthDate).getFullYear() : null);
        if (pYear && oYear > pYear) {
          const age = oYear - pYear;
          if (age > 0 && age < 25) {
            damAges.push(age);
            allAges.push(age);
          }
        }
      }
    });

    const avgSireAge = sireAges.length > 0 ? (sireAges.reduce((acc, v) => acc + v, 0) / sireAges.length) : null;
    const avgDamAge = damAges.length > 0 ? (damAges.reduce((acc, v) => acc + v, 0) / damAges.length) : null;
    const overallL = allAges.length > 0 ? (allAges.reduce((acc, v) => acc + v, 0) / allAges.length) : null;

    return {
      databaseL: overallL,
      databaseStats: {
        totalPairs: allAges.length,
        avgSireAge,
        avgDamAge
      }
    };
  }, [animals]);

  const activeL = breedersLMode === 'database' ? (databaseL !== null ? databaseL : 5.5) : breedersL;

  // Variance decomposition states for genetic parameters
  const [varianceVg, setVarianceVg] = useState(120); // Additive genetic variance
  const [varianceVe, setVarianceVe] = useState(360); // Environmental variance
  const [varianceTraitPreset, setVarianceTraitPreset] = useState<'reprodutivo' | 'crescimento' | 'carcaca' | 'custom'>('crescimento');
  const [studentAnimalWeight, setStudentAnimalWeight] = useState(230); // in kg
  const [studentGroupAverage, setStudentGroupAverage] = useState(200); // in kg

  // Zootecnia Quiz states
  const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: number }>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // GC Simulation States
  const [gcSimAnimals, setGcSimAnimals] = useState([
    { id: 'AN-01', name: 'Bezerro Titan', birthMonth: 10, sex: 'M', rebanho: 'Pampa', manejo: 'Pasto', weight: 195 },
    { id: 'AN-02', name: 'Bezerra Flora', birthMonth: 11, sex: 'F', rebanho: 'Pampa', manejo: 'Pasto', weight: 185 },
    { id: 'AN-03', name: 'Bezerro Radar', birthMonth: 11, sex: 'M', rebanho: 'Pampa', manejo: 'Pasto', weight: 215 },
    { id: 'AN-04', name: 'Bezerro Confi', birthMonth: 10, sex: 'M', rebanho: 'Pampa', manejo: 'Confinado', weight: 245 },
    { id: 'AN-05', name: 'Bezerra Gaia', birthMonth: 10, sex: 'F', rebanho: 'Pampa', manejo: 'Pasto', weight: 175 },
    { id: 'AN-06', name: 'Bezerro Sol', birthMonth: 5, sex: 'M', rebanho: 'Pampa', manejo: 'Pasto', weight: 160 },
  ]);

  // Heterosis / Crossbreeding simulation states
  const [sireBreedPreset, setSireBreedPreset] = useState('nelore_puro');
  const [damBreedPreset, setDamBreedPreset] = useState('nelore_puro');

  // Custom slide values (percentages summing to 100)
  const [sireNelore, setSireNelore] = useState(100);
  const [sireAngus, setSireAngus] = useState(0);
  const [sireSenepol, setSireSenepol] = useState(0);

  const [damNelore, setDamNelore] = useState(100);
  const [damAngus, setDamAngus] = useState(0);
  const [damSenepol, setDamSenepol] = useState(0);

  // Custom traits list state (saved in localStorage)

  const [customTraitsList, setCustomTraitsList] = useState<CustomTraitDefinition[]>(() => {
    try {
      const saved = localStorage.getItem('genzot_custom_traits');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return [
      { id: 'altGarupa', name: 'Altura de Garupa', unit: 'cm', description: 'Altura medida no sacro em centímetros' },
      { id: 'escoreUbere', name: 'Qualidade do Úbere', unit: 'escore (1-5)', description: 'Sustentação, ligamento e formato de mamas' }
    ];
  });

  // Modal to create new custom trait
  const [isTraitModalOpen, setIsTraitModalOpen] = useState(false);
  const [newTraitName, setNewTraitName] = useState('');
  const [newTraitUnit, setNewTraitUnit] = useState('');
  const [newTraitDesc, setNewTraitDesc] = useState('');
  const [traitModalError, setTraitModalError] = useState<string | null>(null);

  // Form input states for custom traits
  const [customTraitValues, setCustomTraitValues] = useState<Record<string, number | ''>>({});
  const [editCustomTraitValues, setEditCustomTraitValues] = useState<Record<string, number | ''>>({});

  const handleCreateTrait = (e: React.FormEvent) => {
    e.preventDefault();
    const nameTrim = newTraitName.trim();
    if (!nameTrim) {
      setTraitModalError('Informe o nome da característica.');
      return;
    }
    const idKey = nameTrim
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]/g, '');
    const finalId = idKey ? idKey.charAt(0).toLowerCase() + idKey.slice(1) : `trait_${Date.now()}`;

    if (customTraitsList.some(t => t.id.toLowerCase() === finalId.toLowerCase() || t.name.toLowerCase() === nameTrim.toLowerCase())) {
      setTraitModalError('Já existe uma característica cadastrada com este nome ou código.');
      return;
    }

    const newTrait: CustomTraitDefinition = {
      id: finalId,
      name: nameTrim,
      unit: newTraitUnit.trim() || undefined,
      description: newTraitDesc.trim() || undefined
    };

    const updatedList = [...customTraitsList, newTrait];
    setCustomTraitsList(updatedList);
    try {
      localStorage.setItem('genzot_custom_traits', JSON.stringify(updatedList));
    } catch (err) {
      console.error(err);
    }

    setNewTraitName('');
    setNewTraitUnit('');
    setNewTraitDesc('');
    setTraitModalError(null);
    setIsTraitModalOpen(false);
  };

  const handleDeleteCustomTrait = (traitId: string) => {
    if (confirm('Deseja remover esta característica customizada? Os dados salvos nos animais existentes serão mantidos.')) {
      const updatedList = customTraitsList.filter(t => t.id !== traitId);
      setCustomTraitsList(updatedList);
      try {
        localStorage.setItem('genzot_custom_traits', JSON.stringify(updatedList));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Template Excel Download Handler (GenZOT Enhanced Excel Model)
  const handleDownloadTemplate = () => {
    const headers = [
      'ID', 'Nome', 'Especie', 'Sexo', 'Data_Nascimento', 'Rebanho', 
      'Manejo', 'ID_Pai', 'ID_Mae', 'Raca1', 'Pct1', 'Raca2', 'Pct2', 'Raca3', 'Pct3',
      'Peso_Nascimento', 'Peso_Desmame', 'Peso_Sobreano', 'GMD_g_dia', 'Perimetro_Escrotal',
      'Area_Olho_Lombo', 'Espessura_Gordura_Subcutanea', 'Marmoreio', 'IPP_Meses', 'IEP_Dias', 'Comprimento_Gestacao',
      'Score_C_E', 'Score_P_P', 'Score_M_M', 'Score_U_U', 'Score_R_R',
      'CAR', 'Temperamento', 'Resistencia_Carrapato', 'Stayability'
    ];

    const sampleData = [
      {
        'ID': 'BOV-E01',
        'Nome': 'GenoTouro Alfa',
        'Especie': 'bovino',
        'Sexo': 'M',
        'Data_Nascimento': '2024-02-10',
        'Rebanho': 'Fazenda_Pampa',
        'Manejo': 'Pasto',
        'ID_Pai': 'BOV-F01',
        'ID_Mae': 'BOV-M01',
        'Raca1': 'Nelore',
        'Pct1': 100,
        'Raca2': '',
        'Pct2': 0,
        'Raca3': '',
        'Pct3': 0,
        'Peso_Nascimento': 32.5,
        'Peso_Desmame': 210.0,
        'Peso_Sobreano': 380.0,
        'GMD_g_dia': 1060,
        'Perimetro_Escrotal': 34.5,
        'Area_Olho_Lombo': 75.2,
        'Espessura_Gordura_Subcutanea': 4.5,
        'Marmoreio': 2.8,
        'IPP_Meses': '',
        'IEP_Dias': '',
        'Comprimento_Gestacao': 288,
        'Score_C_E': 4,
        'Score_P_P': 4,
        'Score_M_M': 3,
        'Score_U_U': 3,
        'Score_R_R': 4,
        'CAR': -0.15,
        'Temperamento': 2,
        'Resistencia_Carrapato': 4,
        'Stayability': 85.0
      },
      {
        'ID': 'BOV-E02',
        'Nome': 'GenoNovilha Beta',
        'Especie': 'bovino',
        'Sexo': 'F',
        'Data_Nascimento': '2024-03-15',
        'Rebanho': 'Fazenda_Pampa',
        'Manejo': 'Pasto',
        'ID_Pai': 'BOV-F02',
        'ID_Mae': 'BOV-M02',
        'Raca1': 'Angus',
        'Pct1': 100,
        'Raca2': '',
        'Pct2': 0,
        'Raca3': '',
        'Pct3': 0,
        'Peso_Nascimento': 30.2,
        'Peso_Desmame': 195.5,
        'Peso_Sobreano': 340.0,
        'GMD_g_dia': 900,
        'Perimetro_Escrotal': '',
        'Area_Olho_Lombo': 68.5,
        'Espessura_Gordura_Subcutanea': 5.2,
        'Marmoreio': 3.5,
        'IPP_Meses': 28,
        'IEP_Dias': 380,
        'Comprimento_Gestacao': 285,
        'Score_C_E': 3,
        'Score_P_P': 4,
        'Score_M_M': 4,
        'Score_U_U': 2,
        'Score_R_R': 5,
        'CAR': -0.05,
        'Temperamento': 1,
        'Resistencia_Carrapato': 3,
        'Stayability': 79.5
      },
      {
        'ID': 'BOV-E03',
        'Nome': 'GenoBezerro F1',
        'Especie': 'bovino',
        'Sexo': 'M',
        'Data_Nascimento': '2024-04-01',
        'Rebanho': 'Fazenda_Pampa',
        'Manejo': 'Creep_Feeding',
        'ID_Pai': 'BOV-F01',
        'ID_Mae': 'BOV-E02',
        'Raca1': 'Angus',
        'Pct1': 50,
        'Raca2': 'Nelore',
        'Pct2': 50,
        'Raca3': '',
        'Pct3': 0,
        'Peso_Nascimento': 33.0,
        'Peso_Desmame': 225.0,
        'Peso_Sobreano': 410.0,
        'GMD_g_dia': 1150,
        'Perimetro_Escrotal': 36.0,
        'Area_Olho_Lombo': 78.0,
        'Espessura_Gordura_Subcutanea': 6.0,
        'Marmoreio': 4.0,
        'IPP_Meses': '',
        'IEP_Dias': '',
        'Comprimento_Gestacao': 286,
        'Score_C_E': 5,
        'Score_P_P': 5,
        'Score_M_M': 4,
        'Score_U_U': 4,
        'Score_R_R': 4,
        'CAR': -0.22,
        'Temperamento': 1,
        'Resistencia_Carrapato': 4,
        'Stayability': 88.0
      }
    ];

    const dictionaryData = [
      { 'Coluna': 'ID', 'Obrigatorio': 'SIM', 'Formato': 'Texto/Número', 'Descrição e Orientações': 'Identificador único e exclusivo do animal no rebanho (Ex: BOV-001, 1024).' },
      { 'Coluna': 'Nome', 'Obrigatorio': 'NÃO', 'Formato': 'Texto', 'Descrição e Orientações': 'Nome, registro RGD ou apelido zootécnico (Ex: Touro Pampa).' },
      { 'Coluna': 'Especie', 'Obrigatorio': 'SIM', 'Formato': 'Texto', 'Descrição e Orientações': "Informe 'bovino' ou 'ovino'." },
      { 'Coluna': 'Sexo', 'Obrigatorio': 'SIM', 'Formato': 'Texto (M/F)', 'Descrição e Orientações': "Sexo do animal: 'M' para Macho (Touro/Bezerro) ou 'F' para Fêmea (Matriz/Novilha)." },
      { 'Coluna': 'Data_Nascimento', 'Obrigatorio': 'NÃO', 'Formato': 'YYYY-MM-DD', 'Descrição e Orientações': 'Data de nascimento para cálculo exato da idade e safras (Ex: 2024-03-15).' },
      { 'Coluna': 'Rebanho', 'Obrigatorio': 'NÃO', 'Formato': 'Texto', 'Descrição e Orientações': 'Nome da fazenda, retiro ou propriedade de origem (Ex: Fazenda_Pampa).' },
      { 'Coluna': 'Manejo', 'Obrigatorio': 'NÃO', 'Formato': 'Texto', 'Descrição e Orientações': 'Grupo contemporâneo / Lote de manejo (Ex: Pasto, Confinado, Creep).' },
      { 'Coluna': 'ID_Pai', 'Obrigatorio': 'NÃO', 'Formato': 'Texto', 'Descrição e Orientações': 'ID do pai para genealogia e matriz A de parentesco (Ex: BOV-F01).' },
      { 'Coluna': 'ID_Mae', 'Obrigatorio': 'NÃO', 'Formato': 'Texto', 'Descrição e Orientações': 'ID da mãe para genealogia e matriz A de parentesco (Ex: BOV-M01).' },
      { 'Coluna': 'Raca1 / Pct1', 'Obrigatorio': 'NÃO', 'Formato': 'Texto / % (0-100)', 'Descrição e Orientações': 'Raça principal e porcentagem (Ex: Nelore, 100 para puros).' },
      { 'Coluna': 'Raca2 / Pct2', 'Obrigatorio': 'NÃO', 'Formato': 'Texto / % (0-100)', 'Descrição e Orientações': 'Segunda raça em cruzamentos (Ex: Angus, 50 para F1).' },
      { 'Coluna': 'Peso_Nascimento', 'Obrigatorio': 'NÃO', 'Formato': 'Decimal (kg)', 'Descrição e Orientações': 'Peso ao nascer em kg (Ex: 32.5).' },
      { 'Coluna': 'Peso_Desmame', 'Obrigatorio': 'NÃO', 'Formato': 'Decimal (kg)', 'Descrição e Orientações': 'Peso ajustado aos 205 dias à desmama em kg (Ex: 210.0).' },
      { 'Coluna': 'Peso_Sobreano', 'Obrigatorio': 'NÃO', 'Formato': 'Decimal (kg)', 'Descrição e Orientações': 'Peso ajustado aos 550 dias ao sobreano em kg (Ex: 380.0).' },
      { 'Coluna': 'Perimetro_Escrotal', 'Obrigatorio': 'NÃO', 'Formato': 'Decimal (cm)', 'Descrição e Orientações': 'Perímetro escrotal ajustado em cm (Apenas machos).' },
      { 'Coluna': 'Area_Olho_Lombo', 'Obrigatorio': 'NÃO', 'Formato': 'Decimal (cm²)', 'Descrição e Orientações': 'Área de Olho de Lombo (AOL) por ultrassonografia (Ex: 75.2).' },
      { 'Coluna': 'Espessura_Gordura_Subcutanea', 'Obrigatorio': 'NÃO', 'Formato': 'Decimal (mm)', 'Descrição e Orientações': 'Espessura de gordura subcutânea (EGS) em mm (Ex: 4.5).' },
      { 'Coluna': 'Scores (C_E, P_P, M_M, U_U, R_R)', 'Obrigatorio': 'NÃO', 'Formato': 'Inteiro (1 a 5)', 'Descrição e Orientações': 'Escores visuais CPM/EPMUR (1 = Fraco/Inferior a 5 = Excelente/Superior).' },
      { 'Coluna': 'CAR', 'Obrigatorio': 'NÃO', 'Formato': 'Decimal (kg/dia)', 'Descrição e Orientações': 'Consumo Alimentar Residual (valores negativos indicam eficiência).' },
      { 'Coluna': 'Temperamento', 'Obrigatorio': 'NÃO', 'Formato': 'Inteiro (1 a 5)', 'Descrição e Orientações': 'Escore de docilidade no tronco (1 = Dócil/Calmo, 5 = Agressivo/Reativo).' }
    ];

    const workbook = XLSX.utils.book_new();

    const wsData = XLSX.utils.json_to_sheet(sampleData, { header: headers });
    wsData['!cols'] = headers.map(h => ({ wch: Math.max(h.length + 3, 14) }));
    XLSX.utils.book_append_sheet(workbook, wsData, 'Modelo_Coleta_Plantel');

    const wsDict = XLSX.utils.json_to_sheet(dictionaryData);
    wsDict['!cols'] = [{ wch: 28 }, { wch: 14 }, { wch: 18 }, { wch: 70 }];
    XLSX.utils.book_append_sheet(workbook, wsDict, 'Dicionario_e_Instrucoes');

    XLSX.writeFile(workbook, 'GenZOT_Modelo_Coleta_Plantel.xlsx');
  };

  // Upload Excel Handler
  const handleUploadExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json<any>(worksheet);

        if (rows.length === 0) {
          alert('Nenhum dado encontrado na planilha.');
          return;
        }

        let importedCount = 0;
        let errorMessages: string[] = [];
        const sireUsageCount: Record<string, number> = {};

        rows.forEach((row: any, idx: number) => {
          const rowNum = idx + 2;
          const rawId = row['ID'] || row['id'];
          if (!rawId) {
            errorMessages.push(`Linha ${rowNum}: ID ausente.`);
            return;
          }

          const cleanId = String(rawId).trim().toUpperCase();
          if (animals.some(a => a.id === cleanId)) {
            errorMessages.push(`Linha ${rowNum}: O animal com ID ${cleanId} já existe no rebanho.`);
            return;
          }

          const name = String(row['Nome'] || row['nome'] || `Animal ${cleanId}`).trim();
          const species = 'bovino' as Species;

          const sex = String(row['Sexo'] || row['sexo'] || 'M').toUpperCase().trim() as Sex;
          if (sex !== 'M' && sex !== 'F') {
            errorMessages.push(`Linha ${rowNum}: Sexo inválido ('${sex}'). Deve ser 'M' ou 'F'.`);
            return;
          }

          const birthDate = String(row['Data_Nascimento'] || row['data_nascimento'] || '2024-01-01').trim();
          const birthYear = parseInt(birthDate.substring(0, 4)) || 2024;

          const rebanho = String(row['Rebanho'] || row['rebanho'] || 'Fazenda_Pampa').trim();
          const manejo = String(row['Manejo'] || row['manejo'] || 'Pasto').trim();

          const sireId = row['ID_Pai'] || row['id_pai'] ? String(row['ID_Pai'] || row['id_pai']).trim().toUpperCase() : null;
          const damId = row['ID_Mae'] || row['id_mae'] ? String(row['ID_Mae'] || row['id_mae']).trim().toUpperCase() : null;

          // Extract breed composition
          const breedComp: Record<string, number> = {};
          const raca1 = String(row['Raca1'] || row['raca1'] || '').trim();
          const pct1 = parseFloat(row['Pct1'] || row['pct1']) || 100;
          const raca2 = String(row['Raca2'] || row['raca2'] || '').trim();
          const pct2 = parseFloat(row['Pct2'] || row['pct2']) || 0;
          const raca3 = String(row['Raca3'] || row['raca3'] || '').trim();
          const pct3 = parseFloat(row['Pct3'] || row['pct3']) || 0;
          const raca4 = String(row['Raca4'] || row['raca4'] || '').trim();
          const pct4 = parseFloat(row['Pct4'] || row['pct4']) || 0;

          const b1 = raca1;
          const b2 = raca2;
          const b3 = raca3;
          const b4 = raca4;
          let p1 = pct1;
          let p2 = b2 ? pct2 : 0;
          let p3 = b3 ? pct3 : 0;
          let p4 = b4 ? pct4 : 0;

          if (b1) {
            const totalPct = p1 + p2 + p3 + p4;
            if (totalPct > 0) {
              breedComp[b1] = p1 / totalPct;
              if (b2 && p2 > 0) breedComp[b2] = p2 / totalPct;
              if (b3 && p3 > 0) breedComp[b3] = p3 / totalPct;
              if (b4 && p4 > 0) breedComp[b4] = p4 / totalPct;
            } else {
              breedComp[b1] = 1.0;
            }
          } else {
            breedComp['Nelore'] = 1.0;
          }

          // Parse phenotypes
          const phenotypes: any = {
            scores: {
              score1: parseInt(row['Score_C_E'] || row['score_c_e']) || 3,
              score2: parseInt(row['Score_P_P'] || row['score_p_p']) || 3,
              score3: parseInt(row['Score_M_M'] || row['score_m_m']) || 3
            }
          };

          const pn = row['Peso_Nascimento'] || row['peso_nascimento'];
          const pd = row['Peso_Desmame'] || row['peso_desmame'];
          const ps = row['Peso_Sobreano'] || row['peso_sobreano'];
          const pe = row['Perimetro_Escrotal'] || row['perimetro_escrotal'];
          const aol = row['Area_Olho_Lombo'] || row['area_olho_lombo'];
          const egs = row['Espessura_Gordura_Subcutanea'] || row['espessura_gordura_subcutanea'];

          if (pn !== undefined && pn !== '') {
            phenotypes.pn = parseFloat(pn);
            phenotypes.pesoNascimento = parseFloat(pn);
          }
          if (pd !== undefined && pd !== '') {
            phenotypes.pd = parseFloat(pd);
            phenotypes.pesoDesmame = parseFloat(pd);
          }
          if (ps !== undefined && ps !== '') {
            phenotypes.ps = parseFloat(ps);
            phenotypes.pesoSobreano = parseFloat(ps);
          }
          if (pe !== undefined && pe !== '') {
            phenotypes.pe = parseFloat(pe);
          }
          if (aol !== undefined && aol !== '') {
            phenotypes.aol = parseFloat(aol);
          }
          if (egs !== undefined && egs !== '') {
            phenotypes.egs = parseFloat(egs);
          }

          const dataPesagemDesm = row['Data_Pesagem_Desmame'] || row['data_pesagem_desmame'] || row['DataPesagemDesmame'];
          const dataPesagemSob = row['Data_Pesagem_Sobreano'] || row['data_pesagem_sobreano'] || row['DataPesagemSobreano'];
          const idadeDesmDias = row['Idade_Desmame_Dias'] || row['idade_desmame_dias'];
          const idadeSobDias = row['Idade_Sobreano_Dias'] || row['idade_sobreano_dias'];

          if (dataPesagemDesm) phenotypes.dataPesagemDesmame = String(dataPesagemDesm).trim();
          if (dataPesagemSob) phenotypes.dataPesagemSobreano = String(dataPesagemSob).trim();
          if (idadeDesmDias !== undefined && idadeDesmDias !== '') phenotypes.idadeDesmameDias = parseFloat(idadeDesmDias);
          if (idadeSobDias !== undefined && idadeSobDias !== '') phenotypes.idadeSobreanoDias = parseFloat(idadeSobDias);

          const gmdVal = row['GMD'] || row['gmd'] || row['GMD_g_dia'];
          const marmoreioVal = row['Marmoreio'] || row['marmoreio'];
          const ippVal = row['IPP'] || row['ipp'] || row['IPP_Meses'];
          const iepVal = row['IEP'] || row['iep'] || row['IEP_Dias'];
          const cgVal = row['Comprimento_Gestacao'] || row['comprimento_gestacao'] || row['CG'] || row['cg'];
          const car = row['CAR'] || row['car'];
          const temperamento = row['Temperamento'] || row['temperamento'];
          const resistencia = row['Resistencia_Carrapato'] || row['resistencia_carrapato'];
          const stayability = row['Stayability'] || row['stayability'];

          if (gmdVal !== undefined && gmdVal !== '') phenotypes.gmd = parseFloat(gmdVal);
          if (marmoreioVal !== undefined && marmoreioVal !== '') phenotypes.marmoreio = parseFloat(marmoreioVal);
          if (ippVal !== undefined && ippVal !== '') phenotypes.ipp = parseFloat(ippVal);
          if (iepVal !== undefined && iepVal !== '') phenotypes.iep = parseFloat(iepVal);
          if (cgVal !== undefined && cgVal !== '') phenotypes.cg = parseFloat(cgVal);

          if (car !== undefined && car !== '') {
            phenotypes.car = parseFloat(car);
          }
          if (temperamento !== undefined && temperamento !== '') {
            phenotypes.temperamento = parseInt(temperamento);
          }
          if (resistencia !== undefined && resistencia !== '') {
            phenotypes.resistenciaCarrapato = parseInt(resistencia);
          }
          if (stayability !== undefined && stayability !== '') {
            phenotypes.stayability = parseFloat(stayability);
          }

          // Add species-specific EPMUR scores
          phenotypes.epmur_E = parseInt(row['Score_C_E'] || row['score_c_e']) || phenotypes.scores.score1 || 3;
          phenotypes.epmur_P = parseInt(row['Score_P_P'] || row['score_p_p']) || phenotypes.scores.score2 || 3;
          phenotypes.epmur_M = parseInt(row['Score_M_M'] || row['score_m_m']) || phenotypes.scores.score3 || 3;
          phenotypes.epmur_U = parseInt(row['Score_U_U'] || row['score_u_u'] || row['Score_Umbigo']) || 3;
          phenotypes.epmur_R = parseInt(row['Score_R_R'] || row['score_r_r'] || row['Score_Raca']) || 4;

          // Compute daily average gain (GMD) if not explicitly set
          if (!phenotypes.gmd && phenotypes.pesoSobreano && phenotypes.pesoDesmame) {
            phenotypes.gmd = Math.round(((phenotypes.pesoSobreano - phenotypes.pesoDesmame) / 160) * 1000);
          }

          // Parse semen purchase info
          const rawOrigemSemen = String(row['OrigemSemen'] || row['Semen'] || row['CentralSemen'] || row['Central_Inseminacao'] || '').toLowerCase();
          const isSemenPurchase = rawOrigemSemen.includes('sim') || rawOrigemSemen.includes('true') || Boolean(row['CentralSemen'] || row['Central_Inseminacao']);
          const semenInfo = isSemenPurchase ? {
            central: String(row['CentralSemen'] || row['Central_Inseminacao'] || row['Central'] || 'Central Inseminação').trim(),
            codigoCentral: String(row['CodigoCentral'] || row['Codigo_Central'] || row['Registro_Central'] || '').trim(),
            dosesEstoque: parseFloat(row['DosesEstoque'] || row['Doses'] || row['Doses_Estoque']) || undefined,
            precoDose: parseFloat(row['PrecoDose'] || row['Preco_Dose'] || row['Valor_Dose']) || undefined,
            registroRgd: String(row['RGD'] || row['Registro_RGD'] || '').trim()
          } : undefined;

          const imageUrl = row['Foto'] || row['foto'] || row['Foto_URL'] || row['Foto_Url'] || row['Imagem'] || row['Image_URL'] ? String(row['Foto'] || row['foto'] || row['Foto_URL'] || row['Foto_Url'] || row['Imagem'] || row['Image_URL']).trim() : undefined;
          const videoUrl = row['Video'] || row['video'] || row['Video_URL'] || row['Video_Url'] ? String(row['Video'] || row['video'] || row['Video_URL'] || row['Video_Url']).trim() : undefined;

          const newAnimal: Animal = {
            id: cleanId,
            name,
            species,
            sex,
            birthDate,
            birthYear,
            sireId,
            damId,
            breedComp,
            rebanho: isSemenPurchase ? (rebanho || 'Central_Inseminacao') : rebanho,
            manejo,
            isSemenPurchase,
            semenInfo,
            phenotypes,
            imageUrl,
            videoUrl
          };

          onAddAnimal(newAnimal);
          importedCount++;

          if (sireId) {
            const normSire = sireId.toUpperCase();
            sireUsageCount[normSire] = (sireUsageCount[normSire] || 0) + 1;
          }
        });

        // Deduct semen doses for imported calves
        Object.entries(sireUsageCount).forEach(([sId, count]) => {
          const sireBull = animals.find(a => a.id.toUpperCase() === sId || (a.semenInfo?.codigoCentral && a.semenInfo.codigoCentral.toUpperCase() === sId));
          if (sireBull && (sireBull.isSemenPurchase || sireBull.semenInfo) && sireBull.semenInfo?.dosesEstoque !== undefined) {
            const newStock = Math.max(0, sireBull.semenInfo.dosesEstoque - count);
            onUpdateAnimal(sireBull.id, {
              ...sireBull,
              semenInfo: {
                ...sireBull.semenInfo,
                dosesEstoque: newStock
              }
            });
          }
        });

        if (importedCount > 0) {
          alert(`${importedCount} animais importados com sucesso!`);
        }
        if (errorMessages.length > 0) {
          alert(`Ocorreram alguns avisos ou erros na importação:\n\n` + errorMessages.slice(0, 10).join('\n') + (errorMessages.length > 10 ? '\n...e outros ' + (errorMessages.length - 10) + ' erros.' : ''));
        }
      } catch (err: any) {
        alert('Erro ao processar arquivo Excel. Certifique-se de usar um arquivo .xlsx válido construído com base no nosso template padrão. Erro: ' + err?.message);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  // Form State
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<Species>('bovino');
  const [sex, setSex] = useState<Sex>('M');
  const [birthDate, setBirthDate] = useState('2023-08-15');
  const [sireId, setSireId] = useState('');
  const [damId, setDamId] = useState('');
  const [rebanho, setRebanho] = useState('Fazenda_Pampa');
  const [manejo, setManejo] = useState('Pasto');

  // Semen Purchase Registration States
  const [isSemenPurchase, setIsSemenPurchase] = useState(false);
  const [semenCentral, setSemenCentral] = useState('Alta Genetics');
  const [semenCodigoCentral, setSemenCodigoCentral] = useState('');
  const [semenDosesEstoque, setSemenDosesEstoque] = useState<number | ''>(100);
  const [semenPrecoDose, setSemenPrecoDose] = useState<number | ''>(50);
  const [semenRegistroRgd, setSemenRegistroRgd] = useState('');

  // Editing Animal Semen States
  const [editIsSemenPurchase, setEditIsSemenPurchase] = useState(false);
  const [editSemenCentral, setEditSemenCentral] = useState('');
  const [editSemenCodigoCentral, setEditSemenCodigoCentral] = useState('');
  const [editSemenDosesEstoque, setEditSemenDosesEstoque] = useState<number | ''>('');
  const [editSemenPrecoDose, setEditSemenPrecoDose] = useState<number | ''>('');
  const [editSemenRegistroRgd, setEditSemenRegistroRgd] = useState('');

  // Origin Filter State
  const [selectedOrigin, setSelectedOrigin] = useState<'all' | 'rebanho' | 'semen'>('all');

  // Media (Photo & Video) States for Add Animal Form
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [mediaInputMode, setMediaInputMode] = useState<'upload' | 'url'>('upload');

  // Media States for Edit Animal Form
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editVideoUrl, setEditVideoUrl] = useState('');
  const [editMediaInputMode, setEditMediaInputMode] = useState<'upload' | 'url'>('upload');

  // State to view Fullscreen/Modal Photo or Video of an animal
  const [selectedMediaAnimal, setSelectedMediaAnimal] = useState<Animal | null>(null);

  // Helper for processing local image upload (converts to data URL base64)
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      alert('A imagem é muito grande. Escolha uma foto de até 8MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (isEdit) {
        setEditImageUrl(result);
      } else {
        setImageUrl(result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Helper for processing local video upload (converts to data URL base64 or video object URL)
  const handleVideoFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      alert('O vídeo é muito pesado para armazenamento local. Recomendamos vídeos de até 50MB ou informar o link do YouTube/Drive/Nuvem.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (isEdit) {
        setEditVideoUrl(result);
      } else {
        setVideoUrl(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenSemenForm = () => {
    setShowAddForm(true);
    setIsSemenPurchase(true);
    setSex('M');
    setRebanho('Central_Inseminacao');
    setSireId('');
    setDamId('');
    if (!name) setName('Touro Doador (Sêmen Adquirido)');
    if (!semenCentral) setSemenCentral('Alta Genetics');
  };

  // Breed Composition inputs
  const [breed1, setBreed1] = useState('');
  const [pct1, setPct1] = useState(100);
  const [breed2, setBreed2] = useState('');
  const [pct2, setPct2] = useState(0);
  const [breed3, setBreed3] = useState('');
  const [pct3, setPct3] = useState(0);
  const [breed4, setBreed4] = useState('');
  const [pct4, setPct4] = useState(0);

  const applyBreedPreset = (preset: 'nelore_po' | 'angus_po' | 'senepol_po' | 'brangus_58' | 'braford_58' | 'f1_nelore_angus' | 'cruzado_34', isEdit = false) => {
    if (!isEdit) {
      if (preset === 'nelore_po') {
        setBreed1('Nelore'); setPct1(100); setBreed2(''); setPct2(0); setBreed3(''); setPct3(0); setBreed4(''); setPct4(0);
      } else if (preset === 'angus_po') {
        setBreed1('Angus'); setPct1(100); setBreed2(''); setPct2(0); setBreed3(''); setPct3(0); setBreed4(''); setPct4(0);
      } else if (preset === 'senepol_po') {
        setBreed1('Senepol'); setPct1(100); setBreed2(''); setPct2(0); setBreed3(''); setPct3(0); setBreed4(''); setPct4(0);
      } else if (preset === 'brangus_58') {
        setBreed1('Angus'); setPct1(62.5); setBreed2('Zebu'); setPct2(37.5); setBreed3(''); setPct3(0); setBreed4(''); setPct4(0);
      } else if (preset === 'braford_58') {
        setBreed1('Hereford'); setPct1(62.5); setBreed2('Zebu'); setPct2(37.5); setBreed3(''); setPct3(0); setBreed4(''); setPct4(0);
      } else if (preset === 'f1_nelore_angus') {
        setBreed1('Nelore'); setPct1(50); setBreed2('Angus'); setPct2(50); setBreed3(''); setPct3(0); setBreed4(''); setPct4(0);
      } else if (preset === 'cruzado_34') {
        setBreed1('Angus'); setPct1(75); setBreed2('Nelore'); setPct2(25); setBreed3(''); setPct3(0); setBreed4(''); setPct4(0);
      }
    } else {
      if (preset === 'nelore_po') {
        setEditBreed1('Nelore'); setEditPct1(100); setEditBreed2(''); setEditPct2(0); setEditBreed3(''); setEditPct3(0); setEditBreed4(''); setEditPct4(0);
      } else if (preset === 'angus_po') {
        setEditBreed1('Angus'); setEditPct1(100); setEditBreed2(''); setEditPct2(0); setEditBreed3(''); setEditPct3(0); setEditBreed4(''); setEditPct4(0);
      } else if (preset === 'senepol_po') {
        setEditBreed1('Senepol'); setEditPct1(100); setEditBreed2(''); setEditPct2(0); setEditBreed3(''); setEditPct3(0); setEditBreed4(''); setEditPct4(0);
      } else if (preset === 'brangus_58') {
        setEditBreed1('Angus'); setEditPct1(62.5); setEditBreed2('Zebu'); setEditPct2(37.5); setEditBreed3(''); setEditPct3(0); setEditBreed4(''); setEditPct4(0);
      } else if (preset === 'braford_58') {
        setEditBreed1('Hereford'); setEditPct1(62.5); setEditBreed2('Zebu'); setEditPct2(37.5); setEditBreed3(''); setEditPct3(0); setEditBreed4(''); setEditPct4(0);
      } else if (preset === 'f1_nelore_angus') {
        setEditBreed1('Nelore'); setEditPct1(50); setEditBreed2('Angus'); setEditPct2(50); setEditBreed3(''); setEditPct3(0); setEditBreed4(''); setEditPct4(0);
      } else if (preset === 'cruzado_34') {
        setEditBreed1('Angus'); setEditPct1(75); setEditBreed2('Nelore'); setEditPct2(25); setEditBreed3(''); setEditPct3(0); setEditBreed4(''); setEditPct4(0);
      }
    }
  };

  // Phenotypes State
  const [pn, setPn] = useState<number | ''>('');
  const [pd, setPd] = useState<number | ''>('');
  const [ps, setPs] = useState<number | ''>('');
  const [dataPesagemDesmame, setDataPesagemDesmame] = useState('');
  const [dataPesagemSobreano, setDataPesagemSobreano] = useState('');
  const [idadeDesmameDias, setIdadeDesmameDias] = useState<number | ''>('');
  const [idadeSobreanoDias, setIdadeSobreanoDias] = useState<number | ''>('');
  const [gmd, setGmd] = useState<number | ''>('');

  const [pe, setPe] = useState<number | ''>('');
  const [aol, setAol] = useState<number | ''>('');
  const [egs, setEgs] = useState<number | ''>('');
  const [marmoreio, setMarmoreio] = useState<number | ''>('');
  const [ipp, setIpp] = useState<number | ''>('');
  const [iep, setIep] = useState<number | ''>('');
  const [cg, setCg] = useState<number | ''>('');
  const [car, setCar] = useState<number | ''>('');
  const [temperamento, setTemperamento] = useState<number | ''>('');
  const [resistenciaCarrapato, setResistenciaCarrapato] = useState<number | ''>('');
  const [stayability, setStayability] = useState<number | ''>('');
  const [score4, setScore4] = useState(3); // EPMUR - U (Umbigo)
  const [score5, setScore5] = useState(4); // EPMUR - R (Raça/Racial)

  // Editing Animal State
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const [editName, setEditName] = useState('');
  const [editSex, setEditSex] = useState<Sex>('M');
  const [editBirthDate, setEditBirthDate] = useState('');
  const [editSireId, setEditSireId] = useState('');
  const [editDamId, setEditDamId] = useState('');
  const [editBreed1, setEditBreed1] = useState('');
  const [editPct1, setEditPct1] = useState(100);
  const [editBreed2, setEditBreed2] = useState('');
  const [editPct2, setEditPct2] = useState(0);
  const [editBreed3, setEditBreed3] = useState('');
  const [editPct3, setEditPct3] = useState(0);
  const [editBreed4, setEditBreed4] = useState('');
  const [editPct4, setEditPct4] = useState(0);
  const [editRebanho, setEditRebanho] = useState('');
  const [editManejo, setEditManejo] = useState('Pasto');
  const [editPn, setEditPn] = useState<number | ''>('');
  const [editPd, setEditPd] = useState<number | ''>('');
  const [editPs, setEditPs] = useState<number | ''>('');
  const [editDataPesagemDesmame, setEditDataPesagemDesmame] = useState('');
  const [editDataPesagemSobreano, setEditDataPesagemSobreano] = useState('');
  const [editIdadeDesmameDias, setEditIdadeDesmameDias] = useState<number | ''>('');
  const [editIdadeSobreanoDias, setEditIdadeSobreanoDias] = useState<number | ''>('');
  const [editGmd, setEditGmd] = useState<number | ''>('');

  // Auto-calculate age in days when weighing date changes
  const handleDataPesagemDesmameChange = (weighDate: string, bDate: string = birthDate) => {
    setDataPesagemDesmame(weighDate);
    if (weighDate && bDate) {
      const days = calculateAgeInDays(bDate, weighDate, 205);
      if (days > 0) setIdadeDesmameDias(days);
    }
  };

  const handleDataPesagemSobreanoChange = (weighDate: string, bDate: string = birthDate) => {
    setDataPesagemSobreano(weighDate);
    if (weighDate && bDate) {
      const days = calculateAgeInDays(bDate, weighDate, 550);
      if (days > 0) setIdadeSobreanoDias(days);
    }
  };

  const handleEditDataPesagemDesmameChange = (weighDate: string, bDate: string = editBirthDate) => {
    setEditDataPesagemDesmame(weighDate);
    if (weighDate && bDate) {
      const days = calculateAgeInDays(bDate, weighDate, 205);
      if (days > 0) setEditIdadeDesmameDias(days);
    }
  };

  const handleEditDataPesagemSobreanoChange = (weighDate: string, bDate: string = editBirthDate) => {
    setEditDataPesagemSobreano(weighDate);
    if (weighDate && bDate) {
      const days = calculateAgeInDays(bDate, weighDate, 550);
      if (days > 0) setEditIdadeSobreanoDias(days);
    }
  };

  const [editPe, setEditPe] = useState<number | ''>('');
  const [editAol, setEditAol] = useState<number | ''>('');
  const [editEgs, setEditEgs] = useState<number | ''>('');
  const [editMarmoreio, setEditMarmoreio] = useState<number | ''>('');
  const [editIpp, setEditIpp] = useState<number | ''>('');
  const [editIep, setEditIep] = useState<number | ''>('');
  const [editCg, setEditCg] = useState<number | ''>('');
  const [editCar, setEditCar] = useState<number | ''>('');
  const [editTemperamento, setEditTemperamento] = useState<number | ''>('');
  const [editResistenciaCarrapato, setEditResistenciaCarrapato] = useState<number | ''>('');
  const [editStayability, setEditStayability] = useState<number | ''>('');
  const [editScore1, setEditScore1] = useState(3);
  const [editScore2, setEditScore2] = useState(3);
  const [editScore3, setEditScore3] = useState(3);
  const [editScore4, setEditScore4] = useState(3);
  const [editScore5, setEditScore5] = useState(4);
  const [editValidationError, setEditValidationError] = useState<string | null>(null);

  const startEditing = (a: Animal) => {
    setEditingAnimal(a);
    setEditName(a.name || '');
    setEditSex(a.sex);
    setEditBirthDate(a.birthDate || '');
    setEditSireId(a.sireId || '');
    setEditDamId(a.damId || '');
    setBypassEditPedigreeWarning(false);
    
    // Breed comp extraction
    const breeds = Object.entries(a.breedComp || {});
    if (breeds.length > 0) {
      setEditBreed1(breeds[0][0]);
      setEditPct1(Math.round(breeds[0][1] * 100));
    } else {
      setEditBreed1('Nelore');
      setEditPct1(100);
    }
    
    if (breeds.length > 1) {
      setEditBreed2(breeds[1][0]);
      setEditPct2(Math.round(breeds[1][1] * 100));
    } else {
      setEditBreed2('');
      setEditPct2(0);
    }

    if (breeds.length > 2) {
      setEditBreed3(breeds[2][0]);
      setEditPct3(Math.round(breeds[2][1] * 100));
    } else {
      setEditBreed3('');
      setEditPct3(0);
    }

    if (breeds.length > 3) {
      setEditBreed4(breeds[3][0]);
      setEditPct4(Math.round(breeds[3][1] * 100));
    } else {
      setEditBreed4('');
      setEditPct4(0);
    }
    
    setEditRebanho(a.rebanho || '');
    setEditManejo(a.manejo || 'Pasto');
    
    setEditPn(a.phenotypes.pesoNascimento !== undefined && a.phenotypes.pesoNascimento !== null ? a.phenotypes.pesoNascimento : '');
    setEditPd(a.phenotypes.pesoDesmame !== undefined && a.phenotypes.pesoDesmame !== null ? a.phenotypes.pesoDesmame : '');
    setEditPs(a.phenotypes.pesoSobreano !== undefined && a.phenotypes.pesoSobreano !== null ? a.phenotypes.pesoSobreano : '');
    setEditDataPesagemDesmame(a.phenotypes.dataPesagemDesmame || '');
    setEditDataPesagemSobreano(a.phenotypes.dataPesagemSobreano || '');
    setEditIdadeDesmameDias(a.phenotypes.idadeDesmameDias !== undefined && a.phenotypes.idadeDesmameDias !== null ? a.phenotypes.idadeDesmameDias : '');
    setEditIdadeSobreanoDias(a.phenotypes.idadeSobreanoDias !== undefined && a.phenotypes.idadeSobreanoDias !== null ? a.phenotypes.idadeSobreanoDias : '');
    setEditGmd(a.phenotypes.gmd !== undefined && a.phenotypes.gmd !== null ? a.phenotypes.gmd : '');

    setEditPe(a.phenotypes.pe !== undefined && a.phenotypes.pe !== null ? a.phenotypes.pe : '');
    setEditAol(a.phenotypes.aol !== undefined && a.phenotypes.aol !== null ? a.phenotypes.aol : '');
    setEditEgs(a.phenotypes.egs !== undefined && a.phenotypes.egs !== null ? a.phenotypes.egs : '');
    setEditMarmoreio(a.phenotypes.marmoreio !== undefined && a.phenotypes.marmoreio !== null ? a.phenotypes.marmoreio : '');
    setEditIpp(a.phenotypes.ipp !== undefined && a.phenotypes.ipp !== null ? a.phenotypes.ipp : '');
    setEditIep(a.phenotypes.iep !== undefined && a.phenotypes.iep !== null ? a.phenotypes.iep : '');
    setEditCg(a.phenotypes.cg !== undefined && a.phenotypes.cg !== null ? a.phenotypes.cg : '');
    setEditCar(a.phenotypes.car !== undefined && a.phenotypes.car !== null ? a.phenotypes.car : '');
    setEditTemperamento(a.phenotypes.temperamento !== undefined && a.phenotypes.temperamento !== null ? a.phenotypes.temperamento : '');
    setEditResistenciaCarrapato(a.phenotypes.resistenciaCarrapato !== undefined && a.phenotypes.resistenciaCarrapato !== null ? a.phenotypes.resistenciaCarrapato : '');
    setEditStayability(a.phenotypes.stayability !== undefined && a.phenotypes.stayability !== null ? a.phenotypes.stayability : '');
    
    setEditScore1(a.phenotypes.epmur_E || 3);
    setEditScore2(a.phenotypes.epmur_P || 3);
    setEditScore3(a.phenotypes.epmur_M || 3);
    setEditScore4(a.phenotypes.epmur_U || 3);
    setEditScore5(a.phenotypes.epmur_R || 4);

    // Semen Info extraction
    setEditIsSemenPurchase(Boolean(a.isSemenPurchase));
    setEditSemenCentral(a.semenInfo?.central || 'Alta Genetics');
    setEditSemenCodigoCentral(a.semenInfo?.codigoCentral || '');
    setEditSemenDosesEstoque(a.semenInfo?.dosesEstoque !== undefined ? a.semenInfo.dosesEstoque : '');
    setEditSemenPrecoDose(a.semenInfo?.precoDose !== undefined ? a.semenInfo.precoDose : '');
    setEditSemenRegistroRgd(a.semenInfo?.registroRgd || '');
    
    // Custom traits values extraction
    const loadedCustomValues: Record<string, number | ''> = {};
    customTraitsList.forEach(t => {
      const val = a.phenotypes?.customTraits?.[t.id] ?? a.phenotypes?.[t.id];
      loadedCustomValues[t.id] = (val !== undefined && val !== null && val !== '') ? Number(val) : '';
    });
    setEditCustomTraitValues(loadedCustomValues);

    // Media extraction
    setEditImageUrl(a.imageUrl || '');
    setEditVideoUrl(a.videoUrl || '');

    setEditValidationError(null);
  };

  const handleEditFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnimal) return;
    setEditValidationError(null);
    
    const birthYearVal = parseInt(editBirthDate.split('-')[0]) || 2023;
    const finalSireId = editSireId.trim() ? editSireId.toUpperCase().trim() : null;
    const finalDamId = editDamId.trim() ? editDamId.toUpperCase().trim() : null;
    const finalId = editingAnimal.id; // keeps original ID

    if (finalSireId && finalDamId && finalSireId === finalDamId) {
      setEditValidationError("O pai e a mãe não podem ser o mesmo animal.");
      return;
    }

    const pedigreeValidation = checkPedigreeIssues(
      editSireId,
      editDamId,
      editingAnimal.species,
      birthYearVal
    );

    if (pedigreeValidation.blockings.length > 0) {
      setEditValidationError(`Inconsistência de Pedigree: ${pedigreeValidation.blockings.join(" | ")}`);
      return;
    }

    if (pedigreeValidation.warnings.length > 0 && !bypassEditPedigreeWarning) {
      setEditValidationError(
        `Aviso de Pedigree: ${pedigreeValidation.warnings.join(" ")} Caso queira salvar a alteração mesmo com pais ausentes (serão considerados fundadores), marque a caixa "Confirmar pedigree com pais ausentes" abaixo e tente salvar novamente.`
      );
      return;
    }

    if (finalSireId) {
      const sireInfo = animals.find(a => a.id === finalSireId);
      if (sireInfo) {
        if (sireInfo.sex !== 'M') {
          setEditValidationError(`Inconsistência (Sexo): O reprodutor informado (${finalSireId}) não é macho.`);
          return;
        }
        if (birthYearVal <= sireInfo.birthYear) {
          setEditValidationError(`Inconsistência Genética: A data de nascimento é igual ou anterior ao pai (${finalSireId}).`);
          return;
        }
      }
    }

    if (finalDamId) {
      const damInfo = animals.find(a => a.id === finalDamId);
      if (damInfo) {
        if (damInfo.sex !== 'F') {
          setEditValidationError(`Inconsistência (Sexo): A matriz informada (${finalDamId}) não é fêmea.`);
          return;
        }
        if (birthYearVal <= damInfo.birthYear) {
          setEditValidationError(`Inconsistência Genética: A data de nascimento é igual ou anterior à mãe (${finalDamId}).`);
          return;
        }
      }
    }

    // Checking progeny roles contradicts new sex settings
    const usedAsSire = animals.some(a => a.sireId === finalId);
    const usedAsDam = animals.some(a => a.damId === finalId);

    if (editSex === 'F' && usedAsSire) {
       setEditValidationError(`Inconsistência Bissexual: O registro ${finalId} já é pai de outro animal e não pode ser alterado para fêmea.`);
       return;
    }
    if (editSex === 'M' && usedAsDam) {
       setEditValidationError(`Inconsistência Bissexual: O registro ${finalId} já é mãe de outro animal e não pode ser alterado para macho.`);
       return;
    }

    // Build Breed Composition
    const breedComp: { [key: string]: number } = {};
    const eb1 = editBreed1.trim();
    const eb2 = editBreed2.trim();
    const eb3 = editBreed3.trim();
    const eb4 = editBreed4.trim();
    
    let ep1 = editPct1;
    let ep2 = eb2 && editPct2 > 0 ? editPct2 : 0;
    let ep3 = eb3 && editPct3 > 0 ? editPct3 : 0;
    let ep4 = eb4 && editPct4 > 0 ? editPct4 : 0;

    if (!eb1) {
      breedComp['Nelore'] = 1.0;
    } else {
      const totalPct = ep1 + ep2 + ep3 + ep4;
      if (totalPct > 0) {
        breedComp[eb1] = ep1 / totalPct;
        if (eb2 && ep2 > 0) breedComp[eb2] = ep2 / totalPct;
        if (eb3 && ep3 > 0) breedComp[eb3] = ep3 / totalPct;
        if (eb4 && ep4 > 0) breedComp[eb4] = ep4 / totalPct;
      } else {
        breedComp[eb1] = 1.0;
      }
    }

    // Build Phenotypes
    const phenotypes: any = { ...editingAnimal.phenotypes };
    phenotypes.pesoNascimento = editPn !== '' ? Number(editPn) : null;
    phenotypes.pesoDesmame = editPd !== '' ? Number(editPd) : null;
    phenotypes.pesoSobreano = editPs !== '' ? Number(editPs) : null;
    phenotypes.dataPesagemDesmame = editDataPesagemDesmame.trim() || null;
    phenotypes.dataPesagemSobreano = editDataPesagemSobreano.trim() || null;
    phenotypes.idadeDesmameDias = editIdadeDesmameDias !== '' ? Number(editIdadeDesmameDias) : null;
    phenotypes.idadeSobreanoDias = editIdadeSobreanoDias !== '' ? Number(editIdadeSobreanoDias) : null;
    phenotypes.pe = editPe !== '' ? Number(editPe) : null;

    phenotypes.aol = editAol !== '' ? Number(editAol) : null;
    phenotypes.egs = editEgs !== '' ? Number(editEgs) : null;
    phenotypes.marmoreio = editMarmoreio !== '' ? Number(editMarmoreio) : null;
    phenotypes.ipp = editIpp !== '' ? Number(editIpp) : null;
    phenotypes.iep = editIep !== '' ? Number(editIep) : null;
    phenotypes.cg = editCg !== '' ? Number(editCg) : null;
    phenotypes.car = editCar !== '' ? Number(editCar) : null;
    phenotypes.temperamento = editTemperamento !== '' ? Number(editTemperamento) : null;
    phenotypes.resistenciaCarrapato = editResistenciaCarrapato !== '' ? Number(editResistenciaCarrapato) : null;
    phenotypes.stayability = editStayability !== '' ? Number(editStayability) : null;

    if (editGmd !== '') {
      phenotypes.gmd = Number(editGmd);
    } else if (phenotypes.pesoSobreano && phenotypes.pesoDesmame) {
      phenotypes.gmd = Math.round(((phenotypes.pesoSobreano - phenotypes.pesoDesmame) / 160) * 1000);
    } else {
      delete phenotypes.gmd;
    }

    phenotypes.epmur_E = editScore1;
    phenotypes.epmur_P = editScore2;
    phenotypes.epmur_M = editScore3;
    phenotypes.epmur_U = editScore4;
    phenotypes.epmur_R = editScore5;

    // Collect custom traits values
    const editCustomObj: Record<string, number> = {};
    customTraitsList.forEach(t => {
      const val = editCustomTraitValues[t.id];
      if (val !== undefined && val !== '') {
        const numVal = Number(val);
        phenotypes[t.id] = numVal;
        editCustomObj[t.id] = numVal;
      } else {
        delete phenotypes[t.id];
      }
    });
    if (Object.keys(editCustomObj).length > 0) {
      phenotypes.customTraits = editCustomObj;
    }

    const updatedAnimal: Animal = {
      ...editingAnimal,
      name: editName,
      sex: editSex,
      birthDate: editBirthDate,
      birthYear: birthYearVal,
      sireId: finalSireId,
      damId: finalDamId,
      breedComp,
      rebanho: editIsSemenPurchase ? (editRebanho || 'Central_Inseminacao') : editRebanho,
      manejo: editManejo,
      isSemenPurchase: editIsSemenPurchase,
      semenInfo: editIsSemenPurchase ? {
        central: editSemenCentral.trim() || 'Central Inseminação',
        codigoCentral: editSemenCodigoCentral.trim(),
        dosesEstoque: editSemenDosesEstoque !== '' ? Number(editSemenDosesEstoque) : undefined,
        precoDose: editSemenPrecoDose !== '' ? Number(editSemenPrecoDose) : undefined,
        registroRgd: editSemenRegistroRgd.trim(),
      } : undefined,
      phenotypes,
      imageUrl: editImageUrl.trim() || undefined,
      videoUrl: editVideoUrl.trim() || undefined,
    };

    onUpdateAnimal(finalId, updatedAnimal);

    // Auto update semen stock if sireId changed during edit
    const oldSireId = editingAnimal.sireId;
    if (oldSireId !== finalSireId) {
      if (oldSireId) {
        const oldSireBull = animals.find(a => a.id.toUpperCase() === oldSireId.toUpperCase());
        if (oldSireBull && (oldSireBull.isSemenPurchase || oldSireBull.semenInfo) && oldSireBull.semenInfo?.dosesEstoque !== undefined) {
          onUpdateAnimal(oldSireBull.id, {
            ...oldSireBull,
            semenInfo: {
              ...oldSireBull.semenInfo,
              dosesEstoque: oldSireBull.semenInfo.dosesEstoque + 1
            }
          });
        }
      }
      if (finalSireId) {
        const newSireBull = animals.find(a => a.id.toUpperCase() === finalSireId.toUpperCase());
        if (newSireBull && (newSireBull.isSemenPurchase || newSireBull.semenInfo) && newSireBull.semenInfo?.dosesEstoque !== undefined && newSireBull.semenInfo.dosesEstoque > 0) {
          onUpdateAnimal(newSireBull.id, {
            ...newSireBull,
            semenInfo: {
              ...newSireBull.semenInfo,
              dosesEstoque: newSireBull.semenInfo.dosesEstoque - 1
            }
          });
        }
      }
    }

    setEditingAnimal(null);
  };

  // Sire/Dam live validation info
  const liveSire = useMemo(() => {
    const sId = sireId.trim().toUpperCase();
    if (!sId) return null;
    const found = animals.find(a => a.id === sId);
    return {
      id: sId,
      found: !!found,
      animal: found,
      genderCorrect: found ? found.sex === 'M' : true,
      speciesCorrect: found ? found.species === species : true
    };
  }, [sireId, animals, species]);

  const liveDam = useMemo(() => {
    const dId = damId.trim().toUpperCase();
    if (!dId) return null;
    const found = animals.find(a => a.id === dId);
    return {
      id: dId,
      found: !!found,
      animal: found,
      genderCorrect: found ? found.sex === 'F' : true,
      speciesCorrect: found ? found.species === species : true
    };
  }, [damId, animals, species]);

  const liveEditSire = useMemo(() => {
    const sId = editSireId.trim().toUpperCase();
    if (!sId) return null;
    const found = animals.find(a => a.id === sId);
    return {
      id: sId,
      found: !!found,
      animal: found,
      genderCorrect: found ? found.sex === 'M' : true,
      speciesCorrect: found && editingAnimal ? found.species === editingAnimal.species : true
    };
  }, [editSireId, animals, editingAnimal]);

  const liveEditDam = useMemo(() => {
    const dId = editDamId.trim().toUpperCase();
    if (!dId) return null;
    const found = animals.find(a => a.id === dId);
    return {
      id: dId,
      found: !!found,
      animal: found,
      genderCorrect: found ? found.sex === 'F' : true,
      speciesCorrect: found && editingAnimal ? found.species === editingAnimal.species : true
    };
  }, [editDamId, animals, editingAnimal]);

  const checkPedigreeIssues = (
    sireIdVal: string,
    damIdVal: string,
    offspringSpecies: Species,
    offspringBirthYear: number
  ) => {
    const sId = sireIdVal.trim().toUpperCase();
    const dId = damIdVal.trim().toUpperCase();
    const warnings: string[] = [];
    const blockings: string[] = [];

    if (sId) {
      const sire = animals.find(a => a.id === sId);
      if (!sire) {
        warnings.push(`Pai (${sId}) não foi localizado no rebanho.`);
      } else {
        if (sire.sex !== 'M') {
          blockings.push(`Sexo incorreto do reprodutor: o pai (${sId}) está cadastrado como fêmea.`);
        }
        if (sire.species !== offspringSpecies) {
          blockings.push(`Espécie divergente: o pai (${sId}) é ${sire.species}, diferente do filhote (${offspringSpecies}).`);
        }
        if (offspringBirthYear <= sire.birthYear) {
          blockings.push(`Inconsistência cronológica: o ano de nascimento do filhote (${offspringBirthYear}) não pode ser anterior ou igual ao do pai (${sire.birthYear}).`);
        }
      }
    }

    if (dId) {
      const dam = animals.find(a => a.id === dId);
      if (!dam) {
        warnings.push(`Mãe (${dId}) não foi localizada no rebanho.`);
      } else {
        if (dam.sex !== 'F') {
          blockings.push(`Sexo incorreto da matriz: a mãe (${dId}) está cadastrada como macho.`);
        }
        if (dam.species !== offspringSpecies) {
          blockings.push(`Espécie divergente: a mãe (${dId}) é ${dam.species}, diferente do filhote (${offspringSpecies}).`);
        }
        if (offspringBirthYear <= dam.birthYear) {
          blockings.push(`Inconsistência cronológica: o ano de nascimento do filhote (${offspringBirthYear}) não pode ser anterior ou igual ao da mãe (${dam.birthYear}).`);
        }
      }
    }

    return { warnings, blockings };
  };

  const getBiologicalWarning = (val: number | '', trait: string, species: Species) => {
    if (val === '') return null;
    const num = Number(val);
    if (num < 0) return 'Negativo';
    if (trait === 'pn' && num > 80) return 'PN extremo (>80kg)';
    if (trait === 'pd' && num > 400) return 'PD extremo (>400kg)';
    if (trait === 'ps' && num > 1000) return 'PS extremo (>1000kg)';
    if (trait === 'gmd' && (num < 50 || num > 2500)) return 'GMD atípico (comum 200-2000g/d)';
    if (trait === 'pe' && num > 55) return 'PE extremo (>55cm)';
    if (trait === 'aol' && num > 150) return 'AOL extrema (>150cm²)';
    if (trait === 'egs' && num > 40) return 'EGS extrema (>40mm)';
    if (trait === 'marmoreio' && (num < 0 || num > 25)) return 'Marmoreio atípico (0.5% a 20%)';
    if (trait === 'ipp' && (num < 15 || num > 60)) return 'IPP atípica (comum 20 a 48 meses)';
    if (trait === 'iep' && (num < 280 || num > 700)) return 'IEP atípico (comum 330 a 550 dias)';
    if (trait === 'cg' && (num < 250 || num > 330)) return 'CG atípico (comum 280 a 300 dias)';
    if (trait === 'car' && (num < -2.0 || num > 2.0)) return 'CAR extremo (comum entre -1.5 e +1.5)';
    if (trait === 'temperamento' && (num < 1 || num > 5)) return 'Escore deve ser de 1 a 5';
    if (trait === 'resistenciaCarrapato' && (num < 1 || num > 5)) return 'Escore deve ser de 1 a 5';
    if (trait === 'stayability' && (num < 0 || num > 100)) return 'Stayability deve ser de 0% a 100%';
    return null;
  };

  // Morphological Score
  const [score1, setScore1] = useState(3); // C (CPM) or E (EPMUR)
  const [score2, setScore2] = useState(3); // P (CPM) or P (EPMUR)
  const [score3, setScore3] = useState(3); // M (CPM) or M (EPMUR)

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    if (!id.trim() || !name.trim()) return;

    const birthYearVal = parseInt(birthDate.split('-')[0]) || 2023;
    const finalSireId = sireId.trim() ? sireId.toUpperCase().trim() : null;
    const finalDamId = damId.trim() ? damId.toUpperCase().trim() : null;
    const finalId = id.toUpperCase().trim();

    // Validations:
    if (finalSireId && finalDamId && finalSireId === finalDamId) {
      setValidationError("O pai e a mãe não podem ser o mesmo animal.");
      return;
    }

    const pedigreeValidation = checkPedigreeIssues(
      sireId,
      damId,
      species,
      birthYearVal
    );

    if (pedigreeValidation.blockings.length > 0) {
      setValidationError(`Inconsistência de Pedigree: ${pedigreeValidation.blockings.join(" | ")}`);
      return;
    }

    if (pedigreeValidation.warnings.length > 0 && !bypassPedigreeWarning) {
      setValidationError(
        `Aviso de Pedigree: ${pedigreeValidation.warnings.join(" ")} Caso queira registrar este animal mesmo com pais ausentes (serão considerados fundadores), marque a caixa "Confirmar pedigree com pais ausentes" abaixo e tente salvar novamente.`
      );
      return;
    }

    if (finalSireId) {
      const sireInfo = animals.find(a => a.id === finalSireId);
      if (sireInfo) {
        if (sireInfo.sex !== 'M') {
          setValidationError(`Inconsistência (Sexo): O reprodutor informado (${finalSireId}) não é macho.`);
          return;
        }
        if (birthYearVal <= sireInfo.birthYear) {
          setValidationError(`Inconsistência Genética: A data de nascimento é igual ou anterior ao pai (${finalSireId}).`);
          return;
        }
      }
    }

    if (finalDamId) {
      const damInfo = animals.find(a => a.id === finalDamId);
      if (damInfo) {
        if (damInfo.sex !== 'F') {
          setValidationError(`Inconsistência (Sexo): A matriz informada (${finalDamId}) não é fêmea.`);
          return;
        }
        if (birthYearVal <= damInfo.birthYear) {
          setValidationError(`Inconsistência Genética: A data de nascimento é igual ou anterior à mãe (${finalDamId}).`);
          return;
        }
      }
    }

    // Checking its presence as parent across the herd if trying to create an animal that contradicts existing progeny
    const usedAsSire = animals.some(a => a.sireId === finalId);
    const usedAsDam = animals.some(a => a.damId === finalId);

    if (sex === 'F' && usedAsSire) {
       setValidationError(`Inconsistência Bissexual: O registro ${finalId} já é pai de outro animal e não pode ser cadastrado como fêmea.`);
       return;
    }
    if (sex === 'M' && usedAsDam) {
       setValidationError(`Inconsistência Bissexual: O registro ${finalId} já é mãe de outro animal e não pode ser cadastrado como macho.`);
       return;
    }

    // Build Breed Composition
    const breedComp: { [key: string]: number } = {};
    const b1 = breed1.trim();
    const b2 = breed2.trim();
    const b3 = breed3.trim();
    const b4 = breed4.trim();
    
    let p1 = pct1;
    let p2 = b2 && pct2 > 0 ? pct2 : 0;
    let p3 = b3 && pct3 > 0 ? pct3 : 0;
    let p4 = b4 && pct4 > 0 ? pct4 : 0;

    if (!b1) {
      breedComp['Nelore'] = 1.0;
    } else {
      const totalPct = p1 + p2 + p3 + p4;
      if (totalPct > 0) {
        breedComp[b1] = p1 / totalPct;
        if (b2 && p2 > 0) breedComp[b2] = p2 / totalPct;
        if (b3 && p3 > 0) breedComp[b3] = p3 / totalPct;
        if (b4 && p4 > 0) breedComp[b4] = p4 / totalPct;
      } else {
        breedComp[b1] = 1.0;
      }
    }

    // Build Phenotypes
    const phenotypes: any = {};
    if (pn !== '') phenotypes.pesoNascimento = Number(pn);
    if (pd !== '') phenotypes.pesoDesmame = Number(pd);
    if (ps !== '') phenotypes.pesoSobreano = Number(ps);
    if (dataPesagemDesmame.trim()) phenotypes.dataPesagemDesmame = dataPesagemDesmame.trim();
    if (dataPesagemSobreano.trim()) phenotypes.dataPesagemSobreano = dataPesagemSobreano.trim();
    if (idadeDesmameDias !== '') phenotypes.idadeDesmameDias = Number(idadeDesmameDias);
    if (idadeSobreanoDias !== '') phenotypes.idadeSobreanoDias = Number(idadeSobreanoDias);
    if (gmd !== '') phenotypes.gmd = Number(gmd);

    if (pe !== '') phenotypes.pe = Number(pe);
    if (aol !== '') phenotypes.aol = Number(aol);
    if (egs !== '') phenotypes.egs = Number(egs);
    if (marmoreio !== '') phenotypes.marmoreio = Number(marmoreio);
    if (ipp !== '') phenotypes.ipp = Number(ipp);
    if (iep !== '') phenotypes.iep = Number(iep);
    if (cg !== '') phenotypes.cg = Number(cg);
    if (car !== '') phenotypes.car = Number(car);
    if (temperamento !== '') phenotypes.temperamento = Number(temperamento);
    if (resistenciaCarrapato !== '') phenotypes.resistenciaCarrapato = Number(resistenciaCarrapato);
    if (stayability !== '') phenotypes.stayability = Number(stayability);

    // GMD calculation if not provided explicitly: (Weight Yearling - Weight Weaning) / Days
    if (!phenotypes.gmd && phenotypes.pesoSobreano && phenotypes.pesoDesmame) {
      phenotypes.gmd = Math.round(((phenotypes.pesoSobreano - phenotypes.pesoDesmame) / 160) * 1000);
    }

    // Morphological CPM/EPMUR allocation
    phenotypes.epmur_E = score1;
    phenotypes.epmur_P = score2;
    phenotypes.epmur_M = score3;
    phenotypes.epmur_U = score4;
    phenotypes.epmur_R = score5;

    // Custom traits collection
    const addCustomObj: Record<string, number> = {};
    customTraitsList.forEach(t => {
      const val = customTraitValues[t.id];
      if (val !== undefined && val !== '') {
        const numVal = Number(val);
        phenotypes[t.id] = numVal;
        addCustomObj[t.id] = numVal;
      }
    });
    if (Object.keys(addCustomObj).length > 0) {
      phenotypes.customTraits = addCustomObj;
    }

    const newAnimal: Animal = {
      id: finalId,
      name,
      species,
      sex,
      birthDate,
      birthYear: birthYearVal,
      sireId: finalSireId,
      damId: finalDamId,
      breedComp,
      rebanho: isSemenPurchase ? (rebanho || 'Central_Inseminacao') : rebanho,
      manejo,
      isSemenPurchase,
      semenInfo: isSemenPurchase ? {
        central: semenCentral.trim() || 'Central Inseminação',
        codigoCentral: semenCodigoCentral.trim(),
        dosesEstoque: semenDosesEstoque !== '' ? Number(semenDosesEstoque) : undefined,
        precoDose: semenPrecoDose !== '' ? Number(semenPrecoDose) : undefined,
        registroRgd: semenRegistroRgd.trim(),
      } : undefined,
      phenotypes,
      imageUrl: imageUrl.trim() || undefined,
      videoUrl: videoUrl.trim() || undefined,
    };

    onAddAnimal(newAnimal);

    // Auto-deduct 1 semen dose if father is a semen bull
    if (finalSireId) {
      const sireBull = animals.find(a => a.id.toUpperCase() === finalSireId.toUpperCase() || (a.semenInfo?.codigoCentral && a.semenInfo.codigoCentral.toUpperCase() === finalSireId.toUpperCase()));
      if (sireBull && (sireBull.isSemenPurchase || sireBull.semenInfo) && sireBull.semenInfo?.dosesEstoque !== undefined) {
        const curEstoque = sireBull.semenInfo.dosesEstoque;
        if (curEstoque > 0) {
          onUpdateAnimal(sireBull.id, {
            ...sireBull,
            semenInfo: {
              ...sireBull.semenInfo,
              dosesEstoque: curEstoque - 1
            }
          });
        }
      }
    }

    // Reset Form fields
    setId('');
    setName('');
    setSireId('');
    setDamId('');
    setIsSemenPurchase(false);
    setSemenCentral('Alta Genetics');
    setSemenCodigoCentral('');
    setSemenDosesEstoque(100);
    setSemenPrecoDose(50);
    setSemenRegistroRgd('');
    setBreed1('Nelore');
    setPct1(100);
    setBreed2('');
    setPct2(0);
    setBreed3('');
    setPct3(0);
    setBreed4('');
    setPct4(0);
    setPn('');
    setPd('');
    setPs('');
    setDataPesagemDesmame('');
    setDataPesagemSobreano('');
    setIdadeDesmameDias('');
    setIdadeSobreanoDias('');
    setGmd('');

    setPe('');
    setAol('');
    setEgs('');
    setMarmoreio('');
    setIpp('');
    setIep('');
    setCg('');
    setCar('');
    setTemperamento('');
    setResistenciaCarrapato('');
    setStayability('');
    setScore1(3);
    setScore2(3);
    setScore3(3);
    setScore4(3);
    setScore5(4);
    setImageUrl('');
    setVideoUrl('');
    setCustomTraitValues({});
    setBypassPedigreeWarning(false);
    setShowAddForm(false);
  };

  // Search and Advanced Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSex, setSelectedSex] = useState<'all' | 'M' | 'F'>('all');
  const [selectedBreed, setSelectedBreed] = useState('all');
  const [selectedRebanho, setSelectedRebanho] = useState('all');

  // Dynamically compute list of available breeds
  const availableBreeds = useMemo(() => {
    const breedsSet = new Set<string>();
    animals.forEach(a => {
      Object.keys(a.breedComp || {}).forEach(b => {
        if (b.trim()) breedsSet.add(b.trim());
      });
    });
    return Array.from(breedsSet).sort();
  }, [animals]);

  // Dynamically compute list of available rural properties (rebanhos)
  const availableRebanhos = useMemo(() => {
    const rebanhosSet = new Set<string>();
    animals.forEach(a => {
      if (a.rebanho && a.rebanho.trim()) {
        rebanhosSet.add(a.rebanho.trim());
      }
    });
    return Array.from(rebanhosSet).sort();
  }, [animals]);

  // Real-time summary stats for the active rebanho and properties
  const stats = useMemo(() => {
    let total = animals.length;
    let males = 0;
    let females = 0;
    const breedCounts: Record<string, number> = {};
    const rebanhoCounts: Record<string, number> = {};

    animals.forEach(a => {
      if (a.sex === 'M') males++;
      if (a.sex === 'F') females++;
      
      // Breed counts
      Object.keys(a.breedComp || {}).forEach(b => {
        const breedName = b.trim();
        if (breedName) {
          breedCounts[breedName] = (breedCounts[breedName] || 0) + 1;
        }
      });

      // Property / Rebanho counts
      const reb = a.rebanho ? a.rebanho.trim() : 'Sem Propriedade';
      if (reb) {
        rebanhoCounts[reb] = (rebanhoCounts[reb] || 0) + 1;
      }
    });

    return { total, males, females, breedCounts, rebanhoCounts };
  }, [animals]);

  // Compute filtered list of animals
  const filteredAnimals = useMemo(() => {
    return animals.filter(a => {
      // Species filter
      if (selectedSpecies !== 'all' && a.species !== selectedSpecies) return false;
      
      // Sex filter
      if (selectedSex !== 'all' && a.sex !== selectedSex) return false;

      // Origin filter
      if (selectedOrigin === 'semen' && !a.isSemenPurchase) return false;
      if (selectedOrigin === 'rebanho' && a.isSemenPurchase) return false;

      // Breed filter
      if (selectedBreed !== 'all' && !Object.keys(a.breedComp || {}).includes(selectedBreed)) return false;

      // Property/Rebanho filter
      if (selectedRebanho !== 'all' && a.rebanho !== selectedRebanho) return false;

      // Search query
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const idMatch = a.id.toLowerCase().includes(q);
        const nameMatch = a.name?.toLowerCase().includes(q);
        const centralMatch = a.semenInfo?.central?.toLowerCase().includes(q);
        const rgdMatch = a.semenInfo?.registroRgd?.toLowerCase().includes(q) || a.semenInfo?.codigoCentral?.toLowerCase().includes(q);
        if (!idMatch && !nameMatch && !centralMatch && !rgdMatch) return false;
      }

      return true;
    });
  }, [animals, selectedSpecies, selectedSex, selectedOrigin, selectedBreed, selectedRebanho, searchQuery]);
  return (
    <div className="bg-[#0F172A]/90 p-4 sm:p-5 rounded-2xl border border-slate-800/90 shadow-2xl backdrop-blur-md text-slate-100">
      {/* Header section with species filter & add btn */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-slate-800 pb-3 mb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Ruler className="w-5 h-5 text-indigo-400" />
            Coleta e Cadastro de Campo
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Gerencie o rebanho ativo, insira pesagens ou escores CPM/EPMUR e visualize o Grupo de Contemporâneos (GC) automático.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 self-stretch md:self-auto">
          <button
            onClick={onResetData}
            title="Redefine o banco de dados do plantel para os valores de demonstração originais, descartando mudanças locais."
            className="p-1.5 border border-slate-800 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-indigo-400 transition shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleDownloadTemplate}
            title="Baixar Modelo Excel (.xlsx): Baixa a planilha padrão com as colunas corretas para preenchimento de dados de campo em massa."
            className="flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-emerald-400 rounded-lg text-xs font-semibold tracking-tight transition cursor-pointer shrink-0"
            id="btn-download-template"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Modelo Excel</span>
            <span className="lg:hidden">XLSX</span>
          </button>

          <label
            title="Importar Planilha: Selecione uma planilha Excel (.xlsx) preenchida conforme o modelo padrão para importar múltiplos animais e suas medições de uma só vez."
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold tracking-tight transition cursor-pointer shrink-0 shadow-xs"
            id="label-upload-excel"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importar</span>
            <input
              type="file"
              accept=".xlsx"
              onChange={handleUploadExcel}
              className="hidden"
            />
          </label>
          
          <button
            type="button"
            onClick={() => setIsTraitModalOpen(true)}
            title="Criar Nova Característica: Adiciona uma nova variável zootécnica para coleta de dados de campo (ex: Altura de Garupa, Escore de Úbere, etc.)."
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-700/80 rounded-lg text-xs font-semibold tracking-tight transition cursor-pointer shrink-0 shadow-xs"
            id="btn-create-trait-header"
          >
            <PlusCircle className="w-3.5 h-3.5 text-indigo-400" />
            <span>+ Característica</span>
          </button>

          <button
            onClick={handleOpenSemenForm}
            title="Cadastrar Touro de Inseminação: Registre touros cujas doses de sêmen foram adquiridas em centrais para uso em IATF / acasalamentos."
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold tracking-tight transition cursor-pointer shrink-0 shadow-xs"
            id="btn-add-semen-bull"
          >
            <Dna className="w-3.5 h-3.5 text-purple-200" />
            <span>Touro (Sêmen/IA)</span>
          </button>

          <button
            onClick={() => {
              setIsSemenPurchase(false);
              setShowAddForm(!showAddForm);
            }}
            title="Cadastrar Registro: Abre o formulário de cadastro manual para inclusão de novo animal com pedigree e fenotipagem no sistema."
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold tracking-tight transition cursor-pointer shrink-0 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddForm ? 'Cancelar' : 'Cadastrar Registro'}</span>
          </button>
        </div>
      </div>

      {/* Real-time Summary Stats Panel (Compact & Fluid Dashboards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
        {/* Card 1: Total */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-xs hover:border-slate-700 transition">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider">Total do Plantel</span>
            <span className="bg-indigo-950/80 text-indigo-400 border border-indigo-800/60 text-[9px] font-bold px-1.5 py-0.2 rounded-full font-mono">
              REAL-TIME
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-white font-mono">{stats.total}</span>
            <span className="text-[11px] text-slate-400 font-medium">animais cadastrados</span>
          </div>
        </div>

        {/* Card 2: Sex Distribution with Visual Bar */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-xs hover:border-slate-700 transition">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider">Distribuição por Sexo</span>
            <span className="text-[9px] font-mono uppercase font-bold text-indigo-400">M / F</span>
          </div>
          <div className="flex flex-col gap-1 mt-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 flex items-center gap-1 text-[10.5px]">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span> Machos:
                <strong className="text-white font-mono ml-0.5">{stats.males}</strong>
              </span>
              <span className="text-slate-300 flex items-center gap-1 text-[10.5px]">
                <span className="w-1.5 h-1.5 rounded-full bg-pink-500"></span> Fêmeas:
                <strong className="text-white font-mono ml-0.5">{stats.females}</strong>
              </span>
            </div>
            {/* Visual ratio bar */}
            <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden flex border border-slate-800/80 mt-0.5">
              <div 
                className="bg-blue-500 h-full transition-all duration-300" 
                style={{ width: `${stats.total > 0 ? (stats.males / stats.total) * 100 : 50}%` }}
                title={`Machos: ${stats.total > 0 ? ((stats.males / stats.total) * 100).toFixed(0) : 0}%`}
              />
              <div 
                className="bg-pink-500 h-full transition-all duration-300" 
                style={{ width: `${stats.total > 0 ? (stats.females / stats.total) * 100 : 50}%` }}
                title={`Fêmeas: ${stats.total > 0 ? ((stats.females / stats.total) * 100).toFixed(0) : 0}%`}
              />
            </div>
          </div>
        </div>

        {/* Card 3: Breeds */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-xs hover:border-slate-700 transition">
          <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">Contagem por Raça</span>
          <div className="flex flex-wrap gap-1 max-h-[44px] overflow-y-auto pr-0.5">
            {Object.entries(stats.breedCounts).map(([breed, count]) => (
              <span key={breed} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[9.5px] text-slate-300 font-medium font-mono">
                <span className="text-indigo-400 font-bold">{breed}:</span> {count}
              </span>
            ))}
            {Object.keys(stats.breedCounts).length === 0 && (
              <span className="text-[11px] text-slate-500 italic">Sem raças registradas</span>
            )}
          </div>
        </div>

        {/* Card 4: Properties */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-xs hover:border-slate-700 transition">
          <span className="text-[9.5px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1">Distribuição por Propriedade</span>
          <div className="flex flex-wrap gap-1 max-h-[44px] overflow-y-auto pr-0.5">
            {Object.entries(stats.rebanhoCounts).map(([reb, count]) => (
              <button
                key={reb}
                type="button"
                onClick={() => setSelectedRebanho(reb)}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-medium font-mono border transition cursor-pointer ${
                  selectedRebanho === reb
                    ? 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-2xs'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
                title={`Filtrar por ${reb}`}
              >
                <span className={selectedRebanho === reb ? 'text-indigo-200' : 'text-emerald-400 font-bold'}>{reb}:</span> {count}
              </button>
            ))}
            {Object.keys(stats.rebanhoCounts).length === 0 && (
              <span className="text-[11px] text-slate-500 italic">Sem propriedades</span>
            )}
          </div>
        </div>
      </div>

      {showAddForm && (
        <form onSubmit={handleFormSubmit} className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 mb-8 space-y-4">
          <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider border-b border-slate-800 pb-2">
            Ficha de Inscrição e Fenotipagem
          </h3>

          {/* Toggle / Box para Compra de Doses de Sêmen */}
          <div className="bg-purple-950/40 border border-purple-800/60 p-3.5 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isSemenPurchase}
                  onChange={e => {
                    setIsSemenPurchase(e.target.checked);
                    if (e.target.checked) {
                      setSex('M');
                    }
                  }}
                  className="w-4 h-4 text-purple-600 rounded bg-slate-900 border-purple-700 focus:ring-purple-500 cursor-pointer"
                />
                <span className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                  <Dna className="w-4 h-4 text-purple-400" />
                  Touro Oriundo de Compra de Doses de Sêmen (Central de IA / Doador)
                </span>
              </label>
              {isSemenPurchase && (
                <span className="text-[10px] font-mono font-bold text-purple-300 bg-purple-900/80 px-2 py-0.5 rounded-full border border-purple-700">
                  Inseminação Artificial (IA)
                </span>
              )}
            </div>

            {isSemenPurchase && (
              <div className="space-y-3 pt-2 border-t border-purple-800/40">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-purple-300 mb-1">Central de Inseminação</label>
                    <input
                      type="text"
                      placeholder="Ex: Alta Genetics, ABS, CRV"
                      value={semenCentral}
                      onChange={e => setSemenCentral(e.target.value)}
                      className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-purple-300 mb-1">Código na Central</label>
                    <input
                      type="text"
                      placeholder="Ex: 11NEL102"
                      value={semenCodigoCentral}
                      onChange={e => setSemenCodigoCentral(e.target.value)}
                      className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-purple-300 mb-1">Doses em Estoque</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Ex: 100"
                      value={semenDosesEstoque}
                      onChange={e => setSemenDosesEstoque(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-purple-300 mb-1">Preço / Dose (R$)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Ex: 45.00"
                      value={semenPrecoDose}
                      onChange={e => setSemenPrecoDose(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-purple-300 mb-1">Registro RGD</label>
                    <input
                      type="text"
                      placeholder="Ex: RGD-9872"
                      value={semenRegistroRgd}
                      onChange={e => setSemenRegistroRgd(e.target.value)}
                      className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                    />
                  </div>
                </div>

                {/* Multiracial breed composition within sêmen purchase box */}
                <div className="bg-purple-950/60 border border-purple-800/80 rounded-lg p-2.5 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="text-[10px] font-bold text-purple-200 uppercase tracking-wider flex items-center gap-1">
                      🧬 Composição de Grau de Sangue (Multirracial do Touro / Sêmen)
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[9px] text-purple-300 font-medium">Atalhos:</span>
                      <button type="button" onClick={() => applyBreedPreset('nelore_po')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">Nelore PO</button>
                      <button type="button" onClick={() => applyBreedPreset('angus_po')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">Angus PO</button>
                      <button type="button" onClick={() => applyBreedPreset('senepol_po')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">Senepol PO</button>
                      <button type="button" onClick={() => applyBreedPreset('f1_nelore_angus')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">F1 (1/2 Nelore + 1/2 Angus)</button>
                      <button type="button" onClick={() => applyBreedPreset('brangus_58')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">5/8 Brangus</button>
                      <button type="button" onClick={() => applyBreedPreset('braford_58')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">5/8 Braford</button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça Principal 1</label>
                      <input
                        type="text"
                        placeholder="Nelore"
                        value={breed1}
                        onChange={e => setBreed1(e.target.value)}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça 1 (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={pct1}
                        onChange={e => setPct1(Number(e.target.value))}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça 2</label>
                      <input
                        type="text"
                        placeholder="Ex: Angus"
                        value={breed2}
                        onChange={e => setBreed2(e.target.value)}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça 2 (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={pct2}
                        onChange={e => setPct2(Number(e.target.value))}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça 3</label>
                      <input
                        type="text"
                        placeholder="Ex: Senepol"
                        value={breed3}
                        onChange={e => setBreed3(e.target.value)}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça 3 (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={pct3}
                        onChange={e => setPct3(Number(e.target.value))}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça 4</label>
                      <input
                        type="text"
                        placeholder="Ex: Caracu"
                        value={breed4}
                        onChange={e => setBreed4(e.target.value)}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] text-purple-300 font-medium">Raça 4 (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={pct4}
                        onChange={e => setPct4(Number(e.target.value))}
                        className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {validationError && (
            <div className="flex items-center gap-2 p-3 text-rose-300 bg-rose-950/60 border border-rose-800 rounded-lg text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="ID (Brinco/Tatuagem): Código alfanumérico único para identificação visual ou eletrônica do animal no rebanho.">ID (Brinco/Tatuagem) *</label>
              <input
                type="text"
                required
                placeholder="Ex: BOV-A05"
                value={id}
                onChange={e => setId(e.target.value)}
                className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Nome / Apelido: Identificação nominativa ou apelido comercial do animal usado para manejo prático.">Nome / Apelido *</label>
              <input
                type="text"
                required
                placeholder="Ex: Nelore Pampa Jr"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Espécie: Espécie do animal. O sistema está configurado para Bovinos de Corte.">Espécie</label>
              <input
                type="text"
                disabled
                value="Bovino de Corte"
                className="w-full text-xs border border-slate-800 bg-slate-900 rounded-md p-2 text-slate-500 cursor-not-allowed font-medium"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Sexo: Sexo biológico do animal. Machos habilitam medições de Perímetro Escrotal (PE).">Sexo</label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as Sex)}
                className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="M">Macho</option>
                <option value="F">Fêmea</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Data de Nascimento: Data exata de nascimento. Necessária para cálculo automático de GC e idade.">Data de Nascimento</label>
              <input
                type="date"
                value={birthDate}
                onChange={e => setBirthDate(e.target.value)}
                className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="ID Pai (Sire): ID único do touro pai. Permite calcular o parentesco e herdar características de pedigree.">ID Pai (Sire)</label>
              <input
                type="text"
                placeholder="Opcional"
                value={sireId}
                onChange={e => setSireId(e.target.value)}
                className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="ID Mãe (Dam): ID único da vaca mãe. Usado para rastrear pedigree materno e habilidade maternal.">ID Mãe (Dam)</label>
              <input
                type="text"
                placeholder="Opcional"
                value={damId}
                onChange={e => setDamId(e.target.value)}
                className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Fazenda / Rebanho: Nome da fazenda ou lote de manejo geográfico onde o animal está localizado.">Fazenda / Rebanho</label>
              <input
                type="text"
                value={rebanho}
                onChange={e => setRebanho(e.target.value)}
                className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Parent Verifier Auto-Alert Component */}
          {(liveSire !== null || liveDam !== null) && (
            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2.5 shadow-sm" id="parent-checker-alert-creation">
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="text-[10px] uppercase font-mono tracking-widest font-bold text-slate-400 flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-indigo-400" />
                  Verificador de Pedigree em Tempo Real
                </span>
                <span className="text-[9px] text-indigo-300 bg-indigo-950 border border-indigo-800 px-2 py-0.5 rounded-full font-semibold">
                  Validação Coleta de Dados
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {/* Sire Check */}
                {liveSire && (
                  <div className={`p-2.5 rounded-lg border flex items-start gap-2.5 ${
                    liveSire.found
                      ? !liveSire.genderCorrect || !liveSire.speciesCorrect
                        ? 'bg-rose-950/80 border-rose-800 text-rose-200'
                        : 'bg-emerald-950/80 border-emerald-800 text-emerald-200'
                      : 'bg-amber-950/80 border-amber-800 text-amber-200'
                  }`}>
                    <div className="mt-0.5 shrink-0">
                      {liveSire.found ? (
                        !liveSire.genderCorrect || !liveSire.speciesCorrect ? (
                          <span className="text-rose-400 font-bold block text-sm">❌</span>
                        ) : (
                          <span className="text-emerald-400 font-bold block text-sm">✅</span>
                        )
                      ) : (
                        <span className="text-amber-400 font-bold block text-sm">⚠️</span>
                      )}
                    </div>
                    <div className="space-y-0.5 flex-1">
                      <div className="font-bold flex items-center gap-1">
                        <span>Pai: {liveSire.id}</span>
                        {liveSire.found && (
                          <span className="text-[9px] bg-emerald-900/80 text-emerald-300 px-1.5 py-0.5 rounded-full font-semibold">
                            Localizado
                          </span>
                        )}
                      </div>
                      {liveSire.found ? (
                        <div className="text-[11px] opacity-90 space-y-0.5">
                          <p>Nome: <strong className="font-semibold">{liveSire.animal?.name}</strong> ({liveSire.animal?.rebanho})</p>
                          {(liveSire.animal?.isSemenPurchase || liveSire.animal?.semenInfo) && (
                            <p className="text-purple-300 font-bold text-[10px] bg-purple-950/80 px-2 py-1 rounded border border-purple-800 mt-1">
                              🧬 Touro de Sêmen ({liveSire.animal.semenInfo?.central || 'Central'}): Estoque atual de {liveSire.animal.semenInfo?.dosesEstoque ?? 0} doses. (1 dose será deduzida automaticamente)
                            </p>
                          )}
                          {!liveSire.genderCorrect && (
                            <p className="text-rose-300 font-medium leading-tight">
                              ⚠️ Sexo Incorreto: O animal {liveSire.id} está cadastrado como fêmea, mas foi informado como Pai.
                            </p>
                          )}
                          {!liveSire.speciesCorrect && (
                            <p className="text-rose-300 font-medium leading-tight">
                              ⚠️ Espécie divergente: O pai é {liveSire.animal?.species} mas o filhote é {species}.
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] opacity-90 leading-tight">
                          Pai não encontrado no rebanho. Caso salve, será considerado um <strong>Macho Fundador</strong> sem pedigree conhecido.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Dam Check */}
                {liveDam && (
                  <div className={`p-2.5 rounded-lg border flex items-start gap-2.5 ${
                    liveDam.found
                      ? !liveDam.genderCorrect || !liveDam.speciesCorrect
                        ? 'bg-rose-950/80 border-rose-800 text-rose-200'
                        : 'bg-emerald-950/80 border-emerald-800 text-emerald-200'
                      : 'bg-amber-950/80 border-amber-800 text-amber-200'
                  }`}>
                    <div className="mt-0.5 shrink-0">
                      {liveDam.found ? (
                        !liveDam.genderCorrect || !liveDam.speciesCorrect ? (
                          <span className="text-rose-400 font-bold block text-sm">❌</span>
                        ) : (
                          <span className="text-emerald-400 font-bold block text-sm">✅</span>
                        )
                      ) : (
                        <span className="text-amber-400 font-bold block text-sm">⚠️</span>
                      )}
                    </div>
                    <div className="space-y-0.5 flex-1">
                      <div className="font-bold flex items-center gap-1">
                        <span>Mãe: {liveDam.id}</span>
                        {liveDam.found && (
                          <span className="text-[9px] bg-emerald-900/80 text-emerald-300 px-1.5 py-0.5 rounded-full font-semibold">
                            Localizada
                          </span>
                        )}
                      </div>
                      {liveDam.found ? (
                        <div className="text-[11px] opacity-90 space-y-0.5">
                          <p>Nome: <strong className="font-semibold">{liveDam.animal?.name}</strong> ({liveDam.animal?.rebanho})</p>
                          {!liveDam.genderCorrect && (
                            <p className="text-rose-300 font-medium leading-tight">
                              ⚠️ Sexo Incorreto: O animal {liveDam.id} está cadastrado como macho, mas foi informado como Mãe.
                            </p>
                          )}
                          {!liveDam.speciesCorrect && (
                            <p className="text-rose-300 font-medium leading-tight">
                              ⚠️ Espécie divergente: A mãe é {liveDam.animal?.species} mas o filhote é {species}.
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] opacity-90 leading-tight">
                          Mãe não encontrada no rebanho. Caso salve, será considerada uma <strong>Fêmea Fundadeira</strong> sem pedigree conhecido.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {((liveSire && !liveSire.found) || (liveDam && !liveDam.found)) && (
                <div className="mt-3 pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-amber-950/40 p-2.5 rounded-lg border border-amber-800/50">
                  <div className="flex items-start gap-2 text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-[11px] leading-tight flex-1">
                      <span className="font-bold block text-amber-300 mb-0.5">Aviso de Genealogia Incompleta:</span>
                      Você descreveu um ID que não possui cadastro completo no sistema. O animal será inserido, mas considerado fundador.
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer bg-slate-900 border border-amber-800/60 px-3 py-1.5 rounded-lg shadow-xs hover:bg-slate-800 transition shrink-0 select-none">
                    <input
                      type="checkbox"
                      checked={bypassPedigreeWarning}
                      onChange={e => setBypassPedigreeWarning(e.target.checked)}
                      className="rounded text-indigo-500 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer bg-slate-950 border-slate-700"
                    />
                    <span className="text-[11px] font-bold text-slate-200">
                      Confirmar cadastros ausentes
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Breed composition section */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-1">
              <h4 className="text-[10px] uppercase font-bold text-indigo-400">Composição de Grau de Sangue (Multirracial)</h4>
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[9px] text-slate-400 font-medium">Atalhos:</span>
                <button type="button" onClick={() => applyBreedPreset('nelore_po')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 transition cursor-pointer">Nelore PO</button>
                <button type="button" onClick={() => applyBreedPreset('angus_po')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 transition cursor-pointer">Angus PO</button>
                <button type="button" onClick={() => applyBreedPreset('senepol_po')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 transition cursor-pointer">Senepol PO</button>
                <button type="button" onClick={() => applyBreedPreset('f1_nelore_angus')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 transition cursor-pointer">F1 (1/2 Nelore + 1/2 Angus)</button>
                <button type="button" onClick={() => applyBreedPreset('brangus_58')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 transition cursor-pointer">5/8 Brangus</button>
                <button type="button" onClick={() => applyBreedPreset('braford_58')} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-700 transition cursor-pointer">5/8 Braford</button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça Principal 1: Raça predominante na composição de sangue do animal (Ex: Nelore, Angus).">Raça Principal 1</label>
                <input
                  type="text"
                  placeholder="Nelore"
                  value={breed1}
                  onChange={e => setBreed1(e.target.value)}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 1 (%): Porcentagem de participação genética da raça principal na composição (de 0 a 100%).">Raça 1 (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={pct1}
                  onChange={e => setPct1(Number(e.target.value))}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 2: Segunda raça em esquemas de cruzamento industrial (opcional).">Raça 2</label>
                <input
                  type="text"
                  placeholder="Ex: Angus, Hereford, Senepol"
                  value={breed2}
                  onChange={e => setBreed2(e.target.value)}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 2 (%): Porcentagem de participação genética da raça secundária (opcional).">Raça 2 (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={pct2}
                  onChange={e => setPct2(Number(e.target.value))}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 3: Terceira raça em esquemas de cruzamento de três vias ou tri-cross (opcional).">Raça 3</label>
                <input
                  type="text"
                  placeholder="Ex: Gir, Caracu"
                  value={breed3}
                  onChange={e => setBreed3(e.target.value)}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 3 (%): Porcentagem de participação genética da raça terciária (opcional).">Raça 3 (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={pct3}
                  onChange={e => setPct3(Number(e.target.value))}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 4: Quarta raça em esquemas de cruzamento de quatro vias, quatrocross ou composto (opcional).">Raça 4</label>
                <input
                  type="text"
                  placeholder="Ex: Charolês, Bonsmara"
                  value={breed4}
                  onChange={e => setBreed4(e.target.value)}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 4 (%): Porcentagem de participação genética da quarta raça (opcional).">Raça 4 (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={pct4}
                  onChange={e => setPct4(Number(e.target.value))}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Phenotypes values inputs */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h4 className="text-[10px] uppercase font-bold text-indigo-400">Coleta Fisiológica, Crescimento e Carcaça</h4>
              <button
                type="button"
                onClick={() => setIsTraitModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold rounded-md bg-indigo-900/80 hover:bg-indigo-800 text-indigo-200 border border-indigo-700 transition cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 text-indigo-400" />
                + Criar Nova Característica
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Peso ao Nascimento (PN): Peso do filhote ao nascer em kg. Monitorar evita distocias (partos difíceis).">P. Nac (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 33"
                  value={pn}
                  onChange={e => setPn(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(pn, 'pn', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(pn, 'pn', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(pn, 'pn', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Peso ao Desmame (PD): Peso aferido no momento do desmame em kg.">P. Desmame (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 210"
                  value={pd}
                  onChange={e => setPd(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(pd, 'pd', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(pd, 'pd', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(pd, 'pd', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Data da Aferição/Pesagem do Desmame. Se informada, calcula automaticamente a Idade ao Desmame subtraindo da Data de Nascimento.">Data Pesagem Desm.</label>
                <input
                  type="date"
                  value={dataPesagemDesmame}
                  onChange={e => handleDataPesagemDesmameChange(e.target.value)}
                  className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-900 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Idade Real ao Desmame em dias (Usada para padronização de peso P205 / P120 / P240).">Idade Desmame (dias)</label>
                <input
                  type="number"
                  step="1"
                  placeholder="Ex: 205"
                  value={idadeDesmameDias}
                  onChange={e => setIdadeDesmameDias(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-900 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Peso ao Sobreano (PS): Peso aferido na desmama tardia ou sobreano em kg.">P. Sobreano (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 400"
                  value={ps}
                  onChange={e => setPs(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(ps, 'ps', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(ps, 'ps', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(ps, 'ps', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Data da Aferição/Pesagem do Sobreano. Se informada, calcula automaticamente a Idade ao Sobreano subtraindo da Data de Nascimento.">Data Pesagem Sobre.</label>
                <input
                  type="date"
                  value={dataPesagemSobreano}
                  onChange={e => handleDataPesagemSobreanoChange(e.target.value)}
                  className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-900 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Idade Real ao Sobreano em dias (Usada para padronização de peso P550 / P365 / P450).">Idade Sobreano (dias)</label>
                <input
                  type="number"
                  step="1"
                  placeholder="Ex: 550"
                  value={idadeSobreanoDias}
                  onChange={e => setIdadeSobreanoDias(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-900 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Ganho Médio Diário (GMD): Taxa de ganho de peso diário em gramas por dia (g/dia).">GMD (g/dia)</label>
                <input
                  type="number"
                  step="1"
                  placeholder="Ex: 950"
                  value={gmd}
                  onChange={e => setGmd(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(gmd, 'gmd', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(gmd, 'gmd', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(gmd, 'gmd', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Perímetro Escrotal (PE): Medido na maior circunferência testicular em centímetros. Correlaciona-se com precocidade sexual nas fêmeas e na fertilidade dos machos.">P. Escrotal (cm)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 35"
                  value={pe}
                  disabled={sex === 'F'}
                  onChange={e => setPe(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 disabled:bg-slate-950 disabled:text-slate-600 disabled:cursor-not-allowed ${getBiologicalWarning(pe, 'pe', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(pe, 'pe', species) && sex !== 'F' && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(pe, 'pe', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Área de Olho de Lombo (AOL): Mensurada por ultrassonografia (cm²). Excelente preditora de rendimento de carcaça e musculosidade corporal.">AOL (cm²)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 75.0"
                  value={aol}
                  onChange={e => setAol(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(aol, 'aol', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(aol, 'aol', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(aol, 'aol', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Espessura de Gordura Subcutânea (EGS): Mensurada no lombo por ultrassom (mm). Garante a conservação fria no frigorífico e a resiliência reprodutiva de matrizes.">EGS (mm)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 4.5"
                  value={egs}
                  onChange={e => setEgs(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(egs, 'egs', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(egs, 'egs', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(egs, 'egs', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Marmoreio (%): Percentual de gordura intramuscular mensurado por ultrassonografia. Determina o grau de suculência e sabor da carne.">Marmoreio (%)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 3.2"
                  value={marmoreio}
                  onChange={e => setMarmoreio(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(marmoreio, 'marmoreio', species) ? 'border-amber-500 bg-amber-950/30 focus:ring-amber-400' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(marmoreio, 'marmoreio', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(marmoreio, 'marmoreio', species)}</p>}
              </div>
            </div>

            {/* Seção Reprodutiva / Maternal */}
            <h5 className="text-[9px] uppercase font-bold text-slate-400 pt-1">Reprodução e Características Maternais</h5>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Idade ao Primeiro Parto (IPP): Idade da matriz em meses no seu primeiro parto. Indicador direto de precocidade sexual das fêmeas.">IPP (meses)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Ex: 28"
                  value={ipp}
                  disabled={sex === 'M'}
                  onChange={e => setIpp(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 disabled:bg-slate-950 disabled:text-slate-600 disabled:cursor-not-allowed ${getBiologicalWarning(ipp, 'ipp', species) ? 'border-amber-500 bg-amber-950/30' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(ipp, 'ipp', species) && sex !== 'M' && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(ipp, 'ipp', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Intervalo entre Partos (IEP): Período em dias entre dois partos consecutivos da matriz. Avalia a eficiência de reconcepção e fertilidade contínua.">IEP (dias)</label>
                <input
                  type="number"
                  step="1"
                  placeholder="Ex: 365"
                  value={iep}
                  disabled={sex === 'M'}
                  onChange={e => setIep(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 disabled:bg-slate-950 disabled:text-slate-600 disabled:cursor-not-allowed ${getBiologicalWarning(iep, 'iep', species) ? 'border-amber-500 bg-amber-950/30' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(iep, 'iep', species) && sex !== 'M' && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(iep, 'iep', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Comprimento de Gestação (CG): Período de gestação em dias (do acasalamento ao parto). Gestações menores favorecem facilidade de parto.">Comp. Gestação (dias)</label>
                <input
                  type="number"
                  step="1"
                  placeholder="Ex: 287"
                  value={cg}
                  onChange={e => setCg(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(cg, 'cg', species) ? 'border-amber-500 bg-amber-950/30' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(cg, 'cg', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(cg, 'cg', species)}</p>}
              </div>
            </div>

            {/* Seção Eficiência e Adaptabilidade */}
            <h5 className="text-[9px] uppercase font-bold text-slate-400 pt-1">Eficiência Alimentar, Temperamento e Adaptabilidade</h5>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Consumo Alimentar Residual (CAR): Quantidade de matéria seca consumida além ou aquém do esperado para o ganho de peso e tamanho corporal (kg/dia). Valores negativos indicam maior eficiência alimentar.">CAR (kg MS/dia)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Ex: -0.25"
                  value={car}
                  onChange={e => setCar(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(car, 'car', species) ? 'border-amber-500 bg-amber-950/30' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(car, 'car', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(car, 'car', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Temperamento / Reatividade: Avaliação visual da docilidade do animal ao manejo no tronco (Escore 1 a 5). 1 = extremamente calmo, 5 = agressivo/reativo.">Temperamento (1-5)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  placeholder="Ex: 2"
                  value={temperamento}
                  onChange={e => setTemperamento(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(temperamento, 'temperamento', species) ? 'border-amber-500 bg-amber-950/30' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(temperamento, 'temperamento', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(temperamento, 'temperamento', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Resistência a Carrapatos: Capacidade genética e imunológica do bovino de combater infestação de carrapatos (Escore 1 a 5). 1 = muito suscetível, 5 = muito resistente.">Resist. Carrapato (1-5)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  placeholder="Ex: 4"
                  value={resistenciaCarrapato}
                  onChange={e => setResistenciaCarrapato(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(resistenciaCarrapato, 'resistenciaCarrapato', species) ? 'border-amber-500 bg-amber-950/30' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(resistenciaCarrapato, 'resistenciaCarrapato', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(resistenciaCarrapato, 'resistenciaCarrapato', species)}</p>}
              </div>
              <div>
                <label className="block text-[10px] text-slate-300 cursor-help border-b border-dashed border-slate-700 w-max" title="Stayability / Longevidade Produtiva: Probabilidade estimada (%) de a fêmea permanecer produtiva e parir regularly no rebanho até os 76 meses de idade.">Stayability (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="Ex: 80"
                  value={stayability}
                  onChange={e => setStayability(e.target.value === '' ? '' : Number(e.target.value))}
                  className={`w-full text-xs border rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 ${getBiologicalWarning(stayability, 'stayability', species) ? 'border-amber-500 bg-amber-950/30' : 'border-slate-800'}`}
                />
                {getBiologicalWarning(stayability, 'stayability', species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(stayability, 'stayability', species)}</p>}
              </div>
            </div>

            {/* Custom user defined traits section */}
            {customTraitsList.length > 0 && (
              <div className="pt-2.5 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <h5 className="text-[9px] uppercase font-bold text-indigo-300 flex items-center gap-1 tracking-wider">
                    <Sparkles className="w-3 h-3 text-indigo-400" />
                    Características Personalizadas ({customTraitsList.length})
                  </h5>
                  <button
                    type="button"
                    onClick={() => setIsTraitModalOpen(true)}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold cursor-pointer hover:underline flex items-center gap-1"
                  >
                    <PlusCircle className="w-3 h-3" />
                    Criar Nova Característica
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                  {customTraitsList.map(trait => (
                    <div key={trait.id} className="relative group bg-slate-900/60 p-2 rounded-lg border border-indigo-900/50">
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-semibold text-indigo-200 cursor-help border-b border-dashed border-indigo-800/80 truncate" title={trait.description || trait.name}>
                          {trait.name} {trait.unit ? `(${trait.unit})` : ''}
                        </label>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomTrait(trait.id)}
                          className="text-slate-500 hover:text-rose-400 text-xs px-1 rounded transition"
                          title="Remover característica da lista"
                        >
                          ✕
                        </button>
                      </div>
                      <input
                        type="number"
                        step="any"
                        placeholder={trait.unit ? `Ex: 10 ${trait.unit}` : 'Valor...'}
                        value={customTraitValues[trait.id] ?? ''}
                        onChange={e => setCustomTraitValues(prev => ({ ...prev, [trait.id]: e.target.value === '' ? '' : Number(e.target.value) }))}
                        className="w-full text-xs border border-indigo-900/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-hidden focus:border-indigo-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 pt-2">
              <div className="col-span-1 md:col-span-1">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Manejo Alimentar: Regime ou lote nutricional sob o qual o animal é mantido. Afeta a formação de Grupos Contemporâneos (GC).">Manejo Alimentar</label>
                <select
                  value={manejo}
                  onChange={e => setManejo(e.target.value)}
                  className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Pasto">Pastagem Extensiva</option>
                  <option value="Semiextensivo">Semi-Extensivo (Concentrado 0.5%)</option>
                  <option value="Suplementado">Suplementado / Pastagem Anual</option>
                  <option value="Confinamento">Confinamento Fechado</option>
                </select>
              </div>

              {/* Graphical Morphological scoring (EPMUR - 5 scores) */}
              <div className="col-span-1 md:col-span-5 grid grid-cols-2 sm:grid-cols-5 gap-2 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <div>
                  <label className="block text-[10px] text-slate-300 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Estrutura Corporal (E): Tamanho de esqueleto, comprimento corporal e sustentação óssea (1 a 5).">
                    E - Estrutura (1-5)
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={score1}
                    onChange={e => setScore1(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
                  />
                  <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {score1}</span>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-300 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Precocidade (P): Velocidade de deposição de gordura e acabamento de carcaça (1 a 5).">
                    P - Precocidade (1-5)
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={score2}
                    onChange={e => setScore2(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
                  />
                  <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {score2}</span>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-300 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Muscularidade (M): Evidência de massa e volume muscular, largura de lombo e pernil (1 a 5).">
                    M - Musculatura (1-5)
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={score3}
                    onChange={e => setScore3(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
                  />
                  <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {score3}</span>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-300 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Umbigo/Bainha (U): Avalia tamanho e ângulo de bainha/umbigo. 1 = bem corrigido/suspenso, 5 = penduloso/longo (1 a 5).">
                    U - Umbigo (1-5)
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={score4}
                    onChange={e => setScore4(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
                  />
                  <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {score4}</span>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-300 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Caracteres Raciais (R): Conformação de cabeça, orelhas, barbela, cupim e caracterização racial da raça (1 a 5).">
                    R - Raça (1-5)
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={score5}
                    onChange={e => setScore5(Number(e.target.value))}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500 mt-2"
                  />
                  <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {score5}</span>
                </div>
              </div>
            </div>

            {/* Seção Mídia: Fotos e Vídeos do Animal */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-indigo-950/80 text-indigo-400 border border-indigo-800/60">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                      Registro Visual do Animal (Foto e Vídeo)
                      <span className="text-[9px] font-normal text-slate-400 font-mono">(Opcional)</span>
                    </h5>
                    <p className="text-[10px] text-slate-400">Anexe fotos da carcaça/conformação ou vídeos de andamento/docilidade.</p>
                  </div>
                </div>

                <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setMediaInputMode('upload')}
                    className={`px-2.5 py-1 rounded-md transition font-medium flex items-center gap-1 ${mediaInputMode === 'upload' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    <UploadCloud className="w-3 h-3" />
                    Arquivo Local
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaInputMode('url')}
                    className={`px-2.5 py-1 rounded-md transition font-medium flex items-center gap-1 ${mediaInputMode === 'url' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    <Link className="w-3 h-3" />
                    Link / Nuvem
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                {/* Foto do Animal */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                      Foto / Registro Fotográfico
                    </label>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="text-[9px] text-rose-400 hover:text-rose-300 font-medium"
                      >
                        Remover Foto
                      </button>
                    )}
                  </div>

                  {mediaInputMode === 'upload' ? (
                    <div className="flex items-center gap-2">
                      <label className="flex-1 cursor-pointer bg-slate-900 hover:bg-slate-850 border border-dashed border-slate-700 hover:border-indigo-500 rounded-lg p-2 text-center transition">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={e => handleImageFileUpload(e, false)}
                          className="hidden"
                        />
                        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300">
                          <UploadCloud className="w-4 h-4 text-indigo-400" />
                          <span>Carregar Imagem (JPG, PNG)</span>
                        </div>
                      </label>
                    </div>
                  ) : (
                    <input
                      type="url"
                      placeholder="https://exemplo.com/foto-touro.jpg"
                      value={imageUrl}
                      onChange={e => setImageUrl(e.target.value)}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 focus:border-indigo-500"
                    />
                  )}

                  {imageUrl && (
                    <div className="relative rounded-lg overflow-hidden border border-indigo-900/60 bg-slate-900 max-h-32 flex items-center justify-center">
                      <img
                        src={imageUrl}
                        alt="Preview Foto"
                        className="max-h-32 w-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                </div>

                {/* Vídeo do Animal */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-2.5 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-indigo-400" />
                      Vídeo do Animal (Pista, Manejo, Piquete)
                    </label>
                    {videoUrl && (
                      <button
                        type="button"
                        onClick={() => setVideoUrl('')}
                        className="text-[9px] text-rose-400 hover:text-rose-300 font-medium"
                      >
                        Remover Vídeo
                      </button>
                    )}
                  </div>

                  {mediaInputMode === 'upload' ? (
                    <div className="flex items-center gap-2">
                      <label className="flex-1 cursor-pointer bg-slate-900 hover:bg-slate-850 border border-dashed border-slate-700 hover:border-indigo-500 rounded-lg p-2 text-center transition">
                        <input
                          type="file"
                          accept="video/*"
                          onChange={e => handleVideoFileUpload(e, false)}
                          className="hidden"
                        />
                        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300">
                          <Film className="w-4 h-4 text-indigo-400" />
                          <span>Carregar Vídeo (MP4, MOV, WebM)</span>
                        </div>
                      </label>
                    </div>
                  ) : (
                    <input
                      type="url"
                      placeholder="https://youtube.com/watch?v=... ou link direto MP4"
                      value={videoUrl}
                      onChange={e => setVideoUrl(e.target.value)}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-900 text-slate-100 placeholder-slate-500 focus:border-indigo-500"
                    />
                  )}

                  {videoUrl && (
                    <div className="relative rounded-lg overflow-hidden border border-indigo-900/60 bg-slate-900 p-2 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-indigo-300 font-mono truncate flex items-center gap-1">
                        <Play className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        Vídeo carregado ({videoUrl.startsWith('data:') ? 'Arquivo de Vídeo' : videoUrl})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 p-2.5 rounded-lg text-white font-semibold text-xs tracking-wide transition shadow-sm cursor-pointer"
          >
            Registrar Fenótipo e Computar no Sistema
          </button>
        </form>
      )}

      {/* Filter and Table of active group */}
      <div className="flex flex-col gap-3 mb-3 border-b border-slate-800 pb-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-white tracking-tight uppercase">
              Plantel de {selectedSpecies === 'bovino' ? 'Bovinos de Corte' : selectedSpecies === 'ovino' ? 'Ovinos' : selectedSpecies === 'caprino' ? 'Caprinos' : selectedSpecies === 'equino' ? 'Equinos' : selectedSpecies === 'bubalino' ? 'Bubalinos' : 'Animais'}
            </span>
            {selectedRebanho !== 'all' && (
              <span className="bg-indigo-950/80 text-indigo-300 text-[9.5px] font-extrabold px-2 py-0.5 rounded-full font-mono border border-indigo-800/60">
                {selectedRebanho}
              </span>
            )}
          </div>

          {/* Reset Filters / Matching Total indicators */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
            <span className="text-[10.5px] text-slate-400 font-mono font-bold uppercase">
              Resultado: <strong className="text-indigo-400 font-black">{filteredAnimals.length}</strong> {filteredAnimals.length === 1 ? 'animal' : 'animais'}
            </span>
            {(searchQuery || selectedSex !== 'all' || selectedBreed !== 'all' || selectedRebanho !== 'all' || selectedOrigin !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSex('all');
                  setSelectedBreed('all');
                  setSelectedRebanho('all');
                  setSelectedOrigin('all');
                }}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-bold border-b border-dashed border-indigo-500 hover:border-indigo-400 transition cursor-pointer"
              >
                Limpar Filtros
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Search & Fine-grained filters grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
          {/* Search bar with magnifying glass icon */}
          <div className="relative">
            <input
              type="text"
              placeholder="Buscar ID, Nome, Central..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full text-xs border border-slate-800 rounded-lg pl-7 pr-2.5 py-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
            <div className="absolute left-2 top-2 text-slate-500 pointer-events-none">
              <Search className="w-3.5 h-3.5 text-slate-500" />
            </div>
          </div>

          {/* Origin filter dropdown */}
          <div>
            <select
              value={selectedOrigin}
              onChange={e => setSelectedOrigin(e.target.value as any)}
              className="w-full text-xs border border-slate-800 rounded-lg px-2 py-1.5 bg-slate-950 text-slate-200 font-medium focus:outline-none focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="all">Todas as Origens</option>
              <option value="rebanho">Nascidos na Fazenda</option>
              <option value="semen">🧬 Touros de Sêmen (IA)</option>
            </select>
          </div>

          {/* Sex filter dropdown */}
          <div>
            <select
              value={selectedSex}
              onChange={e => setSelectedSex(e.target.value as any)}
              className="w-full text-xs border border-slate-800 rounded-lg px-2 py-1.5 bg-slate-950 text-slate-200 font-medium focus:outline-none focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="all">Todos os Sexos</option>
              <option value="M">Apenas Machos (M)</option>
              <option value="F">Apenas Fêmeas (F)</option>
            </select>
          </div>

          {/* Breed filter dropdown */}
          <div>
            <select
              value={selectedBreed}
              onChange={e => setSelectedBreed(e.target.value)}
              className="w-full text-xs border border-slate-800 rounded-lg px-2 py-1.5 bg-slate-950 text-slate-200 font-medium focus:outline-none focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="all">Todas as Raças</option>
              {availableBreeds.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {/* Propriedade rural filter dropdown */}
          <div>
            <select
              value={selectedRebanho}
              onChange={e => setSelectedRebanho(e.target.value)}
              className="w-full text-xs border border-slate-800 rounded-lg px-2 py-1.5 bg-slate-950 text-slate-200 font-medium focus:outline-none focus:border-indigo-500 transition cursor-pointer"
            >
              <option value="all">Todas as Propriedades</option>
              {availableRebanhos.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/90 shadow-2xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-950 border-b border-slate-800 font-bold text-slate-400 uppercase tracking-wider text-[10px]">
              <th className="p-3 text-center">Ação</th>
              <th className="p-3">Animal</th>
              <th className="p-3">Genealogia (Pai x Mãe)</th>
              <th className="p-3">Composição Racial</th>
              <th className="p-3">Grupo Contemporâneos (GC)</th>
              <th className="p-3 text-center">{weightConfig.enabled ? `P. Desmame (P${weightConfig.desmameAge})` : 'Peso Desmame (kg)'}</th>
              <th className="p-3 text-center">{weightConfig.enabled ? `P. Sobreano (P${weightConfig.sobreanoAge})` : 'Peso Sobreano (kg)'}</th>
              <th className="p-3 text-center">GMD (g/dia)</th>
              <th className="p-3 text-center">AOL (cm²)</th>
              <th className="p-3 text-center">Eficiência & Adaptabilidade</th>
              <th className="p-3 text-center">Ecoes CPM/EPMUR</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/60">
            {filteredAnimals.length === 0 ? (
              <tr>
                <td colSpan={11} className="p-8 text-center text-slate-500 italic">
                  Nenhum animal cadastrado nesta espécie.
                </td>
              </tr>
            ) : (
              filteredAnimals.map(a => {
                const isCross = Object.keys(a.breedComp).length > 1;
                const breedStr = Object.entries(a.breedComp)
                  .map(([b, p]) => `${(Number(p) * 100).toFixed(0)}% ${b}`)
                  .join(' + ');

                return (
                  <tr key={a.id} className="hover:bg-slate-800/50 transition">
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => startEditing(a)}
                          className="p-1.5 border border-indigo-900/60 rounded-lg text-indigo-400 hover:bg-indigo-950 transition"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteAnimal(a.id)}
                          className="p-1.5 border border-rose-900/60 rounded-lg text-rose-400 hover:bg-rose-950 transition"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-start gap-2.5">
                        {/* Animal Thumbnail or Media Trigger */}
                        {a.imageUrl ? (
                          <button
                            type="button"
                            onClick={() => setSelectedMediaAnimal(a)}
                            className="relative group shrink-0 w-11 h-11 rounded-lg overflow-hidden border border-indigo-500/40 bg-slate-950 hover:border-indigo-400 transition cursor-pointer shadow-xs"
                            title="Clique para visualizar foto e vídeo em alta resolução"
                          >
                            <img
                              src={a.imageUrl}
                              alt={a.name || a.id}
                              className="w-full h-full object-cover group-hover:scale-110 transition duration-200"
                              referrerPolicy="no-referrer"
                            />
                            {a.videoUrl && (
                              <span className="absolute bottom-0.5 right-0.5 p-0.5 bg-black/80 rounded-full text-indigo-400">
                                <Play className="w-2.5 h-2.5 fill-indigo-400" />
                              </span>
                            )}
                          </button>
                        ) : a.videoUrl ? (
                          <button
                            type="button"
                            onClick={() => setSelectedMediaAnimal(a)}
                            className="shrink-0 w-11 h-11 rounded-lg border border-purple-800/80 bg-purple-950/60 hover:bg-purple-900/80 text-purple-300 flex flex-col items-center justify-center transition cursor-pointer"
                            title="Clique para assistir ao vídeo do animal"
                          >
                            <Video className="w-4 h-4 text-purple-400" />
                            <span className="text-[8px] font-mono mt-0.5">VÍDEO</span>
                          </button>
                        ) : null}

                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-100 font-mono text-[11px]">{a.id}</span>
                            {a.isSemenPurchase && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9px] font-black bg-purple-950/80 text-purple-300 border border-purple-800/80 shrink-0" title={`Sêmen IA - Central: ${a.semenInfo?.central || ''} | Cód: ${a.semenInfo?.codigoCentral || '-'} | Estoque: ${a.semenInfo?.dosesEstoque ?? '-'} doses @ R$ ${a.semenInfo?.precoDose ?? '-'}`}>
                                <Dna className="w-3 h-3 text-purple-400" />
                                Sêmen IA
                              </span>
                            )}
                            {(a.imageUrl || a.videoUrl) && (
                              <button
                                type="button"
                                onClick={() => setSelectedMediaAnimal(a)}
                                className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[8.5px] font-semibold bg-indigo-950/80 text-indigo-300 border border-indigo-800 hover:bg-indigo-900 transition"
                                title="Ver galeria de mídia deste animal"
                              >
                                {a.imageUrl && <Camera className="w-2.5 h-2.5 text-indigo-400" />}
                                {a.videoUrl && <Play className="w-2.5 h-2.5 text-indigo-400" />}
                                Mídia
                              </button>
                            )}
                          </div>
                          <span className="text-slate-400 text-[10px] truncate max-w-[150px]" title={a.name}>
                            {a.name}
                          </span>
                        {a.isSemenPurchase && a.semenInfo && (
                          <div className="text-[9px] text-purple-300 font-mono flex flex-col bg-purple-950/60 p-1.5 rounded-lg border border-purple-800/60 mt-1 space-y-1">
                            <div className="flex justify-between items-center gap-1">
                              <span>Central: <strong className="text-purple-200">{a.semenInfo.central}</strong></span>
                              {a.semenInfo.dosesEstoque !== undefined && (
                                <span className={`px-1.5 py-0.2 rounded text-[8.5px] font-extrabold shrink-0 ${
                                  a.semenInfo.dosesEstoque === 0
                                    ? 'bg-rose-950 text-rose-300 border border-rose-800 animate-pulse'
                                    : a.semenInfo.dosesEstoque <= 5
                                      ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                      : 'bg-purple-900 text-purple-200 border border-purple-700'
                                }`}>
                                  {a.semenInfo.dosesEstoque === 0 ? '🔴 Esgotado' : `${a.semenInfo.dosesEstoque} doses`}
                                </span>
                              )}
                            </div>
                            {a.semenInfo.codigoCentral && <span>Cód: {a.semenInfo.codigoCentral}</span>}
                            {a.semenInfo.registroRgd && <span>RGD: {a.semenInfo.registroRgd}</span>}
                            {a.semenInfo.dosesEstoque !== undefined && (
                              <div className="flex items-center justify-between gap-1 pt-1 border-t border-purple-900/60 mt-0.5">
                                <span className="text-[8px] text-purple-400 font-sans font-semibold">Uso no Botijão:</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur = a.semenInfo?.dosesEstoque ?? 0;
                                      if (cur > 0) {
                                        onUpdateAnimal(a.id, {
                                          ...a,
                                          semenInfo: {
                                            ...a.semenInfo!,
                                            dosesEstoque: cur - 1
                                          }
                                        });
                                      }
                                    }}
                                    disabled={(a.semenInfo?.dosesEstoque ?? 0) <= 0}
                                    title="Baixar / Registrar uso de 1 dose de sêmen"
                                    className="px-1.5 py-0.5 text-[8px] font-bold bg-purple-900/90 hover:bg-purple-800 disabled:opacity-40 disabled:cursor-not-allowed text-purple-100 rounded border border-purple-700 cursor-pointer transition active:scale-95"
                                  >
                                    -1 Dose
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur = a.semenInfo?.dosesEstoque ?? 0;
                                      onUpdateAnimal(a.id, {
                                        ...a,
                                        semenInfo: {
                                          ...a.semenInfo!,
                                          dosesEstoque: cur + 10
                                        }
                                      });
                                    }}
                                    title="Repor +10 doses no estoque"
                                    className="px-1.5 py-0.5 text-[8px] font-bold bg-emerald-900/90 hover:bg-emerald-800 text-emerald-100 rounded border border-emerald-700 cursor-pointer transition active:scale-95"
                                  >
                                    +10 Doses
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                        <span className="inline-flex mt-0.5 w-max items-center px-1 py-0.2 rounded-sm bg-slate-800 text-slate-300 text-[9px] uppercase font-bold">
                          {a.species} • {a.sex === 'M' ? 'Macho' : 'Fêmea'}
                        </span>
                      </div>
                    </div>
                  </td>
                    <td className="p-3">
                      <div className="flex flex-col text-[10px] text-slate-400 font-mono">
                        <span>Pai: {a.sireId || 'Desconhecido'}</span>
                        <span>Mãe: {a.damId || 'Desconhecida'}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          isCross ? 'bg-amber-950/60 text-amber-300 border border-amber-900/50' : 'bg-emerald-950/60 text-emerald-300 border border-emerald-900/50'
                        }`}>
                          {breedStr}
                        </span>
                        {isCross && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[9px] text-indigo-300 font-bold bg-indigo-950/60 border border-indigo-900/60 px-1.5 py-0.5 rounded-sm cursor-help"
                            title={`Heterozigose Individual (H) estimada: ${((a.heterozygosity ?? 0) * 100).toFixed(0)}%. O grau de vigor híbrido (fração de locos heterozigotos) retido para as características de desempenho do animal.`}
                          >
                            Heterozigose: {((a.heterozygosity ?? 0) * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="font-mono text-[9.5px] text-indigo-300 font-medium">
                        {generateContemporaryGroup(a)}
                      </span>
                    </td>
                    <td className="p-3 text-center font-bold text-slate-200">
                      {(() => {
                        const stdPd = getDisplayWeight(a, 'pesoDesmame', weightConfig);
                        if (!stdPd.isStandardized) {
                          return a.phenotypes.pesoDesmame !== undefined && a.phenotypes.pesoDesmame !== null
                            ? `${a.phenotypes.pesoDesmame} kg`
                            : '-';
                        }
                        return stdPd.displayValue !== null ? (
                          <div className="flex flex-col items-center cursor-help" title={`Padronizado P${stdPd.targetAge}: ${stdPd.displayValue.toFixed(1)} kg | Peso Bruto: ${stdPd.rawWeight} kg @ ${stdPd.actualAge} dias | PN: ${stdPd.pn} kg`}>
                            <span className="text-emerald-400 font-mono font-black text-xs">{stdPd.displayValue.toFixed(1)} kg</span>
                            <span className="text-[8.5px] text-slate-400 bg-slate-950 px-1 rounded border border-slate-800 font-mono">
                              P{stdPd.targetAge} ({stdPd.rawWeight}kg @ {stdPd.actualAge}d)
                            </span>
                          </div>
                        ) : '-';
                      })()}
                    </td>
                    <td className="p-3 text-center font-bold text-slate-200">
                      {(() => {
                        const stdPs = getDisplayWeight(a, 'pesoSobreano', weightConfig);
                        if (!stdPs.isStandardized) {
                          return a.phenotypes.pesoSobreano !== undefined && a.phenotypes.pesoSobreano !== null
                            ? `${a.phenotypes.pesoSobreano} kg`
                            : '-';
                        }
                        return stdPs.displayValue !== null ? (
                          <div className="flex flex-col items-center cursor-help" title={`Padronizado P${stdPs.targetAge}: ${stdPs.displayValue.toFixed(1)} kg | Peso Bruto: ${stdPs.rawWeight} kg @ ${stdPs.actualAge} dias`}>
                            <span className="text-emerald-400 font-mono font-black text-xs">{stdPs.displayValue.toFixed(1)} kg</span>
                            <span className="text-[8.5px] text-slate-400 bg-slate-950 px-1 rounded border border-slate-800 font-mono">
                              P{stdPs.targetAge} ({stdPs.rawWeight}kg @ {stdPs.actualAge}d)
                            </span>
                          </div>
                        ) : '-';
                      })()}
                    </td>

                    <td className="p-3 text-center font-mono text-indigo-400 font-semibold">
                      {a.phenotypes.gmd !== undefined ? a.phenotypes.gmd : '-'}
                    </td>
                    <td className="p-3 text-center font-semibold text-slate-300">
                      {a.phenotypes.aol !== undefined ? a.phenotypes.aol : '-'}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex flex-col items-center gap-0.5 text-[10px] leading-tight">
                        {a.phenotypes.marmoreio !== undefined && a.phenotypes.marmoreio !== null && (
                          <span className="text-purple-400 font-semibold" title="Marmoreio / Gordura Intramuscular">Marm.: {a.phenotypes.marmoreio}%</span>
                        )}
                        {a.phenotypes.ipp !== undefined && a.phenotypes.ipp !== null && (
                          <span className="text-blue-400 font-semibold" title="Idade ao Primeiro Parto">IPP: {a.phenotypes.ipp}m</span>
                        )}
                        {a.phenotypes.iep !== undefined && a.phenotypes.iep !== null && (
                          <span className="text-teal-400 font-semibold" title="Intervalo entre Partos">IEP: {a.phenotypes.iep}d</span>
                        )}
                        {a.phenotypes.cg !== undefined && a.phenotypes.cg !== null && (
                          <span className="text-cyan-400 font-semibold" title="Comprimento de Gestação">CG: {a.phenotypes.cg}d</span>
                        )}
                        {a.phenotypes.car !== undefined && a.phenotypes.car !== null && (
                          <span className="text-emerald-400 font-semibold" title="Consumo Alimentar Residual">CAR: {a.phenotypes.car} kg/d</span>
                        )}
                        {a.phenotypes.temperamento !== undefined && a.phenotypes.temperamento !== null && (
                          <span className="text-indigo-400 font-semibold" title="Temperamento/Docilidade">Temp: {a.phenotypes.temperamento}/5</span>
                        )}
                        {a.phenotypes.resistenciaCarrapato !== undefined && a.phenotypes.resistenciaCarrapato !== null && (
                          <span className="text-amber-400 font-semibold" title="Resistência a Carrapatos">Carrap.: {a.phenotypes.resistenciaCarrapato}/5</span>
                        )}
                        {a.phenotypes.stayability !== undefined && a.phenotypes.stayability !== null && (
                          <span className="text-rose-400 font-semibold" title="Stayability / Longevidade">Stay: {a.phenotypes.stayability}%</span>
                        )}
                        {/* Custom Traits Badges */}
                        {customTraitsList.map(t => {
                          const val = a.phenotypes?.customTraits?.[t.id] ?? a.phenotypes?.[t.id];
                          if (val === undefined || val === null || val === '') return null;
                          return (
                            <span key={t.id} className="text-indigo-300 font-semibold bg-indigo-950/80 px-1 py-0.5 rounded border border-indigo-800/60 text-[9px]" title={t.name}>
                              {t.name}: {val}{t.unit ? ` ${t.unit}` : ''}
                            </span>
                          );
                        })}
                        {a.phenotypes.marmoreio === undefined && a.phenotypes.ipp === undefined && a.phenotypes.iep === undefined && a.phenotypes.car === undefined && a.phenotypes.temperamento === undefined && a.phenotypes.resistenciaCarrapato === undefined && a.phenotypes.stayability === undefined && (
                          <span className="text-slate-500 font-mono">-</span>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex flex-col items-center gap-0.5 text-[9px] leading-tight">
                        <div className="flex gap-0.5">
                          <span className="bg-amber-950/60 text-amber-300 border border-amber-900/40 px-1 py-0.5 rounded-[3px] font-bold w-10 text-center" title="Estrutura Corporal">E:{a.phenotypes.epmur_E || '-'}</span>
                          <span className="bg-amber-950/60 text-amber-300 border border-amber-900/40 px-1 py-0.5 rounded-[3px] font-bold w-10 text-center" title="Precocidade">P:{a.phenotypes.epmur_P || '-'}</span>
                          <span className="bg-amber-950/60 text-amber-300 border border-amber-900/40 px-1 py-0.5 rounded-[3px] font-bold w-10 text-center" title="Muscularidade">M:{a.phenotypes.epmur_M || '-'}</span>
                        </div>
                        <div className="flex gap-0.5">
                          <span className="bg-amber-950/60 text-amber-300 border border-amber-900/40 px-1 py-0.5 rounded-[3px] font-bold w-10 text-center" title="Umbigo/Bainha">U:{a.phenotypes.epmur_U || '-'}</span>
                          <span className="bg-amber-950/60 text-amber-300 border border-amber-900/40 px-1 py-0.5 rounded-[3px] font-bold w-10 text-center" title="Caracteres Raciais">R:{a.phenotypes.epmur_R || '-'}</span>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="bg-indigo-950/40 rounded-lg p-3 border border-indigo-900/60 flex items-start gap-2 mt-4 text-[11px] text-indigo-200 leading-relaxed">
        <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <strong>Cálculo do Segmento GMD:</strong> Ganho de Peso Médio Diário é estimado de maneira automatizada ao preencher o Peso ao Desmame e Peso ao Sobreano, simulando a régua fisiológica padrão de 160 dias pós-desmame.
        </div>
      </div>

      {editingAnimal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          {/* Main Modal container */}
          <div className="bg-[#0F172A] rounded-2xl shadow-2xl border border-slate-800 max-w-4xl w-full max-h-[90vh] overflow-y-auto flex flex-col p-6 space-y-4 text-slate-100">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="flex flex-col">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Editar Cadastro de Campo • {editingAnimal.id}
                </h3>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Atualize as informações reprodutivas, composições raciais e fenotipagens.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAnimal(null)}
                className="text-slate-400 hover:text-white font-bold text-lg select-none p-1.5"
              >
                &times;
              </button>
            </div>

            {/* Validation Errors inside modal */}
            {editValidationError && (
              <div className="flex items-center gap-2 p-3 text-rose-400 bg-rose-950/50 border border-rose-800 rounded-lg text-xs font-medium animate-pulse">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{editValidationError}</span>
              </div>
            )}

            {/* Edit Field Inputs */}
            <form onSubmit={handleEditFormSubmit} className="space-y-4 text-xs">

              {/* Toggle / Box para Compra de Doses de Sêmen em Edição */}
              <div className="bg-purple-950/40 border border-purple-800/60 p-3.5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editIsSemenPurchase}
                      onChange={e => {
                        setEditIsSemenPurchase(e.target.checked);
                        if (e.target.checked) {
                          setEditSex('M');
                        }
                      }}
                      className="w-4 h-4 text-purple-600 rounded bg-slate-900 border-purple-700 focus:ring-purple-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                      <Dna className="w-4 h-4 text-purple-400" />
                      Touro Oriundo de Compra de Doses de Sêmen (Central de IA / Doador)
                    </span>
                  </label>
                  {editIsSemenPurchase && (
                    <span className="text-[10px] font-mono font-bold text-purple-300 bg-purple-900/80 px-2 py-0.5 rounded-full border border-purple-700">
                      Inseminação Artificial (IA)
                    </span>
                  )}
                </div>

                {editIsSemenPurchase && (
                  <div className="space-y-3 pt-2 border-t border-purple-800/40">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                      <div>
                        <label className="block text-[10px] font-medium text-purple-300 mb-1">Central de Inseminação</label>
                        <input
                          type="text"
                          placeholder="Ex: Alta Genetics, ABS, CRV"
                          value={editSemenCentral}
                          onChange={e => setEditSemenCentral(e.target.value)}
                          className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-purple-300 mb-1">Código na Central</label>
                        <input
                          type="text"
                          placeholder="Ex: 11NEL102"
                          value={editSemenCodigoCentral}
                          onChange={e => setEditSemenCodigoCentral(e.target.value)}
                          className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-purple-300 mb-1">Doses em Estoque</label>
                        <input
                          type="number"
                          min="0"
                          placeholder="Ex: 100"
                          value={editSemenDosesEstoque}
                          onChange={e => setEditSemenDosesEstoque(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-purple-300 mb-1">Preço / Dose (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Ex: 45.00"
                          value={editSemenPrecoDose}
                          onChange={e => setEditSemenPrecoDose(e.target.value === '' ? '' : Number(e.target.value))}
                          className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-purple-300 mb-1">Registro RGD</label>
                        <input
                          type="text"
                          placeholder="Ex: RGD-9872"
                          value={editSemenRegistroRgd}
                          onChange={e => setEditSemenRegistroRgd(e.target.value)}
                          className="w-full text-xs border border-purple-800/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                        />
                      </div>
                    </div>

                    {/* Multiracial breed composition within sêmen purchase edit box */}
                    <div className="bg-purple-950/60 border border-purple-800/80 rounded-lg p-2.5 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <span className="text-[10px] font-bold text-purple-200 uppercase tracking-wider flex items-center gap-1">
                          🧬 Composição de Grau de Sangue (Multirracial do Touro / Sêmen)
                        </span>
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="text-[9px] text-purple-300 font-medium">Atalhos:</span>
                          <button type="button" onClick={() => applyBreedPreset('nelore_po', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">Nelore PO</button>
                          <button type="button" onClick={() => applyBreedPreset('angus_po', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">Angus PO</button>
                          <button type="button" onClick={() => applyBreedPreset('senepol_po', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">Senepol PO</button>
                          <button type="button" onClick={() => applyBreedPreset('f1_nelore_angus', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">F1 (1/2 Nelore + 1/2 Angus)</button>
                          <button type="button" onClick={() => applyBreedPreset('brangus_58', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">5/8 Brangus</button>
                          <button type="button" onClick={() => applyBreedPreset('braford_58', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-purple-900/80 hover:bg-purple-800 text-purple-100 border border-purple-700 transition cursor-pointer">5/8 Braford</button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça Principal 1</label>
                          <input
                            type="text"
                            placeholder="Nelore"
                            value={editBreed1}
                            onChange={e => setEditBreed1(e.target.value)}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça 1 (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editPct1}
                            onChange={e => setEditPct1(Number(e.target.value))}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça 2</label>
                          <input
                            type="text"
                            placeholder="Ex: Angus"
                            value={editBreed2}
                            onChange={e => setEditBreed2(e.target.value)}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça 2 (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editPct2}
                            onChange={e => setEditPct2(Number(e.target.value))}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça 3</label>
                          <input
                            type="text"
                            placeholder="Ex: Senepol"
                            value={editBreed3}
                            onChange={e => setEditBreed3(e.target.value)}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça 3 (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editPct3}
                            onChange={e => setEditPct3(Number(e.target.value))}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça 4</label>
                          <input
                            type="text"
                            placeholder="Ex: Caracu"
                            value={editBreed4}
                            onChange={e => setEditBreed4(e.target.value)}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[9.5px] text-purple-300 font-medium">Raça 4 (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={editPct4}
                            onChange={e => setEditPct4(Number(e.target.value))}
                            className="w-full text-xs border border-purple-800/80 rounded-md p-1 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-purple-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Primary Identity Section */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="ID (Brinco/Tatuagem): Código alfanumérico único para identificação visual ou eletrônica do animal no rebanho.">ID (Brinco/Tatuagem)</label>
                  <input
                    type="text"
                    disabled
                    value={editingAnimal.id}
                    className="w-full text-xs border border-slate-800 bg-slate-950/80 rounded-md p-2 text-slate-500 cursor-not-allowed font-mono"
                  />
                  <span className="text-[9px] text-slate-500 mt-0.5 block">O ID não pode ser editado pois é a chave de parentesco.</span>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Nome / Apelido: Identificação nominativa ou apelido comercial do animal usado para manejo prático.">Nome / Apelido *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Nelore Pampa Jr"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Espécie: Espécie do animal. O sistema está configurado para Bovinos de Corte.">Espécie</label>
                  <input
                    type="text"
                    disabled
                    value="Bovino de Corte"
                    className="w-full text-xs border border-slate-800 bg-slate-950/80 rounded-md p-2 text-slate-500 cursor-not-allowed font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Sexo: Sexo biológico do animal. Machos habilitam medições de Perímetro Escrotal (PE).">Sexo</label>
                  <select
                    value={editSex}
                    onChange={(e) => setEditSex(e.target.value as Sex)}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  >
                    <option value="M">Macho</option>
                    <option value="F">Fêmea</option>
                  </select>
                </div>
              </div>

              {/* Pedigree & Origin */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Data de Nascimento: Data exata de nascimento. Necessária para cálculo automático de GC e idade.">Data de Nascimento</label>
                  <input
                    type="date"
                    value={editBirthDate}
                    onChange={e => setEditBirthDate(e.target.value)}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="ID Pai (Sire): ID único do touro pai. Permite calcular o parentesco e herdar características de pedigree.">ID Pai (Sire)</label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={editSireId}
                    onChange={e => setEditSireId(e.target.value)}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="ID Mãe (Dam): ID único da vaca mãe. Usado para rastrear pedigree materno e habilidade maternal.">ID Mãe (Dam)</label>
                  <input
                    type="text"
                    placeholder="Opcional"
                    value={editDamId}
                    onChange={e => setEditDamId(e.target.value)}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Fazenda / Rebanho: Nome da fazenda ou lote de manejo geográfico onde o animal está localizado.">Fazenda / Rebanho</label>
                  <input
                    type="text"
                    value={editRebanho}
                    onChange={e => setEditRebanho(e.target.value)}
                    className="w-full text-xs border border-slate-800 rounded-md p-2 bg-slate-950 text-slate-100 focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Parent Verifier Auto-Alert Component for Edit Modal */}
              {(liveEditSire !== null || liveEditDam !== null) && (
                <div className="p-3.5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2.5 shadow-sm" id="parent-checker-alert-edit">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-[10px] uppercase font-mono tracking-widest font-bold text-slate-400 flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-indigo-400" />
                      Verificador de Pedigree em Tempo Real
                    </span>
                    <span className="text-[9px] text-indigo-300 bg-indigo-950 border border-indigo-800 px-2 py-0.5 rounded-full font-semibold">
                      Validação Edição Animal
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {/* Sire Check */}
                    {liveEditSire && (
                      <div className={`p-2.5 rounded-lg border flex items-start gap-2.5 ${
                        liveEditSire.found
                          ? !liveEditSire.genderCorrect || !liveEditSire.speciesCorrect
                            ? 'bg-rose-950/40 border-rose-800/80 text-rose-200'
                            : 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                          : 'bg-amber-950/40 border-amber-800/80 text-amber-200'
                      }`}>
                        <div className="mt-0.5 shrink-0">
                          {liveEditSire.found ? (
                            !liveEditSire.genderCorrect || !liveEditSire.speciesCorrect ? (
                              <span className="text-rose-400 font-bold block text-sm">❌</span>
                            ) : (
                              <span className="text-emerald-400 font-bold block text-sm">✅</span>
                            )
                          ) : (
                            <span className="text-amber-400 font-bold block text-sm">⚠️</span>
                          )}
                        </div>
                        <div className="space-y-0.5 flex-1">
                          <div className="font-bold flex items-center gap-1">
                            <span>Pai: {liveEditSire.id}</span>
                            {liveEditSire.found && (
                              <span className="text-[9px] bg-emerald-900 text-emerald-300 px-1.5 py-0.5 rounded-full font-semibold">
                                Localizado
                              </span>
                            )}
                          </div>
                          {liveEditSire.found ? (
                            <div className="text-[11px] opacity-90 space-y-0.5">
                              <p>Nome: <strong className="font-semibold">{liveEditSire.animal?.name}</strong> ({liveEditSire.animal?.rebanho})</p>
                              {!liveEditSire.genderCorrect && (
                                <p className="text-rose-400 font-medium leading-tight">
                                  ⚠️ Sexo Incorreto: O animal {liveEditSire.id} está cadastrado como fêmea, mas foi informado como Pai.
                                </p>
                              )}
                              {!liveEditSire.speciesCorrect && (
                                <p className="text-rose-400 font-medium leading-tight">
                                  ⚠️ Espécie divergente: O pai é {liveEditSire.animal?.species} mas o filhote é {editingAnimal?.species}.
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] opacity-90 leading-tight">
                              Pai não encontrado no rebanho. Caso salve, será considerado um <strong>Macho Fundador</strong> sem pedigree conhecido.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Dam Check */}
                    {liveEditDam && (
                      <div className={`p-2.5 rounded-lg border flex items-start gap-2.5 ${
                        liveEditDam.found
                          ? !liveEditDam.genderCorrect || !liveEditDam.speciesCorrect
                            ? 'bg-rose-950/40 border-rose-800/80 text-rose-200'
                            : 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                          : 'bg-amber-950/40 border-amber-800/80 text-amber-200'
                      }`}>
                        <div className="mt-0.5 shrink-0">
                          {liveEditDam.found ? (
                            !liveEditDam.genderCorrect || !liveEditDam.speciesCorrect ? (
                              <span className="text-rose-400 font-bold block text-sm">❌</span>
                            ) : (
                              <span className="text-emerald-400 font-bold block text-sm">✅</span>
                            )
                          ) : (
                            <span className="text-amber-400 font-bold block text-sm">⚠️</span>
                          )}
                        </div>
                        <div className="space-y-0.5 flex-1">
                          <div className="font-bold flex items-center gap-1">
                            <span>Mãe: {liveEditDam.id}</span>
                            {liveEditDam.found && (
                              <span className="text-[9px] bg-emerald-900 text-emerald-300 px-1.5 py-0.5 rounded-full font-semibold">
                                Localizada
                              </span>
                            )}
                          </div>
                          {liveEditDam.found ? (
                            <div className="text-[11px] opacity-90 space-y-0.5">
                              <p>Nome: <strong className="font-semibold">{liveEditDam.animal?.name}</strong> ({liveEditDam.animal?.rebanho})</p>
                              {!liveEditDam.genderCorrect && (
                                <p className="text-rose-400 font-medium leading-tight">
                                  ⚠️ Sexo Incorreto: O animal {liveEditDam.id} está cadastrado como macho, mas foi informado como Mãe.
                                </p>
                              )}
                              {!liveEditDam.speciesCorrect && (
                                <p className="text-rose-400 font-medium leading-tight">
                                  ⚠️ Espécie divergente: A mãe é {liveEditDam.animal?.species} mas o filhote é {editingAnimal?.species}.
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] opacity-90 leading-tight">
                              Mãe não encontrada no rebanho. Caso salve, será considerada uma <strong>Fêmea Fundadeira</strong> sem pedigree conhecido.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {((liveEditSire && !liveEditSire.found) || (liveEditDam && !liveEditDam.found)) && (
                    <div className="mt-3 pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-amber-950/30 p-2.5 rounded-lg border border-amber-800/50">
                      <div className="flex items-start gap-2 text-amber-200">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-[11px] leading-tight flex-1">
                          <span className="font-bold block text-amber-300 mb-0.5">Aviso de Genealogia Incompleta:</span>
                          Você descreveu um ID que não possui cadastro completo no sistema. O animal será inserido, mas considerado fundador.
                        </div>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer bg-slate-900 border border-amber-800/60 px-3 py-1.5 rounded-lg shadow-xs hover:bg-slate-800 transition shrink-0 select-none">
                        <input
                          type="checkbox"
                          checked={bypassEditPedigreeWarning}
                          onChange={e => setBypassEditPedigreeWarning(e.target.checked)}
                          className="rounded text-indigo-500 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer bg-slate-950 border-slate-700"
                        />
                        <span className="text-[11px] font-bold text-slate-200">
                          Confirmar cadastros ausentes
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              )}

              {/* Breed composition section */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <h4 className="text-[10px] uppercase font-bold text-slate-400">Composição de Grau de Sangue (Multirracial)</h4>
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-[9px] text-slate-400 font-medium">Atalhos:</span>
                    <button type="button" onClick={() => applyBreedPreset('nelore_po', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-950 hover:bg-slate-800 text-indigo-300 border border-slate-800 transition cursor-pointer">Nelore PO</button>
                    <button type="button" onClick={() => applyBreedPreset('angus_po', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-950 hover:bg-slate-800 text-indigo-300 border border-slate-800 transition cursor-pointer">Angus PO</button>
                    <button type="button" onClick={() => applyBreedPreset('senepol_po', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-950 hover:bg-slate-800 text-indigo-300 border border-slate-800 transition cursor-pointer">Senepol PO</button>
                    <button type="button" onClick={() => applyBreedPreset('f1_nelore_angus', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-950 hover:bg-slate-800 text-indigo-300 border border-slate-800 transition cursor-pointer">F1 (1/2 Nelore + 1/2 Angus)</button>
                    <button type="button" onClick={() => applyBreedPreset('brangus_58', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-950 hover:bg-slate-800 text-indigo-300 border border-slate-800 transition cursor-pointer">5/8 Brangus</button>
                    <button type="button" onClick={() => applyBreedPreset('braford_58', true)} className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-950 hover:bg-slate-800 text-indigo-300 border border-slate-800 transition cursor-pointer">5/8 Braford</button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Raça Principal 1: Raça predominante na composição de sangue do animal (Ex: Nelore, Angus).">Raça Principal 1</label>
                    <input
                      type="text"
                      value={editBreed1}
                      onChange={e => setEditBreed1(e.target.value)}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 1 (%): Porcentagem de participação genética da raça principal na composição (de 0 a 100%).">Raça 1 (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editPct1}
                      onChange={e => setEditPct1(Number(e.target.value))}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 2: Segunda raça em esquemas de cruzamento industrial (opcional).">Raça 2</label>
                    <input
                      type="text"
                      placeholder="Sem cruzamento"
                      value={editBreed2}
                      onChange={e => setEditBreed2(e.target.value)}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 2 (%): Porcentagem de participação genética da raça secundária (opcional).">Raça 2 (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editPct2}
                      onChange={e => setEditPct2(Number(e.target.value))}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 3: Terceira raça em esquemas de cruzamento de três vias ou tri-cross (opcional).">Raça 3</label>
                    <input
                      type="text"
                      placeholder="Sem cruzamento"
                      value={editBreed3}
                      onChange={e => setEditBreed3(e.target.value)}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 3 (%): Porcentagem de participação genética da raça terciária (opcional).">Raça 3 (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editPct3}
                      onChange={e => setEditPct3(Number(e.target.value))}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 4: Quarta raça em esquemas de cruzamento de quatro vias, quatrocross ou composto (opcional).">Raça 4</label>
                    <input
                      type="text"
                      placeholder="Sem cruzamento"
                      value={editBreed4}
                      onChange={e => setEditBreed4(e.target.value)}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 font-medium cursor-help border-b border-dashed border-slate-700 w-max" title="Raça 4 (%): Porcentagem de participação genética da quarta raça (opcional).">Raça 4 (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={editPct4}
                      onChange={e => setEditPct4(Number(e.target.value))}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Phenotypes values inputs */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 space-y-3">
                <h4 className="text-[10px] uppercase font-bold text-slate-400">Coleta Fisiológica, Crescimento e Carcaça</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Peso ao Nascimento (PN): Peso do filhote ao nascer em kg. Monitorar evita distocias (partos difíceis).">P. Nac (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editPn}
                      onChange={e => setEditPn(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editPn, 'pn', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editPn, 'pn', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editPn, 'pn', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Peso ao Desmame (PD): Peso aferido ao desmame em kg.">P. Desmame (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editPd}
                      onChange={e => setEditPd(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editPd, 'pd', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editPd, 'pd', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editPd, 'pd', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Data da Aferição/Pesagem do Desmame. Se informada, calcula automaticamente a Idade ao Desmame subtraindo da Data de Nascimento.">Data Pesagem Desm.</label>
                    <input
                      type="date"
                      value={editDataPesagemDesmame}
                      onChange={e => handleEditDataPesagemDesmameChange(e.target.value)}
                      className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-950 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Idade Real ao Desmame em dias (Usada para padronização P205 / P120 / P240).">Idade Desmame (dias)</label>
                    <input
                      type="number"
                      step="1"
                      placeholder="Ex: 205"
                      value={editIdadeDesmameDias}
                      onChange={e => setEditIdadeDesmameDias(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-950 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Peso ao Sobreano (PS): Peso aferido na desmama tardia ou sobreano em kg.">P. Sobreano (kg)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editPs}
                      onChange={e => setEditPs(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editPs, 'ps', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editPs, 'ps', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editPs, 'ps', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Data da Aferição/Pesagem do Sobreano. Se informada, calcula automaticamente a Idade ao Sobreano subtraindo da Data de Nascimento.">Data Pesagem Sobre.</label>
                    <input
                      type="date"
                      value={editDataPesagemSobreano}
                      onChange={e => handleEditDataPesagemSobreanoChange(e.target.value)}
                      className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-950 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-indigo-300 cursor-help border-b border-dashed border-indigo-700 w-max" title="Idade Real ao Sobreano em dias (Usada para padronização P550 / P365 / P450).">Idade Sobreano (dias)</label>
                    <input
                      type="number"
                      step="1"
                      placeholder="Ex: 550"
                      value={editIdadeSobreanoDias}
                      onChange={e => setEditIdadeSobreanoDias(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full text-xs border border-indigo-900/60 rounded-md p-1.5 bg-slate-950 text-indigo-100 placeholder-slate-600 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Ganho Médio Diário (GMD): Taxa de ganho diário em g/dia.">GMD (g/dia)</label>
                    <input
                      type="number"
                      step="1"
                      placeholder="N/A"
                      value={editGmd}
                      onChange={e => setEditGmd(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editGmd, 'gmd', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editGmd, 'gmd', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editGmd, 'gmd', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Perímetro Escrotal (PE): Circunferência escrotal em cm. Relacionado à precocidade sexual de filhas e fertilidade do touro.">P. Escrotal (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editPe}
                      disabled={editSex === 'F'}
                      onChange={e => setEditPe(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 disabled:bg-slate-900 disabled:text-slate-600 disabled:cursor-not-allowed ${getBiologicalWarning(editPe, 'pe', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editPe, 'pe', editingAnimal.species) && editSex !== 'F' && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editPe, 'pe', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Área de Olho de Lombo (AOL): Medida por ultrassonografia em cm². Indica musculatura e rendimento de carcaça.">AOL (cm²)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editAol}
                      onChange={e => setEditAol(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editAol, 'aol', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editAol, 'aol', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editAol, 'aol', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Espessura de Gordura Subcutânea (EGS): Espessura de gordura no lombo em mm por ultrassom. Crucial para acabamento de carcaça e sanidade reprodutiva.">EGS (mm)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editEgs}
                      onChange={e => setEditEgs(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editEgs, 'egs', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editEgs, 'egs', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editEgs, 'egs', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Marmoreio (%): Percentual de gordura intramuscular mensurado por ultrassonografia.">Marmoreio (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editMarmoreio}
                      onChange={e => setEditMarmoreio(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editMarmoreio, 'marmoreio', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editMarmoreio, 'marmoreio', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editMarmoreio, 'marmoreio', editingAnimal.species)}</p>}
                  </div>
                </div>

                {/* Seção Reprodutiva Modal Edit */}
                <h5 className="text-[9px] uppercase font-bold text-slate-400 pt-1">Reprodução e Características Maternais</h5>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Idade ao Primeiro Parto (IPP): Em meses.">IPP (meses)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="N/A"
                      value={editIpp}
                      disabled={editSex === 'M'}
                      onChange={e => setEditIpp(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 disabled:bg-slate-900 disabled:text-slate-600 disabled:cursor-not-allowed ${getBiologicalWarning(editIpp, 'ipp', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editIpp, 'ipp', editingAnimal.species) && editSex !== 'M' && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editIpp, 'ipp', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Intervalo entre Partos (IEP): Em dias.">IEP (dias)</label>
                    <input
                      type="number"
                      step="1"
                      placeholder="N/A"
                      value={editIep}
                      disabled={editSex === 'M'}
                      onChange={e => setEditIep(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 disabled:bg-slate-900 disabled:text-slate-600 disabled:cursor-not-allowed ${getBiologicalWarning(editIep, 'iep', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editIep, 'iep', editingAnimal.species) && editSex !== 'M' && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editIep, 'iep', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Comprimento de Gestação (CG): Em dias.">Comp. Gestação (dias)</label>
                    <input
                      type="number"
                      step="1"
                      placeholder="N/A"
                      value={editCg}
                      onChange={e => setEditCg(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editCg, 'cg', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editCg, 'cg', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editCg, 'cg', editingAnimal.species)}</p>}
                  </div>
                </div>

                <h5 className="text-[9px] uppercase font-bold text-slate-400 pt-1">Eficiência Alimentar, Temperamento e Adaptabilidade</h5>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Consumo Alimentar Residual (CAR): Consumo de alimento além ou aquém do esperado. Valores negativos indicam maior eficiência alimentar.">CAR (kg MS/dia)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Ex: -0.25"
                      value={editCar}
                      onChange={e => setEditCar(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editCar, 'car', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editCar, 'car', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editCar, 'car', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Temperamento/Reatividade: Escore visual de 1 (muito calmo) a 5 (agressivo) no tronco de contenção.">Temperamento (1-5)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      placeholder="Ex: 2"
                      value={editTemperamento}
                      onChange={e => setEditTemperamento(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editTemperamento, 'temperamento', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editTemperamento, 'temperamento', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editTemperamento, 'temperamento', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Resistência a Carrapatos: Capacidade genética e imunológica de combater infestações. Escore 1 (suscetível) a 5 (muito resistente).">Resist. Carrapato (1-5)</label>
                    <input
                      type="number"
                      min="1"
                      max="5"
                      placeholder="Ex: 4"
                      value={editResistenciaCarrapato}
                      onChange={e => setEditResistenciaCarrapato(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editResistenciaCarrapato, 'resistenciaCarrapato', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editResistenciaCarrapato, 'resistenciaCarrapato', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editResistenciaCarrapato, 'resistenciaCarrapato', editingAnimal.species)}</p>}
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 cursor-help border-b border-dashed border-slate-700 w-max" title="Stayability: Probabilidade estimada de a fêmea parir com regularidade no rebanho até os 76 meses.">Stayability (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Ex: 80"
                      value={editStayability}
                      onChange={e => setEditStayability(e.target.value === '' ? '' : Number(e.target.value))}
                      className={`w-full text-xs border rounded-md p-1.5 bg-slate-950 text-slate-100 ${getBiologicalWarning(editStayability, 'stayability', editingAnimal.species) ? 'border-amber-500/80 bg-amber-950/30' : 'border-slate-800'}`}
                    />
                    {getBiologicalWarning(editStayability, 'stayability', editingAnimal.species) && <p className="text-[9px] text-amber-400 mt-0.5 leading-tight">{getBiologicalWarning(editStayability, 'stayability', editingAnimal.species)}</p>}
                  </div>
                </div>

                {/* Custom user defined traits section (Edit Modal) */}
                {customTraitsList.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <h5 className="text-[9px] uppercase font-bold text-indigo-300 flex items-center gap-1 tracking-wider">
                        <Sparkles className="w-3 h-3 text-indigo-400" />
                        Características Personalizadas ({customTraitsList.length})
                      </h5>
                      <button
                        type="button"
                        onClick={() => setIsTraitModalOpen(true)}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold cursor-pointer hover:underline flex items-center gap-1"
                      >
                        <PlusCircle className="w-3 h-3" />
                        Criar Nova
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                      {customTraitsList.map(trait => (
                        <div key={trait.id} className="relative group bg-slate-900/60 p-2 rounded-lg border border-indigo-900/50">
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-[10px] font-semibold text-indigo-200 cursor-help border-b border-dashed border-indigo-800/80 truncate" title={trait.description || trait.name}>
                              {trait.name} {trait.unit ? `(${trait.unit})` : ''}
                            </label>
                          </div>
                          <input
                            type="number"
                            step="any"
                            placeholder={trait.unit ? `Ex: 10 ${trait.unit}` : 'Valor...'}
                            value={editCustomTraitValues[trait.id] ?? ''}
                            onChange={e => setEditCustomTraitValues(prev => ({ ...prev, [trait.id]: e.target.value === '' ? '' : Number(e.target.value) }))}
                            className="w-full text-xs border border-indigo-900/80 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-600 focus:outline-hidden focus:border-indigo-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-6 gap-4 pt-2">
                  <div className="col-span-1 md:col-span-1">
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1 cursor-help border-b border-dashed border-slate-700 w-max" title="Manejo Alimentar: Regime ou lote nutricional sob o qual o animal é mantido. Afeta a formação de Grupos Contemporâneos (GC).">Manejo Alimentar</label>
                    <select
                      value={editManejo}
                      onChange={e => setEditManejo(e.target.value)}
                      className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100"
                    >
                      <option value="Pasto">Pastagem Extensiva</option>
                      <option value="Semiextensivo">Semi-Extensivo (Concentrado 0.5%)</option>
                      <option value="Suplementado">Suplementado / Pastagem Anual</option>
                      <option value="Confinamento">Confinamento Fechado</option>
                    </select>
                  </div>

                  <div className="col-span-1 md:col-span-5 grid grid-cols-2 sm:grid-cols-5 gap-2 bg-slate-950/80 p-2.5 rounded-lg border border-slate-800">
                    <div>
                      <label className="block text-[10px] text-slate-400 font-medium">
                        E - Estrutura (1-5)
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={editScore1}
                        onChange={e => setEditScore1(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-2"
                      />
                      <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {editScore1}</span>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-medium">
                        P - Precocidade (1-5)
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={editScore2}
                        onChange={e => setEditScore2(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-2"
                      />
                      <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {editScore2}</span>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-medium">
                        M - Musculatura (1-5)
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={editScore3}
                        onChange={e => setEditScore3(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-2"
                      />
                      <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {editScore3}</span>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-medium">
                        U - Umbigo (1-5)
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={editScore4}
                        onChange={e => setEditScore4(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-2"
                      />
                      <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {editScore4}</span>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 font-medium">
                        R - Raça (1-5)
                      </label>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={editScore5}
                        onChange={e => setEditScore5(Number(e.target.value))}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer mt-2"
                      />
                      <span className="text-[10px] font-mono font-bold text-indigo-400 block text-right">Escore: {editScore5}</span>
                    </div>
                  </div>
                </div>

                {/* Seção Mídia: Fotos e Vídeos do Animal (Modal Edição) */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800">
                        <Camera className="w-4 h-4" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                          Registro Visual do Animal (Foto e Vídeo)
                        </h5>
                        <p className="text-[10px] text-slate-400">Atualize fotos ou links de vídeos deste animal.</p>
                      </div>
                    </div>

                    <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setEditMediaInputMode('upload')}
                        className={`px-2.5 py-1 rounded-md transition font-medium flex items-center gap-1 ${editMediaInputMode === 'upload' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                      >
                        <UploadCloud className="w-3 h-3" />
                        Arquivo
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditMediaInputMode('url')}
                        className={`px-2.5 py-1 rounded-md transition font-medium flex items-center gap-1 ${editMediaInputMode === 'url' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
                      >
                        <Link className="w-3 h-3" />
                        Link / URL
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                    {/* Foto */}
                    <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between gap-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                          Foto do Animal
                        </label>
                        {editImageUrl && (
                          <button
                            type="button"
                            onClick={() => setEditImageUrl('')}
                            className="text-[9px] text-rose-400 hover:text-rose-300 font-medium"
                          >
                            Remover Foto
                          </button>
                        )}
                      </div>

                      {editMediaInputMode === 'upload' ? (
                        <label className="cursor-pointer bg-slate-950 hover:bg-slate-900 border border-dashed border-slate-700 hover:border-indigo-500 rounded-lg p-2 text-center transition block">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={e => handleImageFileUpload(e, true)}
                            className="hidden"
                          />
                          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300">
                            <UploadCloud className="w-4 h-4 text-indigo-400" />
                            <span>Carregar Nova Foto</span>
                          </div>
                        </label>
                      ) : (
                        <input
                          type="url"
                          placeholder="https://exemplo.com/foto.jpg"
                          value={editImageUrl}
                          onChange={e => setEditImageUrl(e.target.value)}
                          className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:border-indigo-500"
                        />
                      )}

                      {editImageUrl && (
                        <div className="relative rounded-lg overflow-hidden border border-indigo-900/60 bg-slate-950 max-h-32 flex items-center justify-center">
                          <img
                            src={editImageUrl}
                            alt="Preview Foto Animal"
                            className="max-h-32 w-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      )}
                    </div>

                    {/* Vídeo */}
                    <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between gap-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                          <Video className="w-3.5 h-3.5 text-indigo-400" />
                          Vídeo do Animal
                        </label>
                        {editVideoUrl && (
                          <button
                            type="button"
                            onClick={() => setEditVideoUrl('')}
                            className="text-[9px] text-rose-400 hover:text-rose-300 font-medium"
                          >
                            Remover Vídeo
                          </button>
                        )}
                      </div>

                      {editMediaInputMode === 'upload' ? (
                        <label className="cursor-pointer bg-slate-950 hover:bg-slate-900 border border-dashed border-slate-700 hover:border-indigo-500 rounded-lg p-2 text-center transition block">
                          <input
                            type="file"
                            accept="video/*"
                            onChange={e => handleVideoFileUpload(e, true)}
                            className="hidden"
                          />
                          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300">
                            <Film className="w-4 h-4 text-indigo-400" />
                            <span>Carregar Novo Vídeo</span>
                          </div>
                        </label>
                      ) : (
                        <input
                          type="url"
                          placeholder="https://youtube.com/watch?v=... ou link direto MP4"
                          value={editVideoUrl}
                          onChange={e => setEditVideoUrl(e.target.value)}
                          className="w-full text-xs border border-slate-800 rounded-md p-1.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:border-indigo-500"
                        />
                      )}

                      {editVideoUrl && (
                        <div className="relative rounded-lg overflow-hidden border border-indigo-900/60 bg-slate-950 p-2 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-indigo-300 font-mono truncate flex items-center gap-1">
                            <Play className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            Vídeo carregado ({editVideoUrl.startsWith('data:') ? 'Arquivo Local' : editVideoUrl})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800 font-semibold text-xs">
                <button
                  type="button"
                  onClick={() => setEditingAnimal(null)}
                  className="px-4 py-2 border border-slate-700 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition shadow-sm font-medium"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Criar Nova Característica para Coleta de Dados */}
      {isTraitModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-indigo-800/80 rounded-2xl max-w-md w-full p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800/80">
                  <PlusCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Criar Nova Característica</h3>
                  <p className="text-[11px] text-slate-400">Cadastre uma nova variável zootécnica para coleta de campo</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsTraitModalOpen(false);
                  setTraitModalError(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition text-lg"
              >
                ✕
              </button>
            </div>

            {traitModalError && (
              <div className="bg-rose-950/80 border border-rose-800 p-2.5 rounded-lg text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{traitModalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateTrait} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nome da Característica <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ex: Altura de Garupa, Escore de Casco, Volume de Leite..."
                  value={newTraitName}
                  onChange={e => setNewTraitName(e.target.value)}
                  className="w-full text-xs border border-slate-700 rounded-lg p-2.5 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
                  autoFocus
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Unidade de Medida <span className="text-slate-500 font-normal">(Opcional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Ex: cm, mm, kg, escore (1-5), L/dia, %"
                  value={newTraitUnit}
                  onChange={e => setNewTraitUnit(e.target.value)}
                  className="w-full text-xs border border-slate-700 rounded-lg p-2 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Descrição / Critério de Manejo <span className="text-slate-500 font-normal">(Opcional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Aferido com trena no curral aos 18 meses de idade..."
                  value={newTraitDesc}
                  onChange={e => setNewTraitDesc(e.target.value)}
                  className="w-full text-xs border border-slate-700 rounded-lg p-2 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              {/* Preview Box */}
              {newTraitName.trim() && (
                <div className="bg-indigo-950/40 border border-indigo-800/60 rounded-lg p-2.5">
                  <span className="text-[10px] text-indigo-300 uppercase font-bold block mb-1">Pré-visualização do Campo:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-indigo-200">
                      {newTraitName.trim()} {newTraitUnit.trim() ? `(${newTraitUnit.trim()})` : ''}
                    </span>
                    <span className="text-[10px] bg-indigo-900/80 text-indigo-300 border border-indigo-700 px-1.5 py-0.5 rounded font-mono">
                      Numérico (Campo)
                    </span>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsTraitModalOpen(false);
                    setTraitModalError(null);
                  }}
                  className="px-3.5 py-2 border border-slate-700 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 text-xs font-medium transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Salvar Característica
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Visualizador de Mídia (Fotos e Vídeos do Animal) */}
      {selectedMediaAnimal && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-slate-900 border border-indigo-700/80 rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-2xl relative space-y-4 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-950 text-indigo-400 border border-indigo-800/80">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white font-mono">{selectedMediaAnimal.id}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-indigo-950/90 text-indigo-300 border border-indigo-800">
                      {selectedMediaAnimal.sex === 'M' ? 'Macho' : 'Fêmea'}
                    </span>
                    {selectedMediaAnimal.name && (
                      <span className="text-xs text-slate-300 font-medium font-sans">
                        • {selectedMediaAnimal.name}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {selectedMediaAnimal.rebanho || 'Rebanho Principal'} • {Object.entries(selectedMediaAnimal.breedComp || {}).map(([b, p]) => `${(Number(p)*100).toFixed(0)}% ${b}`).join(' + ')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const a = selectedMediaAnimal;
                    setSelectedMediaAnimal(null);
                    startEditing(a);
                  }}
                  className="px-3 py-1.5 bg-indigo-950 hover:bg-indigo-900 text-indigo-300 border border-indigo-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                  title="Editar dados e mídias"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar Mídia
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMediaAnimal(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                  title="Fechar"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Media Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Photo Display */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 flex flex-col items-center justify-center min-h-[260px] space-y-2">
                <div className="w-full flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-indigo-400" />
                    Fotografia do Animal
                  </span>
                  {selectedMediaAnimal.imageUrl && (
                    <a
                      href={selectedMediaAnimal.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      download={`foto_${selectedMediaAnimal.id}.jpg`}
                      className="text-[10px] text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      Abrir em Alta Definição
                    </a>
                  )}
                </div>

                {selectedMediaAnimal.imageUrl ? (
                  <div className="w-full h-64 sm:h-72 rounded-lg overflow-hidden flex items-center justify-center bg-slate-950 border border-slate-800">
                    <img
                      src={selectedMediaAnimal.imageUrl}
                      alt={`Foto do Animal ${selectedMediaAnimal.id}`}
                      className="w-full h-full object-contain hover:scale-105 transition duration-300"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : (
                  <div className="text-center py-10 px-4 space-y-2">
                    <Camera className="w-10 h-10 text-slate-700 mx-auto stroke-1" />
                    <p className="text-xs text-slate-400 font-medium">Nenhuma foto anexada a este animal.</p>
                    <p className="text-[10px] text-slate-500">Clique em "Editar Mídia" para anexar do disco ou celular.</p>
                  </div>
                )}
              </div>

              {/* Video Display */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 flex flex-col items-center justify-center min-h-[260px] space-y-2">
                <div className="w-full flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-indigo-400" />
                    Vídeo de Campo / Avaliação
                  </span>
                  {selectedMediaAnimal.videoUrl && (
                    <span className="text-[10px] text-purple-300 font-mono">
                      Vídeo Ativo
                    </span>
                  )}
                </div>

                {selectedMediaAnimal.videoUrl ? (
                  <div className="w-full h-64 sm:h-72 rounded-lg overflow-hidden flex items-center justify-center bg-black border border-slate-800">
                    {selectedMediaAnimal.videoUrl.includes('youtube.com') || selectedMediaAnimal.videoUrl.includes('youtu.be') ? (
                      <iframe
                        src={
                          selectedMediaAnimal.videoUrl.includes('watch?v=')
                            ? selectedMediaAnimal.videoUrl.replace('watch?v=', 'embed/')
                            : selectedMediaAnimal.videoUrl.replace('youtu.be/', 'youtube.com/embed/')
                        }
                        title={`Vídeo ${selectedMediaAnimal.id}`}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        controls
                        playsInline
                        src={selectedMediaAnimal.videoUrl}
                        className="w-full h-full object-contain"
                      >
                        Seu navegador não suporta a reprodução deste vídeo.
                      </video>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-10 px-4 space-y-2">
                    <Film className="w-10 h-10 text-slate-700 mx-auto stroke-1" />
                    <p className="text-xs text-slate-400 font-medium">Nenhum vídeo registrado para este animal.</p>
                    <p className="text-[10px] text-slate-500">Vídeos auxiliam na avaliação de aprumos, docilidade e conformação.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom summary and close */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
              <div className="flex items-center gap-3 text-slate-400 text-[11px]">
                {selectedMediaAnimal.phenotypes.pesoNascimento && (
                  <span>PN: <strong>{selectedMediaAnimal.phenotypes.pesoNascimento}kg</strong></span>
                )}
                {selectedMediaAnimal.phenotypes.pesoDesmame && (
                  <span>PD: <strong>{selectedMediaAnimal.phenotypes.pesoDesmame}kg</strong></span>
                )}
                {selectedMediaAnimal.phenotypes.pesoSobreano && (
                  <span>PS: <strong>{selectedMediaAnimal.phenotypes.pesoSobreano}kg</strong></span>
                )}
                {selectedMediaAnimal.phenotypes.gmd && (
                  <span>GMD: <strong>{selectedMediaAnimal.phenotypes.gmd}g/d</strong></span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedMediaAnimal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                Fechar Visualizador
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
