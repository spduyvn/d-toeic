import { OUT } from "../race/racer-art";

/** Chó xóm: chạy, vẫy đuôi, nhe răng; viền và cách tô bóng như nhân vật. */
export function DogArt({ className = "" }: { className?: string }) {
  const leg = (x: number, cls: string, fill: string, paw: string) => (
    <g className={cls} style={{ transformOrigin: `${x}px 50px` }}>
      <path {...OUT} d={`M${x - 5} 46h10l-1 17h-8z`} fill={fill} />
      <path {...OUT} d={`M${x - 5} 61h9q5 0 5 6h-14z`} fill={paw} />
    </g>
  );
  return (
    <svg viewBox="0 0 110 72" className={className} aria-hidden focusable="false">
      {leg(28, "dog-leg-b", "#a85a1c", "#d9c3a5")}
      {leg(58, "dog-leg-a", "#a85a1c", "#d9c3a5")}
      <path {...OUT} className="dog-tail" d="M20 38Q4 34 6 14q8 0 10 10 3 5 10 6z" fill="#c26a22" />
      <path {...OUT} d="M16 38q0-13 16-13h32q12 0 12 13 0 16-14 16H30q-14 0-14-16z" fill="#e08a34" />
      <path d="M20 47q4 8 12 8h30q9 0 12-8-24 5-54 0z" fill="#f6dfb8" />
      <path d="M34 25h18l-4 11q-6 3-11-1z" fill="#c26a22" />
      {leg(24, "dog-leg-a", "#e08a34", "#fff3dc")}
      {leg(64, "dog-leg-b", "#e08a34", "#fff3dc")}
      <path {...OUT} d="M56 32q2 8 14 10l12-2-2-10z" fill="#ef4444" />
      <circle cx="70" cy="44" r="4" fill="#facc15" />
      <path {...OUT} d="M54 20Q54 2 74 2q14 0 18 10l12 3q5 2 4 8-1 5-6 5l-4 0q-2 11-20 11-24 0-24-19z" fill="#e08a34" />
      <path d="M78 24q14-6 30-1-1 5-6 5l-4 0q-2 11-20 11-8 0-13-3 12-1 13-12z" fill="#f6dfb8" />
      <path {...OUT} d="M80 27q10 4 21 1-1 9-10 9-9 0-11-10z" fill="#7f1d1d" />
      <path d="M83 28l3 5 3-4 3 4 3-5zM87 37l2-3 3 3z" fill="#fff" />
      <path {...OUT} d="M58 13Q50 0 56-1q8 0 14 7zM78 5q0-8 5-7 6 2 6 13z" fill="#a85a1c" />
      <ellipse cx="82" cy="15" rx="4" ry="4.8" fill="#fff" /><circle cx="83.5" cy="15.5" r="2.5" fill="#2b2d38" />
      <path d="M75 8l11 4" stroke="#7a3d10" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="105" cy="17" rx="4.5" ry="3.5" fill="#2b2d38" />
    </svg>
  );
}
