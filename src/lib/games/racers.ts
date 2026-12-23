/** Nhân vật, map và vị trí xe của đường đua. Nhân vật tự thiết kế, chỉ gợi phong cách. Hàm thuần. */
export const RACER_IDS = ["ti", "thay", "coba", "sep"] as const;
export type RacerId = (typeof RACER_IDS)[number];
export const MAP_IDS = ["saigon", "haivan", "sanbay"] as const;
export type MapId = (typeof MAP_IDS)[number];

export type Mood = "lead" | "behind" | "win" | "lose";
export interface Racer {
  name: string;
  blurb: string;
  lines: Record<Mood, readonly string[]>;
}

export const RACERS: Record<RacerId, Racer> = {
  ti: {
    name: "Mini School",
    blurb: "Cao gầy ngậm tăm, xe xanh",
    lines: { lead: ["Hít khói nha!", "Túi rỗng, tăm vẫn ngậm!"], behind: ["Nhường anh em chút!", "Chờ sang số đã!"], win: ["Đói mà vẫn về nhất!"], lose: ["Hết xăng chứ không hết tài."] },
  },
  thay: {
    name: "Rose Teacher",
    blurb: "Sơ mi hoa hồng, mui trần",
    lines: { lead: ["Chịu khó là có điểm!", "Có học mới có từ!"], behind: ["Cần cù bù tốc độ.", "Cứ từ từ, chắc ăn."], win: ["Có làm, có cúp!"], lose: ["Thua thì học tiếp thôi."] },
  },
  coba: {
    name: "Cô Ba Bún",
    blurb: "Xe bún gắn động cơ",
    lines: { lead: ["Tránh ra, nước sôi!", "Bún nóng tới đây!"], behind: ["Khoan, rớt cọng hành!", "Để cô thêm ga!"], win: ["Thắng rồi, tặng thêm chả!"], lose: ["Mai cô bán sớm hơn."] },
  },
  sep: {
    name: "Sếp Deadline",
    blurb: "Ghế văn phòng gắn tên lửa",
    lines: { lead: ["Họp xong trước giờ!", "Deadline phía sau kìa!"], behind: ["Ai dời lịch vậy?", "Chờ uống nốt cà phê!"], win: ["Chốt KPI!"], lose: ["Ta sẽ họp rút kinh nghiệm."] },
  },
};
export const MAPS: Record<MapId, string> = { saigon: "Phố đêm Sài Gòn", haivan: "Đèo Hải Vân", sanbay: "Sân bay" };

/** Đối thủ máy là một nhân vật khác người chơi. */
export function rivalRacer(mine: RacerId, rng: () => number): RacerId {
  const others = RACER_IDS.filter((r) => r !== mine);
  return others[Math.floor(rng() * others.length) % others.length];
}

const MID = 34;
const REACH = 32;
/**
 * Vị trí hai xe theo phần trăm chiều ngang (mép trái của xe). Màn hình đi theo cuộc đua nên chỉ khoảng cách điểm
 * quyết định vị trí: hơn 10 điểm đã thấy rõ, hơn nhiều thì xe vẫn không ra khỏi màn. Chơi một mình thì xe tiến dần.
 */
export function racePositions(mine: number, theirs: number | null): { me: number; rival: number } {
  if (theirs === null) return { me: 4 + 62 * Math.tanh(mine / 200), rival: 0 };
  const shift = REACH * Math.tanh((mine - theirs) / 60);
  return { me: MID + shift, rival: MID - shift };
}

/** Kéo co: dây dịch về phía mình bao nhiêu phần trăm chiều ngang (âm là bị kéo đi). Chơi một mình thì kéo dần. */
export const TUG_REACH = 12;
export const tugShift = (mine: number, theirs: number | null): number => TUG_REACH * Math.tanh(theirs === null ? mine / 200 : (mine - theirs) / 60);
