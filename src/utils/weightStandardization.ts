/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Animal, WeightStandardizationSettings } from '../types';

export const DEFAULT_WEIGHT_STANDARDIZATION: WeightStandardizationSettings = {
  enabled: true,
  desmameAge: 205,
  sobreanoAge: 550,
  defaultPN: 32,
  usePN: true,
  useDefaultPN: true,
};

/**
 * Calculates the actual age in days between birth date and a weighing date.
 * If dates are missing, fallback estimates are provided.
 */
export function calculateAgeInDays(birthDateStr?: string, weighingDateStr?: string, fallbackDays: number = 205): number {
  if (!birthDateStr || !weighingDateStr) return fallbackDays;
  try {
    const bDate = new Date(birthDateStr);
    const wDate = new Date(weighingDateStr);
    const diffTime = Math.abs(wDate.getTime() - bDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : fallbackDays;
  } catch (err) {
    return fallbackDays;
  }
}

/**
 * Derives realistic real age in days for weaning if explicit age is absent
 */
export function getAnimalWeaningAge(animal: Animal): number {
  if (animal.phenotypes.idadeDesmameDias && animal.phenotypes.idadeDesmameDias > 0) {
    return animal.phenotypes.idadeDesmameDias;
  }
  if (animal.birthDate && animal.phenotypes.dataPesagemDesmame) {
    return calculateAgeInDays(animal.birthDate, animal.phenotypes.dataPesagemDesmame, 205);
  }
  // Deterministic realistic variance based on animal ID modulo for demonstration
  const numId = parseInt(animal.id.replace(/\D/g, '')) || 0;
  return 185 + (numId % 40); // e.g. 185..224 days
}

/**
 * Derives realistic real age in days for sobreano if explicit age is absent
 */
export function getAnimalSobreanoAge(animal: Animal): number {
  if (animal.phenotypes.idadeSobreanoDias && animal.phenotypes.idadeSobreanoDias > 0) {
    return animal.phenotypes.idadeSobreanoDias;
  }
  if (animal.birthDate && animal.phenotypes.dataPesagemSobreano) {
    return calculateAgeInDays(animal.birthDate, animal.phenotypes.dataPesagemSobreano, 550);
  }
  const numId = parseInt(animal.id.replace(/\D/g, '')) || 0;
  return 510 + (numId % 70); // e.g. 510..579 days
}

/**
 * Calculates standardized weaning weight (ex: P205, P120, P240)
 * Formula: ((P_Obs - PN) / Idade_Real) * Idade_Alvo + PN
 */
export function calculateStandardizedWeaningWeight(
  observedWeight: number,
  pnWeight: number | null | undefined,
  realAgeDays: number,
  targetAgeDays: number = 205,
  defaultPN: number = 32,
  usePN: boolean = true,
  useDefaultPN: boolean = true
): { standardized: number; gpd: number; realAge: number; formula: string } {
  let pn = 0;
  if (usePN) {
    if (pnWeight && pnWeight > 0) {
      pn = pnWeight;
    } else if (useDefaultPN) {
      pn = defaultPN;
    }
  }

  const age = realAgeDays > 0 ? realAgeDays : targetAgeDays;
  const gpd = (observedWeight - pn) / age; // Ganho de Peso Diário (kg/dia)
  const standardized = parseFloat((gpd * targetAgeDays + pn).toFixed(1));
  const formula = pn > 0
    ? `((${observedWeight} kg - ${pn} kg) / ${age}d) * ${targetAgeDays}d + ${pn} kg`
    : `(${observedWeight} kg / ${age}d) * ${targetAgeDays}d`;
  return { standardized, gpd, realAge: age, formula };
}

/**
 * Calculates standardized post-weaning / sobreano weight (ex: P550, P365, P450)
 */
export function calculateStandardizedSobreanoWeight(
  observedSobreanoWeight: number,
  observedWeaningWeight: number | null | undefined,
  pnWeight: number | null | undefined,
  realSobreanoAgeDays: number,
  realWeaningAgeDays: number,
  targetSobreanoAgeDays: number = 550,
  targetWeaningAgeDays: number = 205,
  defaultPN: number = 32,
  usePN: boolean = true,
  useDefaultPN: boolean = true
): { standardized: number; gpdPosDesmame: number; realAge: number; formula: string } {
  let pn = 0;
  if (usePN) {
    if (pnWeight && pnWeight > 0) {
      pn = pnWeight;
    } else if (useDefaultPN) {
      pn = defaultPN;
    }
  }
  const sobreanoAge = realSobreanoAgeDays > 0 ? realSobreanoAgeDays : targetSobreanoAgeDays;
  
  if (observedWeaningWeight && observedWeaningWeight > 0) {
    // Post-weaning gain method:
    const p205Std = calculateStandardizedWeaningWeight(
      observedWeaningWeight,
      pnWeight,
      realWeaningAgeDays,
      targetWeaningAgeDays,
      defaultPN,
      usePN,
      useDefaultPN
    ).standardized;

    const daysInPeriod = Math.max(30, sobreanoAge - realWeaningAgeDays);
    const gpdPosDesmame = (observedSobreanoWeight - observedWeaningWeight) / daysInPeriod;
    const daysFromWeaningToTarget = targetSobreanoAgeDays - targetWeaningAgeDays;
    const standardized = parseFloat((p205Std + gpdPosDesmame * daysFromWeaningToTarget).toFixed(1));
    const formula = `${p205Std} kg (P${targetWeaningAgeDays}) + (${gpdPosDesmame.toFixed(3)} kg/d * ${daysFromWeaningToTarget}d)`;
    return { standardized, gpdPosDesmame, realAge: sobreanoAge, formula };
  } else {
    // Direct birth-to-sobreano method:
    const gpd = (observedSobreanoWeight - pn) / sobreanoAge;
    const standardized = parseFloat((gpd * targetSobreanoAgeDays + pn).toFixed(1));
    const formula = pn > 0
      ? `((${observedSobreanoWeight} kg - ${pn} kg) / ${sobreanoAge}d) * ${targetSobreanoAgeDays}d + ${pn} kg`
      : `(${observedSobreanoWeight} kg / ${sobreanoAge}d) * ${targetSobreanoAgeDays}d`;
    return { standardized, gpdPosDesmame: gpd, realAge: sobreanoAge, formula };
  }
}

/**
 * Main helper to retrieve displayed weight for an animal based on settings
 */
export function getDisplayWeight(
  animal: Animal,
  trait: 'pesoDesmame' | 'pesoSobreano',
  config: WeightStandardizationSettings
): {
  rawValue: number | null;
  displayValue: number | null;
  label: string;
  isStandardized: boolean;
  realAge: number;
  actualAge: number;
  targetAge: number;
  rawWeight: number | null;
  pn: number;
  formula: string;
} {
  const rawValue = animal.phenotypes[trait] ?? null;
  const usePN = config.usePN ?? true;
  const useDefaultPN = config.useDefaultPN ?? true;
  
  let pn = 0;
  if (usePN) {
    if (animal.phenotypes.pesoNascimento && animal.phenotypes.pesoNascimento > 0) {
      pn = animal.phenotypes.pesoNascimento;
    } else if (useDefaultPN) {
      pn = config.defaultPN;
    }
  }

  const targetAge = trait === 'pesoDesmame' ? config.desmameAge : config.sobreanoAge;

  if (rawValue === null || rawValue === undefined) {
    return {
      rawValue: null,
      displayValue: null,
      label: trait === 'pesoDesmame' ? 'PD' : 'PS',
      isStandardized: false,
      realAge: 0,
      actualAge: 0,
      targetAge,
      rawWeight: null,
      pn,
      formula: 'Sem dado'
    };
  }

  if (!config.enabled) {
    const realAge = trait === 'pesoDesmame' ? getAnimalWeaningAge(animal) : getAnimalSobreanoAge(animal);
    return {
      rawValue,
      displayValue: rawValue,
      label: trait === 'pesoDesmame' ? 'PD (Bruto)' : 'PS (Bruto)',
      isStandardized: false,
      realAge,
      actualAge: realAge,
      targetAge,
      rawWeight: rawValue,
      pn,
      formula: 'Peso bruto observado em campo'
    };
  }

  if (trait === 'pesoDesmame') {
    const realAge = getAnimalWeaningAge(animal);
    const res = calculateStandardizedWeaningWeight(
      rawValue,
      animal.phenotypes.pesoNascimento,
      realAge,
      config.desmameAge,
      config.defaultPN,
      usePN,
      useDefaultPN
    );
    return {
      rawValue,
      displayValue: res.standardized,
      label: `P${config.desmameAge}`,
      isStandardized: true,
      realAge,
      actualAge: realAge,
      targetAge: config.desmameAge,
      rawWeight: rawValue,
      pn,
      formula: res.formula
    };
  } else {
    const realSobreanoAge = getAnimalSobreanoAge(animal);
    const realWeaningAge = getAnimalWeaningAge(animal);
    const res = calculateStandardizedSobreanoWeight(
      rawValue,
      animal.phenotypes.pesoDesmame,
      animal.phenotypes.pesoNascimento,
      realSobreanoAge,
      realWeaningAge,
      config.sobreanoAge,
      config.desmameAge,
      config.defaultPN,
      usePN,
      useDefaultPN
    );
    return {
      rawValue,
      displayValue: res.standardized,
      label: `P${config.sobreanoAge}`,
      isStandardized: true,
      realAge: realSobreanoAge,
      actualAge: realSobreanoAge,
      targetAge: config.sobreanoAge,
      rawWeight: rawValue,
      pn,
      formula: res.formula
    };
  }
}
