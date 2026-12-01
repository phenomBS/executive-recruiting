import React, { useState, useMemo } from 'react';
import { CompanyProfile, Project } from '../types';
import { 
  ArrowLeft, 
  Briefcase, 
  Map, 
  Users, 
  Network, 
  Mail, 
  Sparkles, 
  Building2, 
  UserCircle, 
  Target, 
  Edit3, 
  DollarSign, 
  Scale, 
  MapPin, 
  Clock, 
  Sliders,
  SlidersHorizontal,
  ArrowRight,
  Check
} from 'lucide-react';
import { cn } from '../lib/utils';
import { ProjectCandidatesTab, ProjectPipelineCandidate, initialProjectPipeline } from './tabs/ProjectCandidatesTab';
import { PickedCandidate } from './tabs/AddTargetCompanyModal';
import { mockCandidates } from '../data/mockData';
import { SearchBookDownloadModal } from './SearchBookDownloadModal';
import { useRestricted } from '../context/RestrictedContext';
import { ProjectTargetCompaniesTab } from './tabs/ProjectTargetCompaniesTab';
import { getProjectTargetCompanies } from '../data/projectTargetCompanies';
import { ProjectRelationshipsTab } from './tabs/ProjectRelationshipsTab';
import { ProjectMarketMapTab } from './tabs/ProjectMarketMapTab';
import { ProjectParametersModal } from './ProjectParametersModal';
import { calibrationRequirements, resolveProjectIntelligence } from '../lib/calibrationBaseline';
import { INDUSTRY_SCOPE_OPTIONS, TITLE_SCOPE_OPTIONS } from '../lib/hireDifficulty';
import { useRouter } from '../context/RouterContext';
import { RoleMarketCalibrationTab } from './roles/RoleMarketCalibrationTab';
import {
  getProjectLifecycle,
  isProjectOpen,
  PROJECT_STATUS_CLOSED,
  PROJECT_STATUS_IN_PROGRESS,
  PROJECT_STATUS_OPEN,
  ProjectLifecycle,
} from '../lib/projectStatus';

interface ExecutiveSearchProjectDetailProps {
  project: Project;
  onBack: () => void;
  onUpdateProject?: (project: Project) => void;
}

type TabType = 'overview' | 'target-companies' | 'candidates' | 'market-map' | 'market-calibration' | 'relationships' | 'nurture';

function pickToPipeline(pick: PickedCandidate): ProjectPipelineCandidate {
  const known = mockCandidates.find(c => c.id === pick.id);
  if (known) return { ...known, projectStatus: 'Identified', dateAdded: '2026-11-17' };
  const base = mockCandidates[0];
  return {
    ...base,
    id: pick.id,
    firstName: pick.firstName,
    lastName: pick.lastName,
    role: pick.role,
    company: pick.company,
    location: pick.location,
    projectStatus: 'Identified',
    dateAdded: '2026-11-17',
  };
}

export function ExecutiveSearchProjectDetail({ project, onBack, onUpdateProject }: ExecutiveSearchProjectDetailProps) {
  const router = useRouter();
  const validTabs: TabType[] = ['overview', 'target-companies', 'candidates', 'market-map', 'market-calibration', 'relationships', 'nurture'];
  const activeTab: TabType = (router.activeTab && validTabs.includes(router.activeTab as TabType))
    ? (router.activeTab as TabType)
    : 'overview';
  const setActiveTab = (tab: TabType) => {
    router.setTab(tab === 'overview' ? null : tab);
  };
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSearchBookModal, setShowSearchBookModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pipeline, setPipeline] = useState<ProjectPipelineCandidate[]>(() => project.seedPipeline ?? initialProjectPipeline);
  const { restrictedCompanies } = useRestricted();

  // Restricted (off-limits) candidates never appear in a project's search book
  const searchBookCandidates = useMemo(
    () =>
      pipeline.filter(
        c =>
          !restrictedCompanies.some(rc => rc.name.trim().toLowerCase() === c.company?.trim().toLowerCase()) &&
          !(c as any).isRestricted &&
          !(c as any).restricted
      ),
    [pipeline, restrictedCompanies]
  );

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 5000);
  };

  const [targetCompanyCount, setTargetCompanyCount] = useState<number>(
    () =>
      getProjectTargetCompanies(project).filter(
        c => !restrictedCompanies.some(r => r.name.trim().toLowerCase() === c.name.trim().toLowerCase())
      ).length
  );

  const tabs: { id: TabType; label: string; icon: any; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Briefcase },
    { id: 'target-companies', label: 'Companies', icon: Building2, count: targetCompanyCount },
    { id: 'candidates', label: 'Candidates', icon: Users },
    { id: 'market-map', label: 'Market Map', icon: Map },
    { id: 'market-calibration', label: 'Market Calibration', icon: SlidersHorizontal },
    { id: 'relationships', label: 'Relationships', icon: Network },
    { id: 'nurture', label: 'Nurture', icon: Mail },
  ];

  const params = project.parameters;
  const calibrationIntel = useMemo(() => resolveProjectIntelligence(project), [project]);
  const calibrationReqs = calibrationRequirements(params, calibrationIntel);
  const calibrationFilters = calibrationIntel.talentPool.interactiveFilters.filter(f => calibrationReqs.requirementIds.includes(f.id));

  // Market Calibration is an intake-prep aid: the Overview card shows only while the project is Open,
  // but the Market Calibration tab is always available.
  const lifecycle = getProjectLifecycle(project.status);
  const showCalibrationCard = isProjectOpen(project.status);

  const handleStatusChange = (next: ProjectLifecycle) => {
    const status =
      next === 'open' ? PROJECT_STATUS_OPEN : next === 'in-progress' ? PROJECT_STATUS_IN_PROGRESS : PROJECT_STATUS_CLOSED;
    onUpdateProject?.({ ...project, status });
  };

  return (
    <div className="flex flex-col h-full bg-(--bg-default) overflow-y-auto w-full">
      <ProjectParametersModal
        isOpen={showSettingsModal}
        onOpenChange={setShowSettingsModal}
        project={project}
        onSave={(updated) => {
          if (onUpdateProject) onUpdateProject(updated);
        }}
      />

      <SearchBookDownloadModal
        isOpen={showSearchBookModal}
        onOpenChange={setShowSearchBookModal}
        project={project}
        pipeline={searchBookCandidates}
        onDownloaded={showToast}
      />

      {toastMessage && (
        <div role="status" className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 border border-slate-700 animate-slideUp">
          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-white">
            <Check className="w-4 h-4 stroke-[3]" />
          </div>
          <span className="text-sm font-semibold">{toastMessage}</span>
        </div>
      )}

      <div className="bg-(--bg-default) border-b border-(--border-light) shrink-0 sticky top-0 z-20">
        <div className="max-w-[1400px] mx-auto w-full">
          <div className="px-8 py-4">
            <button type="button" onClick={onBack} className="phx-crumb mb-4">
              <ArrowLeft aria-hidden="true" /> Back to Projects
            </button>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 bg-(--bg-neutral-soft) rounded-2xl border border-(--border-light) flex items-center justify-center shrink-0">
                  <Target className="w-10 h-10 text-(--color-secondary-200)" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="phx-tag">{project.type || 'Executive Search'}</span>
                    <select
                      aria-label="Project status"
                      value={lifecycle}
                      onChange={e => handleStatusChange(e.target.value as ProjectLifecycle)}
                      style={{
                        width: 'auto',
                        height: 24,
                        minHeight: 0,
                        padding: '0 8px',
                        borderRadius: 6,
                        fontSize: 'var(--font-size-sm)',
                        fontWeight: 600,
                        background:
                          lifecycle === 'open'
                            ? 'var(--feedback-success-bg-light)'
                            : lifecycle === 'in-progress'
                              ? 'var(--feedback-info-bg-light)'
                              : 'var(--bg-neutral-soft)',
                        color:
                          lifecycle === 'open'
                            ? 'var(--feedback-success-text-strong)'
                            : lifecycle === 'in-progress'
                              ? 'var(--feedback-info-text-strong)'
                              : 'var(--text-default)',
                      }}
                      className="shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      <option value="open">Open</option>
                      <option value="in-progress">In Progress</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                  <h1 className="text-3xl font-bold text-(--text-strong) mb-2">{project.title}</h1>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-(--text-default)">
                    <span className="flex items-center gap-1.5"><UserCircle className="w-4 h-4 text-(--text-subtle)" aria-hidden="true" /> Lead: {project.leadRecruiter}</span>
                    {params?.workModel && (
                      <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-(--text-subtle)" aria-hidden="true" /> {params.workModel} {params.hybridDaysPerWeek ? `(${params.hybridDaysPerWeek}d/wk)` : ''}</span>
                    )}
                    {params?.targetBaseSalary && (
                      <span className="flex items-center gap-1.5"><DollarSign className="w-4 h-4 text-(--text-subtle)" aria-hidden="true" /> Target Base: ${(params.targetBaseSalary / 1000).toFixed(0)}K</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto">
                <button type="button" className="phx-btn" data-variant="primary" onClick={() => setShowSearchBookModal(true)}>
                  Generate candidate slate
                </button>
              </div>
            </div>
          </div>

          <div role="tablist" aria-label="Project sections" className="px-8 gap-8 border-t border-(--border-faint)">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-(--bg-neutral-soft) text-(--text-default) border border-(--border-light)">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-1 p-8">
        <div className="max-w-[1400px] mx-auto h-full">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
               <div className="lg:col-span-2 space-y-6">
                  {/* Search Strategy & Overview */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-purple-600" />
                        <h3 className="text-base font-bold text-slate-900">Search Strategy & Retained Mandate</h3>
                      </div>
                      <button
                        onClick={() => setShowSettingsModal(true)}
                        className="text-xs font-semibold text-purple-600 hover:text-purple-800 flex items-center gap-1 cursor-pointer bg-purple-50 px-2.5 py-1 rounded-md border border-purple-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Parameters
                      </button>
                    </div>
                    <p className="text-slate-600 leading-relaxed text-xs sm:text-sm">
                      {project.description || 'Targeting exceptional executive leadership to drive organizational transformation and scaling.'}
                    </p>
                  </div>

                  <TargetCompanyProfileCard
                    profile={params?.companyProfile}
                    onEdit={() => setShowSettingsModal(true)}
                  />

                  {/* The Six Core Parameter Blocks Overview */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Configured Search Parameter Blocks</h3>
                        <p className="text-xs text-slate-500">Autonomous agent scoring rules & calibration baselines.</p>
                      </div>
                      <button
                        onClick={() => setShowSettingsModal(true)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sliders className="w-3.5 h-3.5" /> Configure All Blocks
                      </button>
                    </div>

                    <div className="p-6 space-y-6 divide-y divide-slate-100">
                      
                      {/* Block 1: Role & Leveling Baseline */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center">1</span>
                            <h4 className="m-0! text-xs! leading-6! font-bold text-slate-900 uppercase tracking-wider">Role & Leveling Baseline</h4>
                          </div>
                          <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            Feeds CMA Step-Up Delta & Master Graph
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Primary Title</span>
                            <span className="font-bold text-slate-800">{params?.primaryTitle || project.title}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Role Level</span>
                            <span className="font-bold text-blue-700">{params?.roleLevel || 'Vice President'}</span>
                          </div>
                          <div className="col-span-2">
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Functional Domain</span>
                            <span className="font-medium text-slate-700">{params?.functionalDomain || 'Enterprise SaaS'}</span>
                          </div>
                        </div>

                        {params?.equivalentTitles && params.equivalentTitles.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap text-xs">
                            <span className="text-[11px] text-slate-400 font-semibold">Equivalent Titles:</span>
                            {params.equivalentTitles.map(eq => (
                              <span key={eq} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[11px]">
                                {eq}
                              </span>
                            ))}
                          </div>
                        )}

                        {params?.domainKeywords && params.domainKeywords.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap text-xs">
                            <span className="text-[11px] text-slate-400 font-semibold">Tech & Domain Tags:</span>
                            {params.domainKeywords.map(kw => (
                              <span key={kw} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-medium">
                                {kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Block 2: Compensation & Financial Framework */}
                      <div className="pt-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center">2</span>
                            <h4 className="m-0! text-xs! leading-6! font-bold text-slate-900 uppercase tracking-wider">Compensation & Financial Framework</h4>
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            Feeds SFA Compensation Parity
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Target Base (Midpoint)</span>
                            <span className="font-bold text-slate-900">${((params?.targetBaseSalary || 380000) / 1000).toFixed(0)}K Base</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Max Base Budget</span>
                            <span className="font-bold text-slate-900">${((params?.maxBaseBudget || 450000) / 1000).toFixed(0)}K Ceiling</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Variable / OTE</span>
                            <span className="font-medium text-slate-700">{params?.variableOTE || 'N/A'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Max Total Package</span>
                            <span className="font-bold text-rose-700">${((params?.maxTotalCompensationCeiling || 680000) / 1000).toFixed(0)}K Max</span>
                          </div>
                        </div>
                        {params?.equityGrantValue && (
                          <div className="text-xs text-slate-600 flex items-center gap-2">
                            <span className="text-slate-400 font-medium">Equity / LTI Grant:</span>
                            <span className="font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200 text-[11px]">
                              {params.equityGrantValue}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Block 3: Scope & Scale Requirements */}
                      <div className="pt-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-purple-100 text-purple-700 font-bold text-xs flex items-center justify-center">3</span>
                            <h4 className="m-0! text-xs! leading-6! font-bold text-slate-900 uppercase tracking-wider">Scope & Scale Requirements</h4>
                          </div>
                          <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                            Feeds CMA Scale Expansion
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Target Stage / Valuation</span>
                            <span className="font-bold text-slate-800">{params?.targetCompanyStage || 'Scaleup'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Required P&L Scope</span>
                            <span className="font-bold text-slate-800">{params?.requiredPandLScope || '$20M+ P&L'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Team / Headcount Scale</span>
                            <span className="font-bold text-slate-800">{params?.teamHeadcountScale || '50+ headcount'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Block 4: Location & Work Model */}
                      <div className="pt-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-amber-100 text-amber-700 font-bold text-xs flex items-center justify-center">4</span>
                            <h4 className="m-0! text-xs! leading-6! font-bold text-slate-900 uppercase tracking-wider">Location & Work Model</h4>
                          </div>
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            Feeds CMA Geo/Lifestyle Match
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Work Model Policy</span>
                            <span className="font-bold text-slate-900">
                              {params?.workModel || 'Hybrid'} {params?.hybridDaysPerWeek ? `(${params.hybridDaysPerWeek} Days/Wk)` : ''}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Relocation Policy</span>
                            <span className="font-semibold text-emerald-700">
                              {params?.relocationWillingness ? 'Open to Relocation Packages' : 'Strictly Local Candidates'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Target Metro Markets</span>
                            <span className="font-medium text-slate-700 truncate block">
                              {params?.targetMetropolitanMarkets?.join(', ') || 'All Major Tech Hubs'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Block 5: Timeline & Operational Constraints */}
                      <div className="pt-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center">5</span>
                            <h4 className="m-0! text-xs! leading-6! font-bold text-slate-900 uppercase tracking-wider">Timeline & Operational Constraints</h4>
                          </div>
                          <span className="text-[10px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                            Feeds SFA Notice Period & Availability
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Target Start Date</span>
                            <span className="font-bold text-slate-800">{params?.targetStartDate || 'Q4 2026'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Max Notice / Garden Leave</span>
                            <span className="font-bold text-slate-800">{params?.maxNoticePeriodTolerance || '60 days'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Confidentiality Protocol</span>
                            <span className="font-medium text-purple-700">{params?.confidentialityProtocol || 'Named Search'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Block 6: Market Calibration requirements */}
                      <div className="pt-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-(--bg-brand-secondary-subtle) text-(--text-brand-secondary-default) font-semibold text-sm flex items-center justify-center">6</span>
                            <h4 className="m-0! text-sm! leading-6! font-semibold text-(--text-strong)">Market Calibration Requirements</h4>
                          </div>
                          <span className="phx-tag">Baseline for Market Calibration</span>
                        </div>
                        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-(--bg-neutral-soft) p-3.5 rounded-lg border border-(--border-light) text-sm m-0">
                          {[
                            ['Target base budget', `${((params?.targetBaseSalary || 380000) / 1000).toFixed(0)}K`],
                            ['Work model', params?.workModel === 'Remote' ? 'Remote' : params?.workModel === 'On-Site' ? '5 days on-site' : `Hybrid, ${params?.hybridDaysPerWeek ?? 3} days on-site`],
                            ['Relocation', params?.relocationWillingness ? 'Open to relocation' : 'Local candidates only'],
                            ['Primary metro', params?.targetMetropolitanMarkets?.[0] || 'Any major hub'],
                            ['Title match', TITLE_SCOPE_OPTIONS.find(o => o.id === calibrationReqs.titleScope)?.label ?? ''],
                            ['Industry background', INDUSTRY_SCOPE_OPTIONS.find(o => o.id === calibrationReqs.industryScope)?.label ?? ''],
                            ['Minimum years in seat', `${calibrationReqs.minYearsInSeat} years`],
                          ].map(([label, value]) => (
                            <div key={label}>
                              <dt className="text-sm text-(--text-default)">{label}</dt>
                              <dd className="m-0 font-semibold text-(--text-strong)">{value}</dd>
                            </div>
                          ))}
                        </dl>
                        <div className="text-sm">
                          <div className="text-(--text-default) mb-1">Hiring manager must-haves</div>
                          {calibrationFilters.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {calibrationFilters.map(f => (
                                <span key={f.id} className="phx-tag" title={f.description}>{f.label}</span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-(--text-default)">No must-have requirements. The search is open to every qualified executive.</span>
                          )}
                        </div>
                      </div>

                    </div>
                  </div>
               </div>

               <div className="space-y-6">
                  {showCalibrationCard && (
                    <div
                      className="rounded-xl p-6 text-white shadow-sm border border-(--color-secondary-300)"
                      style={{ background: 'linear-gradient(135deg, var(--color-secondary-400), var(--color-secondary-200))' }}
                    >
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-white/80 mb-3">
                        <Sparkles className="w-3.5 h-3.5" />
                        Intake calibration ready
                      </div>
                      <h3 className="text-lg font-bold mb-2 text-white">Pre-Intake Market Calibration</h3>
                      <p className="text-xs leading-relaxed text-white/85 mb-5">
                        Market compensation percentiles, talent pool scarcity TAM, and source company concentrations calibrated for this search.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('market-calibration')}
                        className="w-full px-4 py-2.5 bg-white hover:bg-(--bg-brand-secondary-subtle) text-(--color-secondary-300) rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        View Market Calibration Tab <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Funnel Metrics</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Target Companies</span>
                        <span className="font-bold text-slate-900">42</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Identified Candidates</span>
                        <span className="font-bold text-slate-900">128</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">In Outreach</span>
                        <span className="font-bold text-slate-900">45</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Active Dialogues</span>
                        <span className="font-bold text-slate-900">12</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Presented</span>
                        <span className="font-bold text-slate-900">3</span>
                      </div>
                    </div>
                  </div>
               </div>
            </div>
          )}
          
          {activeTab === 'market-map' && (
            <ProjectMarketMapTab project={project} />
          )}

          {activeTab === 'market-calibration' && (
            <RoleMarketCalibrationTab key={project.id} project={project} onUpdateProject={onUpdateProject} />
          )}

          {activeTab === 'target-companies' && (
            <ProjectTargetCompaniesTab
              key={project.id}
              project={project}
              onCountChange={setTargetCompanyCount}
              onAddCandidates={picks => {
                setPipeline(prev => {
                  const have = new Set(prev.map(c => `${c.firstName} ${c.lastName}`.toLowerCase()));
                  const fresh = picks.filter(pick => !have.has(`${pick.firstName} ${pick.lastName}`.toLowerCase()));
                  return [...fresh.map(pickToPipeline), ...prev];
                });
              }}
            />
          )}

          {activeTab === 'candidates' && (
            <ProjectCandidatesTab project={project} pipeline={pipeline} onPipelineChange={setPipeline} />
          )}

          {activeTab === 'relationships' && (
            <ProjectRelationshipsTab projectTitle={project.title} />
          )}

          {activeTab === 'nurture' && (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-4 py-20 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center">
                <Target className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-700 capitalize">Executive Nurture Workspace</h3>
              <p className="max-w-md text-center text-sm">Automated and high-touch executive nurture sequences for this mandate.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TargetCompanyProfileCard({ profile, onEdit }: { profile?: CompanyProfile; onEdit: () => void }) {
  const rows: { label: string; value: string }[] = [
    { label: 'Industries', value: profile?.industries.join(', ') || '' },
    { label: 'Ownership', value: profile?.ownership.join(', ') || '' },
    { label: 'Revenue', value: profile?.revenueBand || '' },
    { label: 'Headcount', value: profile?.headcountBand || '' },
    { label: 'Headquarters', value: profile?.headquarters.join(', ') || '' },
    { label: 'Business model', value: profile?.businessModel || '' },
    { label: 'Growth', value: profile?.growthPosture || '' },
    { label: 'What must be true', value: profile?.characteristics || '' },
    { label: 'Leave out', value: profile?.exclusions || '' },
  ];
  return (
    <div className="bg-(--bg-default) rounded-2xl border border-(--border-light) p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="m-0! text-base! leading-6! font-bold text-(--text-strong)">Target company profile</h3>
          <p className="m-0! mt-1! text-sm text-(--text-default)">
            The kind of company this search should source from. Named companies are on the Companies tab.
          </p>
        </div>
        <button type="button" className="phx-btn shrink-0" data-variant="secondary" data-size="sm" onClick={onEdit}>
          <Edit3 className="w-4 h-4" aria-hidden="true" /> Edit profile
        </button>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
        {rows.map(row => (
          <div key={row.label} className={row.label === 'What must be true' || row.label === 'Leave out' ? 'sm:col-span-2' : undefined}>
            <dt className="text-sm font-semibold text-(--text-subtle)">{row.label}</dt>
            <dd className="m-0 text-sm text-(--text-strong)">{row.value || 'Not specified'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
