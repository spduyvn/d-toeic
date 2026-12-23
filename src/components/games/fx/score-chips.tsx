/** Điểm hai bên ở mép trên cảnh đấu; số nảy lên khi đổi. */
export function ScoreChips({ mine, rival }: { mine: number; rival: { name: string; score: number } | null }) {
  return (
    <div className="absolute inset-x-2 top-2 flex justify-between text-sm font-bold text-white">
      <span className="rounded-full bg-brand-700/90 px-3 py-0.5 tabular-nums">Bạn <span key={mine} className="fx-pop inline-block">{mine}</span></span>
      {rival && <span className="rounded-full bg-black/65 px-3 py-0.5 tabular-nums">{rival.name} <span key={rival.score} className="fx-pop inline-block">{rival.score}</span></span>}
    </div>
  );
}
