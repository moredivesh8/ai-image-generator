import { ArtworkItem } from '../types';
import { renderProceduralArt } from '../utils/proceduralArt';

interface SeedSpec {
  id: string;
  title: string;
  prompt: string;
  category: ArtworkItem['category'];
  checkpoint: ArtworkItem['checkpoint'];
  seed: number;
  aspect: ArtworkItem['aspect'];
  hasCharacterRef: boolean;
  ipAdapterScale: number;
  projectTag: string;
}

const SPECS: SeedSpec[] = [
  {
    id: 'art-1',
    title: 'Astral Wanderer Valley',
    prompt: 'Lone traveler standing under giant glowing full moon, bioluminescent valley, dreamshaper cinematic lighting, 8k',
    category: 'Wallpaper',
    checkpoint: 'Lykon/dreamshaper-8',
    seed: 847291,
    aspect: 'portrait',
    hasCharacterRef: true,
    ipAdapterScale: 0.72,
    projectTag: 'Worlds',
  },
  {
    id: 'art-2',
    title: 'Porcelain Bloom Avatar',
    prompt: 'Character-consistent ethereal portrait framed by floating coral glass spheres, volumetric rim light, IP-Adapter face lock',
    category: '3d Art',
    checkpoint: 'Lykon/dreamshaper-8',
    seed: 391042,
    aspect: 'square',
    hasCharacterRef: true,
    ipAdapterScale: 0.85,
    projectTag: 'Characters',
  },
  {
    id: 'art-3',
    title: 'Geode Canyon Portal',
    prompt: 'Carved desert canyon revealing translucent turquoise crystal sky, hyper-detailed 3D miniature render',
    category: '3d Art',
    checkpoint: 'SG161222/Realistic_Vision_V5.1',
    seed: 551920,
    aspect: 'square',
    hasCharacterRef: false,
    ipAdapterScale: 0,
    projectTag: 'Worlds',
  },
  {
    id: 'art-4',
    title: 'Sakura Waterfall Pagoda',
    prompt: 'Floating island temple with cherry blossom canopy and cascading waterfall, stylized studio ghibli 3d lighting',
    category: 'Cartoon',
    checkpoint: 'cagliostrolab/animagine-xl-3.1',
    seed: 192837,
    aspect: 'portrait',
    hasCharacterRef: false,
    ipAdapterScale: 0,
    projectTag: 'Worlds',
  },
  {
    id: 'art-5',
    title: 'Solstice Silhouette Oak',
    prompt: 'Ancient acacia tree against golden sunset lake, dreamy atmospheric mist, ultra crisp wallpaper',
    category: 'Wallpaper',
    checkpoint: 'stabilityai/sdxl-turbo',
    seed: 662019,
    aspect: 'square',
    hasCharacterRef: false,
    ipAdapterScale: 0,
    projectTag: 'Nature',
  },
  {
    id: 'art-6',
    title: 'Cyber-Botanist Profile',
    prompt: 'Profile silhouette of synthetic android containing living green terraced forest, surrealist sci-fi comic cover',
    category: 'Comic',
    checkpoint: 'Lykon/dreamshaper-8',
    seed: 774105,
    aspect: 'square',
    hasCharacterRef: true,
    ipAdapterScale: 0.78,
    projectTag: 'Characters',
  },
  {
    id: 'art-7',
    title: 'Coral Peony Glass',
    prompt: 'Translucent pink and cyan botanical blossom in iridescent macro lighting, octane render aesthetic',
    category: '3d Art',
    checkpoint: 'stabilityai/sdxl-turbo',
    seed: 910443,
    aspect: 'portrait',
    hasCharacterRef: false,
    ipAdapterScale: 0,
    projectTag: 'Textures',
  },
  {
    id: 'art-8',
    title: 'Chameleon Synth Pixel',
    prompt: 'Close-up iridescent cybernetic lizard eye, 16-bit vibrant pixel art mosaic with neon rim accents',
    category: 'Pixel Art',
    checkpoint: 'cagliostrolab/animagine-xl-3.1',
    seed: 448120,
    aspect: 'landscape',
    hasCharacterRef: false,
    ipAdapterScale: 0,
    projectTag: 'Retro',
  },
];

export function buildInitialGallery(): ArtworkItem[] {
  return SPECS.map((s) => {
    const dims =
      s.aspect === 'portrait'
        ? [520, 680]
        : s.aspect === 'landscape'
        ? [680, 460]
        : [560, 560];

    return {
      ...s,
      negativePrompt: 'blurry, deformed anatomy, lowres, watermark, oversaturated noise',
      steps: 28,
      cfgScale: 7.5,
      imageUrl: renderProceduralArt(s.seed, s.category, s.prompt, dims[0], dims[1]),
      createdAt: 'Curated Studio Seed',
      inLibrary: true,
      trashed: false,
      engine: 'Local Studio Preview',
    };
  });
}
