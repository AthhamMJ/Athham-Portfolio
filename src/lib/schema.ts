import { z } from 'zod';

const SAFE_URL_MESSAGE = 'Must be an https://, http://, mailto:, tel:, #anchor, or relative / path';

export function isSafeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#')) {
    return /^#[A-Za-z0-9_-]*$/.test(trimmed);
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    );
  } catch {
    return false;
  }
}

export function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const safeUrlSchema = z.string().trim().min(1).refine(isSafeUrl, { message: SAFE_URL_MESSAGE });
const optionalSafeUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || isSafeUrl(val), { message: SAFE_URL_MESSAGE });
const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine(isSafeImageUrl, { message: 'Must be an https://, http://, or relative / image path' });

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Accent color must be a 6-digit hex code like #DC2626');

export const PROCESS_ICON_KEYS = [
  'compass',
  'layers',
  'sparkles',
  'code',
  'rocket',
  'search',
  'pen-tool',
  'check-circle',
] as const;

export type ProcessIconKey = (typeof PROCESS_ICON_KEYS)[number];

export const kpiStatSchema = z.object({
  id: z.string().trim().min(1),
  value: z.string().trim().min(1).max(20),
  label: z.string().trim().min(1).max(60),
});

export const projectSchema = z.object({
  id: z.string().trim().min(1),
  index: z.string().trim().min(1).max(10),
  title: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(60),
  year: z.string().trim().min(1).max(12),
  role: z.string().trim().min(1).max(80),
  client: z.string().trim().max(80).default(''),
  summary: z.string().trim().min(1).max(240),
  description: z.string().trim().min(1).max(2000),
  tools: z.array(z.string().trim().min(1).max(40)).max(20),
  coverImage: safeImageUrlSchema,
  coverImageAlt: z.string().trim().min(1).max(160),
  gallery: z
    .array(
      z.object({
        url: safeImageUrlSchema,
        alt: z.string().trim().min(1).max(160),
      }),
    )
    .max(8)
    .default([]),
  liveUrl: optionalSafeUrlSchema.default(''),
  featured: z.boolean().default(true),
});

export const educationItemSchema = z.object({
  id: z.string().trim().min(1),
  period: z.string().trim().min(1).max(40),
  degree: z.string().trim().min(1).max(100),
  institution: z.string().trim().min(1).max(100),
  detail: z.string().trim().max(240).default(''),
});

export const skillItemSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(60),
  category: z.string().trim().max(40).default(''),
});

export const processStepSchema = z.object({
  id: z.string().trim().min(1),
  number: z.string().trim().min(1).max(6),
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(320),
  icon: z.enum(PROCESS_ICON_KEYS).default('compass'),
});

export const socialLinkSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string().trim().min(1).max(40),
  handle: z.string().trim().min(1).max(60),
  url: safeUrlSchema,
});

export const portfolioSchema = z.object({
  meta: z.object({
    siteTitle: z.string().trim().min(1).max(100),
    siteDescription: z.string().trim().min(1).max(260),
    favicon: safeImageUrlSchema,
    copyrightName: z.string().trim().min(1).max(80),
    copyrightYear: z.string().trim().min(1).max(12),
    footerAdminLabel: z.string().trim().min(1).max(40),
    footerNote: z.string().trim().max(120).default(''),
  }),
  theme: z.object({
    accentColor: hexColorSchema,
  }),
  topBar: z.object({
    roleLinePrimary: z.string().trim().min(1).max(60),
    roleLineSecondary: z.string().trim().min(1).max(60),
    isAvailable: z.boolean(),
    availableLabel: z.string().trim().min(1).max(60),
    unavailableLabel: z.string().trim().min(1).max(60),
  }),
  hero: z.object({
    backgroundWord: z.string().trim().min(1).max(24),
    greeting: z.string().trim().min(1).max(40),
    firstName: z.string().trim().min(1).max(40),
    lastName: z.string().trim().min(1).max(40),
    subtitle: z.string().trim().min(1).max(100),
    bio: z.string().trim().min(1).max(420),
    locationLabel: z.string().trim().min(1).max(100),
    calloutEyebrow: z.string().trim().min(1).max(40),
    calloutText: z.string().trim().min(1).max(120),
    portraitImage: safeImageUrlSchema,
    portraitAlt: z.string().trim().min(1).max(160),
    stats: z.array(kpiStatSchema).min(1).max(6),
  }),
  projectsSection: z.object({
    eyebrow: z.string().trim().min(1).max(60),
    heading: z.string().trim().min(1).max(80),
    viewAllLabel: z.string().trim().min(1).max(50),
    allProjectsModalTitle: z.string().trim().min(1).max(80),
    allProjectsModalSubtitle: z.string().trim().min(1).max(160),
    closeLabel: z.string().trim().min(1).max(30),
    roleLabel: z.string().trim().min(1).max(30),
    clientLabel: z.string().trim().min(1).max(30),
    yearLabel: z.string().trim().min(1).max(30),
    toolsLabel: z.string().trim().min(1).max(30),
    liveLinkLabel: z.string().trim().min(1).max(40),
    emptyStateLabel: z.string().trim().min(1).max(80),
    projects: z.array(projectSchema).max(30),
  }),
  threeColumnSection: z.object({
    educationHeading: z.string().trim().min(1).max(60),
    skillsHeading: z.string().trim().min(1).max(60),
    processHeading: z.string().trim().min(1).max(60),
    processEyebrow: z.string().trim().min(1).max(60),
    education: z.array(educationItemSchema).max(12),
    skills: z.array(skillItemSchema).max(30),
    processSteps: z.array(processStepSchema).max(12),
    quoteCard: z.object({
      eyebrow: z.string().trim().min(1).max(40),
      quote: z.string().trim().min(1).max(360),
      signature: z.string().trim().min(1).max(60),
      roleLabel: z.string().trim().min(1).max(60),
      ctaLabel: z.string().trim().min(1).max(60),
      ctaUrl: safeUrlSchema,
    }),
  }),
  contactSection: z.object({
    eyebrow: z.string().trim().min(1).max(60),
    heading: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(360),
    availabilityButtonLabel: z.string().trim().min(1).max(60),
    availabilityButtonUrl: safeUrlSchema,
    copyHintLabel: z.string().trim().min(1).max(30),
    copiedLabel: z.string().trim().min(1).max(30),
    emailLabel: z.string().trim().min(1).max(30),
    email: z.string().trim().email(),
    websiteLabel: z.string().trim().min(1).max(30),
    websiteDisplay: z.string().trim().min(1).max(100),
    websiteUrl: safeUrlSchema,
    phoneLabel: z.string().trim().min(1).max(30),
    phone: z.string().trim().min(1).max(40),
    locationLabel: z.string().trim().min(1).max(30),
    location: z.string().trim().min(1).max(120),
    socialsHeading: z.string().trim().min(1).max(40),
    socials: z.array(socialLinkSchema).max(12),
    workspaceImage: safeImageUrlSchema,
    workspaceAlt: z.string().trim().min(1).max(160),
    workspaceOverlayTitle: z.string().trim().min(1).max(80),
    workspaceOverlaySubtitle: z.string().trim().min(1).max(120),
  }),
});

export type PortfolioData = z.infer<typeof portfolioSchema>;
export type ProjectItem = z.infer<typeof projectSchema>;
export type EducationItem = z.infer<typeof educationItemSchema>;
export type SkillItem = z.infer<typeof skillItemSchema>;
export type ProcessStepItem = z.infer<typeof processStepSchema>;
export type SocialLinkItem = z.infer<typeof socialLinkSchema>;
export type KpiStatItem = z.infer<typeof kpiStatSchema>;

export const DEFAULT_PLACEHOLDERS = {
  favicon: '/placeholders/favicon.svg',
  heroPortrait: '/placeholders/hero-portrait.svg',
  project01: '/placeholders/project-01.svg',
  project02: '/placeholders/project-02.svg',
  project03: '/placeholders/project-03.svg',
  project04: '/placeholders/project-04.svg',
  project05: '/placeholders/project-05.svg',
  project06: '/placeholders/project-06.svg',
  workspace: '/placeholders/workspace.svg',
} as const;
