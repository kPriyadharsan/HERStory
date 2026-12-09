import {
  AlertCircle,
  ArrowLeft,
  Check,
  ExternalLink,
  Film,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Layers,
  Menu,
  Music,
  Palette,
  Save,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AssetPickerModal } from '../features/studio/AssetPickerModal.jsx';
import { AnimationsEditorPanel } from '../features/studio/panels/AnimationsEditorPanel.jsx';
import { ChaptersEditorPanel } from '../features/studio/panels/ChaptersEditorPanel.jsx';
import { EndingEditorPanel } from '../features/studio/panels/EndingEditorPanel.jsx';
import { GalleryEditorPanel } from '../features/studio/panels/GalleryEditorPanel.jsx';
import { GeneralInfoPanel } from '../features/studio/panels/GeneralInfoPanel.jsx';
import { HeroEditorPanel } from '../features/studio/panels/HeroEditorPanel.jsx';
import { MusicEditorPanel } from '../features/studio/panels/MusicEditorPanel.jsx';
import { PublishingPanel } from '../features/studio/panels/PublishingPanel.jsx';
import { ThemeEditorPanel } from '../features/studio/panels/ThemeEditorPanel.jsx';
import { useExperienceEditor } from '../hooks/useExperienceEditor.js';

const STUDIO_SECTIONS = [
  { id: 'general', label: 'General information', icon: Type },
  { id: 'hero', label: 'Hero settings', icon: Layers },
  { id: 'chapters', label: 'Chapters', icon: Film },
  { id: 'gallery', label: 'Photo gallery', icon: ImageIcon },
  { id: 'music', label: 'Music', icon: Music },
  { id: 'animations', label: 'Animations', icon: Sparkles },
  { id: 'theme', label: 'Theme and typography', icon: Palette },
  { id: 'ending', label: 'Ending screen', icon: Sparkles },
  { id: 'publishing', label: 'Publishing', icon: Globe },
];

export function StudioPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('general');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false);

  const {
    experience,
    assets,
    assetRegistry,
    loading,
    saving,
    isDirty,
    loadError,
    saveError,
    validation,
    applyExperienceUpdate,
    patchSection,
    addUploadedAsset,
    replaceAssetInList,
    removeAssetById,
    saveNow,
  } = useExperienceEditor(id);

  // Ctrl+S / Cmd+S shortcut
  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (experience && !saving) {
          saveNow();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [experience, saveNow, saving]);

  const handlePreview = async () => {
    if (isDirty) {
      const saved = await saveNow();
      if (!saved) return;
    }
    navigate(`/preview/${id}`);
  };

  const handleSaveAndPublish = async () => {
    if (!experience) return;
    const publishedState = {
      ...experience,
      publishing: {
        ...(experience.publishing || {}),
        status: 'published',
        isPublic: true,
      },
    };
    applyExperienceUpdate(publishedState);
    await saveNow(publishedState);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-3xl uppercase text-[#F5E027]">
            OURSTORY STUDIO
          </p>
          <p className="font-ui text-[10px] uppercase tracking-[0.24em] text-[#8E8C88]">
            Loading Experience Workspace...
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !experience) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-white/15 bg-[#0D0D0F] p-8 space-y-4 text-center">
          <p className="font-display text-3xl uppercase text-[#F5E027]">
            Unable to Open Studio
          </p>
          <p className="font-ui text-xs text-red-300">
            {loadError || 'Experience not found.'}
          </p>
          <Link
            to="/dashboard"
            className="inline-block px-5 py-2.5 bg-[#F5E027] text-[#080808] font-ui text-xs uppercase tracking-[0.18em] font-semibold"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F3EE] flex flex-col">
      {/* Sticky Studio Top Bar */}
      <header className="h-[54px] border-b border-white/10 bg-[#0D0D0F] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label="Toggle studio sidebar"
            className="lg:hidden p-1.5 border border-white/15 text-[#F5F3EE] cursor-pointer"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88] hover:text-[#F5E027] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>

          <span className="text-white/20">/</span>

          <h1 className="font-serif-editorial text-lg sm:text-xl text-[#F5F3EE] truncate">
            {experience.title}
          </h1>

          <span
            className={`hidden sm:inline px-2 py-0.5 font-ui text-[9px] uppercase tracking-[0.18em] border shrink-0 ${
              experience.publishing?.status === 'published'
                ? 'border-[#F5E027]/60 text-[#F5E027]'
                : 'border-white/15 text-[#8E8C88]'
            }`}
          >
            {experience.publishing?.status === 'published' ? 'Published' : 'Draft'}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span className="hidden md:inline font-ui text-[10px] uppercase tracking-[0.18em] text-[#8E8C88]">
            {saving ? 'Saving...' : isDirty ? 'Unsaved changes' : 'All changes saved'}
          </span>

          <button
            type="button"
            onClick={() => setMediaLibraryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Media Library ({assets.length})</span>
          </button>

          <button
            type="button"
            onClick={() => saveNow()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F5E027] text-[#080808] font-ui text-[10px] uppercase tracking-[0.18em] font-semibold disabled:opacity-50 cursor-pointer"
          >
            {isDirty || saving ? (
              <Save className="w-3.5 h-3.5" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            <span>{saving ? 'Saving' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={handlePreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-white/15 font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5F3EE] hover:border-[#F5E027] hover:text-[#F5E027] transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Left Navigation Sidebar */}
        <aside
          className={`${
            mobileNavOpen ? 'fixed inset-y-[54px] left-0 z-20 block' : 'hidden'
          } lg:block w-64 shrink-0 border-r border-white/10 bg-[#0D0D0F] p-4 space-y-1.5 overflow-y-auto`}
        >
          <p className="px-3 py-2 font-ui text-[10px] uppercase tracking-[0.22em] text-[#8E8C88]">
            Experience Sections
          </p>

          {STUDIO_SECTIONS.map((section, idx) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => {
                  setActiveSection(section.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left border transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#F5E027]/70 bg-[#F5E027]/10 text-[#F5E027]'
                    : 'border-transparent text-[#F5F3EE]/80 hover:bg-white/[0.03] hover:text-[#F5F3EE]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="font-ui text-xs tracking-wide truncate">
                  {idx + 1}. {section.label}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Central Editor Area */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 overflow-y-auto">
          {saveError ? (
            <div className="mb-6 border border-red-400/45 bg-red-950/30 px-4 py-3 flex items-center gap-2.5 text-xs text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{saveError}</span>
            </div>
          ) : null}

          {!validation.valid && validation.errors.length > 0 ? (
            <div className="mb-6 border border-[#F5E027]/40 bg-[#F5E027]/8 px-4 py-3 text-xs text-[#F5F3EE] space-y-1">
              <p className="font-ui text-[10px] uppercase tracking-[0.18em] text-[#F5E027]">
                Validation Notice
              </p>
              <p>{validation.errors[0]}</p>
            </div>
          ) : null}

          {activeSection === 'general' ? (
            <GeneralInfoPanel
              experience={experience}
              onChange={applyExperienceUpdate}
              onPatchSection={patchSection}
            />
          ) : null}

          {activeSection === 'hero' ? (
            <HeroEditorPanel
              experience={experience}
              assets={assets}
              assetRegistry={assetRegistry}
              onChange={applyExperienceUpdate}
              onPatchSection={patchSection}
              onAssetUploaded={addUploadedAsset}
              onAssetReplaced={replaceAssetInList}
              onDeleteAsset={removeAssetById}
            />
          ) : null}

          {activeSection === 'chapters' ? (
            <ChaptersEditorPanel
              experience={experience}
              assets={assets}
              assetRegistry={assetRegistry}
              onChange={applyExperienceUpdate}
              onAssetUploaded={addUploadedAsset}
              onAssetReplaced={replaceAssetInList}
              onDeleteAsset={removeAssetById}
            />
          ) : null}

          {activeSection === 'gallery' ? (
            <GalleryEditorPanel
              experience={experience}
              assets={assets}
              assetRegistry={assetRegistry}
              onChange={applyExperienceUpdate}
              onAssetUploaded={addUploadedAsset}
              onAssetReplaced={replaceAssetInList}
              onDeleteAsset={removeAssetById}
            />
          ) : null}

          {activeSection === 'music' ? (
            <MusicEditorPanel
              experience={experience}
              assets={assets}
              onPatchSection={patchSection}
              onAssetUploaded={addUploadedAsset}
              onAssetReplaced={replaceAssetInList}
              onDeleteAsset={removeAssetById}
            />
          ) : null}

          {activeSection === 'animations' ? (
            <AnimationsEditorPanel
              experience={experience}
              onPatchSection={patchSection}
            />
          ) : null}

          {activeSection === 'theme' ? (
            <ThemeEditorPanel
              experience={experience}
              onChange={applyExperienceUpdate}
              onPatchSection={patchSection}
            />
          ) : null}

          {activeSection === 'ending' ? (
            <EndingEditorPanel
              experience={experience}
              assets={assets}
              assetRegistry={assetRegistry}
              onPatchSection={patchSection}
              onAssetUploaded={addUploadedAsset}
              onAssetReplaced={replaceAssetInList}
              onDeleteAsset={removeAssetById}
            />
          ) : null}

          {activeSection === 'publishing' ? (
            <PublishingPanel
              experience={experience}
              onPatchSection={patchSection}
              onSaveAndPublish={handleSaveAndPublish}
            />
          ) : null}
        </main>
      </div>

      <AssetPickerModal
        isOpen={mediaLibraryOpen}
        experienceId={experience.id}
        assets={assets}
        selectionMode={false}
        onAssetCreated={addUploadedAsset}
        onAssetReplaced={replaceAssetInList}
        onDeleteAsset={removeAssetById}
        onClose={() => setMediaLibraryOpen(false)}
      />
    </div>
  );
}

export default StudioPage;
