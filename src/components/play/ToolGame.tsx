import type { ToolItem } from "@/lib/tool-schema";
import { MatchGame, type Submit } from "./games";
import * as G from "./games2";

export function ToolGame({ item, onSubmit }: { item: ToolItem; onSubmit: Submit }) {
  const d = item.data;
  switch (item.kind) {
    case "bins":
      return <G.BinsGame data={d} onSubmit={onSubmit} />;
    case "sequence":
      return <G.SequenceGame data={d} mode={d.mode} onSubmit={onSubmit} />;
    case "mcq":
    case "tf":
      return <G.QuizGame qs={d.qs} onSubmit={onSubmit} />;
    case "fill":
      return <G.FillBankGame items={d.items} words={d.words} onSubmit={onSubmit} />;
    case "match":
      return <MatchGame data={d} onSubmit={onSubmit} />;
    case "picks":
      return (
        <G.PicksGame qs={d.qs} perCorrect={d.perCorrect} pending={d.pending} onSubmit={onSubmit} />
      );
    case "chooseone":
      return <G.ChooseOneGame qs={d.qs} onSubmit={onSubmit} />;
    default:
      return <p>এই কাজটি দেখানো যাচ্ছে না।</p>;
  }
}
