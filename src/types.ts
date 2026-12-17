export type ArtCategory =
  | 'All'
  | 'Cartoon'
  | '3d Art'
  | 'Comic'
  | 'Wallpaper'
  | 'Pixel Art';

export type StudioNav =
  | 'Home'
  | 'Projects'
  | 'Explore'
  | 'AI Image Generate'
  | 'Library'
  | 'Trash'
  | 'Settings';

export type CheckpointId =
  | 'Lykon/dreamshaper-8'
  | 'SG161222/Realistic_Vision_V5.1'
  | 'stabilityai/sdxl-turbo'
  | 'cagliostrolab/animagine-xl-3.1';

export interface ArtworkItem {
  id: string;
  title: string;
  prompt: string;
  negativePrompt: string;
  category: Exclude<ArtCategory, 'All'>;
  checkpoint: CheckpointId;
  seed: number;
  steps: number;
  cfgScale: number;
  ipAdapterScale: number;
  hasCharacterRef: boolean;
  aspect: 'portrait' | 'square' | 'landscape';
  imageUrl: string;
  createdAt: string;
  inLibrary: boolean;
  trashed: boolean;
  projectTag: string;
  engine: 'Google AI (Imagen/Gemini)' | 'Kaggle GPU (Diffusers)' | 'Local Studio Preview';
}
