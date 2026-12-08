import { useRef, useState } from "react";
import { Eraser, Pencil, Undo2, Redo2, Hand } from "lucide-react";
import { cn } from "@/lib/utils";

type Sticker = { e: string; l: string; g: string };
type Obj =
  | { kind: "path"; d: string; color: string; w: number }
  | { kind: "sticker"; id: number; e: string; g: string; x: number; y: number };

const COLORS = [
  "var(--foreground)",
  "var(--primary)",
  "var(--secondary)",
  "var(--accent)",
  "var(--sky-foreground)",
  "var(--destructive)",
];

export type SceneResult = { svg: string; natural: number; social: number; count: number };

export function SceneBuilder({
  stickers,
  bgClass,
  onChange,
  children,
}: {
  stickers: Sticker[];
  bgClass: string;
  onChange: (r: SceneResult) => void;
  children?: React.ReactNode;
}) {
  const [objs, setObjs] = useState<Obj[]>([]);
  const [redo, setRedo] = useState<Obj[][]>([]);
  const [tool, setTool] = useState<"pen" | "eraser" | "move" | number>("pen");
  const [color, setColor] = useState<string>(COLORS[1]!);
  const svgRef = useRef<SVGSVGElement>(null);
  const drawing = useRef<string | null>(null);
  const dragId = useRef<number | null>(null);
  const [live, setLive] = useState<string | null>(null);

  const commit = (next: Obj[]) => {
    setRedo([]);
    setObjs(next);
    emit(next);
  };
  const emit = (next: Obj[]) => {
    const st = next.filter((o): o is Extract<Obj, { kind: "sticker" }> => o.kind === "sticker");
    setTimeout(() => {
      onChange({
        svg: svgRef.current?.outerHTML ?? "",
        natural: new Set(st.filter((s) => s.g === "n").map((s) => s.e)).size,
        social: new Set(st.filter((s) => s.g === "s").map((s) => s.e)).size,
        count: next.length,
      });
    }, 0);
  };

  const pt = (ev: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * 400,
      y: ((ev.clientY - r.top) / r.height) * 300,
    };
  };

  const down = (ev: React.PointerEvent) => {
    const p = pt(ev);
    if (typeof tool === "number") {
      const s = stickers[tool]!;
      commit([...objs, { kind: "sticker", id: Date.now(), e: s.e, g: s.g, x: p.x, y: p.y }]);
      return;
    }
    (ev.target as Element).setPointerCapture?.(ev.pointerId);
    if (tool === "pen" || tool === "eraser") {
      drawing.current = `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      setLive(drawing.current);
    }
  };
  const move = (ev: React.PointerEvent) => {
    const p = pt(ev);
    if (drawing.current) {
      drawing.current += ` L${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      setLive(drawing.current);
    } else if (dragId.current !== null) {
      setObjs((o) =>
        o.map((x) =>
          x.kind === "sticker" && x.id === dragId.current ? { ...x, x: p.x, y: p.y } : x,
        ),
      );
    }
  };
  const up = () => {
    if (drawing.current) {
      const d = drawing.current;
      drawing.current = null;
      setLive(null);
      commit([
        ...objs,
        {
          kind: "path",
          d,
          color: tool === "eraser" ? "var(--card)" : color,
          w: tool === "eraser" ? 22 : 6,
        },
      ]);
    }
    if (dragId.current !== null) {
      dragId.current = null;
      emit(objs);
    }
  };

  const undo = () => {
    if (!objs.length) return;
    setRedo((r) => [...r, objs]);
    const next = objs.slice(0, -1);
    setObjs(next);
    emit(next);
  };
  const doRedo = () => {
    const last = redo.at(-1);
    if (!last) return;
    setRedo((r) => r.slice(0, -1));
    setObjs(last);
    emit(last);
  };

  const toolBtn = (active: boolean) =>
    cn(
      "tile flex h-14 min-w-14 items-center justify-center px-2 text-3xl",
      active && "border-primary bg-primary/15",
    );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {stickers.map((s, i) => (
          <button
            key={s.e + i}
            type="button"
            aria-label={s.l}
            title={s.l}
            className={toolBtn(tool === i)}
            onClick={() => setTool(i)}
          >
            {s.e}
          </button>
        ))}
      </div>
      <div className={cn("relative overflow-hidden rounded-3xl border-4 border-border", bgClass)}>
        {children}
        <svg
          ref={svgRef}
          viewBox="0 0 400 300"
          xmlns="http://www.w3.org/2000/svg"
          className="block aspect-[4/3] w-full touch-none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerLeave={up}
        >
          {objs.map((o, i) =>
            o.kind === "path" ? (
              <path
                key={i}
                d={o.d}
                stroke={o.color}
                strokeWidth={o.w}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <text
                key={o.id}
                x={o.x}
                y={o.y}
                fontSize="44"
                textAnchor="middle"
                dominantBaseline="middle"
                style={{ cursor: tool === "move" ? "grab" : undefined }}
                onPointerDown={(ev) => {
                  if (tool === "move") {
                    ev.stopPropagation();
                    (ev.target as Element).setPointerCapture?.(ev.pointerId);
                    dragId.current = o.id;
                  }
                }}
              >
                {o.e}
              </text>
            ),
          )}
          {live && (
            <path
              d={live}
              stroke={tool === "eraser" ? "var(--card)" : color}
              strokeWidth={tool === "eraser" ? 22 : 6}
              fill="none"
              strokeLinecap="round"
            />
          )}
        </svg>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label="পেন্সিল"
          className={toolBtn(tool === "pen")}
          onClick={() => setTool("pen")}
        >
          <Pencil />
        </button>
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label="রং"
            onClick={() => {
              setColor(c);
              setTool("pen");
            }}
            className={cn(
              "h-11 w-11 rounded-full border-4",
              color === c && tool === "pen" ? "border-foreground" : "border-card",
            )}
            style={{ background: c }}
          />
        ))}
        <button
          type="button"
          aria-label="রাবার"
          className={toolBtn(tool === "eraser")}
          onClick={() => setTool("eraser")}
        >
          <Eraser />
        </button>
        <button
          type="button"
          aria-label="সরাও"
          className={toolBtn(tool === "move")}
          onClick={() => setTool("move")}
        >
          <Hand />
        </button>
        <button type="button" aria-label="আগের অবস্থা" className={toolBtn(false)} onClick={undo}>
          <Undo2 />
        </button>
        <button type="button" aria-label="আবার করো" className={toolBtn(false)} onClick={doRedo}>
          <Redo2 />
        </button>
      </div>
    </div>
  );
}
