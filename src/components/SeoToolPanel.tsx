import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Download,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  GeneratedSeo,
  SeoConfig,
  SeoLanguage,
  SeoNiche,
  SeoTitleStyle,
  computeSeoChecks,
  generateVideoSeo,
} from '../lib/seoGenerator';
import { CompiledTimeline } from '../lib/shortsTimeline';
import { ProjectSettings, RoundConfig } from '../types/shorts';

interface SeoToolPanelProps {
  rounds: RoundConfig[];
  timeline: CompiledTimeline;
  settings: ProjectSettings;
}

const DEFAULT_CONFIG: SeoConfig = {
  language: 'pt-BR',
  niche: 'colors-counting',
  titleStyle: 'curiosity',
  focusKeyword: 'unhas divertidas infantil',
};

export const SeoToolPanel: React.FC<SeoToolPanelProps> = ({
  rounds,
  timeline,
  settings,
}) => {
  const [config, setConfig] = useState<SeoConfig>(DEFAULT_CONFIG);
  const [seo, setSeo] = useState<GeneratedSeo>(() =>
    generateVideoSeo({
      config: DEFAULT_CONFIG,
      rounds,
      timeline,
      settings,
    })
  );
  const [newTagInput, setNewTagInput] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const regenerateSeo = (nextConfig: SeoConfig = config) => {
    const generated = generateVideoSeo({
      config: nextConfig,
      rounds,
      timeline,
      settings,
    });
    setSeo(generated);
  };

  // Keep checklist synced when user edits fields or timeline duration changes
  useEffect(() => {
    setSeo((prev) => ({
      ...prev,
      checks: computeSeoChecks({
        title: prev.title,
        description: prev.description,
        tags: prev.tags,
        focusKeyword: config.focusKeyword,
        durationSec: Math.round(timeline.totalDurationMs / 1000),
      }),
    }));
  }, [config.focusKeyword, timeline.totalDurationMs]);

  const updateSeoFields = (patch: Partial<GeneratedSeo>) => {
    setSeo((prev) => {
      const merged = { ...prev, ...patch };
      return {
        ...merged,
        checks: computeSeoChecks({
          title: merged.title,
          description: merged.description,
          tags: merged.tags,
          focusKeyword: config.focusKeyword,
          durationSec: Math.round(timeline.totalDurationMs / 1000),
        }),
      };
    });
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1600);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const handleAddTag = () => {
    const clean = newTagInput.trim().toLowerCase();
    if (!clean) return;
    if (seo.tags.includes(clean)) {
      setNewTagInput('');
      return;
    }
    const nextTags = [...seo.tags, clean];
    if (nextTags.join(', ').length > 500) return;
    updateSeoFields({ tags: nextTags });
    setNewTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    updateSeoFields({
      tags: seo.tags.filter((t) => t !== tagToRemove),
    });
  };

  const buildFullTextPackage = () => {
    return [
      `TÍTULO:\n${seo.title}`,
      `\nDESCRIÇÃO:\n${seo.description}\n\n${seo.hashtags}`,
      `\nTAGS (YouTube Studio):\n${seo.tags.join(', ')}`,
      `\nSUGESTÕES DE TEXTO PARA CAPA:\n${seo.thumbnailText.join(' | ')}`,
    ].join('\n');
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([buildFullTextPackage()], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seo-shorts-kids-${rounds.length}cenas.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tagsCharCount = seo.tags.join(', ').length;

  return (
    <div className="divide-y divide-slate-200">
      {/* 1. SEO Generator Controls */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Gerador de SEO para Vídeo
            </h3>
            <p className="text-xs text-slate-500 tabular-nums">
              Baseado em {rounds.length}{' '}
              {rounds.length === 1 ? 'cena' : 'cenas'} da sequência atual
            </p>
          </div>
          <button
            type="button"
            onClick={() => regenerateSeo()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Atualizar SEO</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'pt-BR', label: 'Português' },
              { id: 'en', label: 'English' },
              { id: 'es', label: 'Español' },
            ] as { id: SeoLanguage; label: string }[]
          ).map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => {
                const next = {
                  ...config,
                  language: lang.id,
                  focusKeyword:
                    lang.id === 'pt-BR'
                      ? 'unhas divertidas infantil'
                      : lang.id === 'en'
                        ? 'kids nail studio learn colors'
                        : 'uñas divertidas para niños',
                };
                setConfig(next);
                regenerateSeo(next);
              }}
              className={`py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                config.language === lang.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="seo-niche"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Foco do conteúdo
            </label>
            <select
              id="seo-niche"
              value={config.niche}
              onChange={(e) => {
                const next = { ...config, niche: e.target.value as SeoNiche };
                setConfig(next);
                regenerateSeo(next);
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
            >
              <option value="colors-counting">Aprender Cores e Números</option>
              <option value="kids-challenge">Desafio e Atenção Visual</option>
              <option value="satisfying-asmr">Satisfatório / ASMR Kids</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="seo-style"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Estilo do título
            </label>
            <select
              id="seo-style"
              value={config.titleStyle}
              onChange={(e) => {
                const next = {
                  ...config,
                  titleStyle: e.target.value as SeoTitleStyle,
                };
                setConfig(next);
                regenerateSeo(next);
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
            >
              <option value="curiosity">Curiosidade / Pergunta</option>
              <option value="educational">Educativo Direto</option>
              <option value="challenge">Desafio / Jogo</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="seo-keyword"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Palavra-chave principal
          </label>
          <input
            id="seo-keyword"
            type="text"
            value={config.focusKeyword}
            onChange={(e) =>
              setConfig({ ...config, focusKeyword: e.target.value })
            }
            placeholder="Ex: aprender as cores infantil"
            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
          />
        </div>
      </div>

      {/* 2. Title Suggestions & Editor */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="seo-title"
            className="text-xs font-bold text-slate-900"
          >
            Título do Vídeo
          </label>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-[11px] tabular-nums ${
                seo.title.length > 65 ? 'text-amber-600' : 'text-slate-500'
              }`}
            >
              {seo.title.length}/100
            </span>
            <button
              type="button"
              onClick={() => copyText('title', seo.title)}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'title' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
        </div>

        <input
          id="seo-title"
          type="text"
          maxLength={100}
          value={seo.title}
          onChange={(e) => updateSeoFields({ title: e.target.value })}
          className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
        />

        <div className="space-y-1">
          <p className="text-[11px] text-slate-500">Sugestões rápidas:</p>
          {seo.titleOptions.map((opt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => updateSeoFields({ title: opt })}
              className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                seo.title === opt
                  ? 'border-rose-300 bg-rose-50/70 text-slate-900 font-medium'
                  : 'border-slate-200 bg-slate-50/50 text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Description + Timestamps */}
      <div className="p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="seo-desc"
            className="text-xs font-bold text-slate-900"
          >
            Descrição e Capítulos
          </label>
          <button
            type="button"
            onClick={() =>
              copyText('desc', `${seo.description}\n\n${seo.hashtags}`)
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap"
          >
            {copiedKey === 'desc' ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>

        <textarea
          id="seo-desc"
          rows={6}
          value={seo.description}
          onChange={(e) => updateSeoFields({ description: e.target.value })}
          className="w-full px-3 py-2 text-xs leading-relaxed bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500 studio-scroll"
        />

        <div>
          <label
            htmlFor="seo-hashtags"
            className="block text-[11px] font-medium text-slate-500 mb-1"
          >
            Hashtags na descrição
          </label>
          <input
            id="seo-hashtags"
            type="text"
            value={seo.hashtags}
            onChange={(e) => updateSeoFields({ hashtags: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
          />
        </div>
      </div>

      {/* 4. Tags (500 char YouTube Studio limit) */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900">
            Tags do YouTube Studio
          </span>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-[11px] tabular-nums ${
                tagsCharCount > 500 ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              {tagsCharCount}/500
            </span>
            <button
              type="button"
              onClick={() => copyText('tags', seo.tags.join(', '))}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap"
            >
              {copiedKey === 'tags' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newTagInput}
            onChange={(e) => setNewTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder="Adicionar palavra-chave..."
            className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-rose-500"
          />
          <button
            type="button"
            onClick={handleAddTag}
            aria-label="Adicionar tag"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Incluir</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {seo.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleRemoveTag(tag)}
              title="Clique para remover"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 rounded-md transition-colors cursor-pointer"
            >
              <span>{tag}</span>
              <X className="w-3 h-3 opacity-60" />
            </button>
          ))}
        </div>
      </div>

      {/* 5. Cover text & Checklist + Export Actions */}
      <div className="p-4 space-y-3">
        <div>
          <p className="text-xs font-bold text-slate-900 mb-1">
            Texto sugerido para capa (miniatura)
          </p>
          <p className="text-xs text-slate-600">
            {seo.thumbnailText.join(' · ')}
          </p>
        </div>

        <div className="space-y-1.5 pt-1">
          <p className="text-xs font-bold text-slate-900">
            Verificação de SEO
          </p>
          {seo.checks.map((chk, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 text-xs text-slate-600"
            >
              {chk.passed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <CircleAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span>{chk.label}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={() => copyText('all', buildFullTextPackage())}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedKey === 'all' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Tudo Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar Tudo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar .txt</span>
          </button>
        </div>
      </div>
    </div>
  );
};
