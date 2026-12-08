import React from "react";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  badge?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  badge,
}: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-3 border-b-2 border-[#0B0E14] pb-5 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-[#475569]">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0B0E14]">
          {title}
        </h1>
        <p className="mt-1 text-sm text-[#475569]">{description}</p>
      </div>
      {badge && (
        <span className="inline-flex w-fit items-center border-[1.5px] border-[#0B0E14] bg-[#00D5F2] px-3 py-1 text-xs font-mono font-bold text-[#0B0E14] shadow-[2px_2px_0px_#0B0E14]">
          {badge}
        </span>
      )}
    </div>
  );
}
