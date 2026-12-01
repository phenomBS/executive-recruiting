import React from 'react';
import { Company } from '../../types';
import { mockExecutives } from '../../data/mockData';
import { Filter, Search } from 'lucide-react';
import { cn } from '../../lib/utils';

export function CompanyTalentTab({ company }: { company: Company }) {
  return (
    <div className="phx-table-frame h-full">
      <div className="p-4 border-b border-(--border-light) flex flex-wrap gap-4 items-center justify-between">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="phx-input-icon">
            <Search aria-hidden="true" />
            <input
              type="search"
              aria-label="Search talent"
              placeholder="Search talent"
              style={{ width: 300, paddingLeft: "calc(var(--spacing-xl) + 16px + var(--spacing-lg))" }}
            />
          </div>
          <select className="w-auto!" aria-label="Filter talent">
            <option>Level: All</option>
            <option>C-Suite</option>
            <option>EVP</option>
            <option>SVP</option>
            <option>VP</option>
          </select>
          <select className="w-auto!" aria-label="Filter talent">
            <option>Function: All</option>
            <option>Engineering</option>
            <option>Finance</option>
            <option>Operations</option>
          </select>
          <button type="button" className="phx-btn" data-variant="secondary" data-size="sm">
            <Filter className="w-4 h-4" aria-hidden="true" /> More filters
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" className="phx-btn" data-variant="secondary" data-size="sm" aria-pressed="true">Current</button>
          <button type="button" className="phx-btn" data-variant="tertiary" data-size="sm" aria-pressed="false">Former</button>
        </div>
      </div>

      <div className="overflow-auto flex-1 min-h-0">
        <table className="w-full text-left whitespace-nowrap">
          <thead className="sticky top-0 z-10">
            <tr>
              <th>Name</th>
              <th>Current Title</th>
              <th>Function</th>
              <th>Location</th>
              <th className="text-center">Tenure</th>
              <th>CRM Status</th>
              <th>Relationship</th>
              <th className="text-right">Readiness Score</th>
            </tr>
          </thead>
          <tbody>
            {mockExecutives.map(exec => (
              <tr key={exec.id} className="cursor-pointer">
                <td className="font-semibold text-(--text-brand-secondary-default)">{exec.name}</td>
                <td>{exec.title}</td>
                <td>{exec.function}</td>
                <td>{exec.location}</td>
                <td className="text-center">{exec.tenure}</td>
                <td>
                  <span className="phx-tag" data-tone={exec.crmStatus === "Active" ? "highlighted" : exec.crmStatus === "Passive" ? "classification" : "informational"}>{exec.crmStatus}</span>
                </td>
                <td>
                  <span className="phx-tag" data-tone={exec.relationshipStatus === "Strong" ? "highlighted" : exec.relationshipStatus === "Moderate" ? "classification" : "informational"}>{exec.relationshipStatus}</span>
                </td>
                <td className="text-right">
                  <div className="flex items-center justify-end gap-3">
                    <div className="w-24 h-2 bg-(--bg-neutral-soft) rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full rounded-full", exec.readinessScore > 70 ? "bg-(--color-green-500)" : exec.readinessScore > 40 ? "bg-(--color-brown-500)" : "bg-(--border-light)")} 
                        style={{ width: `${exec.readinessScore}%` }}
                      />
                    </div>
                    <span className="font-semibold text-(--text-strong) w-8">{exec.readinessScore}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
