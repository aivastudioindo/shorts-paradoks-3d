# Shorts Paradoks 3D — Kereta Koin (Remotion + Three.js)

Scene 3D kereta Indonesia (CC206 + gerbong K1) di `src/Scene.tsx` / `src/Train.tsx`,
overlay subtitle karaoke di `src/Root.tsx`. Aset CC0 Poly Haven di `public/`
(HDRI langit + tekstur ballast/rumput).

## Render lokal (preview/still saja)

```bash
npm ci
npx remotion still src/index.ts KeretaTest out/still.png --frame=15
```

## Render penuh via GitHub Actions

Render video penuh jangan di mesin lokal — pakai workflow **Render Remotion**:

1. Push repo ini ke GitHub.
2. Buka tab **Actions → Render Remotion → Run workflow**.
3. Isi `composition` (default `KeretaTest`), `frames` kosong untuk video penuh
   atau rentang seperti `0-164`, `concurrency` default `4`.
4. Tunggu job selesai (timeout 120 menit), lalu unduh artifact
   `render-KeretaTest-<run>` berisi `render.mp4` (sudah loudnorm -15 LUFS).

Untuk video panjang, dispatch beberapa run dengan rentang frame yang tidak
tumpang tindih lalu gabungkan artifact-nya dengan `ffmpeg -f concat`.
