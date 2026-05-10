import React, { useState, useMemo, useEffect, useRef } from "react";
import { motion, useAnimationFrame, useMotionValue } from "framer-motion";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Play, RefreshCw, AlertTriangle, CheckCircle2 } from "lucide-react";

const Tiger = ({ isPlaying }: { isPlaying: boolean }) => {
  return (
    <img 
      key={isPlaying ? "running" : "stopped"}
      src="/tiger.gif" 
      alt="Tiger" 
      className="w-full h-full object-contain" 
      style={{ willChange: 'transform', transform: 'translateZ(0)' }}
    />
  );
};

const Deer = ({ isPlaying }: { isPlaying: boolean }) => {
  return (
    <img 
      key={isPlaying ? "running" : "stopped"}
      src="/deer.gif" 
      alt="Deer" 
      className="w-full h-full object-contain" 
      style={{ transform: 'scaleX(-1) translateZ(0)', willChange: 'transform' }} 
    />
  );
};




export default function Home() {
  const [s0, setS0] = useState(75);
  const [v, setV] = useState(20);
  const [a, setA] = useState(1.5);
  const [delay, setDelay] = useState(0);
  const [staminaEnabled, setStaminaEnabled] = useState(true);
  const [timeLimit, setTimeLimit] = useState(30);
  const [showVelocity, setShowVelocity] = useState(false);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  
  const lastUpdate = useRef<number | null>(null);
  const timeRef = useRef(0);

  const math = useMemo(() => {
    const G = s0 + v * delay;
    const discriminant = (v * v) + (2 * a * G);
    let t_chase = -1, total_time = -1, capture_dist = -1, caught = false;

    if (discriminant >= 0) {
      t_chase = (v + Math.sqrt(discriminant)) / a;
      total_time = delay + t_chase;
      capture_dist = 0.5 * a * (t_chase * t_chase);
      caught = true;
    }

    if (staminaEnabled && total_time > timeLimit) {
      caught = false;
    }

    const max_t = Math.min(Math.max(total_time * 1.2, 5), staminaEnabled ? timeLimit * 1.2 : 60);
    const data = Array.from({ length: 51 }, (_, i) => {
      const t = (i / 50) * max_t;
      const deer_pos = s0 + v * t;
      const tiger_pos = t < delay ? 0 : 0.5 * a * Math.pow(t - delay, 2);
      const tiger_vel = t < delay ? 0 : a * (t - delay);
      return { 
        time: t.toFixed(1), 
        t_raw: t, 
        Deer: Math.round(deer_pos), 
        Tiger: Math.round(tiger_pos),
        TigerVelocity: tiger_vel.toFixed(1),
        DeerVelocity: v.toFixed(1),
      }; 
    });

    return { G, discriminant, t_chase, total_time, capture_dist, caught, data };
  }, [s0, v, a, delay, staminaEnabled, timeLimit]);

  const trackWidth = 800;
  const scale = trackWidth / (math.caught ? math.capture_dist * 1.1 : s0 + v * (staminaEnabled ? timeLimit : math.total_time));

  const tigerX = useMotionValue(0);
  const deerX = useMotionValue(s0 * scale);

  useAnimationFrame((time) => {
    if (!isPlaying) {
      lastUpdate.current = null;
      return;
    }
    if (lastUpdate.current === null) {
      lastUpdate.current = time;
      return;
    }

    const delta = (time - lastUpdate.current) / 1000;
    lastUpdate.current = time;
    timeRef.current += delta;

    const max_t = staminaEnabled && !math.caught ? timeLimit : (math.caught ? math.total_time : 60);
    if (timeRef.current >= max_t) {
      timeRef.current = max_t;
      setIsPlaying(false);
      return;
    }

    const deerPos = s0 + v * timeRef.current;
    const tigerPos = timeRef.current < delay ? 0 : 0.5 * a * Math.pow(timeRef.current - delay, 2);

    tigerX.set(tigerPos * scale);
    deerX.set(deerPos * scale);
  });

  const reset = () => {
    setIsPlaying(false);
    timeRef.current = 0;
    setCurrentTime(0);
    lastUpdate.current = null;
    tigerX.set(0);
    deerX.set(s0 * scale);
  };

  const handlePlay = () => {
    const max_t = staminaEnabled && !math.caught ? timeLimit : (math.caught ? math.total_time : 60);
    if (timeRef.current >= max_t) {
      reset();
    }
    setIsPlaying(true);
  };

  const handlePause = () => setIsPlaying(false);

  useEffect(() => {
    const wasPlaying = isPlaying;
    reset();
    if (wasPlaying) {
      const timer = setTimeout(() => setIsPlaying(true), 50);
      return () => clearTimeout(timer);
    }
  }, [s0, v, a, delay, staminaEnabled, timeLimit]);

  useEffect(() => {
    let timerInterval: number | undefined;
    if (isPlaying) {
      timerInterval = window.setInterval(() => {
        setCurrentTime(timeRef.current);
      }, 100);
    } else {
      setCurrentTime(timeRef.current);
    }
    return () => clearInterval(timerInterval);
  }, [isPlaying]);

  return (
    <div className="min-h-screen bg-background text-foreground p-6 font-sans selection:bg-primary/30">
      <div className="max-w-6xl mx-auto space-y-6">
        
        <header className="flex items-center justify-between pb-4 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg"><Activity className="w-6 h-6 text-primary" /></div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Kinematics Interception Simulator</h1>
              <p className="text-muted-foreground text-sm">Predator-prey quadratic motion analysis</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline" className="text-destructive border-destructive/20 bg-destructive/5">Tiger (Predator)</Badge>
            <Badge variant="outline" className="text-secondary border-secondary/20 bg-secondary/5">Deer (Prey)</Badge>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          <div className="lg:col-span-4 space-y-6">
            <Card className="border-border/50 bg-card/50 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-lg">Parameters</CardTitle>
                <CardDescription>Adjust the starting conditions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                
                <div className="space-y-3">
                  <label className="text-sm font-medium flex justify-between">Initial Gap (s₀) <span className="text-muted-foreground font-mono">{s0} m</span></label>
                  <Slider value={[s0]} min={10} max={200} step={1} onValueChange={(v) => setS0(v[0])} />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-secondary flex justify-between">Deer Velocity (v) <span className="text-muted-foreground font-mono">{v} m/s</span></label>
                  <Slider value={[v]} min={5} max={40} step={1} onValueChange={(v) => setV(v[0])} />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-destructive flex justify-between">Tiger Accel. (a) <span className="text-muted-foreground font-mono">{a.toFixed(1)} m/s²</span></label>
                  <Slider value={[a]} min={0.5} max={6} step={0.1} onValueChange={(v) => setA(v[0])} />
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium flex justify-between">Reaction Delay (τ) <span className="text-muted-foreground font-mono">{delay.toFixed(1)} s</span></label>
                  <Slider value={[delay]} min={0} max={5} step={0.1} onValueChange={(v) => setDelay(v[0])} />
                </div>

                <div className="pt-4 border-t border-border/50 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <label className="text-sm font-medium">Stamina Limit</label>
                      <p className="text-xs text-muted-foreground">Tiger gives up after max time</p>
                    </div>
                    <Switch checked={staminaEnabled} onCheckedChange={setStaminaEnabled} />
                  </div>
                  
                  {staminaEnabled && (
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-muted-foreground flex justify-between">Max Chase Time <span className="font-mono">{timeLimit} s</span></label>
                      <Slider value={[timeLimit]} min={5} max={60} step={1} onValueChange={(v) => setTimeLimit(v[0])} />
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-border/50 space-y-4">
                   <div className="flex items-center justify-between">
                     <div className="space-y-0.5">
                       <label className="text-sm font-medium">Show Velocity</label>
                       <p className="text-xs text-muted-foreground">Display velocity on the chart</p>
                     </div>
                     <Switch checked={showVelocity} onCheckedChange={setShowVelocity} />
                   </div>
                </div>

              </CardContent>
            </Card>

            <Card className="border-border/50 bg-card/50 backdrop-blur">
              <CardContent className="pt-6">
                <div className="text-sm font-medium text-muted-foreground mb-2">Live Equation</div>
                <div className="p-3 bg-black/40 rounded border border-border/50 font-mono text-sm overflow-x-auto whitespace-nowrap">
                  <div className="text-muted-foreground">½at² - vt - (s₀ + vτ) = 0</div>
                  <div className="mt-1"><span className="text-destructive">{0.5 * a}</span>t² - <span className="text-secondary">{v}</span>t - {math.G.toFixed(1)} = 0</div>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Discriminant (Δ)</div>
                    <div className="font-mono text-sm">{math.discriminant.toFixed(1)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Time to catch (t)</div>
                    <div className="font-mono text-sm">{math.t_chase > 0 ? `${math.t_chase.toFixed(2)}s` : 'N/A'}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-8 space-y-6">
            
            <Card className="border-border/50 overflow-hidden relative premium">
              <div className="absolute top-4 right-4 z-10 flex gap-2">
                {isPlaying ? (
                  <Button variant="secondary" size="sm" onClick={handlePause}>Pause</Button>
                ) : (
                  <Button variant="default" size="sm" onClick={handlePlay} className="bg-primary text-primary-foreground hover:bg-primary/90">
                    <Play className="w-4 h-4 mr-1" /> Run
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={reset}><RefreshCw className="w-4 h-4" /></Button>
              </div>

              <div className="absolute top-4 left-4 z-10">
                <div className="font-mono text-xl font-bold bg-black/60 backdrop-blur px-3 py-1 rounded border border-amber-500/30 text-amber-300">T: {currentTime.toFixed(2)}s</div>
              </div>

              <div className="h-72 w-full relative overflow-hidden">
                <div className="absolute inset-0" style={{ background: "radial-gradient(circle at 50% 120%, rgba(232,0,29,0.15), transparent 70%), #0A0004" }} />

                <svg className="absolute left-0 right-0 w-full" style={{ bottom: "96px" }} height="80" viewBox="0 0 800 80" preserveAspectRatio="none">
                  <rect x="57" y="38" width="5" height="42" fill="#150e03" /><ellipse cx="59" cy="36" rx="30" ry="9" fill="#150e03" />
                  <rect x="147" y="50" width="3" height="30" fill="#120c02" opacity="0.7" /><ellipse cx="149" cy="48" rx="20" ry="6" fill="#120c02" opacity="0.7" />
                  <rect x="258" y="34" width="6" height="46" fill="#150e03" /><ellipse cx="261" cy="32" rx="36" ry="10" fill="#150e03" />
                  <rect x="388" y="52" width="3" height="28" fill="#130d02" opacity="0.65" /><ellipse cx="390" cy="50" rx="18" ry="6" fill="#130d02" opacity="0.65" />
                  <rect x="497" y="40" width="5" height="40" fill="#150e03" /><ellipse cx="499" cy="38" rx="28" ry="8" fill="#150e03" />
                  <rect x="628" y="30" width="7" height="50" fill="#140d03" /><ellipse cx="631" cy="28" rx="40" ry="11" fill="#140d03" />
                  <rect x="742" y="48" width="4" height="32" fill="#120c02" opacity="0.7" /><ellipse cx="744" cy="46" rx="22" ry="7" fill="#120c02" opacity="0.7" />
                </svg>

                <div className="absolute bottom-0 left-0 right-0 h-24" style={{ background: "#4a3510" }} />

                <svg className="absolute bottom-0 left-0 right-0 w-full" height="24" viewBox="0 0 800 24" preserveAspectRatio="none">
                  <path d="M0 8 Q100 6 200 9 Q300 12 400 8 Q500 5 600 9 Q700 12 800 8" stroke="#8a6320" strokeWidth="1" fill="none" opacity="0.4" />
                  <path d="M0 16 Q150 13 300 17 Q450 20 600 15 Q700 13 800 16" stroke="#7a5218" strokeWidth="1" fill="none" opacity="0.3" />
                </svg>

                <svg className="absolute bottom-20 left-0 right-0 w-full" height="20" viewBox="0 0 800 20" preserveAspectRatio="none">
                  {[30,90,160,240,310,420,500,580,660,730].map((x, i) => (
                    <g key={i} transform={`translate(${x}, 18)`}>
                      <line x1="0" y1="0" x2="-3" y2="-12" stroke="#8a6820" strokeWidth="1.5" opacity="0.6" />
                      <line x1="0" y1="0" x2="0" y2="-14" stroke="#9a7520" strokeWidth="1.5" opacity="0.7" />
                      <line x1="0" y1="0" x2="3" y2="-11" stroke="#8a6820" strokeWidth="1.5" opacity="0.6" />
                    </g>
                  ))}
                </svg>

                <motion.div 
                  className="absolute h-24 w-auto" 
                  style={{
                    x: tigerX, 
                    bottom: 92, 
                    marginLeft: -50
                  }}
                >
                    <Tiger isPlaying={isPlaying} />
                </motion.div>
                
                <motion.div 
                  className="absolute h-20 w-auto" 
                  style={{
                    x: deerX, 
                    bottom: 92, 
                    marginLeft: -40
                  }}
                >
                    <Deer isPlaying={isPlaying} />
                </motion.div>

                <div className="absolute bottom-2 left-4 right-4 flex justify-between text-xs font-mono text-amber-500/50">
                  <span>0 m</span>
                  <span>{(trackWidth/scale).toFixed(0)} m</span>
                </div>

                {math.caught && currentTime >= math.total_time && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
                    className="absolute bottom-28 -ml-16 bg-red-500/20 text-red-400 border border-red-500/50 px-3 py-1 rounded font-bold tracking-widest text-sm flex items-center gap-1"
                    style={{ left: math.capture_dist * scale }}
                  >
                    <CheckCircle2 className="w-4 h-4" /> CAUGHT
                  </motion.div>
                )}

                {!math.caught && currentTime >= timeLimit && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-teal-900/50 text-teal-300 border border-teal-500/50 px-4 py-2 rounded font-bold tracking-widest flex items-center gap-2"
                  >
                    <AlertTriangle className="w-5 h-5" /> ESCAPED
                  </motion.div>
                )}
              </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-border/50 bg-card/50 backdrop-blur">
                <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground uppercase tracking-wider">Simulation Results</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between py-2 border-b border-border/50"><span className="text-muted-foreground">Initial Gap</span><span className="font-mono">{s0} m</span></div>
                    <div className="flex justify-between py-2 border-b border-border/50"><span className="text-muted-foreground text-secondary">Deer Velocity</span><span className="font-mono">{v} m/s</span></div>
                    <div className="flex justify-between py-2 border-b border-border/50"><span className="text-muted-foreground text-destructive">Tiger Accel.</span><span className="font-mono">{a} m/s²</span></div>
                    <div className="flex justify-between py-2 border-b border-border/50"><span className="text-muted-foreground">Reaction Delay</span><span className="font-mono">{delay} s</span></div>
                    <div className="flex justify-between py-2 border-b border-border/50 font-medium"><span>Time to Capture</span><span className="font-mono text-destructive">{math.caught ? `${math.total_time.toFixed(2)} s` : '> Max Time'}</span></div>
                    <div className="flex justify-between py-2 border-b border-border/50 font-medium"><span>Capture Distance</span><span className="font-mono text-destructive">{math.caught ? `${math.capture_dist.toFixed(2)} m` : 'N/A'}</span></div>
                    <div className="flex justify-between py-2 pt-4 font-bold text-lg"><span>Result</span><span className={math.caught ? "text-destructive" : "text-secondary"}>{math.caught ? "CAUGHT" : "ESCAPED"}</span></div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-card/50 backdrop-blur">
                <CardHeader className="pb-0"><CardTitle className="text-sm text-muted-foreground uppercase tracking-wider">Position vs Time</CardTitle></CardHeader>
                <CardContent className="h-64 pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={math.data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={12} tickMargin={10} />
                      <YAxis yAxisId="left" stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `${v}m`} />
                      <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `${v}m/s`} />
                      <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }} itemStyle={{ fontFamily: 'monospace' }} labelStyle={{ color: 'hsl(var(--muted-foreground))' }} />
                      <Legend iconType="circle" />
                      <Line yAxisId="left" type="monotone" dataKey="Tiger" stroke="hsl(var(--destructive))" strokeWidth={2} dot={false} isAnimationActive={false} />
                      <Line yAxisId="left" type="monotone" dataKey="Deer" stroke="hsl(var(--secondary))" strokeWidth={2} dot={false} isAnimationActive={false} />
                      {showVelocity && <Line yAxisId="right" type="monotone" dataKey="TigerVelocity" stroke="hsl(var(--destructive))" strokeDasharray="3 3" strokeWidth={2} dot={false} isAnimationActive={false} name="Tiger Vel." />} 
                      {showVelocity && <Line yAxisId="right" type="monotone" dataKey="DeerVelocity" stroke="hsl(var(--secondary))" strokeDasharray="3 3" strokeWidth={2} dot={false} isAnimationActive={false} name="Deer Vel."/>} 
                      {math.caught && <ReferenceLine yAxisId="left" x={math.total_time.toFixed(1)} stroke="hsl(var(--destructive))" strokeDasharray="3 3" label={{ position: 'top', value: 'Intercept', fill: 'hsl(var(--destructive))', fontSize: 12 }} />} 
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
