'use client';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eye,
  Lock,
  LogOut,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_PLACEHOLDERS,
  PROCESS_ICON_KEYS,
  portfolioSchema,
  type PortfolioData,
  type ProcessIconKey,
} from '../lib/schema';
import { createId } from '../lib/defaultData';
import { ImageField } from './ImageField';
import { PortfolioView } from './PortfolioView';

type TabKey = 'theme' | 'hero' | 'projects' | 'background' | 'contact';

const ACCENT_PRESETS = [
  '#DC2626',
  '#EA580C',
  '#D97706',
  '#059669',
  '#2563EB',
  '#7C3AED',
  '#E11D48',
];

function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

function TextInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#D4D4D4]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#262626] bg-[#0E0E0E] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[var(--accent)] focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#D4D4D4]">{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[#262626] bg-[#0E0E0E] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[var(--accent)] focus:outline-none resize-y"
      />
    </label>
  );
}

interface AdminPageProps {
  initialData: PortfolioData;
  initialBlobConnected: boolean;
  onSaved: (data: PortfolioData) => void;
  onBackToSite: () => void;
}

export function AdminPage({
  initialData,
  initialBlobConnected,
  onSaved,
  onBackToSite,
}: AdminPageProps) {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [usesEnvPassword, setUsesEnvPassword] = useState(false);
  const [blobConnected, setBlobConnected] = useState(initialBlobConnected);
  const [blobUploadMode, setBlobUploadMode] = useState<'client' | 'server' | 'none'>(
    initialBlobConnected ? 'client' : 'none',
  );

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [draft, setDraft] = useState<PortfolioData>(initialData);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(initialData),
  );
  const [activeTab, setActiveTab] = useState<TabKey>('theme');
  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== savedSnapshot,
    [draft, savedSnapshot],
  );

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        const res = await fetch('/api/auth/status', {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('Unable to check status');
        const status = (await res.json()) as {
          authenticated: boolean;
          configured: boolean;
          usesEnvPassword: boolean;
          blobConnected: boolean;
          blobUploadMode?: 'client' | 'server' | 'none';
        };
        if (!active) return;
        setAuthenticated(status.authenticated);
        setConfigured(status.configured);
        setUsesEnvPassword(status.usesEnvPassword);
        setBlobConnected(status.blobConnected);
        if (status.blobUploadMode) {
          setBlobUploadMode(status.blobUploadMode);
        }
      } catch {
        if (!active) return;
        setAuthError('Could not reach admin authentication service.');
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    void loadStatus();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (!configured && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const endpoint = configured ? '/api/auth/login' : '/api/auth/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'portfolio-admin',
        },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as { error?: string; authenticated?: boolean };
      if (!res.ok) {
        setAuthError(json.error || 'Authentication failed.');
        return;
      }
      setAuthenticated(true);
      setConfigured(true);
      setPassword('');
      setConfirmPassword('');
    } catch {
      setAuthError('Network error. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    if (isDirty && !window.confirm('You have unsaved changes. Leave anyway?')) {
      return;
    }
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'portfolio-admin' },
    });
    setAuthenticated(false);
    setPassword('');
  }

  async function handleSave() {
    setSaveNotice(null);
    if (!blobConnected) {
      setSaveNotice({
        type: 'error',
        text: 'Connect Blob to save',
      });
      return;
    }

    const parsed = portfolioSchema.safeParse(draft);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      setSaveNotice({
        type: 'error',
        text: `${first.path.join('.') || 'Field'}: ${first.message}`,
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'portfolio-admin',
        },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as {
        error?: string;
        data?: PortfolioData;
      };
      if (!res.ok) {
        setSaveNotice({
          type: 'error',
          text: json.error || 'Failed to save changes.',
        });
        return;
      }
      const nextData = json.data || parsed.data;
      setDraft(nextData);
      setSavedSnapshot(JSON.stringify(nextData));
      onSaved(nextData);
      setSaveNotice({ type: 'success', text: 'Saved and published to Vercel Blob.' });
    } catch {
      setSaveNotice({ type: 'error', text: 'Network error while saving.' });
    } finally {
      setSaving(false);
    }
  }

  function handleBackClick() {
    if (isDirty && !window.confirm('You have unsaved changes. Leave editor?')) {
      return;
    }
    onBackToSite();
  }

  const rootStyle = {
    '--accent': draft.theme.accentColor,
    '--accent-light': 'color-mix(in srgb, var(--accent) 72%, #FFFFFF)',
    '--accent-border': 'color-mix(in srgb, var(--accent) 42%, transparent)',
    '--accent-tint-bg': 'color-mix(in srgb, var(--accent) 12%, #141414)',
  } as React.CSSProperties;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-[#A3A3A3] flex items-center justify-center text-sm">
        Loading studio...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div
        style={rootStyle}
        className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col items-center justify-center px-5 py-12"
      >
        <div className="w-full max-w-md rounded-2xl bg-[#141414] border border-[#262626] p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent-light)]">
              <Lock className="w-3.5 h-3.5" />
              <span>{configured ? 'Admin Sign In' : 'First-Run Setup'}</span>
            </div>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View site</span>
            </button>
          </div>

          <div>
            <h1 className="font-display uppercase text-3xl tracking-tight text-[#F5F5F5]">
              {configured ? 'Portfolio Studio' : 'Set Admin Password'}
            </h1>
            <p className="mt-2 text-sm text-[#A3A3A3] leading-relaxed">
              {configured
                ? usesEnvPassword
                  ? 'Enter your ADMIN_PASSWORD environment variable to edit and publish content.'
                  : 'Enter your session admin password to open the editor.'
                : 'No ADMIN_PASSWORD is set in this preview yet. Choose a password (8+ characters) to unlock the editor for this session.'}
            </p>
          </div>

          {!blobConnected && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#333333] bg-[#0E0E0E] p-3.5 text-xs text-[#D4D4D4]">
              <AlertCircle className="w-4 h-4 text-[var(--accent-light)] shrink-0 mt-0.5" />
              <span>
                Connect Blob to save. You can still preview edits live in the editor.
              </span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <TextInput
              label={configured ? 'Admin Password' : 'New Password'}
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="Enter password"
            />
            {!configured && (
              <TextInput
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Re-enter password"
              />
            )}

            {authError && (
              <p className="text-xs text-red-400" role="alert">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            >
              {authSubmitting
                ? 'Checking...'
                : configured
                  ? 'Sign In'
                  : 'Create Password & Enter'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'theme', label: 'Theme & SEO' },
    { key: 'hero', label: 'Top Bar & Hero' },
    { key: 'projects', label: 'Projects' },
    { key: 'background', label: 'Bio & Quote' },
    { key: 'contact', label: 'Contact & Socials' },
  ];

  return (
    <div style={rootStyle} className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#262626] bg-[#0A0A0A]/95 backdrop-blur-md">
        <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleBackClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-3 py-1.5 text-xs font-medium text-[#D4D4D4] hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Site</span>
            </button>
            <h1 className="font-display uppercase text-lg sm:text-xl tracking-tight text-[#F5F5F5] truncate">
              Portfolio Studio
            </h1>
            {isDirty && (
              <span className="text-xs font-medium text-[var(--accent-light)] whitespace-nowrap">
                Unsaved changes
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showPreview
                  ? 'border-[var(--accent-border)] bg-[var(--accent-tint-bg)] text-[var(--accent-light)]'
                  : 'border-[#262626] bg-[#141414] text-[#D4D4D4] hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showPreview ? 'Hide preview' : 'Show preview'}</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !blobConnected}
              title={!blobConnected ? 'Connect Blob to save' : 'Save changes'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="inline-flex items-center justify-center rounded-lg border border-[#262626] bg-[#141414] p-1.5 text-[#A3A3A3] hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!blobConnected && (
          <div className="px-4 sm:px-6 py-2 bg-[#141414] border-t border-[#262626] flex items-center gap-2 text-xs text-[#D4D4D4]">
            <AlertCircle className="w-3.5 h-3.5 text-[var(--accent-light)] shrink-0" />
            <span className="font-medium text-white">Connect Blob to save</span>
            <span className="text-[#A3A3A3] hidden sm:inline">
              — Connect a Public Vercel Blob store (BLOB_STORE_ID + VERCEL_OIDC_TOKEN or BLOB_READ_WRITE_TOKEN) and redeploy.
            </span>
          </div>
        )}

        {saveNotice && (
          <div
            className={`px-4 sm:px-6 py-2 border-t border-[#262626] flex items-center gap-2 text-xs ${
              saveNotice.type === 'success'
                ? 'bg-[#101A14] text-emerald-300'
                : 'bg-[#1C1212] text-red-300'
            }`}
          >
            {saveNotice.type === 'success' ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{saveNotice.text}</span>
          </div>
        )}
      </header>

      {/* Main Split Workspace */}
      <div
        className={`flex-1 grid grid-cols-1 ${
          showPreview ? 'xl:grid-cols-12' : ''
        } min-h-0`}
      >
        {/* Editor Pane */}
        <div
          className={`${
            showPreview ? 'xl:col-span-5 border-b xl:border-b-0 xl:border-r border-[#262626]' : 'max-w-4xl mx-auto w-full'
          } p-4 sm:p-6 space-y-6 overflow-y-auto`}
        >
          <div className="flex flex-wrap items-center gap-1.5 pb-4 border-b border-[#262626]">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[#141414] border border-[#262626] text-[#A3A3A3] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: THEME & SEO */}
          {activeTab === 'theme' && (
            <div className="space-y-6">
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">Accent Color</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="color"
                    aria-label="Pick accent color"
                    value={draft.theme.accentColor}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        theme: { accentColor: e.target.value.toUpperCase() },
                      })
                    }
                    className="w-11 h-10 rounded-lg border border-[#262626] bg-[#0E0E0E] cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    aria-label="Accent color hex"
                    value={draft.theme.accentColor}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        theme: { accentColor: e.target.value },
                      })
                    }
                    className="w-32 rounded-lg border border-[#262626] bg-[#0E0E0E] px-3 py-2 text-sm tabular-nums text-[#F5F5F5] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {ACCENT_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set accent ${hex}`}
                        onClick={() =>
                          setDraft({ ...draft, theme: { accentColor: hex } })
                        }
                        style={{ backgroundColor: hex }}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer hover:scale-110 ${
                          draft.theme.accentColor.toUpperCase() === hex
                            ? 'border-white'
                            : 'border-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#A3A3A3]">
                  Every glow, headline highlight, and quote card gradient derives from this single CSS variable.
                </p>
              </div>

              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">SEO &amp; Metadata</h2>
                <TextInput
                  label="Site Title"
                  value={draft.meta.siteTitle}
                  onChange={(siteTitle) =>
                    setDraft({ ...draft, meta: { ...draft.meta, siteTitle } })
                  }
                />
                <TextArea
                  label="Site Description"
                  value={draft.meta.siteDescription}
                  onChange={(siteDescription) =>
                    setDraft({ ...draft, meta: { ...draft.meta, siteDescription } })
                  }
                />
                <ImageField
                  label="Favicon"
                  value={draft.meta.favicon}
                  placeholderUrl={DEFAULT_PLACEHOLDERS.favicon}
                  blobConnected={blobConnected}
                  uploadMode={blobUploadMode}
                  aspect="square"
                  onChange={(favicon) =>
                    setDraft({ ...draft, meta: { ...draft.meta, favicon } })
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Copyright Name"
                    value={draft.meta.copyrightName}
                    onChange={(copyrightName) =>
                      setDraft({ ...draft, meta: { ...draft.meta, copyrightName } })
                    }
                  />
                  <TextInput
                    label="Copyright Year"
                    value={draft.meta.copyrightYear}
                    onChange={(copyrightYear) =>
                      setDraft({ ...draft, meta: { ...draft.meta, copyrightYear } })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Footer Note"
                    value={draft.meta.footerNote}
                    onChange={(footerNote) =>
                      setDraft({ ...draft, meta: { ...draft.meta, footerNote } })
                    }
                  />
                  <TextInput
                    label="Footer Admin Link Label"
                    value={draft.meta.footerAdminLabel}
                    onChange={(footerAdminLabel) =>
                      setDraft({ ...draft, meta: { ...draft.meta, footerAdminLabel } })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TOP BAR & HERO */}
          {activeTab === 'hero' && (
            <div className="space-y-6">
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-sm font-semibold text-[#F5F5F5]">Top Bar</h2>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#D4D4D4] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.topBar.isAvailable}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          topBar: { ...draft.topBar, isAvailable: e.target.checked },
                        })
                      }
                      className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
                    />
                    <span>Available for work</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Role Line 1"
                    value={draft.topBar.roleLinePrimary}
                    onChange={(roleLinePrimary) =>
                      setDraft({ ...draft, topBar: { ...draft.topBar, roleLinePrimary } })
                    }
                  />
                  <TextInput
                    label="Role Line 2"
                    value={draft.topBar.roleLineSecondary}
                    onChange={(roleLineSecondary) =>
                      setDraft({ ...draft, topBar: { ...draft.topBar, roleLineSecondary } })
                    }
                  />
                </div>
                <TextInput
                  label="Available Badge Text"
                  value={draft.topBar.availableLabel}
                  onChange={(availableLabel) =>
                    setDraft({ ...draft, topBar: { ...draft.topBar, availableLabel } })
                  }
                />
                <TextInput
                  label="Unavailable Badge Text"
                  value={draft.topBar.unavailableLabel}
                  onChange={(unavailableLabel) =>
                    setDraft({ ...draft, topBar: { ...draft.topBar, unavailableLabel } })
                  }
                />
              </div>

              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">Hero Section</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Giant Background Word"
                    value={draft.hero.backgroundWord}
                    onChange={(backgroundWord) =>
                      setDraft({ ...draft, hero: { ...draft.hero, backgroundWord } })
                    }
                  />
                  <TextInput
                    label="Greeting"
                    value={draft.hero.greeting}
                    onChange={(greeting) =>
                      setDraft({ ...draft, hero: { ...draft.hero, greeting } })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="First Name"
                    value={draft.hero.firstName}
                    onChange={(firstName) =>
                      setDraft({ ...draft, hero: { ...draft.hero, firstName } })
                    }
                  />
                  <TextInput
                    label="Last Name"
                    value={draft.hero.lastName}
                    onChange={(lastName) =>
                      setDraft({ ...draft, hero: { ...draft.hero, lastName } })
                    }
                  />
                </div>
                <TextInput
                  label="Subtitle"
                  value={draft.hero.subtitle}
                  onChange={(subtitle) =>
                    setDraft({ ...draft, hero: { ...draft.hero, subtitle } })
                  }
                />
                <TextArea
                  label="Bio"
                  value={draft.hero.bio}
                  onChange={(bio) => setDraft({ ...draft, hero: { ...draft.hero, bio } })}
                />
                <TextInput
                  label="Location Line"
                  value={draft.hero.locationLabel}
                  onChange={(locationLabel) =>
                    setDraft({ ...draft, hero: { ...draft.hero, locationLabel } })
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Callout Eyebrow"
                    value={draft.hero.calloutEyebrow}
                    onChange={(calloutEyebrow) =>
                      setDraft({ ...draft, hero: { ...draft.hero, calloutEyebrow } })
                    }
                  />
                  <TextInput
                    label="Callout Text"
                    value={draft.hero.calloutText}
                    onChange={(calloutText) =>
                      setDraft({ ...draft, hero: { ...draft.hero, calloutText } })
                    }
                  />
                </div>
                <ImageField
                  label="Cutout Portrait"
                  value={draft.hero.portraitImage}
                  placeholderUrl={DEFAULT_PLACEHOLDERS.heroPortrait}
                  blobConnected={blobConnected}
                  uploadMode={blobUploadMode}
                  aspect="portrait"
                  onChange={(portraitImage) =>
                    setDraft({ ...draft, hero: { ...draft.hero, portraitImage } })
                  }
                />
                <TextInput
                  label="Portrait Alt Text"
                  value={draft.hero.portraitAlt}
                  onChange={(portraitAlt) =>
                    setDraft({ ...draft, hero: { ...draft.hero, portraitAlt } })
                  }
                />

                <div className="pt-4 border-t border-[#262626] space-y-3">
                  <h3 className="text-xs font-semibold text-[#D4D4D4]">KPI Stats (3 shown)</h3>
                  {draft.hero.stats.map((stat, idx) => (
                    <div key={stat.id} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <TextInput
                        label={`Stat ${idx + 1} Value`}
                        value={stat.value}
                        onChange={(value) => {
                          const next = [...draft.hero.stats];
                          next[idx] = { ...stat, value };
                          setDraft({ ...draft, hero: { ...draft.hero, stats: next } });
                        }}
                      />
                      <TextInput
                        label={`Stat ${idx + 1} Label`}
                        value={stat.label}
                        onChange={(label) => {
                          const next = [...draft.hero.stats];
                          next[idx] = { ...stat, label };
                          setDraft({ ...draft, hero: { ...draft.hero, stats: next } });
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">Section Labels</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Eyebrow"
                    value={draft.projectsSection.eyebrow}
                    onChange={(eyebrow) =>
                      setDraft({
                        ...draft,
                        projectsSection: { ...draft.projectsSection, eyebrow },
                      })
                    }
                  />
                  <TextInput
                    label="Heading"
                    value={draft.projectsSection.heading}
                    onChange={(heading) =>
                      setDraft({
                        ...draft,
                        projectsSection: { ...draft.projectsSection, heading },
                      })
                    }
                  />
                  <TextInput
                    label="View All Button"
                    value={draft.projectsSection.viewAllLabel}
                    onChange={(viewAllLabel) =>
                      setDraft({
                        ...draft,
                        projectsSection: { ...draft.projectsSection, viewAllLabel },
                      })
                    }
                  />
                  <TextInput
                    label="Live Link Button"
                    value={draft.projectsSection.liveLinkLabel}
                    onChange={(liveLinkLabel) =>
                      setDraft({
                        ...draft,
                        projectsSection: { ...draft.projectsSection, liveLinkLabel },
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">
                  Projects ({draft.projectsSection.projects.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const nextNum = String(draft.projectsSection.projects.length + 1).padStart(
                      2,
                      '0',
                    );
                    setDraft({
                      ...draft,
                      projectsSection: {
                        ...draft.projectsSection,
                        projects: [
                          ...draft.projectsSection.projects,
                          {
                            id: createId('proj'),
                            index: nextNum,
                            title: 'New Project',
                            category: 'Product Design',
                            year: '2026',
                            role: 'Lead Designer',
                            client: 'Client Name',
                            summary: 'Short project summary shown inside the case study modal.',
                            description: 'Detailed project narrative, decisions, and outcomes.',
                            tools: ['Figma', 'Next.js'],
                            coverImage: DEFAULT_PLACEHOLDERS.project01,
                            coverImageAlt: 'Project cover image',
                            gallery: [],
                            liveUrl: 'https://example.com',
                            featured: true,
                          },
                        ],
                      },
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Project</span>
                </button>
              </div>

              <div className="space-y-4">
                {draft.projectsSection.projects.map((project, idx) => (
                  <div
                    key={project.id}
                    className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#262626]">
                      <div className="text-sm font-semibold text-[#F5F5F5] truncate">
                        {project.index} · {project.title}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label="Move up"
                          disabled={idx === 0}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              projectsSection: {
                                ...draft.projectsSection,
                                projects: moveItem(draft.projectsSection.projects, idx, -1),
                              },
                            })
                          }
                          className="p-1.5 rounded-lg border border-[#262626] bg-[#0E0E0E] text-[#A3A3A3] hover:text-white disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move down"
                          disabled={idx === draft.projectsSection.projects.length - 1}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              projectsSection: {
                                ...draft.projectsSection,
                                projects: moveItem(draft.projectsSection.projects, idx, 1),
                              },
                            })
                          }
                          className="p-1.5 rounded-lg border border-[#262626] bg-[#0E0E0E] text-[#A3A3A3] hover:text-white disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete project"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              projectsSection: {
                                ...draft.projectsSection,
                                projects: draft.projectsSection.projects.filter(
                                  (p) => p.id !== project.id,
                                ),
                              },
                            })
                          }
                          className="p-1.5 rounded-lg border border-[#262626] bg-[#0E0E0E] text-red-400 hover:bg-red-950/50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <TextInput
                        label="Index"
                        value={project.index}
                        onChange={(index) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, index };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                      <TextInput
                        label="Title"
                        value={project.title}
                        onChange={(title) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, title };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                      <TextInput
                        label="Category"
                        value={project.category}
                        onChange={(category) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, category };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <TextInput
                        label="Year"
                        value={project.year}
                        onChange={(year) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, year };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                      <TextInput
                        label="Role"
                        value={project.role}
                        onChange={(role) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, role };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                      <TextInput
                        label="Client"
                        value={project.client}
                        onChange={(client) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, client };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                    </div>

                    <TextInput
                      label="Summary"
                      value={project.summary}
                      onChange={(summary) => {
                        const next = [...draft.projectsSection.projects];
                        next[idx] = { ...project, summary };
                        setDraft({
                          ...draft,
                          projectsSection: { ...draft.projectsSection, projects: next },
                        });
                      }}
                    />

                    <TextArea
                      label="Case Study Description"
                      rows={3}
                      value={project.description}
                      onChange={(description) => {
                        const next = [...draft.projectsSection.projects];
                        next[idx] = { ...project, description };
                        setDraft({
                          ...draft,
                          projectsSection: { ...draft.projectsSection, projects: next },
                        });
                      }}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <TextInput
                        label="Tools (comma-separated)"
                        value={project.tools.join(', ')}
                        onChange={(raw) => {
                          const tools = raw
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, tools };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                      <TextInput
                        label="Live URL"
                        value={project.liveUrl}
                        onChange={(liveUrl) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, liveUrl };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                      />
                    </div>

                    <ImageField
                      label="Cover Image (16:10)"
                      value={project.coverImage}
                      placeholderUrl={
                        DEFAULT_PLACEHOLDERS[
                          `project0${(idx % 6) + 1}` as keyof typeof DEFAULT_PLACEHOLDERS
                        ]
                      }
                      blobConnected={blobConnected}
                  uploadMode={blobUploadMode}
                      onChange={(coverImage) => {
                        const next = [...draft.projectsSection.projects];
                        next[idx] = { ...project, coverImage };
                        setDraft({
                          ...draft,
                          projectsSection: { ...draft.projectsSection, projects: next },
                        });
                      }}
                    />

                    <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D4] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={project.featured}
                        onChange={(e) => {
                          const next = [...draft.projectsSection.projects];
                          next[idx] = { ...project, featured: e.target.checked };
                          setDraft({
                            ...draft,
                            projectsSection: { ...draft.projectsSection, projects: next },
                          });
                        }}
                        className="accent-[var(--accent)] w-4 h-4 cursor-pointer"
                      />
                      <span>Feature in homepage grid</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: EDUCATION, SKILLS, PROCESS, QUOTE */}
          {activeTab === 'background' && (
            <div className="space-y-6">
              {/* Education */}
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#F5F5F5]">Education</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        threeColumnSection: {
                          ...draft.threeColumnSection,
                          education: [
                            ...draft.threeColumnSection.education,
                            {
                              id: createId('edu'),
                              period: '2024',
                              degree: 'Program or Degree',
                              institution: 'Institution Name',
                              detail: '',
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1E1E1E] border border-[#262626] px-2.5 py-1 text-xs text-[#F5F5F5] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>

                {draft.threeColumnSection.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="rounded-lg bg-[#0E0E0E] border border-[#262626] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#A3A3A3]">#{idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              threeColumnSection: {
                                ...draft.threeColumnSection,
                                education: moveItem(
                                  draft.threeColumnSection.education,
                                  idx,
                                  -1,
                                ),
                              },
                            })
                          }
                          className="p-1 text-[#A3A3A3] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.threeColumnSection.education.length - 1}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              threeColumnSection: {
                                ...draft.threeColumnSection,
                                education: moveItem(
                                  draft.threeColumnSection.education,
                                  idx,
                                  1,
                                ),
                              },
                            })
                          }
                          className="p-1 text-[#A3A3A3] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              threeColumnSection: {
                                ...draft.threeColumnSection,
                                education: draft.threeColumnSection.education.filter(
                                  (e) => e.id !== edu.id,
                                ),
                              },
                            })
                          }
                          className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <TextInput
                        label="Period"
                        value={edu.period}
                        onChange={(period) => {
                          const next = [...draft.threeColumnSection.education];
                          next[idx] = { ...edu, period };
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              education: next,
                            },
                          });
                        }}
                      />
                      <TextInput
                        label="Institution"
                        value={edu.institution}
                        onChange={(institution) => {
                          const next = [...draft.threeColumnSection.education];
                          next[idx] = { ...edu, institution };
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              education: next,
                            },
                          });
                        }}
                      />
                    </div>
                    <TextInput
                      label="Degree"
                      value={edu.degree}
                      onChange={(degree) => {
                        const next = [...draft.threeColumnSection.education];
                        next[idx] = { ...edu, degree };
                        setDraft({
                          ...draft,
                          threeColumnSection: {
                            ...draft.threeColumnSection,
                            education: next,
                          },
                        });
                      }}
                    />
                    <TextInput
                      label="Detail"
                      value={edu.detail}
                      onChange={(detail) => {
                        const next = [...draft.threeColumnSection.education];
                        next[idx] = { ...edu, detail };
                        setDraft({
                          ...draft,
                          threeColumnSection: {
                            ...draft.threeColumnSection,
                            education: next,
                          },
                        });
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Skills */}
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#F5F5F5]">Core Skills</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        threeColumnSection: {
                          ...draft.threeColumnSection,
                          skills: [
                            ...draft.threeColumnSection.skills,
                            { id: createId('sk'), name: 'New Skill', category: '' },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1E1E1E] border border-[#262626] px-2.5 py-1 text-xs text-[#F5F5F5] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>

                <div className="space-y-2">
                  {draft.threeColumnSection.skills.map((skill, idx) => (
                    <div key={skill.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={skill.name}
                        onChange={(e) => {
                          const next = [...draft.threeColumnSection.skills];
                          next[idx] = { ...skill, name: e.target.value };
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              skills: next,
                            },
                          });
                        }}
                        className="flex-1 rounded-lg border border-[#262626] bg-[#0E0E0E] px-3 py-1.5 text-sm text-[#F5F5F5] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              skills: moveItem(draft.threeColumnSection.skills, idx, -1),
                            },
                          })
                        }
                        className="p-1.5 rounded-lg border border-[#262626] bg-[#0E0E0E] text-[#A3A3A3] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.threeColumnSection.skills.length - 1}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              skills: moveItem(draft.threeColumnSection.skills, idx, 1),
                            },
                          })
                        }
                        className="p-1.5 rounded-lg border border-[#262626] bg-[#0E0E0E] text-[#A3A3A3] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              skills: draft.threeColumnSection.skills.filter(
                                (s) => s.id !== skill.id,
                              ),
                            },
                          })
                        }
                        className="p-1.5 rounded-lg border border-[#262626] bg-[#0E0E0E] text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Work Process */}
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#F5F5F5]">Work Process</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        threeColumnSection: {
                          ...draft.threeColumnSection,
                          processSteps: [
                            ...draft.threeColumnSection.processSteps,
                            {
                              id: createId('proc'),
                              number: String(
                                draft.threeColumnSection.processSteps.length + 1,
                              ).padStart(2, '0'),
                              title: 'New Step',
                              description: 'Describe this stage of your engagement.',
                              icon: 'sparkles',
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1E1E1E] border border-[#262626] px-2.5 py-1 text-xs text-[#F5F5F5] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>

                {draft.threeColumnSection.processSteps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="rounded-lg bg-[#0E0E0E] border border-[#262626] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#A3A3A3]">
                        {step.number} · {step.title}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              threeColumnSection: {
                                ...draft.threeColumnSection,
                                processSteps: moveItem(
                                  draft.threeColumnSection.processSteps,
                                  idx,
                                  -1,
                                ),
                              },
                            })
                          }
                          className="p-1 text-[#A3A3A3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            idx === draft.threeColumnSection.processSteps.length - 1
                          }
                          onClick={() =>
                            setDraft({
                              ...draft,
                              threeColumnSection: {
                                ...draft.threeColumnSection,
                                processSteps: moveItem(
                                  draft.threeColumnSection.processSteps,
                                  idx,
                                  1,
                                ),
                              },
                            })
                          }
                          className="p-1 text-[#A3A3A3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              threeColumnSection: {
                                ...draft.threeColumnSection,
                                processSteps:
                                  draft.threeColumnSection.processSteps.filter(
                                    (s) => s.id !== step.id,
                                  ),
                              },
                            })
                          }
                          className="p-1 text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <TextInput
                        label="Number"
                        value={step.number}
                        onChange={(number) => {
                          const next = [...draft.threeColumnSection.processSteps];
                          next[idx] = { ...step, number };
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              processSteps: next,
                            },
                          });
                        }}
                      />
                      <TextInput
                        label="Title"
                        value={step.title}
                        onChange={(title) => {
                          const next = [...draft.threeColumnSection.processSteps];
                          next[idx] = { ...step, title };
                          setDraft({
                            ...draft,
                            threeColumnSection: {
                              ...draft.threeColumnSection,
                              processSteps: next,
                            },
                          });
                        }}
                      />
                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium text-[#D4D4D4]">Icon</span>
                        <select
                          value={step.icon}
                          onChange={(e) => {
                            const next = [...draft.threeColumnSection.processSteps];
                            next[idx] = {
                              ...step,
                              icon: e.target.value as ProcessIconKey,
                            };
                            setDraft({
                              ...draft,
                              threeColumnSection: {
                                ...draft.threeColumnSection,
                                processSteps: next,
                              },
                            });
                          }}
                          className="w-full rounded-lg border border-[#262626] bg-[#141414] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[var(--accent)] focus:outline-none"
                        >
                          {PROCESS_ICON_KEYS.map((key) => (
                            <option key={key} value={key}>
                              {key}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <TextArea
                      label="Description"
                      rows={2}
                      value={step.description}
                      onChange={(description) => {
                        const next = [...draft.threeColumnSection.processSteps];
                        next[idx] = { ...step, description };
                        setDraft({
                          ...draft,
                          threeColumnSection: {
                            ...draft.threeColumnSection,
                            processSteps: next,
                          },
                        });
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Quote Card */}
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">Accent Quote Card</h2>
                <TextInput
                  label="Eyebrow"
                  value={draft.threeColumnSection.quoteCard.eyebrow}
                  onChange={(eyebrow) =>
                    setDraft({
                      ...draft,
                      threeColumnSection: {
                        ...draft.threeColumnSection,
                        quoteCard: { ...draft.threeColumnSection.quoteCard, eyebrow },
                      },
                    })
                  }
                />
                <TextArea
                  label="Quote"
                  value={draft.threeColumnSection.quoteCard.quote}
                  onChange={(quote) =>
                    setDraft({
                      ...draft,
                      threeColumnSection: {
                        ...draft.threeColumnSection,
                        quoteCard: { ...draft.threeColumnSection.quoteCard, quote },
                      },
                    })
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label="Signature (Caveat)"
                    value={draft.threeColumnSection.quoteCard.signature}
                    onChange={(signature) =>
                      setDraft({
                        ...draft,
                        threeColumnSection: {
                          ...draft.threeColumnSection,
                          quoteCard: { ...draft.threeColumnSection.quoteCard, signature },
                        },
                      })
                    }
                  />
                  <TextInput
                    label="Role Label"
                    value={draft.threeColumnSection.quoteCard.roleLabel}
                    onChange={(roleLabel) =>
                      setDraft({
                        ...draft,
                        threeColumnSection: {
                          ...draft.threeColumnSection,
                          quoteCard: { ...draft.threeColumnSection.quoteCard, roleLabel },
                        },
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label="CTA Label"
                    value={draft.threeColumnSection.quoteCard.ctaLabel}
                    onChange={(ctaLabel) =>
                      setDraft({
                        ...draft,
                        threeColumnSection: {
                          ...draft.threeColumnSection,
                          quoteCard: { ...draft.threeColumnSection.quoteCard, ctaLabel },
                        },
                      })
                    }
                  />
                  <TextInput
                    label="CTA URL"
                    value={draft.threeColumnSection.quoteCard.ctaUrl}
                    onChange={(ctaUrl) =>
                      setDraft({
                        ...draft,
                        threeColumnSection: {
                          ...draft.threeColumnSection,
                          quoteCard: { ...draft.threeColumnSection.quoteCard, ctaUrl },
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: CONTACT & SOCIALS */}
          {activeTab === 'contact' && (
            <div className="space-y-6">
              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <h2 className="text-sm font-semibold text-[#F5F5F5]">Contact Details</h2>
                <TextInput
                  label="Heading"
                  value={draft.contactSection.heading}
                  onChange={(heading) =>
                    setDraft({
                      ...draft,
                      contactSection: { ...draft.contactSection, heading },
                    })
                  }
                />
                <TextArea
                  label="Description"
                  value={draft.contactSection.description}
                  onChange={(description) =>
                    setDraft({
                      ...draft,
                      contactSection: { ...draft.contactSection, description },
                    })
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label="Button Label"
                    value={draft.contactSection.availabilityButtonLabel}
                    onChange={(availabilityButtonLabel) =>
                      setDraft({
                        ...draft,
                        contactSection: {
                          ...draft.contactSection,
                          availabilityButtonLabel,
                        },
                      })
                    }
                  />
                  <TextInput
                    label="Button URL"
                    value={draft.contactSection.availabilityButtonUrl}
                    onChange={(availabilityButtonUrl) =>
                      setDraft({
                        ...draft,
                        contactSection: {
                          ...draft.contactSection,
                          availabilityButtonUrl,
                        },
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label="Email"
                    value={draft.contactSection.email}
                    onChange={(email) =>
                      setDraft({
                        ...draft,
                        contactSection: { ...draft.contactSection, email },
                      })
                    }
                  />
                  <TextInput
                    label="Phone"
                    value={draft.contactSection.phone}
                    onChange={(phone) =>
                      setDraft({
                        ...draft,
                        contactSection: { ...draft.contactSection, phone },
                      })
                    }
                  />
                  <TextInput
                    label="Website Display"
                    value={draft.contactSection.websiteDisplay}
                    onChange={(websiteDisplay) =>
                      setDraft({
                        ...draft,
                        contactSection: { ...draft.contactSection, websiteDisplay },
                      })
                    }
                  />
                  <TextInput
                    label="Website URL"
                    value={draft.contactSection.websiteUrl}
                    onChange={(websiteUrl) =>
                      setDraft({
                        ...draft,
                        contactSection: { ...draft.contactSection, websiteUrl },
                      })
                    }
                  />
                </div>
                <TextInput
                  label="Location"
                  value={draft.contactSection.location}
                  onChange={(location) =>
                    setDraft({
                      ...draft,
                      contactSection: { ...draft.contactSection, location },
                    })
                  }
                />
                <ImageField
                  label="Workspace Image"
                  value={draft.contactSection.workspaceImage}
                  placeholderUrl={DEFAULT_PLACEHOLDERS.workspace}
                  blobConnected={blobConnected}
                  uploadMode={blobUploadMode}
                  onChange={(workspaceImage) =>
                    setDraft({
                      ...draft,
                      contactSection: { ...draft.contactSection, workspaceImage },
                    })
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label="Overlay Title"
                    value={draft.contactSection.workspaceOverlayTitle}
                    onChange={(workspaceOverlayTitle) =>
                      setDraft({
                        ...draft,
                        contactSection: {
                          ...draft.contactSection,
                          workspaceOverlayTitle,
                        },
                      })
                    }
                  />
                  <TextInput
                    label="Overlay Subtitle"
                    value={draft.contactSection.workspaceOverlaySubtitle}
                    onChange={(workspaceOverlaySubtitle) =>
                      setDraft({
                        ...draft,
                        contactSection: {
                          ...draft.contactSection,
                          workspaceOverlaySubtitle,
                        },
                      })
                    }
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[#141414] border border-[#262626] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-[#F5F5F5]">Social Links</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        contactSection: {
                          ...draft.contactSection,
                          socials: [
                            ...draft.contactSection.socials,
                            {
                              id: createId('soc'),
                              label: 'Platform',
                              handle: '@handle',
                              url: 'https://example.com',
                            },
                          ],
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1E1E1E] border border-[#262626] px-2.5 py-1 text-xs text-[#F5F5F5] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>

                {draft.contactSection.socials.map((social, idx) => (
                  <div
                    key={social.id}
                    className="rounded-lg bg-[#0E0E0E] border border-[#262626] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#A3A3A3]">{social.label}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              contactSection: {
                                ...draft.contactSection,
                                socials: moveItem(draft.contactSection.socials, idx, -1),
                              },
                            })
                          }
                          className="p-1 text-[#A3A3A3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.contactSection.socials.length - 1}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              contactSection: {
                                ...draft.contactSection,
                                socials: moveItem(draft.contactSection.socials, idx, 1),
                              },
                            })
                          }
                          className="p-1 text-[#A3A3A3] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              contactSection: {
                                ...draft.contactSection,
                                socials: draft.contactSection.socials.filter(
                                  (s) => s.id !== social.id,
                                ),
                              },
                            })
                          }
                          className="p-1 text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <TextInput
                        label="Label"
                        value={social.label}
                        onChange={(label) => {
                          const next = [...draft.contactSection.socials];
                          next[idx] = { ...social, label };
                          setDraft({
                            ...draft,
                            contactSection: { ...draft.contactSection, socials: next },
                          });
                        }}
                      />
                      <TextInput
                        label="Handle"
                        value={social.handle}
                        onChange={(handle) => {
                          const next = [...draft.contactSection.socials];
                          next[idx] = { ...social, handle };
                          setDraft({
                            ...draft,
                            contactSection: { ...draft.contactSection, socials: next },
                          });
                        }}
                      />
                      <TextInput
                        label="URL"
                        value={social.url}
                        onChange={(url) => {
                          const next = [...draft.contactSection.socials];
                          next[idx] = { ...social, url };
                          setDraft({
                            ...draft,
                            contactSection: { ...draft.contactSection, socials: next },
                          });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Preview Pane */}
        {showPreview && (
          <div className="xl:col-span-7 bg-[#060606] overflow-y-auto xl:max-h-[calc(100vh-110px)]">
            <div className="border-b border-[#1E1E1E] px-4 py-2 text-[11px] font-medium text-[#737373] bg-[#0B0B0B]">
              Live Preview
            </div>
            <div className="origin-top">
              <PortfolioView data={draft} isPreview />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
