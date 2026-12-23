"use client";

import { loadRecords } from "@/db/game-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { useSpeech } from "@/hooks/use-speech";
import { GAMES, type GameId } from "@/lib/games/games";
import type { IconName } from "@/lib/icons";
import { formatClock } from "@/lib/reading/timing";
import { isDue, State } from "@/lib/srs/card";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "../page-layout";
import { useSettings } from "../settings-provider";
import { Loading } from "../ui";
import { useWordPool } from "../vocab/use-word-pool";

const CARDS: Record<GameId, { icon: IconName; blurb: string }> = {
  "xep-chu": { icon: "letters", blurb: "Xem nghĩa, xếp các chữ cái thành từ. Từ đến hạn được tính vào lịch ôn." },
  "ghep-cap": { icon: "repeat", blurb: "Nối 12 từ với nghĩa của chúng, hai bảng mỗi ván." },
  "ghep-nghe": { icon: "volume", blurb: "Như Ghép cặp nhưng chỉ nghe, không thấy chữ." },
};
const link = (g: GameId) => `/tu-vung/tro-choi/choi/?game=${g}`;

/** /tu-vung/tro-choi/ : chọn game, kỷ lục, bật tắt đồng hồ. */
export function GamesHome() {
  const { settings, update } = useSettings();
  const { available } = useSpeech();
  const pool = useWordPool();
  const data = useLive(async () => ({ records: await loadRecords(getDb()), cards: await getDb().cards.toArray() }));
  const intro = "Ván ngắn 1-3 phút với những từ bạn đã học. Từ đến hạn ôn và từ hay sai được chọn trước.";
  if (!data || !pool.ready) return <PageLayout title="Trò chơi từ vựng" intro={intro}><Loading /></PageLayout>;

  const now = Date.now();
  const learned = data.cards.filter((c) => c.state !== State.New && pool.getWord(c.wordId));
  const count = (g: GameId) => learned.filter((c) => GAMES[g].fits(pool.getWord(c.wordId)!)).length;
  const ready = (g: GameId) => count(g) >= GAMES[g].min;
  const due = learned.filter((c) => isDue(c, now) && GAMES["xep-chu"].fits(pool.getWord(c.wordId)!)).length;
  const games = (["xep-chu", "ghep-cap", "ghep-nghe"] as const).filter((g) => g !== "ghep-nghe" || available);

  const meta = (g: GameId) => {
    const r = data.records[g];
    return r ? `Kỷ lục: ${r.right}/${r.total} từ${r.ms === undefined ? "" : ` trong ${formatClock(r.ms)}`}` : ready(g) ? "Chưa có kỷ lục" : `Cần học ít nhất ${GAMES[g].min} từ`;
  };

  return (
    <PageLayout title="Trò chơi từ vựng" intro={intro}>
      {ready("ghep-cap") ? (
        <HeroCard
          eyebrow="Nên chơi"
          title={due && ready("xep-chu") ? "Xếp chữ" : "Ghép cặp"}
          text={due && ready("xep-chu") ? `${due} từ đến hạn có thể ôn bằng game này.` : "Khởi động nhanh với các từ đã học."}
          action={{ href: link(due && ready("xep-chu") ? "xep-chu" : "ghep-cap"), label: "Chơi ngay" }}
        />
      ) : (
        <HeroCard eyebrow="Chưa đủ từ" title="Học vài từ trước đã" text={`Trò chơi chỉ dùng từ bạn đã học. Bạn có ${learned.length} từ, cần ít nhất ${GAMES["ghep-cap"].min}.`} action={{ href: "/tu-vung/hoc/?che-do=moi", label: "Học từ mới" }} />
      )}

      <div>
        <SectionTitle>Chọn trò chơi</SectionTitle>
        <ul className="grid gap-3 sm:grid-cols-2">
          {games.map((g) => (
            <li key={g}>
              <LinkCard href={link(g)} icon={CARDS[g].icon} skill={g === "ghep-nghe" ? "listening" : "vocab"} title={GAMES[g].title} meta={meta(g)}>{CARDS[g].blurb}</LinkCard>
            </li>
          ))}
        </ul>
      </div>

      <label className="card flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={settings.gameTimer} onChange={(e) => void update({ gameTimer: e.target.checked })} />
        <span>
          <span className="font-semibold">Bấm giờ</span>
          <span className="block text-sm text-muted">Tắt nếu muốn chơi thong thả. Kỷ lục khi đó chỉ tính số từ đúng.</span>
        </span>
      </label>
    </PageLayout>
  );
}
