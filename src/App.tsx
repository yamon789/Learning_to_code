import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Agent = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hue: number;
};

type Settings = {
  agentCount: number;
  speed: number;
  attraction: number;
  randomness: number;
  collisionRadius: number;
};

type Metrics = {
  agentCount: number;
  averageSpeed: number;
  interactionsPerSecond: number;
  elapsedTime: number;
};

const DEFAULT_SETTINGS: Settings = {
  agentCount: 90,
  speed: 1.2,
  attraction: 0.35,
  randomness: 0.2,
  collisionRadius: 34,
};

const DEFAULT_METRICS: Metrics = {
  agentCount: DEFAULT_SETTINGS.agentCount,
  averageSpeed: 0,
  interactionsPerSecond: 0,
  elapsedTime: 0,
};

const PARAMETER_CONTROLS = [
  {
    key: 'agentCount',
    label: 'Agents',
    min: 20,
    max: 240,
    step: 5,
    format: (value: number) => Math.round(value).toString(),
  },
  {
    key: 'speed',
    label: 'Speed',
    min: 0.2,
    max: 3,
    step: 0.1,
    format: (value: number) => value.toFixed(1),
  },
  {
    key: 'attraction',
    label: 'Attraction / repulsion',
    min: -1,
    max: 1,
    step: 0.05,
    format: (value: number) => value.toFixed(2),
  },
  {
    key: 'randomness',
    label: 'Randomness',
    min: 0,
    max: 1.2,
    step: 0.05,
    format: (value: number) => value.toFixed(2),
  },
  {
    key: 'collisionRadius',
    label: 'Collision radius',
    min: 8,
    max: 80,
    step: 1,
    format: (value: number) => `${Math.round(value)} px`,
  },
] satisfies Array<{
  key: keyof Settings;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
}>;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const createAgent = (width: number, height: number): Agent => {
  const angle = Math.random() * Math.PI * 2;
  const speed = 0.5 + Math.random() * 0.8;

  return {
    x: Math.random() * width,
    y: Math.random() * height,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    hue: 185 + Math.random() * 130,
  };
};

const resizeAgents = (agents: Agent[], count: number, width: number, height: number) => {
  const nextAgents = agents.slice(0, count);

  while (nextAgents.length < count) {
    nextAgents.push(createAgent(width, height));
  }

  return nextAgents;
};

const drawScene = (
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  agents: Agent[],
  collisionRadius: number,
) => {
  const pixelRatio = window.devicePixelRatio || 1;
  const width = canvas.width / pixelRatio;
  const height = canvas.height / pixelRatio;
  context.clearRect(0, 0, width, height);

  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#08111f');
  gradient.addColorStop(0.55, '#101936');
  gradient.addColorStop(1, '#1b1230');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = 0.09;
  context.strokeStyle = '#ffffff';
  context.lineWidth = 1;
  const gridSize = 48;
  for (let x = 0; x < width; x += gridSize) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let y = 0; y < height; y += gridSize) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
  context.restore();

  for (let i = 0; i < agents.length; i += 1) {
    const agentA = agents[i];
    for (let j = i + 1; j < agents.length; j += 1) {
      const agentB = agents[j];
      const dx = agentB.x - agentA.x;
      const dy = agentB.y - agentA.y;
      const distance = Math.hypot(dx, dy);

      if (distance < collisionRadius * 2.25) {
        const alpha = 1 - distance / (collisionRadius * 2.25);
        context.strokeStyle = `rgba(97, 232, 225, ${alpha * 0.28})`;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(agentA.x, agentA.y);
        context.lineTo(agentB.x, agentB.y);
        context.stroke();
      }
    }
  }

  agents.forEach((agent) => {
    const radius = 3.8;
    const glow = context.createRadialGradient(agent.x, agent.y, 0, agent.x, agent.y, radius * 4.6);
    glow.addColorStop(0, `hsla(${agent.hue}, 92%, 72%, 0.92)`);
    glow.addColorStop(0.45, `hsla(${agent.hue}, 92%, 62%, 0.28)`);
    glow.addColorStop(1, `hsla(${agent.hue}, 92%, 62%, 0)`);
    context.fillStyle = glow;
    context.beginPath();
    context.arc(agent.x, agent.y, radius * 4.6, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = `hsl(${agent.hue}, 92%, 72%)`;
    context.beginPath();
    context.arc(agent.x, agent.y, radius, 0, Math.PI * 2);
    context.fill();
  });
};

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
};

function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const agentsRef = useRef<Agent[]>([]);
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const animationFrameRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);
  const elapsedTimeRef = useRef(0);
  const interactionAccumulatorRef = useRef({ count: 0, time: 0, rate: 0 });

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isRunning, setIsRunning] = useState(true);
  const [metrics, setMetrics] = useState<Metrics>(DEFAULT_METRICS);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const resetSimulation = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    agentsRef.current = Array.from({ length: settingsRef.current.agentCount }, () =>
      createAgent(canvas.width, canvas.height),
    );
    elapsedTimeRef.current = 0;
    interactionAccumulatorRef.current = { count: 0, time: 0, rate: 0 };
    setMetrics({
      agentCount: settingsRef.current.agentCount,
      averageSpeed: 0,
      interactionsPerSecond: 0,
      elapsedTime: 0,
    });
    setResetKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      return undefined;
    }

    const context = canvas.getContext('2d');
    if (!context) {
      return undefined;
    }

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(320, Math.floor(rect.height * dpr));
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      agentsRef.current = resizeAgents(
        agentsRef.current,
        settingsRef.current.agentCount,
        canvas.width / dpr,
        canvas.height / dpr,
      ).map((agent) => ({
        ...agent,
        x: clamp(agent.x, 0, canvas.width / dpr),
        y: clamp(agent.y, 0, canvas.height / dpr),
      }));
      drawScene(context, canvas, agentsRef.current, settingsRef.current.collisionRadius);
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);

    return () => observer.disconnect();
  }, [resetKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const width = canvas.width / (window.devicePixelRatio || 1);
    const height = canvas.height / (window.devicePixelRatio || 1);
    agentsRef.current = resizeAgents(agentsRef.current, settings.agentCount, width, height);
    setMetrics((currentMetrics) => ({ ...currentMetrics, agentCount: settings.agentCount }));
  }, [settings.agentCount]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) {
      return undefined;
    }

    const step = (timestamp: number) => {
      const currentSettings = settingsRef.current;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = timestamp;
      }

      const deltaSeconds = Math.min((timestamp - lastFrameTimeRef.current) / 1000, 0.05);
      lastFrameTimeRef.current = timestamp;

      if (isRunning) {
        elapsedTimeRef.current += deltaSeconds;
        const agents = agentsRef.current;
        let interactionCount = 0;

        for (let i = 0; i < agents.length; i += 1) {
          const agentA = agents[i];

          for (let j = i + 1; j < agents.length; j += 1) {
            const agentB = agents[j];
            const dx = agentB.x - agentA.x;
            const dy = agentB.y - agentA.y;
            const distance = Math.hypot(dx, dy) || 0.0001;

            if (distance < currentSettings.collisionRadius) {
              interactionCount += 1;
              const force = ((currentSettings.collisionRadius - distance) / currentSettings.collisionRadius) * 0.025;
              const directionX = dx / distance;
              const directionY = dy / distance;
              const signedForce = currentSettings.attraction >= 0 ? force : -force;

              agentA.vx += directionX * signedForce;
              agentA.vy += directionY * signedForce;
              agentB.vx -= directionX * signedForce;
              agentB.vy -= directionY * signedForce;
            }
          }
        }

        let speedTotal = 0;
        agents.forEach((agent) => {
          agent.vx += (Math.random() - 0.5) * currentSettings.randomness * 0.08;
          agent.vy += (Math.random() - 0.5) * currentSettings.randomness * 0.08;

          const currentVelocity = Math.hypot(agent.vx, agent.vy) || 0.0001;
          const targetVelocity = currentSettings.speed * 60;
          const normalizedVelocity = targetVelocity * deltaSeconds;
          agent.vx = (agent.vx / currentVelocity) * normalizedVelocity;
          agent.vy = (agent.vy / currentVelocity) * normalizedVelocity;

          agent.x += agent.vx;
          agent.y += agent.vy;

          if (agent.x < 0 || agent.x > width) {
            agent.vx *= -1;
            agent.x = clamp(agent.x, 0, width);
          }

          if (agent.y < 0 || agent.y > height) {
            agent.vy *= -1;
            agent.y = clamp(agent.y, 0, height);
          }

          speedTotal += Math.hypot(agent.vx, agent.vy) / Math.max(deltaSeconds, 0.001);
        });

        const accumulator = interactionAccumulatorRef.current;
        accumulator.count += interactionCount;
        accumulator.time += deltaSeconds;
        if (accumulator.time >= 0.5) {
          accumulator.rate = accumulator.count / accumulator.time;
          accumulator.count = 0;
          accumulator.time = 0;
        }

        setMetrics({
          agentCount: agents.length,
          averageSpeed: agents.length ? speedTotal / agents.length : 0,
          interactionsPerSecond: accumulator.rate,
          elapsedTime: elapsedTimeRef.current,
        });
      }

      drawScene(context, canvas, agentsRef.current, currentSettings.collisionRadius);
      animationFrameRef.current = window.requestAnimationFrame(step);
    };

    animationFrameRef.current = window.requestAnimationFrame(step);

    return () => {
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
      lastFrameTimeRef.current = null;
    };
  }, [isRunning]);

  const metricCards = useMemo(
    () => [
      { label: 'Agents', value: metrics.agentCount.toString() },
      { label: 'Avg speed', value: `${metrics.averageSpeed.toFixed(1)} px/s` },
      { label: 'Interactions / sec', value: metrics.interactionsPerSecond.toFixed(0) },
      { label: 'Elapsed', value: formatTime(metrics.elapsedTime) },
    ],
    [metrics],
  );

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Canvas simulation lab</p>
          <h1>Interactive agent particle simulation</h1>
          <p className="lede">
            Tune movement rules in real time and watch emergent clusters, streams, and collisions form in a
            responsive 2D particle system.
          </p>
        </div>
        <div className="hero-actions" aria-label="Simulation playback controls">
          <button className="primary-button" type="button" onClick={() => setIsRunning((running) => !running)}>
            {isRunning ? 'Pause' : 'Play'}
          </button>
          <button className="secondary-button" type="button" onClick={resetSimulation}>
            Reset
          </button>
        </div>
      </section>

      <section className="simulation-layout">
        <div className="canvas-card" ref={containerRef}>
          <canvas ref={canvasRef} aria-label="Animated 2D particle simulation" />
          <div className="status-pill">{isRunning ? 'Running' : 'Paused'}</div>
        </div>

        <aside className="control-panel" aria-label="Simulation settings and metrics">
          <section className="panel-section">
            <div className="section-heading">
              <h2>Parameters</h2>
              <button type="button" className="text-button" onClick={() => setSettings(DEFAULT_SETTINGS)}>
                Defaults
              </button>
            </div>

            <div className="controls-stack">
              {PARAMETER_CONTROLS.map((control) => (
                <label className="slider-control" key={control.key}>
                  <span>
                    {control.label}
                    <strong>{control.format(settings[control.key])}</strong>
                  </span>
                  <input
                    type="range"
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    value={settings[control.key]}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      setSettings((currentSettings) => ({
                        ...currentSettings,
                        [control.key]: control.key === 'agentCount' ? Math.round(value) : value,
                      }));
                    }}
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="panel-section">
            <h2>Live metrics</h2>
            <div className="metrics-grid">
              {metricCards.map((metric) => (
                <article className="metric-card" key={metric.label}>
                  <span>{metric.label}</span>
                  <strong>{metric.value}</strong>
                </article>
              ))}
            </div>
          </section>
        </aside>
      </section>
    </main>
  );
}

export default App;
