# Pika WebGUI + Local Bridge

Replacement frontend for `https://vercel-frontend-beige-five.vercel.app` with a local CORS + Private-Network bridge to `ABSADA` (`127.0.0.1:8080`).

## 1. Deploy to GitHub + Vercel
1. Upload this folder to your GitHub repository connected to `vercel-frontend-beige-five.vercel.app`.
2. In Vercel Project Settings, set **Framework Preset** to `Other` and leave **Build Command** empty (static site).
3. Push to `main` — Vercel deploys automatically.

## 2. Run the Local Bridge
1. Launch Minecraft with the mod running (`127.0.0.1:8080`).
2. Double-click `bridge/start-bridge.bat` (requires Node.js 18+).
3. Your browser opens `https://vercel-frontend-beige-five.vercel.app/?api=http%3A%2F%2F127.0.0.1%3A8081` automatically.