import React from 'react';
import { Map, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

interface SectionMappingViewProps {
  mapped: Array<{ ctd_section: string; field_key: string; extracted_value: string }>;
  ignored: Array<{ ctd_section: string; field_key: string; reason: string }>;
}

export function SectionMappingView({ mapped, ignored }: SectionMappingViewProps) {
  // Group mapped by section
  const bySection = mapped.reduce(
    (acc, ext) => {
      if (!acc[ext.ctd_section]) acc[ext.ctd_section] = [];
      acc[ext.ctd_section]!.push(ext);
      return acc;
    },
    {} as Record<string, typeof mapped>
  );

  return (
    <div className="space-y-4">
      {/* Mapped summary */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-sm text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
          {mapped.length} mapped
        </div>
        {ignored.length > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-amber-600">
            <AlertCircle className="h-4 w-4" />
            {ignored.length} ignored
          </div>
        )}
      </div>

      {/* Mapped sections */}
      <div className="space-y-3">
        {Object.entries(bySection).map(([section, fields]) => (
          <div key={section} className="rounded-lg border border-navy-100 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Map className="h-4 w-4 text-teal-500" />
              <code className="text-sm font-medium text-navy-700">{section}</code>
              <Badge variant="info">{fields.length} fields</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {fields.map((f, i) => (
                <span
                  key={i}
                  className="rounded bg-navy-50 px-2 py-0.5 text-xs text-navy-600"
                >
                  {f.field_key}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Ignored extractions */}
      {ignored.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/30 p-4">
          <h4 className="mb-2 text-sm font-medium text-amber-700">
            Ignored Extractions
          </h4>
          <div className="space-y-2">
            {ignored.map((ext, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <AlertCircle className="mt-0.5 h-3 w-3 flex-shrink-0 text-amber-500" />
                <div>
                  <span className="font-medium text-amber-800">
                    {ext.ctd_section}.{ext.field_key}
                  </span>
                  <span className="text-amber-600"> — {ext.reason}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
import React from 'react';
import { Map, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

interface SectionMappingViewProps {
  mapped: Array<{ ctd_section: string; field_key: string; extracted_value: string }>;
  ignored: Array<{ ctd_section: string; field_key: string; reason: string }>;
}

export function SectionMappingView({ mapped, ignored }: SectionMappingViewProps) {
  // Group mapped by section
  const bySection = mapped.reduce(
    (acc, ext) => {
      if (!acc[ext.ctd_section]) acc[ext.ctd_section] = [];
      acc[ext.ctd_section]!.push(ext);
      return acc;
    },
    {} as Record<string, typeof mapped>
  );

  return (
    <div className="space-y-4">
      {/* Mapped summary */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 text-sm text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
          {mapped.length} mapped
        </div>
        {ignored.length > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-amber-600">
            <AlertCircle className="h-4 w-4" />
            {ignored.length} ignored
          </div>
        )}
      </div>

      {/* Mapped sections */}
      <div className="space-y-3">
        {Object.entries(bySection).map(([section, fields]) => (
          <div key={section} className="rounded-lg border border-navy-100 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Map className="h-4 w-4 text-teal-500" />
              <code className="text-sm font-medium text-navy-700">{section}</code>
              <Badge variant="info">{fields.length} fields</Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {fields.map((f, i) => (
                <span
                  key={i}
                  className="rounded bg-navy-50 px-2 py-0.5 text-xs text-navy-600"
                >
                  {f.field_key}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Ignored extractions */}
      {ignored.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/30 p-4">
          <h4 className="mb-2 text-sm font-medium text-amber-700">
            Ignored Extractions
          </h4>
          <div className="space-y-2">
            {ignored.map((ext, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <AlertCircle className="mt-0.5 h-3 w-3 flex-shrink-0 text-amber-500" />
                <div>
                  <span className="font-medium text-amber-800">
                    {ext.ctd_section}.{ext.field_key}
                  </span>
                  <span className="text-amber-600"> — {ext.reason}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
