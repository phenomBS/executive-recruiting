import React, { useEffect, useMemo, useState } from 'react';
import { RoleSuccessionItem } from '../../data/rolesSuccessionData';
import { getSearchIntelligenceForRole, SearchIntelligenceData } from '../../data/projectSearchIntelligenceData';
import { applyParameters, resolveProjectIntelligence, scenarioFromParameters } from '../../lib/calibrationBaseline';
import { ProjectParametersModal } from '../ProjectParametersModal';
import type { Project } from '../../types';
import { downloadBlob } from '../../lib/simplePdf';
import { buildCalibrationBriefPdf } from '../../lib/calibrationBriefPdf';
import { DownloadBriefModal, type BriefExportChoices } from './DownloadBriefModal';
import { buildBriefModel } from '../../lib/calibrationBrief';
import {
  Clock,
  Sparkles,
  TrendingUp,
  CalendarPlus,
  Info,
  Download,
  Check,
  Edit3,
} from 'lucide-react';
import { IntakeMeetingModal } from '../IntakeMeetingModal';
import { CalibrationScenario, computeDifficulty, getCompetitionSnapshot, initialScenario } from '../../lib/hireDifficulty';
import { ExecutiveScorecard, ScarcityCalculator, CompensationEquity, HuntingGrounds } from './CalibrationSections';

/** Provide either a role (Roles tab) or a project (Projects tab); both render the same calibration screen. */
interface RoleMarketCalibrationTabProps {
  role?: RoleSuccessionItem;
  project?: Project;
  /** Projects tab: saves edits made to the requirements (same editor as the Overview tab) */
  onUpdateProject?: (project: Project) => void;
}

export function RoleMarketCalibrationTab({ role, project, onUpdateProject }: RoleMarketCalibrationTabProps) {
  // The Project Overview is the source of truth: its budget, work model and requirements are the intake baseline.
  // Projects created from a tracked role reuse that role's market benchmarks.
  const data: SearchIntelligenceData = useMemo(
    () =>
      project
        ? applyParameters(resolveProjectIntelligence(project), project.parameters)
        : getSearchIntelligenceForRole(role as RoleSuccessionItem),
    [project, role]
  );

  // One scenario drives the scorecard, scarcity calculator, compensation check and the PDF brief.
  const baseline = useMemo(
    () => (project ? scenarioFromParameters(data, project.parameters) : initialScenario(data)),
    [data, project]
  );
  const competition = useMemo(() => getCompetitionSnapshot(data), [data.projectId, data.roleTitle]);
  const [scenario, setScenario] = useState<CalibrationScenario>(baseline);
  // When the Overview requirements change, the new baseline replaces any what-if exploration.
  useEffect(() => setScenario(baseline), [baseline]);
  const [showRequirementsModal, setShowRequirementsModal] = useState(false);
  const [equityMultiple, setEquityMultiple] = useState<number>(3);
  const result = useMemo(() => computeDifficulty(data, scenario, competition), [data, scenario, competition]);
  const baselineResult = useMemo(() => computeDifficulty(data, baseline, competition), [data, baseline, competition]);
  const model = useMemo(
    () => buildBriefModel(data, scenario, competition, result, equityMultiple, s => computeDifficulty(data, s, competition)),
    [data, scenario, competition, result, equityMultiple]
  );

  const [showIntakeModal, setShowIntakeModal] = useState<boolean>(false);
  const [downloaded, setDownloaded] = useState<boolean>(false);
  const [showDownloadModal, setShowDownloadModal] = useState<boolean>(false);
  const defaultBriefName = `Executive Search Calibration Brief: ${data.roleTitle}`;

  const handleDownloadReport = ({ name, clientLogo, companyLogo }: BriefExportChoices) => {
    const slug = name.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '') || 'Calibration-Brief';
    downloadBlob(buildCalibrationBriefPdf(model, { title: name, clientLogo, companyLogo }), `${slug}.pdf`);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  const sectionProps = { data, scenario, baseline, competition, result, baselineResult, setScenario, model, equityMultiple, setEquityMultiple };

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto w-full pb-20">

      <DownloadBriefModal
        isOpen={showDownloadModal}
        onOpenChange={setShowDownloadModal}
        defaultName={defaultBriefName}
        onDownload={handleDownloadReport}
      />

      {project && (
        <ProjectParametersModal
          isOpen={showRequirementsModal}
          onOpenChange={setShowRequirementsModal}
          project={project}
          onSave={updated => onUpdateProject?.(updated)}
        />
      )}

      {showIntakeModal && (
        <IntakeMeetingModal onClose={() => setShowIntakeModal(false)} />
      )}

      {/* Page header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="phx-tag" data-tone="classification">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Pre-intake market calibration
            </span>
            <span className="text-sm text-(--text-default)">Calibrated: {data.lastCalibratedDate}</span>
          </div>
          <h2 className="text-2xl font-bold text-(--text-strong) m-0!">
            Market calibration: {data.roleTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {project && onUpdateProject && (
            <button type="button" onClick={() => setShowRequirementsModal(true)} className="phx-btn" data-variant="secondary" data-size="sm">
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              Edit requirements
            </button>
          )}
          <button type="button" onClick={() => setShowDownloadModal(true)} className="phx-btn" data-variant="secondary" data-size="sm">
            {downloaded ? <Check className="w-4 h-4" aria-hidden="true" /> : <Download className="w-4 h-4" aria-hidden="true" />}
            Download calibration brief (PDF)
          </button>
          <button type="button" onClick={() => setShowIntakeModal(true)} className="phx-btn" data-variant="primary" data-size="sm">
            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            Schedule intake meeting
          </button>
        </div>
      </div>

      <ExecutiveScorecard {...sectionProps} />
      <ScarcityCalculator {...sectionProps} />
      <CompensationEquity {...sectionProps} />
      <HuntingGrounds {...sectionProps} />

      {/* Supporting insight: macro tenure and flight risk */}
      <section aria-labelledby="cal-tenure" className="bg-(--bg-default) rounded-2xl border border-(--border-light) overflow-hidden">
        <div className="p-6 border-b border-(--border-light) flex flex-col md:flex-row md:items-center justify-between gap-4 bg-(--bg-default)">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-(--bg-neutral-soft) text-(--icon-default) flex items-center justify-center shrink-0 border border-(--border-light)">
              <Clock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-sm text-(--text-default)">Supporting insight</div>
              <h3 id="cal-tenure" className="text-lg font-semibold text-(--text-strong) m-0!">Macro tenure &amp; flight risk (baseline PTM)</h3>
              <p className="text-sm text-(--text-default) mt-0.5 m-0">
                Cohort tenure velocity, equity vesting cliff milestones, and prime outbound sourcing windows.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-sm text-(--text-default) block">Average role tenure</span>
              <span className="text-xl font-semibold text-(--text-strong)">
                {data.macroTenure.averageTenureYears} <span className="text-sm font-normal text-(--text-default)">years</span>
              </span>
            </div>
            <div className="text-right border-l border-(--border-light) pl-4">
              <span className="text-sm text-(--text-default) block">Vesting cliff exits</span>
              <span className="text-xl font-semibold text-(--text-strong)">{data.macroTenure.historicalCliffExitPercent}%</span>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
              <h4 className="text-sm font-semibold text-(--text-strong) m-0!">Tenure horizon &amp; propensity to move distribution</h4>
              <span className="phx-tag" data-tone="highlighted">Peak mobility window: {data.macroTenure.vestingCliffWindowMonths}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.macroTenure.flightRiskDistribution.map((item, idx) => {
                const isPeak = item.riskLevel === 'Peak Opportunity';
                return (
                  <div
                    key={idx}
                    className={`p-4 rounded-xl border flex flex-col justify-between ${
                      isPeak ? 'border-(--color-primary-400) bg-(--bg-default)' : 'border-(--border-light) bg-(--bg-neutral-soft)'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-sm font-semibold text-(--text-strong)">{item.tenureRange}</span>
                        <span className="phx-tag" data-tone={isPeak ? 'highlighted' : 'informational'}>{item.riskLevel}</span>
                      </div>
                      <span className="text-2xl font-semibold text-(--text-strong) block mb-2">{item.percentage}%</span>
                      <p className="text-sm text-(--text-default) leading-relaxed m-0">{item.description}</p>
                    </div>

                    {isPeak && (
                      <div className="mt-3 pt-2 border-t border-(--border-light) text-sm font-semibold text-(--text-strong) flex items-center gap-1">
                        <TrendingUp className="w-4 h-4" aria-hidden="true" /> Sourcing focus window
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="phx-feedback" data-tone="info">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <div className="text-sm font-semibold">The intake value &amp; recruiter reality check</div>
                <p className="text-sm leading-relaxed m-0">{data.macroTenure.intakeTakeaway}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
