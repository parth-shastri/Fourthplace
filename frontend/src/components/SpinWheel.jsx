import { useEffect, useId, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { RotateCw } from "lucide-react";
import { api } from "@/api";
import { Button } from "@/components/ui/button";
import { landingRotation, normalizeRotation, polarPoint, sectorPath } from "@/lib/wheel";

const FALLBACK = [
  { label: "20% off", code: "off20" },
  { label: "15% off", code: "off15" },
  { label: "10% off", code: "off10" },
  { label: "5% off", code: "off5" },
  { label: "Try the specials", code: "try_again" },
  { label: "Free coffee", code: "free_coffee" },
];
const COLORS = ["#15362e", "#f4eddd", "#255343", "#ede2c9", "#1c4537", "#d9e2cf"];

export default function SpinWheel({ onResult, disabled, preview = false }) {
  const id = useId().replace(/:/g, "");
  const rotation = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const animation = useRef(null);
  const pending = useRef(false);
  const mounted = useRef(true);
  const [prizes, setPrizes] = useState(FALLBACK);
  const [spinning, setSpinning] = useState(false);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    mounted.current = true;
    api("/spinwheel/prizes")
      .then((data) => {
        if (mounted.current && !pending.current && Array.isArray(data) && data.length) setPrizes(data);
      })
      .catch(() => {});
    return () => {
      mounted.current = false;
      animation.current?.stop();
    };
  }, []);

  async function spin() {
    if (pending.current || disabled || preview) return;
    pending.current = true;
    setSpinning(true);
    setSelected(null);
    setMessage("");
    try {
      const result = await api("/spinwheel/spin", { method: "POST", auth: true, role: "customer" });
      if (!mounted.current) return;
      const index = prizes.findIndex((prize) => prize.code === result.prize_code);
      if (index >= 0) {
        const start = rotation.get();
        const end = landingRotation(start, index, prizes.length);
        if (reduceMotion || result.already_spun) {
          rotation.set(normalizeRotation(end));
        } else {
          animation.current = animate(rotation, [start, start - 9, end + 1.25, end], {
            duration: 5.1,
            times: [0, 0.045, 0.94, 1],
            ease: ["easeOut", [0.08, 0.05, 0.09, 1], "easeOut"],
          });
          await animation.current;
          if (!mounted.current) return;
          rotation.set(normalizeRotation(end));
        }
        setSelected(index);
      }
      setMessage(result.already_spun ? `Your saved result: ${result.prize_label}.` : `You landed on ${result.prize_label}.`);
      onResult?.(result);
    } catch (error) {
      if (mounted.current) setMessage(error.message);
    } finally {
      pending.current = false;
      if (mounted.current) setSpinning(false);
    }
  }

  return (
    <div className="prize-wheel" data-spinning={spinning}>
      <div className="wheel-assembly" role="img" aria-label={`Prize wheel: ${prizes.map((prize) => prize.label).join(", ")}`}>
        <svg className="wheel-case" viewBox="0 0 440 440" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f5e4b8" />
              <stop offset="0.34" stopColor="#ba9453" />
              <stop offset="0.68" stopColor="#e6cf94" />
              <stop offset="1" stopColor="#8c6e39" />
            </linearGradient>
          </defs>
          <circle cx="220" cy="220" r="213" fill={`url(#${id}-brass)`} />
          <circle cx="220" cy="220" r="207" fill="#132c26" />
          <circle cx="220" cy="220" r="193" fill="#e9dbb8" />
          {Array.from({ length: 60 }, (_, index) => {
            const start = polarPoint(index % 5 === 0 ? 198 : 201, index * 6);
            const end = polarPoint(204, index * 6);
            return <path key={index} d={`M${start.x} ${start.y} L${end.x} ${end.y}`} stroke="#d9bd7d" strokeWidth={index % 5 === 0 ? 1.8 : 0.8} />;
          })}
        </svg>
        <motion.div className="wheel-disc" style={{ rotate: rotation }} aria-hidden="true">
          <svg viewBox="0 0 440 440">
            {prizes.map((prize, index) => {
              const angle = -90 + ((index + 0.5) * 360) / prizes.length;
              const label = polarPoint(133, angle);
              const dark = index % 2 === 0;
              const lines = prize.code === "free_coffee" ? ["Free", "coffee"] : prize.code === "try_again" ? ["Try the", "specials"] : [prize.label.replace(/\s+off$/i, ""), "off"];
              return (
                <g key={prize.code} opacity={selected === null || selected === index ? 1 : 0.65}>
                  <path d={sectorPath(index, prizes.length)} fill={COLORS[index % COLORS.length]} stroke="#d4cbaa" strokeWidth="0.8" />
                  <g transform={`translate(${label.x} ${label.y}) rotate(${angle + 90})`} fill={dark ? "#f7efd9" : "#15362e"} textAnchor="middle">
                    <text y="-2" className={prize.code.startsWith("off") ? "wheel-value" : "wheel-word"}>{lines[0]}</text>
                    <text y="21" className="wheel-caption">{lines[1]}</text>
                  </g>
                  {selected === index && <path d={sectorPath(index, prizes.length)} fill="none" stroke="#c7a457" strokeWidth="3" />}
                </g>
              );
            })}
          </svg>
        </motion.div>
        <svg className="wheel-lens" viewBox="0 0 440 440" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-lens`} x1="0" y1="0" x2="0.8" y2="1">
              <stop stopColor="#ffffff" stopOpacity="0.18" />
              <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="1" stopColor="#102c20" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <circle cx="220" cy="220" r="187" fill={`url(#${id}-lens)`} />
          <path d="M62 177A166 166 0 0 1 287 67" fill="none" stroke="#fff7dc" strokeOpacity=".38" strokeWidth="1.3" />
        </svg>
        <div className="wheel-hub">
          <img src="/assets/fourthplace-mark.svg" width="250" height="220" alt="" />
        </div>
        <svg className="wheel-pointer" viewBox="0 0 40 58" aria-hidden="true">
          <path d="M6 5Q20-2 34 5L27 36Q24 48 20 55Q16 48 13 36Z" fill="#d5b46b" stroke="#f3e3b9" strokeWidth="1.5" />
          <circle cx="20" cy="15" r="4" fill="#15362e" />
        </svg>
      </div>
      {!preview && (
        <Button type="button" disabled={spinning || disabled} onClick={spin} size="lg" className="wheel-action">
          <RotateCw size={16} aria-hidden="true" />
          {spinning ? "Spinning…" : disabled ? "Already spun" : "Spin the wheel"}
        </Button>
      )}
      <p className="wheel-status" role="status" aria-live="polite">{message || (spinning ? "The wheel is turning." : "")}</p>
    </div>
  );
}
