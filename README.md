# Agent Particle Simulation

An interactive 2D agent/particle simulation built with Vite, React, TypeScript, and HTML Canvas. Tune movement rules in real time and watch agents form clusters, streams, and dense interaction zones.

## Features

- Canvas-based 2D particle simulation
- Play, pause, and reset controls
- Live sliders for:
  - Agent count
  - Movement speed
  - Attraction / repulsion strength
  - Randomness
  - Collision radius
- Real-time metrics panel showing:
  - Agent count
  - Average speed
  - Interactions per second
  - Elapsed simulation time
- Responsive desktop and mobile layout
- Production build with Vite

## Requirements

- Node.js 20 or newer
- npm

## Setup

Install dependencies:

```bash
npm install
```

## Local development

Start the Vite development server:

```bash
npm run dev
```

Vite will print a local URL, usually `http://localhost:5173`. Open that URL in your browser to use the app.

## Production build

Create an optimized production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Deployment

This app is a static Vite site, so it can be deployed to any static host.

### Vercel

1. Import the repository in Vercel.
2. Use the default Vite settings:
   - Build command: `npm run build`
   - Output directory: `dist`
3. Deploy.

### Netlify

1. Import the repository in Netlify.
2. Set:
   - Build command: `npm run build`
   - Publish directory: `dist`
3. Deploy.

### GitHub Pages or any static host

1. Run `npm run build`.
2. Upload the generated `dist` directory to your static hosting provider.

## Project structure

```text
├── index.html
├── package.json
├── src
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```
