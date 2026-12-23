import { useEffect, useId, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import "./spin-wheel.css";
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
            <linearGradient id={`${id}-brass`} x2="0.8" y2="1">
              <stop stopColor="#986128" />
              <stop offset=".16" stopColor="#fff6d7" />
              <stop offset=".27" stopColor="#f9d290" />
              <stop offset=".48" stopColor="#a56327" />
              <stop offset=".63" stopColor="#ffebb8" />
              <stop offset=".84" stopColor="#d49d52" />
              <stop offset="1" stopColor="#875224" />
            </linearGradient>
            <linearGradient id={`${id}-edge`} x2="0" y2="1">
              <stop stopColor="#fff9da" />
              <stop offset=".52" stopColor="#f9d290" />
              <stop offset="1" stopColor="#734318" />
            </linearGradient>
            <linearGradient id={`${id}-side`}>
              <stop stopColor="#633714" />
              <stop offset=".24" stopColor="#b97c38" />
              <stop offset=".7" stopColor="#693c16" />
              <stop offset="1" stopColor="#c49348" />
            </linearGradient>
            <radialGradient id={`${id}-pin`} cx=".32" cy=".26" r=".8">
              <stop stopColor="#fffdf4" />
              <stop offset=".45" stopColor="#f9d290" />
              <stop offset="1" stopColor="#965b28" />
            </radialGradient>
          </defs>
          <circle cx="220" cy="226" r="213" fill={`url(#${id}-side)`} />
          <circle cx="220" cy="220" r="212" fill={`url(#${id}-brass)`} stroke={`url(#${id}-edge)`} strokeWidth="3" />
          <circle cx="220" cy="220" r="205" fill="#132c26" stroke="#734318" strokeWidth="2" />
          <circle cx="220" cy="220" r="193" fill={`url(#${id}-brass)`} stroke={`url(#${id}-edge)`} strokeWidth="2" />
          <circle cx="220" cy="220" r="188" fill="#132c26" />
          {Array.from({ length: 60 }, (_, index) => {
            const pin = polarPoint(199, index * 6);
            const end = polarPoint(201, index * 6);
            const start = polarPoint(197, index * 6);
            return index % 5 === 0 ? (
              <circle key={index} cx={pin.x} cy={pin.y} r="3.4" fill={`url(#${id}-pin)`} />
            ) : (
              <path key={index} d={`M${start.x} ${start.y} L${end.x} ${end.y}`} stroke="#f9d290" />
            );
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
            <radialGradient id={`${id}-well`} fx=".53" fy=".56">
              <stop offset=".83" stopColor="#081e18" stopOpacity="0" />
              <stop offset=".94" stopColor="#081e18" stopOpacity=".14" />
              <stop offset="1" stopColor="#081e18" stopOpacity=".6" />
            </radialGradient>
            <linearGradient id={`${id}-lens`} x2=".48" y2="1">
              <stop stopColor="#fffbdf" stopOpacity=".23" />
              <stop offset=".38" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#132c26" stopOpacity=".09" />
            </linearGradient>
          </defs>
          <circle cx="220" cy="220" r="187" fill={`url(#${id}-lens)`} />
          <circle cx="220" cy="220" r="187" fill={`url(#${id}-well)`} />
        </svg>
        <div className="wheel-hub">
          <img src="/assets/fourthplace-mark.svg" width="250" height="220" alt="" />
        </div>
        <svg className="wheel-pointer" viewBox="0 0 48 68" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-arrow`} x2=".8" y2=".5">
              <stop stopColor="#fff9df" />
              <stop offset=".45" stopColor="#f9d290" />
              <stop offset="1" stopColor="#c28837" />
            </linearGradient>
          </defs>
          <path d="M5 22A19 19 0 1 1 43 22Q43 31 24 65Q5 31 5 22Z" fill={`url(#${id}-arrow)`} stroke="#633714" strokeWidth="2" />
          <path d="M8 22A16 16 0 0 1 39 15M8 22Q8 28 24 59" fill="none" stroke="#fff5ce" strokeWidth="2" />
          <path d="M24 37L40 25L24 61Z" fill="#95531b" />
          <path d="M24 37L8 25L24 61Z" fill="#ffdfa6" />
          <circle cx="24" cy="21" r="11" fill="#15362e" stroke="#fff5ce" strokeWidth="1.5" />
          <circle cx="24" cy="21" r="5" fill={`url(#${id}-arrow)`} />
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
