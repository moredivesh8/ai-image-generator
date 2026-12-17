# ARTISTRY.AI — Character-Consistent Generative Vision Suite

A studio-grade generative vision application pairing **Stable Diffusion**, **DreamShaper v8**, and **IP-Adapter** character consistency with a sleek dark charcoal gallery and **Kaggle T4 GPU** remote inference.

## Features
- **Explore Masonry Gallery**: Filter by `Cartoon`, `3d Art`, `Comic`, `Wallpaper`, and `Pixel Art`, inspect full seed/CFG/checkpoint metadata, remix prompts, or manage Library & Trash.
- **IP-Adapter Character Consistency**: Upload a portrait reference image and tune the conditioning scale (`0.0–1.0`) to preserve facial identity across scenes.
- **Kaggle GPU Diffusers Pipeline (`kaggle/artistry_sd_ip_adapter_kaggle.ipynb`)**: Run real `Lykon/dreamshaper-8` + `h94/IP-Adapter` inference on free Kaggle T4 GPUs and connect via the UI.
- **Local Studio Preview Mode**: Works out of the box locally with deterministic canvas synthesis when no GPU tunnel is attached.

## Quick Start

```bash
npm install
npm run dev
```

Optional local FastAPI gateway:
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --port 8003 --reload
```
