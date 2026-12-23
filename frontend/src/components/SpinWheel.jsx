import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import Confetti from "./Confetti.jsx";
import { Button } from "@/components/ui/button";
import { Triangle } from "lucide-react";

const FALLBACK = [
  { label: "20% off", code: "off20" },
  { label: "15% off", code: "off15" },
  { label: "10% off", code: "off10" },
  { label: "5% off", code: "off5" },
  { label: "Try the specials", code: "try_again" },
  { label: "Free coffee", code: "free_coffee" },
];

export default function SpinWheel({ onResult, disabled, preview = false }) {
  const canvasRef = useRef(null);
  const [prizes, setPrizes] = useState(FALLBACK);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api("/spinwheel/prizes")
      .then(setPrizes)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 8;
    const slice = (Math.PI * 2) / prizes.length;
    ctx.clearRect(0, 0, size, size);
    prizes.forEach((p, i) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, angle + i * slice, angle + (i + 1) * slice);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? "#6f9f7a" : "#e9e1d2";
      ctx.fill();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle + i * slice + slice / 2);
      ctx.fillStyle = "#183528";
      ctx.font = "600 13px 'Helvetica Neue', Helvetica, Arial, sans-serif";
      ctx.fillText(p.label, r * 0.28, 4);
      ctx.restore();
    });
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fillStyle = "#20372b";
    ctx.fill();
  }, [prizes, angle]);

  async function spin() {
    if (spinning || disabled) return;
    setSpinning(true);
    setMessage("");
    try {
      const result = await api("/spinwheel/spin", {
        method: "POST",
        auth: true,
        role: "customer",
      });
      const idx = Math.max(
        0,
        prizes.findIndex((p) => p.code === result.prize_code),
      );
      const slice = (Math.PI * 2) / prizes.length;
      const start = angle;
      const currentAngle =
        ((start % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const pointerAngle = Math.PI * 1.5;
      const targetSliceCenter = (idx + 0.5) * slice;
      const targetAngle =
        (pointerAngle - targetSliceCenter + Math.PI * 2) % (Math.PI * 2);
      const delta = (targetAngle - currentAngle + Math.PI * 2) % (Math.PI * 2);

      // Whole turns preserve the final landing angle.
      const extraSpins = 5 + Math.floor(Math.random() * 3); // 5, 6, or 7 full turns
      const extraTurns = Math.PI * 2 * extraSpins;

      const end = start + extraTurns + delta;
      const duration = 3800;
      const t0 = performance.now();
      await new Promise((resolve) => {
        const tick = (now) => {
          const t = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setAngle(start + (end - start) * eased);
          if (t < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
      // Normalize stored angle to avoid unbounded growth over many spins
      setAngle(end % (Math.PI * 2));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (result.prize_code === "free_coffee") setConfetti(true);
      setMessage(
        result.already_spun
          ? "Your one spin is already spent."
          : `You landed on ${result.prize_label}.`,
      );
      onResult?.(result);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSpinning(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-6">
      <Confetti fire={confetti} />
      <div className="relative w-full max-w-[340px]">
        <Triangle
          aria-hidden="true"
          size={28}
          className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 rotate-180 fill-brand-forest text-brand-forest"
        />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Prize wheel with discounts, a free coffee, and a try-the-specials result"
          width={340}
          height={340}
          className="h-auto w-full max-w-[340px] rounded-full shadow-paper"
        />
      </div>
      {!preview && (
        <Button
          type="button"
          disabled={spinning || disabled}
          onClick={spin}
          size="lg"
        >
          {spinning
            ? "Spinning…"
            : disabled
              ? "Already spun"
              : "Spin the wheel"}
        </Button>
      )}
      {message && (
        <p className="text-sm italic font-display text-center">{message}</p>
      )}
    </div>
  );
}
