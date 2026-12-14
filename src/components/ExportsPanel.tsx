import React from 'react';
import { Download, Film, Trash2 } from 'lucide-react';
import { ExportedVideo } from '../types/shorts';

interface ExportsPanelProps {
  exportsList: ExportedVideo[];
  isExporting: boolean;
  onStartExport: () => void;
  onDeleteExport: (id: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ExportsPanel: React.FC<ExportsPanelProps> = ({
  exportsList,
  isExporting,
  onStartExport,
  onDeleteExport,
}) => {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900">
            Vídeos Exportados
          </h3>
          <p className="text-xs text-slate-500">
            Prontos para publicar no YouTube Shorts, Reels ou TikTok.
          </p>
        </div>
      </div>

      {exportsList.length === 0 ? (
        <div className="py-10 px-4 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/70">
          <Film className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800 mb-1">
            Nenhum vídeo gerado ainda
          </p>
          <p className="text-xs text-slate-500 mb-4 max-w-[240px] mx-auto">
            Ajuste suas cenas e clique em Exportar Vídeo para gravar o Short com
            música e efeitos sonoros.
          </p>
          <button
            type="button"
            disabled={isExporting}
            onClick={onStartExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Gerar Primeiro Short</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {exportsList.map((item) => (
            <div
              key={item.id}
              className="border border-slate-200 rounded-xl overflow-hidden bg-white"
            >
              <video
                src={item.url}
                controls
                playsInline
                className="w-full max-h-64 bg-slate-900 object-contain"
              />
              <div className="p-3 flex items-center justify-between gap-2 border-t border-slate-100">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {item.filename}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {item.durationSec.toFixed(1)}s · {formatBytes(item.sizeBytes)} ·{' '}
                    {item.resolution.replace('x', '×')}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={item.url}
                    download={item.filename}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar</span>
                  </a>
                  <button
                    type="button"
                    aria-label="Excluir vídeo exportado"
                    onClick={() => onDeleteExport(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="pt-2 border-t border-slate-200 text-xs text-slate-500 space-y-1">
        <p className="font-semibold text-slate-700">Dicas para Canal Kids:</p>
        <p>
          • Crie Shorts rápidos (15s–45s) ou sequências longas de até 2m30s
          (150s) no YouTube Shorts.
        </p>
        <p>
          • Use a aba SEO para copiar título, descrição com capítulos e tags
          antes de publicar.
        </p>
      </div>
    </div>
  );
};
