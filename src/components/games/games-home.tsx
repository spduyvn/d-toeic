"use client";

import { loadDuel, loadRecords } from "@/db/game-repo";
import { getDb } from "@/db/schema";
import { useLive } from "@/hooks/use-live";
import { useSpeech } from "@/hooks/use-speech";
import { GAMES, type GameId } from "@/lib/games/games";
import { DUEL_MIN_WORDS, DUEL_TITLES, ghostScore, RANKS, STARS, type DuelGame } from "@/lib/games/duel";
import type { IconName } from "@/lib/icons";
import { formatClock } from "@/lib/reading/timing";
import { isDue, State } from "@/lib/srs/card";
import { HeroCard, LinkCard, PageLayout, SectionTitle } from "../page-layout";
import { useSettings } from "../settings-provider";
import { Loading } from "../ui";
import { useWordPool } from "../vocab/use-word-pool";

const CARDS: Record<GameId, { icon: IconName; blurb: string }> = {
  "xep-chu": { icon: "letters", blurb: "Xếp chữ: xem nghĩa, xếp chữ cái lên toa thành từ đúng cho tàu chạy. Từ đến hạn được tính vào lịch ôn." },
  "ghep-cap": { icon: "repeat", blurb: "Ghép cặp: nối 12 từ với nghĩa của chúng để gửi hết vali." },
  "sinh-ton": { icon: "heart", blurb: "Sinh tồn: chọn đúng nghĩa trước khi chó đuổi kịp, càng chạy càng gấp." },
  "chu-roi": { icon: "letters", blurb: "Chữ rơi: thùng hàng mang nghĩa rơi xuống, gõ đúng từ tiếng Anh để bắt trước khi vỡ." },
  "ghep-nghe": { icon: "volume", blurb: "Nghe rồi ghép: chỉ nghe từ, không thấy chữ, rồi chọn nghĩa đúng." },
};
const DUELS: Record<DuelGame, { icon: IconName; blurb: string }> = {
  "dung-sai": { icon: "check", blurb: "Đúng hay sai: xem từ và nghĩa có khớp nhau không, trả lời đúng thì xe vọt lên." },
  "ghep-cap": { icon: "repeat", blurb: "Ghép cặp: nối đúng từ với nghĩa để kéo đối thủ xuống bùn." },
};
const link = (g: GameId) => `/tu-vung/tro-choi/choi/?game=${g}`;

/** /tu-vung/tro-choi/ : chọn game, kỷ lục, bật tắt đồng hồ. */
export function GamesHome() {
  const { settings, update } = useSettings();
  const { available } = useSpeech();
  const pool = useWordPool();
  const data = useLive(async () => ({ records: await loadRecords(getDb()), duel: await loadDuel(getDb()), cards: await getDb().cards.toArray() }));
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
    if (r && GAMES[g].endless) return `Kỷ lục: ${r.right} từ`;
    return r ? `Kỷ lục: ${r.right}/${r.total} từ${r.ms === undefined ? "" : ` trong ${formatClock(r.ms)}`}` : ready(g) ? "Chưa có kỷ lục" : `Cần học ít nhất ${GAMES[g].min} từ`;
  };

  const list = (ids: readonly GameId[]) => (
    <ul className="grid gap-3 sm:grid-cols-2">
      {ids.map((g) => (
        <li key={g}>
          <LinkCard href={link(g)} icon={CARDS[g].icon} skill={g === "ghep-nghe" ? "listening" : "vocab"} title={GAMES[g].title} meta={meta(g)}>{CARDS[g].blurb}</LinkCard>
        </li>
      ))}
    </ul>
  );

  return (
    <PageLayout title="Trò chơi từ vựng" intro={intro}>
      {ready("ghep-cap") ? (
        <HeroCard
          eyebrow="Nên chơi"
          title={due && ready("xep-chu") ? GAMES["xep-chu"].title : GAMES["ghep-cap"].title}
          text={due && ready("xep-chu") ? `${due} từ đến hạn có thể ôn bằng game này.` : "Khởi động nhanh với các từ đã học."}
          action={{ href: link(due && ready("xep-chu") ? "xep-chu" : "ghep-cap"), label: "Chơi ngay" }}
        />
      ) : (
        <HeroCard eyebrow="Chưa đủ từ" title="Học vài từ trước đã" text={`Trò chơi chỉ dùng từ bạn đã học. Bạn có ${learned.length} từ, cần ít nhất ${GAMES["ghep-cap"].min}.`} action={{ href: "/tu-vung/hoc/?che-do=moi", label: "Học từ mới" }} />
      )}

      {learned.length >= DUEL_MIN_WORDS && (
        <div>
          <SectionTitle>Đấu 60 giây</SectionTitle>
          <p className="-mt-1 mb-3 text-sm text-soft">
            Đấu với máy để lên hạng, hoặc đua với ván tốt nhất của chính bạn. Hạng hiện tại: <strong className="text-ink">{RANKS[data.duel.rank].name}</strong>, thắng {data.duel.stars}/{STARS} trận.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {(["dung-sai", "ghep-cap"] as const).map((g) => (
              <li key={g}>
                <LinkCard href={`/tu-vung/tro-choi/dau/?game=${g}`} icon={DUELS[g].icon} skill="vocab" title={DUEL_TITLES[g]} meta={data.duel.ghosts[g] ? `Ván tốt nhất: ${ghostScore(data.duel.ghosts[g])} điểm` : "Chưa đấu ván nào"}>{DUELS[g].blurb}</LinkCard>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <SectionTitle>Thử thách 3 mạng</SectionTitle>
        {list(["sinh-ton", "chu-roi"])}
      </div>

      <div>
        <SectionTitle>Chơi thong thả</SectionTitle>
        {list(games)}
      </div>

      <label className="card flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={settings.gameSound} onChange={(e) => void update({ gameSound: e.target.checked })} />
        <span className="font-semibold">Âm thanh và rung trong game</span>
      </label>
      <label className="card flex cursor-pointer items-center gap-3">
        <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={settings.gameTimer} onChange={(e) => void update({ gameTimer: e.target.checked })} />
        <span>
          <span className="font-semibold">Bấm giờ</span>
          <span className="block text-sm text-muted">Tắt nếu muốn chơi thong thả. Kỷ lục khi đó chỉ tính số từ đúng. Chế độ đấu luôn có đồng hồ.</span>
        </span>
      </label>
    </PageLayout>
  );
}
