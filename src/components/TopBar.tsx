import React from 'react';
import { Download, Loader2 } from 'lucide-react';

export type StudioNavSection = 'scenes' | 'style-audio' | 'seo' | 'exports';

interface TopBarProps {
  activeSection: StudioNavSection;
  onSelectSection: (section: StudioNavSection) => void;
  exportsCount: number;
  isExporting: boolean;
  exportPercent: number;
  onExportClick: () => void;
  onCancelExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  exportsCount,
  isExporting,
  exportPercent,
  onExportClick,
  onCancelExport,
}) => {
  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Single-line Brand wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectSection('scenes');
        }}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
      >
        Estúdio Shorts Kids
      </a>

      {/* Zone 2: Clean single-line navigation links */}
      <nav
        aria-label="Navegação do estúdio"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        <button
          type="button"
          onClick={() => onSelectSection('scenes')}
          className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
            activeSection === 'scenes'
              ? 'border-rose-600 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Cenas e Desafios
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('style-audio')}
          className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
            activeSection === 'style-audio'
              ? 'border-rose-600 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Estilo e Áudio
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('seo')}
          className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
            activeSection === 'seo'
              ? 'border-rose-600 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          SEO do Vídeo
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('exports')}
          className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer tabular-nums ${
            activeSection === 'exports'
              ? 'border-rose-600 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Vídeos Prontos{exportsCount > 0 ? ` (${exportsCount})` : ''}
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        {isExporting ? (
          <button
            type="button"
            onClick={onCancelExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Cancelar ({exportPercent}%)</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onExportClick}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Vídeo</span>
          </button>
        )}
      </div>
    </header>
  );
};
