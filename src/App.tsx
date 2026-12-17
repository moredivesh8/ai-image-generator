import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  FolderKanban,
  Compass,
  ImagePlus,
  Library,
  Trash2,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronDown,
  Cpu,
  Download,
  RotateCcw,
  Sparkles,
  X,
  KeyRound,
} from 'lucide-react';
import { buildInitialGallery } from './data/galleryData';
import { ArtCategory, ArtworkItem, StudioNav } from './types';
import { GeneratorStudio } from './components/GeneratorStudio';
import { ImageEngineMode } from './utils/googleImagen';

const CATEGORIES: ArtCategory[] = [
  'All',
  'Cartoon',
  '3d Art',
  'Comic',
  'Wallpaper',
  'Pixel Art',
];

const LIVE_GALLERY_KEY = 'artistry_live_gallery_v1';
const SETTINGS_KEY = 'artistry_ai_settings_v1';

export default function App() {
  const [dataMode, setDataMode] = useState<'demo' | 'live'>('demo');
  const [activeNav, setActiveNav] = useState<StudioNav>('Explore');
  const [category, setCategory] = useState<ArtCategory>('All');
  const [search, setSearch] = useState('');

  const [demoArtworks, setDemoArtworks] = useState<ArtworkItem[]>(() => buildInitialGallery());
  const [liveArtworks, setLiveArtworks] = useState<ArtworkItem[]>(() => {
    try {
      const saved = localStorage.getItem(LIVE_GALLERY_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(LIVE_GALLERY_KEY, JSON.stringify(liveArtworks));
    } catch {
      // ignore
    }
  }, [liveArtworks]);

  const [inspectedArt, setInspectedArt] = useState<ArtworkItem | null>(null);
  const [remixPrompt, setRemixPrompt] = useState<string | undefined>(undefined);
  const [showEngineModal, setShowEngineModal] = useState(false);

  const [kaggleUrl, setKaggleUrl] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').kaggleUrl || '';
    } catch {
      return '';
    }
  });
  const [googleApiKey, setGoogleApiKey] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').googleApiKey || '';
    } catch {
      return '';
    }
  });
  const [engineMode, setEngineMode] = useState<ImageEngineMode>(() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}').engineMode || 'auto';
    } catch {
      return 'auto';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ kaggleUrl, googleApiKey, engineMode })
      );
    } catch {
      // ignore
    }
  }, [kaggleUrl, googleApiKey, engineMode]);

  const artworks = dataMode === 'demo' ? demoArtworks : liveArtworks;

  const visibleGallery = useMemo(() => {
    return artworks.filter((item) => {
      if (activeNav === 'Trash') {
        if (!item.trashed) return false;
      } else {
        if (item.trashed) return false;
        if (activeNav === 'Library' && !item.inLibrary) return false;
      }

      if (activeNav === 'Explore' && category !== 'All' && item.category !== category) {
        return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.prompt.toLowerCase().includes(q) ||
          item.checkpoint.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [artworks, activeNav, category, search]);

  const handleGenerated = (newItems: ArtworkItem[]) => {
    if (dataMode === 'demo') setDemoArtworks((prev) => [...newItems, ...prev]);
    else setLiveArtworks((prev) => [...newItems, ...prev]);
  };

  const toggleTrash = (id: string, trashed: boolean) => {
    if (dataMode === 'demo') {
      setDemoArtworks((prev) => prev.map((a) => (a.id === id ? { ...a, trashed } : a)));
    } else {
      setLiveArtworks((prev) => prev.map((a) => (a.id === id ? { ...a, trashed } : a)));
    }
    setInspectedArt(null);
  };

  const navPrimary: { label: StudioNav; icon: React.ReactNode }[] = [
    { label: 'Home', icon: <Home className="w-4 h-4" /> },
    { label: 'Projects', icon: <FolderKanban className="w-4 h-4" /> },
    { label: 'Explore', icon: <Compass className="w-4 h-4" /> },
    { label: 'AI Image Generate', icon: <ImagePlus className="w-4 h-4" /> },
  ];

  const navSecondary: { label: StudioNav; icon: React.ReactNode }[] = [
    { label: 'Library', icon: <Library className="w-4 h-4" /> },
    { label: 'Trash', icon: <Trash2 className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#F4F4F5] flex">
      <aside className="hidden lg:flex w-60 shrink-0 bg-[#141417] border-r border-zinc-800/80 flex-col justify-between p-4">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="artLogo" x1="0" y1="0" x2="24" y2="24">
                  <stop offset="0%" stopColor="#A855F7" />
                  <stop offset="50%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#FBBF24" />
                </linearGradient>
              </defs>
              <path d="M12 2L22 20H2L12 2Z" fill="url(#artLogo)" />
              <path d="M12 8L17 18H7L12 8Z" fill="#141417" />
            </svg>
            <span className="text-sm font-bold tracking-wider text-white">ARTISTRY.AI</span>
          </div>

          <nav className="space-y-1">
            {navPrimary.map((item) => {
              const active = activeNav === item.label;
              return (
                <button
                  key={item.label}
                  onClick={() => setActiveNav(item.label)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-white text-zinc-950 font-semibold shadow-md'
                      : 'text-zinc-400 hover:text-white hover:bg-[#1E1E22]'
                  }`}
                >
                  <span className={active ? 'text-orange-500' : 'text-zinc-500'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-zinc-800/80 pt-3 space-y-1">
            {navSecondary.map((item) => {
              const active = activeNav === item.label;
              return (
                <button
                  key={item.label}
                  onClick={() => setActiveNav(item.label)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-white text-zinc-950 font-semibold shadow-md'
                      : 'text-zinc-400 hover:text-white hover:bg-[#1E1E22]'
                  }`}
                >
                  <span className={active ? 'text-orange-500' : 'text-zinc-500'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-[#1B1B1F] border border-zinc-800 text-center space-y-2.5">
            <div className="w-8 h-8 rounded-full bg-orange-500/15 border border-orange-500/30 mx-auto flex items-center justify-center text-orange-400">
              <Cpu className="w-4 h-4" />
            </div>
            <div className="text-xs font-semibold text-white">
              {googleApiKey.trim()
                ? 'Google AI Connected'
                : kaggleUrl
                ? 'Kaggle GPU Connected'
                : 'AI Compute Engines'}
            </div>
            <p className="text-[11px] text-zinc-400 leading-snug">
              Use Google Imagen / Gemini API or connect your Kaggle T4 Diffusers server.
            </p>
            <button
              onClick={() => setShowEngineModal(true)}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-[#FF5C28] to-[#F97316] hover:opacity-95 text-xs font-semibold text-white transition-opacity"
            >
              Configure AI Engine
            </button>
          </div>

          <div className="space-y-1 pt-2 border-t border-zinc-800/80">
            <button
              onClick={() => setActiveNav('Settings')}
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs text-zinc-400 hover:text-white hover:bg-[#1E1E22]"
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </button>
            <button
              onClick={() =>
                dataMode === 'demo'
                  ? setDemoArtworks(buildInitialGallery())
                  : setLiveArtworks([])
              }
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs text-zinc-400 hover:text-white hover:bg-[#1E1E22]"
            >
              <LogOut className="w-4 h-4" />
              <span>Reset {dataMode === 'demo' ? 'Demo' : 'Live'}</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-6 py-4 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#161619] border border-zinc-800 w-56 sm:w-72">
              <Search className="w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for arts"
                className="bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 outline-none flex-1"
              />
            </div>

            {/* Demo Gallery vs Live Studio Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl bg-[#161619] border border-zinc-800">
              <button
                onClick={() => setDataMode('demo')}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  dataMode === 'demo'
                    ? 'bg-orange-500/20 text-orange-300 border border-orange-500/35'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Demo Gallery
              </button>
              <button
                onClick={() => setDataMode('live')}
                className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  dataMode === 'live'
                    ? 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Live Studio
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              onClick={() => setShowEngineModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#161619] border border-zinc-800 text-xs text-orange-300 hover:bg-zinc-800"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{googleApiKey.trim() ? 'Google AI Ready' : 'Google API'}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-400 to-rose-500 flex items-center justify-center text-xs font-bold text-white">
                DM
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-white">Divesh More</div>
                <div className="text-[10px] text-zinc-400">moredivesh8@gmail.com</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
            </div>

            <button className="relative p-2 rounded-xl bg-[#161619] border border-zinc-800 text-zinc-400 hover:text-white">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-orange-500" />
            </button>
          </div>
        </header>

        <div className="flex lg:hidden gap-2 px-6 py-2.5 overflow-x-auto border-b border-zinc-800/80">
          {[...navPrimary, ...navSecondary].map((item) => (
            <button
              key={item.label}
              onClick={() => setActiveNav(item.label)}
              className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap ${
                activeNav === item.label
                  ? 'bg-white text-zinc-950 font-semibold'
                  : 'text-zinc-400 bg-[#161619]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-6 space-y-6">
          {activeNav === 'AI Image Generate' ? (
            <GeneratorStudio
              kaggleUrl={kaggleUrl}
              googleApiKey={googleApiKey}
              engineMode={engineMode}
              setEngineMode={setEngineMode}
              initialPrompt={remixPrompt}
              onGenerated={handleGenerated}
              onOpenKaggleModal={() => setShowEngineModal(true)}
            />
          ) : activeNav === 'Settings' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#161619] border border-zinc-800 p-6 space-y-4">
                <h2 className="text-base font-semibold text-white">
                  Google AI (Imagen 3 & Gemini) Key
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Paste your Google AI Studio API key to refine prompts with Gemini and generate real images with Imagen 3 / Gemini Image.
                </p>
                <input
                  type="password"
                  value={googleApiKey}
                  onChange={(e) => setGoogleApiKey(e.target.value)}
                  placeholder="AIza... (Google AI Studio API Key)"
                  className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-mono text-zinc-100 outline-none"
                />
              </div>

              <div className="rounded-2xl bg-[#161619] border border-zinc-800 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-white">
                    Kaggle GPU Diffusers Server
                  </h2>
                  <a
                    href="/kaggle/artistry_sd_ip_adapter_kaggle.ipynb"
                    download="artistry_sd_ip_adapter_kaggle.ipynb"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF5C28] hover:bg-orange-500 text-xs font-semibold text-white"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Notebook (.ipynb)
                  </a>
                </div>
                <input
                  type="url"
                  value={kaggleUrl}
                  onChange={(e) => setKaggleUrl(e.target.value)}
                  placeholder="https://xxxx.trycloudflare.com"
                  className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-mono text-zinc-100 outline-none"
                />
                <ol className="list-decimal list-inside space-y-1.5 text-xs text-zinc-400 bg-[#0E0E10] p-4 rounded-xl border border-zinc-800">
                  <li>Download <code className="text-orange-300">artistry_sd_ip_adapter_kaggle.ipynb</code> above.</li>
                  <li>Open <strong className="text-white">kaggle.com</strong> → New Notebook → File → Import Notebook.</li>
                  <li>Enable <strong className="text-white">Accelerator: GPU T4 x2</strong> and <strong className="text-white">Internet: On</strong>.</li>
                  <li>Click <strong className="text-white">Run All</strong> and paste the printed <code className="text-orange-300">https://*.trycloudflare.com</code> URL above.</li>
                </ol>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-3">
                  <h1 className="text-xl font-semibold text-white">
                    {activeNav === 'Explore' || activeNav === 'Home'
                      ? 'Explore Endless Creativity'
                      : activeNav === 'Projects'
                      ? 'Character & World Projects'
                      : activeNav}
                  </h1>

                  <div className="flex flex-wrap items-center gap-2">
                    {CATEGORIES.map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          onClick={() => {
                            setCategory(cat);
                            if (activeNav === 'Home') setActiveNav('Explore');
                          }}
                          className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#FF5C28] text-white shadow-md shadow-orange-950/40'
                              : 'bg-[#18181C] text-zinc-400 hover:text-white border border-zinc-800'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={() => setActiveNav('AI Image Generate')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF5C28] to-[#F97316] text-xs font-semibold text-white shadow-lg shadow-orange-950/40"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Open Generator Studio</span>
                </button>
              </div>

              {visibleGallery.length === 0 ? (
                <div className="py-20 text-center space-y-3 border border-dashed border-zinc-800 rounded-2xl">
                  <div className="text-sm text-zinc-300">
                    {dataMode === 'live'
                      ? 'Your Live Studio library is empty.'
                      : `No artworks in ${activeNav}.`}
                  </div>
                  <button
                    onClick={() => setActiveNav('AI Image Generate')}
                    className="px-4 py-2 rounded-xl bg-[#FF5C28] text-xs font-semibold text-white"
                  >
                    Generate Your First Image
                  </button>
                </div>
              ) : (
                <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 space-y-4">
                  {visibleGallery.map((art) => (
                    <div
                      key={art.id}
                      onClick={() => setInspectedArt(art)}
                      className="break-inside-avoid group relative rounded-2xl overflow-hidden bg-[#161619] border border-zinc-800/80 hover:border-orange-500/50 cursor-pointer transition-all"
                    >
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                        <div className="text-xs font-semibold text-white">{art.title}</div>
                        <div className="text-[10px] font-mono text-orange-300 mt-0.5">
                          {art.engine} · Seed {art.seed}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {inspectedArt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setInspectedArt(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-[#161619] border border-zinc-800 overflow-hidden grid grid-cols-1 md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-black flex items-center justify-center">
              <img
                src={inspectedArt.imageUrl}
                alt={inspectedArt.title}
                className="w-full max-h-[460px] object-contain"
              />
            </div>

            <div className="p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-white">{inspectedArt.title}</h3>
                    <div className="text-xs font-mono text-orange-300">
                      {inspectedArt.engine}
                    </div>
                  </div>
                  <button
                    onClick={() => setInspectedArt(null)}
                    className="p-1 rounded-lg text-zinc-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-[#0E0E10] border border-zinc-800 text-xs text-zinc-300 leading-relaxed">
                  {inspectedArt.prompt}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-xl bg-[#0E0E10]">
                    <div className="text-[10px] text-zinc-500">SEED</div>
                    <div className="text-white">{inspectedArt.seed}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#0E0E10]">
                    <div className="text-[10px] text-zinc-500">STEPS / CFG</div>
                    <div className="text-white">
                      {inspectedArt.steps} / {inspectedArt.cfgScale}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => {
                    setRemixPrompt(inspectedArt.prompt);
                    setInspectedArt(null);
                    setActiveNav('AI Image Generate');
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#FF5C28] hover:bg-orange-500 text-xs font-semibold text-white"
                >
                  Remix Prompt
                </button>
                <a
                  href={inspectedArt.imageUrl}
                  download={`artistry-${inspectedArt.seed}.png`}
                  className="py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-white inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> PNG
                </a>
                <button
                  onClick={() => toggleTrash(inspectedArt.id, !inspectedArt.trashed)}
                  className="py-2 px-3 rounded-xl bg-zinc-800 hover:bg-rose-500/20 text-xs text-rose-300 inline-flex items-center gap-1"
                >
                  {inspectedArt.trashed ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" /> Restore
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" /> Trash
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEngineModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowEngineModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#161619] border border-zinc-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                AI Engine Configuration
              </h3>
              <button
                onClick={() => setShowEngineModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-zinc-300">
                Google AI Studio API Key (Imagen 3 + Gemini)
              </label>
              <input
                type="password"
                value={googleApiKey}
                onChange={(e) => setGoogleApiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white outline-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-medium text-zinc-300">
                  Kaggle T4 GPU Diffusers URL
                </label>
                <a
                  href="/kaggle/artistry_sd_ip_adapter_kaggle.ipynb"
                  download="artistry_sd_ip_adapter_kaggle.ipynb"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-300 hover:text-orange-200"
                >
                  <Download className="w-3 h-3" /> Download .ipynb
                </a>
              </div>
              <input
                type="url"
                value={kaggleUrl}
                onChange={(e) => setKaggleUrl(e.target.value)}
                placeholder="https://xxxx.trycloudflare.com"
                className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white outline-none"
              />
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-zinc-400 bg-[#0E0E10] p-3 rounded-xl border border-zinc-800">
                <li>Download the notebook above & import on <strong className="text-zinc-200">kaggle.com</strong>.</li>
                <li>Set <strong className="text-zinc-200">Accelerator: GPU T4 x2</strong> & <strong className="text-zinc-200">Internet: On</strong>.</li>
                <li>Click <strong className="text-zinc-200">Run All</strong> and paste the <code className="text-orange-300">trycloudflare.com</code> URL above.</li>
              </ol>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowEngineModal(false)}
                className="px-4 py-2 rounded-xl bg-[#FF5C28] text-xs font-semibold text-white"
              >
                Save & Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
