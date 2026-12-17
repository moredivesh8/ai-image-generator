import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Upload,
  Shuffle,
  Sliders,
  Layers,
  Wand2,
  Download,
  CheckCircle2,
  Cpu,
  KeyRound,
} from 'lucide-react';
import { ArtCategory, ArtworkItem, CheckpointId } from '../types';
import { renderProceduralArt } from '../utils/proceduralArt';
import {
  generateImagesWithGoogle,
  ImageEngineMode,
  refinePromptWithGoogle,
} from '../utils/googleImagen';

interface GeneratorStudioProps {
  kaggleUrl: string;
  googleApiKey: string;
  engineMode: ImageEngineMode;
  setEngineMode: (mode: ImageEngineMode) => void;
  initialPrompt?: string;
  onGenerated: (items: ArtworkItem[]) => void;
  onOpenKaggleModal: () => void;
}

const CHECKPOINTS: { id: CheckpointId; label: string; badge: string }[] = [
  { id: 'Lykon/dreamshaper-8', label: 'DreamShaper v8', badge: 'Character & Stylized' },
  { id: 'SG161222/Realistic_Vision_V5.1', label: 'Realistic Vision 5.1', badge: 'Photorealistic' },
  { id: 'stabilityai/sdxl-turbo', label: 'SDXL Turbo', badge: 'Fast 4-Step' },
  { id: 'cagliostrolab/animagine-xl-3.1', label: 'Animagine XL 3.1', badge: '3D / Anime' },
];

const PROMPT_ENHANCERS = [
  'cinematic volumetric rim lighting',
  '85mm f/1.4 shallow depth of field',
  'consistent facial anatomy, ultra crisp',
  'octane 3D subsurface scattering',
];

export const GeneratorStudio: React.FC<GeneratorStudioProps> = ({
  kaggleUrl,
  googleApiKey,
  engineMode,
  setEngineMode,
  initialPrompt,
  onGenerated,
  onOpenKaggleModal,
}) => {
  const [prompt, setPrompt] = useState(
    initialPrompt ||
      'Cyberpunk explorer standing on rainy neon rooftop, golden hour reflection, DreamShaper cinematic portrait'
  );
  const [negativePrompt, setNegativePrompt] = useState(
    'blurry, distorted face, extra fingers, lowres, watermark, bad anatomy'
  );
  const [checkpoint, setCheckpoint] = useState<CheckpointId>('Lykon/dreamshaper-8');
  const [category, setCategory] = useState<Exclude<ArtCategory, 'All'>>('3d Art');
  const [seed, setSeed] = useState<number>(428190);
  const [steps, setSteps] = useState<number>(28);
  const [cfgScale, setCfgScale] = useState<number>(7.5);
  const [batchSize, setBatchSize] = useState<number>(2);
  const [ipScale, setIpScale] = useState<number>(0.75);
  const [refImageDataUrl, setRefImageDataUrl] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [results, setResults] = useState<ArtworkItem[]>([]);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const refInput = useRef<HTMLInputElement>(null);

  const handleRefFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setRefImageDataUrl(String(reader.result));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const appendEnhancer = (phrase: string) => {
    if (!prompt.includes(phrase)) {
      setPrompt((p) => `${p.trim().replace(/,$/, '')}, ${phrase}`);
    }
  };

  const handleRefineWithGoogle = async () => {
    if (!googleApiKey.trim()) {
      onOpenKaggleModal();
      return;
    }
    setRefining(true);
    try {
      const refined = await refinePromptWithGoogle(googleApiKey, prompt);
      setPrompt(refined);
      setStatusNote('Prompt enhanced with Google Gemini API.');
    } catch (err) {
      setStatusNote(err instanceof Error ? err.message : 'Prompt refinement failed.');
    } finally {
      setRefining(false);
    }
  };

  const runGeneration = async () => {
    if (!prompt.trim() || generating) return;
    setGenerating(true);
    setCurrentStep(1);

    const produced: ArtworkItem[] = [];
    const wantGoogle =
      (engineMode === 'google' || (engineMode === 'auto' && Boolean(googleApiKey.trim()))) &&
      Boolean(googleApiKey.trim());

    // 1. Google AI Image Generation (Imagen 3 / Gemini Image)
    if (wantGoogle) {
      setStatusNote('Generating with Google AI (Imagen / Gemini)...');
      try {
        const urls = await generateImagesWithGoogle(
          googleApiKey,
          prompt,
          batchSize,
          refImageDataUrl
        );
        urls.forEach((imgUrl, idx) => {
          produced.push({
            id: `gen-${Date.now()}-${idx}`,
            title: prompt.split(',')[0].slice(0, 32),
            prompt,
            negativePrompt,
            category,
            checkpoint,
            seed: seed + idx,
            steps,
            cfgScale,
            ipAdapterScale: refImageDataUrl ? ipScale : 0,
            hasCharacterRef: Boolean(refImageDataUrl),
            aspect: 'square',
            imageUrl: imgUrl,
            createdAt: 'Just now',
            inLibrary: true,
            trashed: false,
            projectTag: 'Generated',
            engine: 'Google AI (Imagen/Gemini)',
          });
        });
      } catch (err) {
        setStatusNote(
          `${err instanceof Error ? err.message : 'Google AI error'} — falling back.`
        );
      }
    }

    // 2. Direct Kaggle GPU Diffusers Server (works directly from Vercel or localhost)
    if (
      produced.length === 0 &&
      (engineMode === 'kaggle' || (engineMode === 'auto' && Boolean(kaggleUrl.trim()))) &&
      kaggleUrl.trim()
    ) {
      setStatusNote('Dispatching DreamShaper + IP-Adapter pipeline to Kaggle GPU...');
      try {
        const payload = {
          prompt,
          negative_prompt: negativePrompt,
          checkpoint,
          seed,
          steps,
          cfg_scale: cfgScale,
          batch_size: batchSize,
          ip_adapter_scale: refImageDataUrl ? ipScale : 0,
          reference_image_b64: refImageDataUrl,
        };
        const directRes = await fetch(`${kaggleUrl.replace(/\/$/, '')}/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => null);

        const res =
          directRes && directRes.ok
            ? directRes
            : await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...payload, kaggle_url: kaggleUrl }),
              });

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.images) && data.images.length > 0) {
            data.images.forEach((imgUrl: string, idx: number) => {
              produced.push({
                id: `gen-${Date.now()}-${idx}`,
                title: prompt.split(',')[0].slice(0, 32),
                prompt,
                negativePrompt,
                category,
                checkpoint,
                seed: seed + idx,
                steps,
                cfgScale,
                ipAdapterScale: refImageDataUrl ? ipScale : 0,
                hasCharacterRef: Boolean(refImageDataUrl),
                aspect: 'square',
                imageUrl: imgUrl,
                createdAt: 'Just now',
                inLibrary: true,
                trashed: false,
                projectTag: 'Generated',
                engine: 'Kaggle GPU (Diffusers)',
              });
            });
          }
        }
      } catch {
        // Fallback below
      }
    }

    for (let s = 1; s <= Math.min(steps, 10); s++) {
      setCurrentStep(Math.round((s / Math.min(steps, 10)) * steps));
      await new Promise((r) => setTimeout(r, 55));
    }

    // 3. Local Studio Preview Fallback
    if (produced.length === 0) {
      for (let i = 0; i < batchSize; i++) {
        const s = seed + i;
        produced.push({
          id: `gen-${Date.now()}-${i}`,
          title: prompt.split(',')[0].slice(0, 34) || 'Generated Artwork',
          prompt,
          negativePrompt,
          category,
          checkpoint,
          seed: s,
          steps,
          cfgScale,
          ipAdapterScale: refImageDataUrl ? ipScale : 0,
          hasCharacterRef: Boolean(refImageDataUrl),
          aspect: 'square',
          imageUrl: renderProceduralArt(s, category, prompt, 580, 580),
          createdAt: 'Just now',
          inLibrary: true,
          trashed: false,
          projectTag: 'Generated',
          engine: 'Local Studio Preview',
        });
      }
    }

    setResults(produced);
    onGenerated(produced);
    setGenerating(false);
    setStatusNote(
      `Batch complete (${produced.length} images via ${produced[0].engine}) · Saved to Library.`
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-5 rounded-2xl bg-[#161619] border border-zinc-800 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-orange-400" />
            <h2 className="text-base font-semibold text-white">
              DreamShaper & IP-Adapter Studio
            </h2>
          </div>
          <button
            onClick={onOpenKaggleModal}
            className="px-2.5 py-1 rounded-lg text-[11px] font-mono border bg-orange-500/15 border-orange-500/35 text-orange-300 hover:bg-orange-500/25 flex items-center gap-1.5"
          >
            <KeyRound className="w-3 h-3" />
            {googleApiKey.trim()
              ? 'Google API'
              : kaggleUrl
              ? 'Kaggle GPU'
              : 'AI Engines'}
          </button>
        </div>

        {/* Engine Mode Selector */}
        <div>
          <label className="block text-[10px] font-mono text-zinc-400 mb-1">
            AI Processing Backend
          </label>
          <select
            value={engineMode}
            onChange={(e) => setEngineMode(e.target.value as ImageEngineMode)}
            className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
          >
            <option value="auto">Auto (Google AI → Kaggle GPU → Local Preview)</option>
            <option value="google">Google AI (Imagen 3 / Gemini Image)</option>
            <option value="kaggle">Kaggle GPU (DreamShaper + IP-Adapter)</option>
            <option value="local">Local Studio Preview (Instant Offline)</option>
          </select>
        </div>

        {/* Prompt */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-300">Prompt</label>
            <button
              type="button"
              onClick={handleRefineWithGoogle}
              disabled={refining}
              className="text-[11px] font-mono text-orange-300 hover:text-orange-200 flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              {refining ? 'Refining...' : 'Refine with Google AI'}
            </button>
          </div>
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full bg-[#0E0E10] border border-zinc-800 focus:border-orange-500 rounded-xl p-3 text-xs text-zinc-100 outline-none resize-none"
          />
          <div className="flex flex-wrap gap-1.5">
            {PROMPT_ENHANCERS.map((enh) => (
              <button
                key={enh}
                type="button"
                onClick={() => appendEnhancer(enh)}
                className="px-2 py-1 rounded-lg bg-[#1F1F24] hover:bg-zinc-800 text-[10px] text-zinc-300 border border-zinc-800"
              >
                + {enh}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-400">Negative Prompt</label>
          <input
            type="text"
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 outline-none"
          />
        </div>

        {/* IP-Adapter Character Reference */}
        <div className="p-4 rounded-xl bg-[#0E0E10] border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-orange-400" />
              <span>IP-Adapter / Character Reference</span>
            </div>
            <span className="text-[11px] font-mono text-orange-300">
              Scale: {ipScale.toFixed(2)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {refImageDataUrl ? (
              <img
                src={refImageDataUrl}
                alt="Character reference"
                className="w-14 h-14 rounded-xl object-cover border border-orange-500/40"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-[#18181B] border border-dashed border-zinc-700 flex items-center justify-center text-[10px] text-zinc-500 text-center px-1">
                No Ref
              </div>
            )}

            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => refInput.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F1F24] hover:bg-zinc-800 text-xs text-zinc-200 border border-zinc-700"
                >
                  <Upload className="w-3.5 h-3.5 text-orange-400" />
                  <span>Upload Face / Character</span>
                </button>
                {refImageDataUrl && (
                  <button
                    type="button"
                    onClick={() => setRefImageDataUrl(null)}
                    className="text-[11px] text-zinc-400 hover:text-rose-400"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={ipScale}
                onChange={(e) => setIpScale(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>
            <input
              ref={refInput}
              type="file"
              accept="image/*"
              onChange={handleRefFile}
              className="hidden"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-mono text-zinc-400 mb-1">
              Checkpoint
            </label>
            <select
              value={checkpoint}
              onChange={(e) => setCheckpoint(e.target.value as CheckpointId)}
              className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
            >
              {CHECKPOINTS.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.label} ({cp.badge})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono text-zinc-400 mb-1">
              Gallery Category
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as Exclude<ArtCategory, 'All'>)
              }
              className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
            >
              {['3d Art', 'Cartoon', 'Comic', 'Wallpaper', 'Pixel Art'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div>
            <label className="block text-[10px] font-mono text-zinc-400 mb-1">Seed</label>
            <div className="flex items-center bg-[#0E0E10] border border-zinc-800 rounded-xl px-2 py-1.5">
              <input
                type="number"
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value))}
                className="w-full bg-transparent text-xs font-mono text-zinc-100 outline-none"
              />
              <button
                type="button"
                onClick={() => setSeed(Math.floor(100000 + Math.random() * 899999))}
                className="text-zinc-400 hover:text-orange-400"
                title="Randomize seed"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-zinc-400 mb-1">
              Steps ({steps})
            </label>
            <input
              type="number"
              min={4}
              max={50}
              value={steps}
              onChange={(e) => setSteps(Number(e.target.value))}
              className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-zinc-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-zinc-400 mb-1">CFG</label>
            <input
              type="number"
              step={0.5}
              min={1}
              max={15}
              value={cfgScale}
              onChange={(e) => setCfgScale(Number(e.target.value))}
              className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-zinc-100 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-zinc-400 mb-1">Batch</label>
            <select
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="w-full bg-[#0E0E10] border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-zinc-100 outline-none"
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} img{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={runGeneration}
          disabled={generating}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FF5C28] to-[#F97316] hover:opacity-95 text-white text-sm font-semibold shadow-lg shadow-orange-950/50 transition-opacity flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {generating
              ? `Denoising Step ${currentStep}/${steps}...`
              : `Generate Batch (${batchSize})`}
          </span>
        </button>

        {statusNote && (
          <div className="flex items-center gap-2 text-xs text-zinc-300 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5 text-orange-400 shrink-0" />
            <span>{statusNote}</span>
          </div>
        )}
      </div>

      <div className="xl:col-span-7 rounded-2xl bg-[#161619] border border-zinc-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sliders className="w-4 h-4 text-orange-400" />
            <span>Latent Batch Output</span>
          </div>
          <span className="text-xs font-mono text-zinc-400">
            {checkpoint} · Seed {seed}
          </span>
        </div>

        {generating && (
          <div className="h-2 rounded-full bg-zinc-900 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-150"
              style={{ width: `${Math.round((currentStep / Math.max(1, steps)) * 100)}%` }}
            />
          </div>
        )}

        {results.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {results.map((item) => (
              <div
                key={item.id}
                className="group relative rounded-2xl overflow-hidden bg-[#0E0E10] border border-zinc-800"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-full aspect-square object-cover"
                />
                <div className="p-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono text-orange-300">Seed {item.seed}</div>
                    <div className="text-[11px] text-zinc-400">{item.engine}</div>
                  </div>
                  <a
                    href={item.imageUrl}
                    download={`artistry-${item.seed}.png`}
                    className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                    title="Download PNG"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-24 rounded-2xl border border-dashed border-zinc-800 flex flex-col items-center justify-center text-center px-6 space-y-2">
            <Cpu className="w-8 h-8 text-orange-400/70" />
            <div className="text-sm font-medium text-zinc-200">
              Ready to synthesize character-consistent generations
            </div>
            <p className="text-xs text-zinc-400 max-w-md">
              Use Google AI (Imagen 3 / Gemini), connect your Kaggle T4 GPU Diffusers notebook, or test offline with Local Studio Preview.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
