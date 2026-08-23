import React from 'react';

export const PrintReportFooter: React.FC = () => {
  return (
    <div className="hidden print:block mt-8 pt-4 border-t-2 border-slate-400 text-slate-800 text-xs">
      <div className="grid grid-cols-3 gap-8">
        <div>
          <div className="font-bold uppercase tracking-wider text-slate-900 mb-1">Inspected / Verified By</div>
          <div className="border-b border-slate-600 h-8 mb-1"></div>
          <div className="text-[10px] text-slate-500">Safety Engineer / System Operator</div>
        </div>

        <div>
          <div className="font-bold uppercase tracking-wider text-slate-900 mb-1">Facility / Station ID</div>
          <div className="border-b border-slate-600 h-8 mb-1 flex items-end font-mono text-[11px] pb-0.5">
            BLDG-04 / SECTOR-A2
          </div>
          <div className="text-[10px] text-slate-500">Hardware Deployment Location</div>
        </div>

        <div>
          <div className="font-bold uppercase tracking-wider text-slate-900 mb-1">Authorized Signature & Date</div>
          <div className="border-b border-slate-600 h-8 mb-1"></div>
          <div className="text-[10px] text-slate-500">Official Certification Stamp</div>
        </div>
      </div>

      <div className="mt-4 pt-2 border-t border-slate-200 flex justify-between items-center text-[10px] text-slate-500">
        <span>Automatic Fire Detection and Water Spraying Monitoring System &bull; Confidential Telemetry Record</span>
        <span>Page 1 of 1</span>
      </div>
    </div>
  );
};
