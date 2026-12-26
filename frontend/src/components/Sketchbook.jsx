import { useEffect, useRef, useState } from "react";
import { ReactSketchCanvas } from "react-sketch-canvas";
import {
  Pencil,
  Eraser,
  Undo2,
  Redo2,
  Download,
  Trash2,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Lettering, Wash } from "@/components/Paint";
import "./sketchbook.css";
const COLORS = [
  ["Forest", "#155942"],
  ["Charcoal", "#253531"],
  ["Clay", "#b65c42"],
  ["Gold", "#b18a35"],
  ["Blue", "#527e9b"],
];
const KEY = "fourth-place-sketch-v2";
export default function Sketchbook() {
  const canvas = useRef(null),
    restored = useRef(false),
    storageWarning = useRef(false);
  const [color, setColor] = useState(COLORS[0][1]),
    [width, setWidth] = useState(4),
    [tool, setTool] = useState("pen"),
    [saved, setSaved] = useState(false);
  useEffect(() => {
    if (restored.current || !canvas.current) return;
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(data) && data.length) canvas.current.loadPaths(data);
    } catch {
      toast.error("The saved sketch could not open. You can start a new page.");
    }
    restored.current = true;
  }, []);
  function change(paths) {
    if (!restored.current) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(paths));
      setSaved(paths.length > 0);
    } catch {
      if (!storageWarning.current) {
        toast.error(
          "This browser cannot save the sketch. Download a copy before you leave.",
        );
        storageWarning.current = true;
      }
    }
  }
  function changeTool(value) {
    if (!value) return;
    setTool(value);
    canvas.current?.eraseMode(value === "eraser");
  }
  async function download() {
    try {
      const href = await canvas.current.exportImage("png");
      const link = document.createElement("a");
      link.download = "fourth-place-sketch.png";
      link.href = href;
      link.click();
      toast.success("Your sketch is ready to download.");
    } catch {
      toast.error("The download failed. Please try again.");
    }
  }
  return (
    <section className="room sketchbook" data-tone="honey">
      <Wash color="cream" className="sketchbook-cream" />
      <Wash color="leaf" className="sketchbook-leaf" />
      <div className="stage">
        <h2>
          <span className="display">A page for</span>{" "}
          <Lettering
            name="next-idea"
            stacked="next-idea-stacked"
            text="your next idea."
          />
        </h2>
        <p className="lede sketchbook-text">
          Pick a color and draw. Your sketch stays in this browser. Download it
          when you are done.
        </p>
        <div className="sketch-board paint-glass" data-glass="light">
          <div className="sketch-toolbar">
            <div className="sketch-tools">
              <ToggleGroup
                type="single"
                value={tool}
                onValueChange={changeTool}
                aria-label="Drawing tool"
              >
                <ToggleGroupItem value="pen" aria-label="Pen">
                  <Pencil size={17} />
                </ToggleGroupItem>
                <ToggleGroupItem value="eraser" aria-label="Eraser">
                  <Eraser size={17} />
                </ToggleGroupItem>
              </ToggleGroup>
              <div
                className="sketch-colors"
                role="group"
                aria-label="Ink color"
              >
                {COLORS.map(([name, value]) => (
                  <Button
                    key={name}
                    variant="ghost"
                    size="icon"
                    aria-label={name + " ink"}
                    aria-pressed={color === value}
                    onClick={() => {
                      setColor(value);
                      changeTool("pen");
                    }}
                    className="sketch-color"
                  >
                    <span
                      className="size-5 rounded-full"
                      style={{ background: value }}
                    />
                  </Button>
                ))}
              </div>
              <div className="sketch-width">
                <label htmlFor="brush-width" className="text-sm">
                  Width
                </label>
                <Slider
                  id="brush-width"
                  aria-label="Brush width"
                  value={[width]}
                  min={1}
                  max={16}
                  step={1}
                  onValueChange={([value]) => setWidth(value)}
                  className="w-24"
                />
                <span className="numeric w-5 text-xs">{width}</span>
              </div>
            </div>
            <div className="sketch-actions">
              <Button
                size="icon"
                variant="ghost"
                aria-label="Undo stroke"
                onClick={() => canvas.current?.undo()}
              >
                <Undo2 />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Redo stroke"
                onClick={() => canvas.current?.redo()}
              >
                <Redo2 />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="icon" variant="ghost" aria-label="Clear sketch">
                    <Trash2 />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear this page?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Download your sketch first if you want to keep a copy.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep drawing</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => canvas.current?.clearCanvas()}
                    >
                      Clear page
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button className="sketch-save" onClick={download}>
                <Download />
                Save PNG
              </Button>
            </div>
          </div>
          <div className="sketch-surface" aria-label="Sketchbook drawing area">
            <ReactSketchCanvas
              ref={canvas}
              width="100%"
              height="100%"
              strokeWidth={width}
              strokeColor={color}
              eraserWidth={20}
              canvasColor="#fffdfa"
              style={{ border: "none", borderRadius: 0 }}
              onChange={change}
            />
          </div>
          <div className="sketch-notes">
            <p>
              Use a mouse, a finger, or a pen. This page is private to your
              device.
            </p>
            <span role="status">
              {saved ? (
                <>
                  <Check size={15} aria-hidden="true" />
                  Saved on this device
                </>
              ) : (
                "A fresh page"
              )}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
