'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../lib/schema';
import { sanitizeHref, sanitizeImageSrc } from '../lib/defaultData';

function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle = '',
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#181818] text-[#A3A3A3] text-xs font-medium px-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        {fallbackTitle || alt}
      </div>
    );
  }

  return (
    <img
      src={sanitizeImageSrc(src, '/placeholders/project-01.svg')}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function CaseStudyModal({
  project,
  labels,
  onClose,
}: {
  project: ProjectItem | null;
  labels: PortfolioData['projectsSection'];
  onClose: () => void;
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const images = [
    { url: project.coverImage, alt: project.coverImageAlt },
    ...project.gallery.filter((img) => img.url && img.url !== project.coverImage),
  ];
  const currentImage = images[activeImageIndex] || images[0];
  const liveHref = sanitizeHref(project.liveUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/82 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111111] border border-[#262626] shadow-2xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 bg-[#111111]/95 backdrop-blur border-b border-[#262626]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-medium tabular-nums text-[var(--accent-light)] shrink-0">
              {project.index}
            </span>
            <span className="text-[#404040]" aria-hidden="true">
              /
            </span>
            <span className="text-xs text-[#A3A3A3] truncate">{project.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.closeLabel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-[var(--accent-border)] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>{labels.closeLabel}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-7">
          <div>
            <h3
              id="case-study-title"
              className="font-display text-3xl sm:text-5xl uppercase tracking-tight text-[#F5F5F5] text-balance"
            >
              {project.title}
            </h3>
            <p className="mt-3 text-base text-[#A3A3A3] max-w-2xl leading-relaxed">
              {project.summary}
            </p>
          </div>

          <div className="space-y-3">
            <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#262626] bg-[#0A0A0A]">
              <SafeImage
                src={currentImage.url}
                alt={currentImage.alt}
                fallbackTitle={project.title}
                className="w-full h-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {images.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    aria-label={`${project.title} image ${idx + 1}`}
                    className={`aspect-[16/10] overflow-hidden rounded-lg border transition-colors cursor-pointer ${
                      idx === activeImageIndex
                        ? 'border-[var(--accent)]'
                        : 'border-[#262626] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img.url}
                      alt={img.alt}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-5 border-y border-[#262626]">
            <div>
              <div className="text-xs text-[#737373]">{labels.roleLabel}</div>
              <div className="mt-1 text-sm font-medium text-[#F5F5F5]">{project.role}</div>
            </div>
            <div>
              <div className="text-xs text-[#737373]">{labels.clientLabel}</div>
              <div className="mt-1 text-sm font-medium text-[#F5F5F5]">
                {project.client || '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#737373]">{labels.yearLabel}</div>
              <div className="mt-1 text-sm font-medium tabular-nums text-[#F5F5F5]">
                {project.year}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2">
              <p className="text-sm sm:text-base text-[#D4D4D4] leading-7 whitespace-pre-line">
                {project.description}
              </p>
            </div>
            <div className="space-y-6">
              <div>
                <div className="text-xs text-[#737373] mb-2">{labels.toolsLabel}</div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#E5E5E5]">
                  {project.tools.map((tool, idx) => (
                    <span key={`${tool}-${idx}`} className="inline-flex items-center gap-2">
                      <span>{tool}</span>
                      {idx < project.tools.length - 1 && (
                        <span className="text-[#404040]" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {project.liveUrl && liveHref !== '#' && (
                <a
                  href={liveHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <span>{labels.liveLinkLabel}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AllProjectsModal({
  open,
  labels,
  onClose,
  onSelectProject,
}: {
  open: boolean;
  labels: PortfolioData['projectsSection'];
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const categories = Array.from(new Set(labels.projects.map((p) => p.category)));
  const filtered =
    selectedCategory === 'ALL'
      ? labels.projects
      : labels.projects.filter((p) => p.category === selectedCategory);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/82 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-projects-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111111] border border-[#262626] shadow-2xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 flex items-start justify-between gap-4 px-6 py-5 bg-[#111111]/95 backdrop-blur border-b border-[#262626]">
          <div>
            <h3
              id="all-projects-title"
              className="font-display text-2xl sm:text-4xl uppercase tracking-tight text-[#F5F5F5]"
            >
              {labels.allProjectsModalTitle}
            </h3>
            <p className="mt-1 text-sm text-[#A3A3A3]">{labels.allProjectsModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.closeLabel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#181818] px-3 py-1.5 text-xs font-medium text-[#F5F5F5] hover:border-[var(--accent-border)] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>{labels.closeLabel}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'ALL'
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[#181818] border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5]'
                }`}
              >
                All ({labels.projects.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[#181818] border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#A3A3A3]">
              {labels.emptyStateLabel}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectProject(project);
                  }}
                  className="group text-left rounded-xl bg-[#141414] border border-[#262626] overflow-hidden hover:border-[var(--accent-border)] transition-colors cursor-pointer flex flex-col"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E0E0E]">
                    <SafeImage
                      src={project.coverImage}
                      alt={project.coverImageAlt}
                      fallbackTitle={project.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3 mt-auto">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                        <span className="tabular-nums text-[var(--accent-light)] font-medium">
                          {project.index}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{project.category}</span>
                      </div>
                      <h4 className="mt-1 text-base font-semibold text-[#F5F5F5] truncate">
                        {project.title}
                      </h4>
                    </div>
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#262626] text-[#A3A3A3] group-hover:text-white group-hover:bg-[var(--accent)] group-hover:border-[var(--accent)] transition-colors shrink-0">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
