import type { Project, ProjectParameters } from '../types';
import { initialRolesSuccessionData } from '../data/rolesSuccessionData';
import {
  getSearchIntelligenceForProject,
  getSearchIntelligenceForRole,
  type SearchIntelligenceData,
} from '../data/projectSearchIntelligenceData';
import {
  SECONDARY_MARKET,
  initialScenario,
  type CalibrationScenario,
  type IndustryScope,
  type TitleScope,
} from './hireDifficulty';

/**
 * The Project Overview parameters are the source of truth for the Market Calibration baseline.
 * Whatever the recruiter enters there becomes the "intake baseline" the calibration tab and the
 * downloadable brief start from; the calibration tab then lets them explore what-if changes.
 */

/** Intelligence (market benchmarks) for a project, reusing the source role's benchmarks when it has one. */
export function resolveProjectIntelligence(project: Pick<Project, 'id' | 'title' | 'company' | 'sourceRoleId'>): SearchIntelligenceData {
  const sourceRole = project.sourceRoleId
    ? initialRolesSuccessionData.find(r => r.id === project.sourceRoleId)
    : undefined;
  return sourceRole
    ? { ...getSearchIntelligenceForRole(sourceRole), projectId: project.id }
    : getSearchIntelligenceForProject(project.id, project.title, project.company);
}

export interface CalibrationRequirements {
  titleScope: TitleScope;
  industryScope: IndustryScope;
  /** Minimum years in a comparable seat */
  minYearsInSeat: number;
  /** Ids of the hiring manager's must-have requirements (see intelligence `talentPool.interactiveFilters`) */
  requirementIds: string[];
}

/** Requirements entered on the Overview, with the same defaults the calibration used before they existed. */
export function calibrationRequirements(
  params: Partial<ProjectParameters> | undefined,
  data: SearchIntelligenceData
): CalibrationRequirements {
  const available = new Set(data.talentPool.interactiveFilters.map(f => f.id));
  const stored = params?.mustHaveRequirementIds;
  return {
    titleScope: params?.titleScope ?? 'equivalents',
    industryScope: params?.industryScope ?? 'peer',
    minYearsInSeat: params?.minYearsInSeat ?? 5,
    requirementIds: stored
      ? stored.filter(id => available.has(id))
      : data.talentPool.interactiveFilters.slice(0, 2).map(f => f.id),
  };
}

const onsiteDaysFor = (params: ProjectParameters) =>
  params.workModel === 'Remote' ? 0 : params.workModel === 'On-Site' ? 5 : params.hybridDaysPerWeek ?? 3;

function describeWorkModel(params: ProjectParameters, metro: string) {
  if (params.workModel === 'Remote') return 'Fully remote';
  if (params.workModel === 'On-Site') return `5 Days/Week On-site (${metro})`;
  return `Hybrid ${params.hybridDaysPerWeek ?? 3} Days On-site (${metro})`;
}

/** The hub (from the benchmark data) that best matches the Overview's target metros. */
function matchHub(params: ProjectParameters, data: SearchIntelligenceData): string {
  const hubs = data.geography.topHubs.map(h => h.metro);
  const wanted = params.targetMetropolitanMarkets ?? [];
  for (const m of wanted) if (hubs.includes(m)) return m;
  for (const m of wanted) {
    const key = m.toLowerCase().split(/[\s-]/)[0];
    const found = hubs.find(h => h.toLowerCase().startsWith(key));
    if (found) return found;
  }
  return wanted.length > 0 ? SECONDARY_MARKET : (data.geography.topHubs.find(h => h.isClientHQ) ?? data.geography.topHubs[0])?.metro ?? SECONDARY_MARKET;
}

/** Benchmarks with the recruiter's budget and work model written in, so every figure and label agrees with the Overview. */
export function applyParameters(data: SearchIntelligenceData, params?: ProjectParameters): SearchIntelligenceData {
  if (!params) return data;
  const base = params.targetBaseSalary || data.compensation.clientBudgetBase;
  const ratio = base / data.compensation.clientBudgetBase;
  const metro = matchHub(params, data);
  return {
    ...data,
    compensation: {
      ...data.compensation,
      clientBudgetBase: base,
      clientBudgetOTE: Math.round(data.compensation.clientBudgetOTE * ratio),
    },
    geography: {
      ...data.geography,
      clientRequirement: describeWorkModel(params, metro === SECONDARY_MARKET ? params.targetMetropolitanMarkets[0] ?? metro : metro),
    },
  };
}

/** The intake baseline scenario implied by the Overview parameters. */
export function scenarioFromParameters(data: SearchIntelligenceData, params?: ProjectParameters): CalibrationScenario {
  const base = initialScenario(data);
  if (!params) return base;
  const req = calibrationRequirements(params, data);
  return {
    ...base,
    baseBudget: params.targetBaseSalary || base.baseBudget,
    onsiteDays: onsiteDaysFor(params),
    relocationOpen: params.relocationWillingness,
    locationMetro: matchHub(params, data),
    titleScope: req.titleScope,
    industryScope: req.industryScope,
    minYears: req.minYearsInSeat,
    filterIds: req.requirementIds,
  };
}
