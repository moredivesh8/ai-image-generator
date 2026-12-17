"""Local FastAPI proxy & Kaggle GPU Diffusers dispatcher for Artistry.AI."""

from __future__ import annotations

from typing import Any

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Artistry.AI Diffusers Gateway", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class GenerateRequest(BaseModel):
    prompt: str
    negative_prompt: str = ""
    checkpoint: str = "Lykon/dreamshaper-8"
    seed: int = 428190
    steps: int = 28
    cfg_scale: float = 7.5
    batch_size: int = 1
    ip_adapter_scale: float = 0.0
    reference_image_b64: str | None = None
    kaggle_url: str | None = None


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "artistry-ai-gateway"}


@app.post("/api/generate")
async def generate_images(payload: GenerateRequest) -> dict[str, Any]:
    if payload.kaggle_url:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(
                f"{payload.kaggle_url.rstrip('/')}/generate",
                json=payload.model_dump(exclude={"kaggle_url"}),
            )
            resp.raise_for_status()
            data = resp.json()
            return {
                "images": data.get("images", []),
                "engine": "Kaggle GPU (Diffusers)",
            }

    return {"images": [], "engine": "Local Studio Preview"}
