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
        <div role="status" className="phx-feedback fixed bottom-6 right-6 z-50 flex items-center gap-3 shadow-lg" data-tone="success">
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>{toastMessage}</span>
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
                <button type="button" className="phx-btn" data-variant="secondary" onClick={() => setShowSettingsModal(true)}>
                  <Edit3 className="w-4 h-4" aria-hidden="true" /> Edit project
                </button>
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <OverviewCard title="Search strategy & retained mandate" icon={Briefcase}>
                  <p className="m-0 text-sm text-(--text-default) leading-relaxed">
                    {project.description || 'Targeting exceptional executive leadership to drive organizational transformation and scaling.'}
                  </p>
                </OverviewCard>

                <TargetCompanyProfileCard profile={params?.companyProfile} />

                <OverviewCard
                  title="Search parameters"
                  icon={Sliders}
                  description="The scoring rules and calibration baselines the search agent uses."
                >
                  <div className="divide-y divide-(--border-light)">
                    <ParamSection
                      title="Role & leveling"
                      note="Feeds the step-up delta and the master graph search."
                      fields={[
                        ['Primary title', params?.primaryTitle || project.title],
                        ['Role level', params?.roleLevel || 'Vice President'],
                        ['Functional domain', params?.functionalDomain || 'Enterprise SaaS'],
                      ]}
                    >
                      {params?.equivalentTitles && params.equivalentTitles.length > 0 && (
                        <TagRow label="Equivalent titles" items={params.equivalentTitles} />
                      )}
                      {params?.domainKeywords && params.domainKeywords.length > 0 && (
                        <TagRow label="Tech & domain tags" items={params.domainKeywords} />
                      )}
                    </ParamSection>

                    <ParamSection
                      title="Compensation & financial framework"
                      note="Feeds compensation parity and salary benchmarks."
                      fields={[
                        ['Target base (midpoint)', `$${((params?.targetBaseSalary || 380000) / 1000).toFixed(0)}K`],
                        ['Max base budget', `$${((params?.maxBaseBudget || 450000) / 1000).toFixed(0)}K`],
                        ['Variable / OTE', params?.variableOTE || 'Not specified'],
                        ['Max total package', `$${((params?.maxTotalCompensationCeiling || 680000) / 1000).toFixed(0)}K`],
                        ...(params?.equityGrantValue ? [['Equity / LTI grant', params.equityGrantValue] as [string, string]] : []),
                      ]}
                    />

                    <ParamSection
                      title="Scope & scale requirements"
                      note="Feeds the scale expansion calculation."
                      fields={[
                        ['Target stage / valuation', params?.targetCompanyStage || 'Scaleup'],
                        ['Required P&L scope', params?.requiredPandLScope || '$20M+ P&L'],
                        ['Team / headcount scale', params?.teamHeadcountScale || '50+ headcount'],
                      ]}
                    />

                    <ParamSection
                      title="Location & work model"
                      note="Feeds the geography and lifestyle match."
                      fields={[
                        ['Work model', `${params?.workModel || 'Hybrid'}${params?.hybridDaysPerWeek ? ` (${params.hybridDaysPerWeek} days/week)` : ''}`],
                        ['Relocation', params?.relocationWillingness ? 'Open to relocation packages' : 'Local candidates only'],
                        ['Target metro markets', params?.targetMetropolitanMarkets?.join(', ') || 'All major tech hubs'],
                      ]}
                    />

                    <ParamSection
                      title="Timeline & operational constraints"
                      note="Feeds notice period and availability."
                      fields={[
                        ['Target start date', params?.targetStartDate || 'Q4 2026'],
                        ['Max notice / garden leave', params?.maxNoticePeriodTolerance || '60 days'],
                        ['Confidentiality', params?.confidentialityProtocol || 'Named search'],
                      ]}
                    />

                    <ParamSection
                      title="Market calibration requirements"
                      note="The baseline for the Market Calibration tab and brief."
                      fields={[
                        ['Target base budget', `$${((params?.targetBaseSalary || 380000) / 1000).toFixed(0)}K`],
                        ['Work model', params?.workModel === 'Remote' ? 'Remote' : params?.workModel === 'On-Site' ? '5 days on-site' : `Hybrid, ${params?.hybridDaysPerWeek ?? 3} days on-site`],
                        ['Relocation', params?.relocationWillingness ? 'Open to relocation' : 'Local candidates only'],
                        ['Primary metro', params?.targetMetropolitanMarkets?.[0] || 'Any major hub'],
                        ['Title match', TITLE_SCOPE_OPTIONS.find(o => o.id === calibrationReqs.titleScope)?.label ?? ''],
                        ['Industry background', INDUSTRY_SCOPE_OPTIONS.find(o => o.id === calibrationReqs.industryScope)?.label ?? ''],
                        ['Minimum years in seat', `${calibrationReqs.minYearsInSeat} years`],
                      ]}
                    >
                      <div className="text-sm">
                        <div className="text-(--text-default) mb-1.5">Hiring manager must-haves</div>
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
                    </ParamSection>
                  </div>
                </OverviewCard>
              </div>

              <div className="space-y-6">
                {showCalibrationCard && (
                  <OverviewCard title="Pre-intake market calibration" icon={Sparkles}>
                    <p className="m-0 text-sm text-(--text-default) leading-relaxed mb-4">
                      Market compensation percentiles, talent pool scarcity, and source company concentrations calibrated for this search.
                    </p>
                    <button type="button" onClick={() => setActiveTab('market-calibration')} className="phx-btn w-full justify-center" data-variant="secondary">
                      View market calibration <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </OverviewCard>
                )}

                <OverviewCard title="Funnel metrics" icon={Users}>
                  <dl className="m-0 divide-y divide-(--border-light)">
                    {[
                      ['Target companies', '42'],
                      ['Identified candidates', '128'],
                      ['In outreach', '45'],
                      ['Active dialogues', '12'],
                      ['Presented', '3'],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm">
                        <dt className="text-(--text-default)">{label}</dt>
                        <dd className="m-0 font-semibold text-(--text-strong)">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </OverviewCard>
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
            <div className="flex flex-col items-center justify-center gap-3 py-20 rounded-2xl border border-(--border-light) bg-(--bg-default)">
              <Target className="w-8 h-8 text-(--text-subtle)" aria-hidden="true" />
              <h3 className="m-0! text-lg! font-semibold text-(--text-strong)">Executive nurture workspace</h3>
              <p className="m-0 max-w-md text-center text-sm text-(--text-default)">Automated and high-touch executive nurture sequences for this mandate.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TargetCompanyProfileCard({ profile }: { profile?: CompanyProfile }) {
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
      <div className="flex items-start gap-3 mb-4">
        <span className="flex items-center justify-center w-9 h-9 shrink-0 rounded-lg bg-(--bg-neutral-soft) border border-(--border-light)">
          <Building2 className="w-5 h-5 text-(--icon-default)" aria-hidden="true" />
        </span>
        <div>
          <h3 className="m-0! text-lg! leading-7! font-semibold text-(--text-strong)">Target company profile</h3>
          <p className="m-0 text-sm text-(--text-default)">
            The kind of company this search should source from. Named companies are on the Companies tab.
          </p>
        </div>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
        {rows.map(row => (
          <div key={row.label} className={row.label === 'What must be true' || row.label === 'Leave out' ? 'sm:col-span-2' : undefined}>
            <dt className="text-sm text-(--text-default)">{row.label}</dt>
            <dd className="m-0 text-sm font-semibold text-(--text-strong)">{row.value || 'Not specified'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview building blocks (Phenom design system)                      */
/* ------------------------------------------------------------------ */

function OverviewCard({
  title,
  icon: Icon,
  description,
  children,
}: {
  title: string;
  icon: React.ElementType;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-(--bg-default) rounded-2xl border border-(--border-light) p-6">
      <div className="flex items-start gap-3 mb-4">
        <span className="flex items-center justify-center w-9 h-9 shrink-0 rounded-lg bg-(--bg-neutral-soft) border border-(--border-light)">
          <Icon className="w-5 h-5 text-(--icon-default)" aria-hidden="true" />
        </span>
        <div>
          <h3 className="m-0! text-lg! leading-7! font-semibold text-(--text-strong)">{title}</h3>
          {description && <p className="m-0 text-sm text-(--text-default)">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function ParamSection({
  title,
  note,
  fields,
  children,
}: {
  title: string;
  note: string;
  fields: [string, string][];
  children?: React.ReactNode;
}) {
  return (
    <div className="py-5 first:pt-0 last:pb-0 space-y-3">
      <div>
        <h4 className="m-0! text-base! leading-6! font-semibold text-(--text-strong)">{title}</h4>
        <p className="m-0 text-sm text-(--text-default)">{note}</p>
      </div>
      <dl className="m-0 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm text-(--text-default)">{label}</dt>
            <dd className="m-0 text-sm font-semibold text-(--text-strong) break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {children}
    </div>
  );
}

function TagRow({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap text-sm">
      <span className="text-(--text-default) mr-1">{label}</span>
      {items.map(item => (
        <span key={item} className="phx-tag">{item}</span>
      ))}
    </div>
  );
}
