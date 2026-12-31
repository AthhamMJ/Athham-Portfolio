'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Check, Copy, MapPin } from 'lucide-react';
import type { PortfolioData, ProjectItem } from '../lib/schema';
import { sanitizeHref, sanitizeImageSrc } from '../lib/defaultData';
import { FourPointStar, ProcessIcon } from './IconResolver';
import { AllProjectsModal, CaseStudyModal } from './ProjectModals';

interface PortfolioViewProps {
  data: PortfolioData;
  isPreview?: boolean;
  onOpenAdmin?: () => void;
}

export function PortfolioView({
  data,
  isPreview = false,
  onOpenAdmin,
}: PortfolioViewProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [allProjectsOpen, setAllProjectsOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [workspaceFailed, setWorkspaceFailed] = useState(false);

  useEffect(() => {
    setPortraitFailed(false);
  }, [data.hero.portraitImage]);

  useEffect(() => {
    setWorkspaceFailed(false);
  }, [data.contactSection.workspaceImage]);

  async function handleCopy(key: string, value: string) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const temp = document.createElement('textarea');
        temp.value = value;
        temp.setAttribute('readonly', '');
        temp.style.position = 'absolute';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      setCopiedKey(null);
    }
  }

  const featuredProjects = data.projectsSection.projects.filter((p) => p.featured);
  const visibleProjects =
    featuredProjects.length > 0
      ? featuredProjects
      : data.projectsSection.projects.slice(0, 6);

  const rootStyle = {
    '--accent': data.theme.accentColor,
    '--accent-light': 'color-mix(in srgb, var(--accent) 72%, #FFFFFF)',
    '--accent-bright': 'color-mix(in srgb, var(--accent) 85%, #FFFFFF)',
    '--accent-deep': 'color-mix(in srgb, var(--accent) 72%, #000000)',
    '--accent-darker': 'color-mix(in srgb, var(--accent) 45%, #000000)',
    '--accent-soft': 'color-mix(in srgb, var(--accent) 16%, transparent)',
    '--accent-border': 'color-mix(in srgb, var(--accent) 42%, transparent)',
    '--accent-glow': 'color-mix(in srgb, var(--accent) 32%, transparent)',
    '--accent-glow-strong': 'color-mix(in srgb, var(--accent) 52%, transparent)',
    '--accent-tint-bg': 'color-mix(in srgb, var(--accent) 10%, #141414)',
  } as CSSProperties;

  const contactRows = [
    {
      key: 'email',
      label: data.contactSection.emailLabel,
      value: data.contactSection.email,
      copyValue: data.contactSection.email,
    },
    {
      key: 'website',
      label: data.contactSection.websiteLabel,
      value: data.contactSection.websiteDisplay,
      copyValue: data.contactSection.websiteUrl,
    },
    {
      key: 'phone',
      label: data.contactSection.phoneLabel,
      value: data.contactSection.phone,
      copyValue: data.contactSection.phone,
    },
    {
      key: 'location',
      label: data.contactSection.locationLabel,
      value: data.contactSection.location,
      copyValue: data.contactSection.location,
    },
  ];

  const availabilityText = data.topBar.isAvailable
    ? data.topBar.availableLabel
    : data.topBar.unavailableLabel;

  return (
    <div
      style={rootStyle}
      className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] font-body overflow-x-clip"
    >
      {/* SECTION 1: TOP BAR */}
      <header className="relative z-30 w-full border-b border-[#1E1E1E] bg-[#0A0A0A]/90 backdrop-blur-md">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-4 flex items-center justify-between gap-4">
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-sm font-semibold tracking-tight text-[#F5F5F5] truncate">
              {data.topBar.roleLinePrimary}
            </span>
            <span className="text-xs text-[#A3A3A3] truncate">
              {data.topBar.roleLineSecondary}
            </span>
          </div>

          <a
            href="#contact"
            className="inline-flex items-center gap-2.5 rounded-full border border-[#262626] bg-[#141414] px-3.5 sm:px-4 py-2 text-xs font-medium text-[#F5F5F5] hover:border-[var(--accent-border)] transition-colors shrink-0 whitespace-nowrap"
          >
            <FourPointStar
              className={`w-3.5 h-3.5 shrink-0 ${
                data.topBar.isAvailable
                  ? 'text-[var(--accent-bright)] animate-star-pulse'
                  : 'text-[#737373]'
              }`}
            />
            <span className="max-w-[180px] sm:max-w-none truncate">
              {availabilityText}
            </span>
          </a>
        </div>
      </header>

      <main>
        {/* SECTION 2: HERO */}
        <section className="relative w-full overflow-hidden border-b border-[#1E1E1E] bg-[#0A0A0A]">
          {/* Derived ambient accent glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 accent-radial-glow"
          />

          <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-8 sm:pt-12 lg:pt-16 pb-12 lg:pb-16 min-h-0 lg:min-h-[760px] flex flex-col justify-between">
            {/* Giant edge-to-edge background display word */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-x-0 top-6 sm:top-4 lg:top-2 flex justify-center overflow-hidden z-0"
            >
              <span className="font-display hero-word uppercase whitespace-nowrap text-center accent-glow-text opacity-95">
                {data.hero.backgroundWord}
              </span>
            </div>

            {/* Cutout portrait: positioned upward on mobile/tablet so cards never cover the person; bottom-anchored in center column on desktop */}
            <div className="pointer-events-none relative mx-auto -mb-14 sm:-mb-20 flex justify-center z-10 h-[320px] sm:h-[420px] lg:m-0 lg:absolute lg:inset-x-0 lg:bottom-0 lg:h-[620px]">
              {!portraitFailed ? (
                <img
                  src={sanitizeImageSrc(
                    data.hero.portraitImage,
                    '/placeholders/hero-portrait.svg',
                  )}
                  alt={data.hero.portraitAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitFailed(true)}
                  className="h-full w-auto max-w-[86vw] object-contain object-bottom portrait-mask select-none"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-72 h-full bg-gradient-to-t from-[#0A0A0A] via-[#1C1C1C]/70 to-transparent rounded-t-full"
                />
              )}
              {/* Bottom gradient seam directly into #0A0A0A */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-28 sm:h-32 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/80 to-transparent"
              />
            </div>

            {/* Foreground Grid: Left Editorial Intro | Center Space for Portrait | Right Callout + 3 KPI Stats */}
            <div className="relative z-20 mt-0 lg:mt-48 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end">
              {/* Left Column */}
              <div className="lg:col-span-5 space-y-4">
                <p className="text-sm sm:text-base font-medium text-[var(--accent-light)]">
                  {data.hero.greeting}
                </p>
                <h1 className="font-display uppercase text-6xl sm:text-7xl xl:text-[5.5rem] leading-[0.88] tracking-tight text-[#F5F5F5]">
                  <span className="block">{data.hero.firstName}</span>
                  <span className="block text-[var(--accent-light)]">
                    {data.hero.lastName}
                  </span>
                </h1>
                <p className="text-base sm:text-lg font-medium text-[#E5E5E5]">
                  {data.hero.subtitle}
                </p>
                <p className="text-sm sm:text-[15px] leading-relaxed text-[#A3A3A3] max-w-md">
                  {data.hero.bio}
                </p>
                <div className="pt-1 flex items-center gap-2 text-xs sm:text-sm text-[#A3A3A3]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent-light)] shrink-0" />
                  <span>{data.hero.locationLabel}</span>
                </div>
              </div>

              {/* Center Spacer on Desktop for Portrait */}
              <div className="hidden lg:block lg:col-span-3" aria-hidden="true" />

              {/* Right Column: Callout + 3 KPI Stats */}
              <div className="lg:col-span-4 space-y-5 lg:pl-6">
                <div className="rounded-xl bg-[#141414]/90 backdrop-blur-sm border border-[#262626] p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-light)]">
                    <FourPointStar className="w-3 h-3 shrink-0" />
                    <span>{data.hero.calloutEyebrow}</span>
                  </div>
                  <p className="mt-2 text-sm text-[#E5E5E5] leading-relaxed">
                    {data.hero.calloutText}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:gap-4 rounded-xl bg-[#141414]/90 backdrop-blur-sm border border-[#262626] p-4 sm:p-5">
                  {data.hero.stats.slice(0, 3).map((stat, idx) => (
                    <div
                      key={stat.id}
                      className={
                        idx > 0 ? 'pl-3 sm:pl-4 border-l border-[#262626]' : ''
                      }
                    >
                      <div className="font-display text-2xl sm:text-3xl tabular-nums text-[#F5F5F5] leading-none">
                        {stat.value}
                      </div>
                      <div className="mt-1.5 text-[11px] sm:text-xs text-[#A3A3A3] leading-snug">
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: SELECTED PROJECTS */}
        <section
          id="projects"
          className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#262626]">
            <div>
              <p className="text-xs font-medium text-[var(--accent-light)]">
                {data.projectsSection.eyebrow}
              </p>
              <h2 className="mt-1.5 font-display uppercase text-4xl sm:text-5xl tracking-tight text-[#F5F5F5]">
                {data.projectsSection.heading}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setAllProjectsOpen(true)}
              className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-lg border border-[#262626] bg-[#141414] px-4 py-2.5 text-sm font-medium text-[#F5F5F5] hover:border-[var(--accent-border)] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{data.projectsSection.viewAllLabel}</span>
              <ArrowUpRight className="w-4 h-4 text-[var(--accent-light)]" />
            </button>
          </div>

          {visibleProjects.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#A3A3A3] border border-dashed border-[#262626] rounded-xl mt-8">
              {data.projectsSection.emptyStateLabel}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleProjects.map((project) => (
                <article
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProject(project);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${project.title} — ${project.category}`}
                  className="group rounded-xl bg-[#141414] border border-[#262626] overflow-hidden hover:border-[var(--accent-border)] transition-colors cursor-pointer flex flex-col focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#0E0E0E] border-b border-[#262626]">
                    <img
                      src={sanitizeImageSrc(
                        project.coverImage,
                        '/placeholders/project-01.svg',
                      )}
                      alt={project.coverImageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex items-center justify-between gap-4 mt-auto">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                        <span className="tabular-nums font-medium text-[var(--accent-light)]">
                          {project.index}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{project.category}</span>
                      </div>
                      <h3 className="mt-1 text-lg font-semibold tracking-tight text-[#F5F5F5] truncate">
                        {project.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProject(project);
                      }}
                      aria-label={`Open ${project.title}`}
                      className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#262626] bg-[#0E0E0E] text-[#F5F5F5] group-hover:bg-[var(--accent)] group-hover:border-[var(--accent)] transition-colors shrink-0 cursor-pointer"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 4: THREE COLUMNS (Education & Skills | Work Process | Accent Quote Card) */}
        <section className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pb-16 sm:pb-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Column 1: Education & Skills */}
            <div className="rounded-2xl bg-[#141414] border border-[#262626] p-6 sm:p-7 flex flex-col justify-between gap-8">
              <div>
                <h2 className="font-display uppercase text-2xl sm:text-3xl tracking-tight text-[#F5F5F5]">
                  {data.threeColumnSection.educationHeading}
                </h2>
                <div className="mt-5 divide-y divide-[#262626]">
                  {data.threeColumnSection.education.map((edu) => (
                    <div key={edu.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="text-xs font-medium tabular-nums text-[var(--accent-light)]">
                        {edu.period}
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-[#F5F5F5]">
                        {edu.degree}
                      </h3>
                      <div className="mt-0.5 text-sm text-[#A3A3A3]">
                        {edu.institution}
                      </div>
                      {edu.detail && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#737373]">
                          {edu.detail}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 border-t border-[#262626]">
                <h3 className="font-display uppercase text-xl tracking-tight text-[#F5F5F5]">
                  {data.threeColumnSection.skillsHeading}
                </h3>
                <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2 text-sm text-[#D4D4D4]">
                  {data.threeColumnSection.skills.map((skill, idx) => (
                    <span
                      key={skill.id}
                      className="inline-flex items-center gap-3"
                    >
                      <span>{skill.name}</span>
                      {idx < data.threeColumnSection.skills.length - 1 && (
                        <span className="text-[#404040]" aria-hidden="true">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Column 2: Work Process */}
            <div className="rounded-2xl bg-[#141414] border border-[#262626] p-6 sm:p-7 flex flex-col">
              <p className="text-xs font-medium text-[var(--accent-light)]">
                {data.threeColumnSection.processEyebrow}
              </p>
              <h2 className="mt-1 font-display uppercase text-2xl sm:text-3xl tracking-tight text-[#F5F5F5]">
                {data.threeColumnSection.processHeading}
              </h2>

              <ol className="relative mt-6 space-y-6 flex-1">
                {data.threeColumnSection.processSteps.map((step, idx) => (
                  <li key={step.id} className="relative flex gap-4">
                    <div className="relative flex flex-col items-center shrink-0">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-tint-bg)] text-[var(--accent-light)]">
                        <ProcessIcon icon={step.icon} className="w-4 h-4" />
                      </span>
                      {idx < data.threeColumnSection.processSteps.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="mt-2 w-px flex-1 min-h-[24px] bg-[#262626]"
                        />
                      )}
                    </div>
                    <div className="pb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium tabular-nums text-[var(--accent-light)]">
                          {step.number}
                        </span>
                        <h3 className="text-base font-semibold text-[#F5F5F5]">
                          {step.title}
                        </h3>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[#A3A3A3]">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Column 3: Accent Quote Card */}
            <div className="rounded-2xl border p-7 sm:p-8 flex flex-col justify-between quote-card-surface text-white">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-white/85">
                  {data.threeColumnSection.quoteCard.eyebrow}
                </span>
                <FourPointStar className="w-4 h-4 text-white/90" />
              </div>

              <blockquote className="my-8 font-display text-2xl sm:text-[2rem] leading-[1.12] tracking-tight text-white text-balance">
                &ldquo;{data.threeColumnSection.quoteCard.quote}&rdquo;
              </blockquote>

              <div className="space-y-5">
                <div>
                  <div className="font-script text-4xl sm:text-[2.75rem] leading-none text-white">
                    {data.threeColumnSection.quoteCard.signature}
                  </div>
                  <div className="mt-1.5 text-xs text-white/80">
                    {data.threeColumnSection.quoteCard.roleLabel}
                  </div>
                </div>

                <a
                  href={sanitizeHref(data.threeColumnSection.quoteCard.ctaUrl)}
                  className="inline-flex items-center justify-between w-full pt-4 border-t border-white/25 text-sm font-medium text-white hover:opacity-85 transition-opacity"
                >
                  <span>{data.threeColumnSection.quoteCard.ctaLabel}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: CONTACT */}
        <section
          id="contact"
          className="border-t border-[#1E1E1E] bg-[#0A0A0A]"
        >
          <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Contact Column */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-10">
                <div className="space-y-5">
                  <p className="text-xs font-medium text-[var(--accent-light)]">
                    {data.contactSection.eyebrow}
                  </p>
                  <h2 className="font-display uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.94] tracking-tight text-[#F5F5F5] text-balance">
                    {data.contactSection.heading}
                  </h2>
                  <p className="text-sm sm:text-base text-[#A3A3A3] max-w-xl leading-relaxed">
                    {data.contactSection.description}
                  </p>

                  <div className="pt-1">
                    <a
                      href={sanitizeHref(data.contactSection.availabilityButtonUrl)}
                      className="inline-flex items-center gap-2.5 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <FourPointStar className="w-3.5 h-3.5 shrink-0" />
                      <span>{data.contactSection.availabilityButtonLabel}</span>
                    </a>
                  </div>
                </div>

                {/* Click-to-Copy Contact Rows */}
                <div className="rounded-2xl bg-[#141414] border border-[#262626] divide-y divide-[#262626] overflow-hidden">
                  {contactRows.map((row) => {
                    const isCopied = copiedKey === row.key;
                    return (
                      <button
                        key={row.key}
                        type="button"
                        onClick={() => handleCopy(row.key, row.copyValue)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#1B1B1B] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs text-[#737373]">{row.label}</div>
                          <div className="mt-0.5 text-sm sm:text-base font-medium text-[#F5F5F5] truncate">
                            {row.value}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium shrink-0 whitespace-nowrap ${
                            isCopied
                              ? 'text-[var(--accent-light)]'
                              : 'text-[#A3A3A3]'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{data.contactSection.copiedLabel}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{data.contactSection.copyHintLabel}</span>
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Workspace Column + Social Links */}
              <div className="lg:col-span-6 flex flex-col gap-6 justify-between">
                <div className="relative flex-1 min-h-[300px] sm:min-h-[360px] aspect-[16/10] lg:aspect-auto rounded-2xl overflow-hidden border border-[#262626] bg-[#141414]">
                  {!workspaceFailed ? (
                    <img
                      src={sanitizeImageSrc(
                        data.contactSection.workspaceImage,
                        '/placeholders/workspace.svg',
                      )}
                      alt={data.contactSection.workspaceAlt}
                      referrerPolicy="no-referrer"
                      onError={() => setWorkspaceFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#141414]" />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/32 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                    <div className="font-display uppercase text-2xl sm:text-3xl tracking-tight text-white">
                      {data.contactSection.workspaceOverlayTitle}
                    </div>
                    <p className="mt-1 text-sm text-[#D4D4D4]">
                      {data.contactSection.workspaceOverlaySubtitle}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#141414] border border-[#262626] p-6">
                  <div className="text-xs font-medium text-[#737373] mb-4">
                    {data.contactSection.socialsHeading}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {data.contactSection.socials.map((social) => (
                      <a
                        key={social.id}
                        href={sanitizeHref(social.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between gap-3 rounded-lg border border-[#262626] bg-[#0E0E0E] px-4 py-3 hover:border-[var(--accent-border)] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#F5F5F5] truncate">
                            {social.label}
                          </div>
                          <div className="text-xs text-[#A3A3A3] truncate">
                            {social.handle}
                          </div>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#A3A3A3] group-hover:text-[var(--accent-light)] transition-colors shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#1E1E1E] bg-[#0A0A0A]">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A3A3A3]">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
            <span>
              &copy; {data.meta.copyrightYear} {data.meta.copyrightName}
            </span>
            {data.meta.footerNote && (
              <>
                <span className="text-[#404040]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#737373]">{data.meta.footerNote}</span>
              </>
            )}
          </div>
          {!isPreview && (
            <a
              href="/admin"
              onClick={(e) => {
                if (onOpenAdmin) {
                  e.preventDefault();
                  onOpenAdmin();
                }
              }}
              className="text-[#737373] hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              {data.meta.footerAdminLabel}
            </a>
          )}
        </div>
      </footer>

      <CaseStudyModal
        project={selectedProject}
        labels={data.projectsSection}
        onClose={() => setSelectedProject(null)}
      />

      <AllProjectsModal
        open={allProjectsOpen}
        labels={data.projectsSection}
        onClose={() => setAllProjectsOpen(false)}
        onSelectProject={(project) => setSelectedProject(project)}
      />
    </div>
  );
}
