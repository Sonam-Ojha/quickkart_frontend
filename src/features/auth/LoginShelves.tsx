import React from 'react';

/** Grocery items drawn for the login background. Every drawing is 200 units tall and stands on y=196. */
const PRODUCTS = {
  milk: {
    width: 110,
    art: <>
      <path d="M12 60 30 22h50l18 38v136H12z" fill="#fff"/>
      <path d="M12 60h86v22H12z" fill="#2f7fd6"/>
      <path d="M30 8h50v16H30z" fill="#dfe6ec"/>
      <path d="M78 60h20v136H78z" opacity=".1"/>
      <circle cx="47" cy="134" r="24" fill="#2f7fd6"/>
    </>,
  },
  bread: {
    width: 150,
    art: <>
      <path d="M8 104c-14-44 148-44 134 0l-6 92H14z" fill="#d98b3f"/>
      <path d="M24 112c-8-28 110-28 102 0l-5 74H29z" fill="#f6d39c"/>
      <path d="M8 140h134v34H10z" fill="#ea580c"/>
    </>,
  },
  jar: {
    width: 100,
    art: <>
      <rect x="18" y="52" width="64" height="18" rx="4" fill="#ffd34d"/>
      <path d="M12 84c0-10 6-14 14-14h48c8 0 14 4 14 14v100c0 8-4 12-12 12H24c-8 0-12-4-12-12z" fill="#c8321e"/>
      <rect x="12" y="104" width="76" height="52" fill="#fff3e0"/>
      <circle cx="50" cy="130" r="15" fill="#c8321e"/>
    </>,
  },
  bottle: {
    width: 74,
    art: <>
      <rect x="26" y="4" width="22" height="16" rx="3" fill="#ffd34d"/>
      <path d="M28 20h18v28c0 12 18 18 18 40v98c0 6-4 10-10 10H20c-6 0-10-4-10-10V88c0-22 18-28 18-40z" fill="#7cc242"/>
      <rect x="10" y="100" width="54" height="50" fill="#fff"/>
      <path d="M52 60c6 6 12 14 12 28v98c0 6-4 10-10 10h-4z" opacity=".13"/>
    </>,
  },
  chips: {
    width: 130,
    art: <>
      <path d="M10 40 20 48 32 38 44 48 56 38 68 48 80 38 92 48 104 38 120 46 112 120 120 196H10l8-76z" fill="#ffb400"/>
      <ellipse cx="64" cy="118" rx="40" ry="30" fill="#c2410c"/>
      <ellipse cx="64" cy="118" rx="25" ry="15" fill="#ffe3a0"/>
    </>,
  },
  apple: {
    width: 150,
    art: <>
      <g>
      <circle cx="44" cy="106" r="30" fill="#d63a2b"/>
      <circle cx="104" cy="106" r="30" fill="#e85a3a"/>
      <circle cx="74" cy="88" r="31" fill="#c42a20"/>
      <path d="M74 60c0-16 8-22 20-24-2 16-8 22-20 24z" fill="#7cc242"/>
      </g>
      <path d="M4 120h142l-10 76H14z" fill="#c98b4b"/>
      <path d="M7 142h136M11 168h128" stroke="#8d5a29" strokeWidth="5"/>
    </>,
  },
  box: {
    width: 120,
    art: <>
      <rect x="10" y="44" width="100" height="152" rx="4" fill="#ea580c"/>
      <rect x="88" y="44" width="22" height="152" opacity=".13"/>
      <path d="M62 66 36 112h20l-6 34 32-46H62z" fill="#fff"/>
      <rect x="24" y="160" width="58" height="16" fill="#ffd9a8"/>
    </>,
  },
  can: {
    width: 80,
    art: <>
      <rect x="10" y="72" width="60" height="124" rx="9" fill="#e9edf0"/>
      <rect x="10" y="92" width="60" height="82" fill="#8d2bc0"/>
      <path d="M26 92h14v82H26z" fill="#fff" opacity=".35"/>
    </>,
  },
  veg: {
    width: 150,
    art: <>
      <g fill="#3f9142">
      <circle cx="40" cy="96" r="26"/>
      <circle cx="74" cy="78" r="32"/>
      <circle cx="110" cy="96" r="26"/>
      </g>
      <path d="M112 108 134 46l10 8-16 62z" fill="#f08a24"/>
      <path d="M134 48c-2-16 6-26 16-30 0 18-4 26-12 34z" fill="#63b04a"/>
      <path d="M4 116h142l-10 80H14z" fill="#e0aa6a"/>
      <path d="M7 142h136M11 168h128" stroke="#a56f36" strokeWidth="5"/>
    </>,
  },
} satisfies Record<string, { width: number; art: React.ReactNode }>;

type ProductKey = keyof typeof PRODUCTS;

const SHELVES: ProductKey[][] = [
  ['bread', 'milk', 'milk', 'jar', 'veg', 'box', 'bottle', 'bottle', 'can', 'can', 'apple', 'chips', 'jar', 'milk', 'bread', 'box'],
  ['apple', 'bottle', 'bottle', 'chips', 'box', 'box', 'jar', 'milk', 'bread', 'can', 'can', 'veg', 'milk', 'jar', 'chips', 'bottle'],
  ['jar', 'jar', 'veg', 'can', 'can', 'milk', 'bread', 'apple', 'box', 'bottle', 'chips', 'chips', 'milk', 'milk', 'veg', 'jar'],
];

/** Full-screen grocery shelves behind the login card. Decorative only. */
export function LoginShelves() {
  return (
    <div aria-hidden="true" className="absolute inset-0 grid grid-rows-3 bg-[#0C5A53]">
      {SHELVES.map((shelf, row) => (
        <div
          key={row}
          className="relative flex min-h-0 items-end justify-center gap-[clamp(10px,1.5vw,26px)] overflow-hidden border-b-[20px] border-[#F0C48F] pb-2 shadow-[inset_0_-9px_0_#073F3A]"
        >
          {/* Shadow under the shelf above */}
          <div className="absolute inset-x-0 top-0 h-[26px] bg-[#0A4F49]" />
          {/* Twice, so very wide screens are filled; the extra is cut off at the sides */}
          {[...shelf, ...shelf].map((key, i) => (
            <svg key={i} viewBox={`0 0 ${PRODUCTS[key].width} 200`} className="relative block h-[78%] max-h-[320px] shrink-0">
              {PRODUCTS[key].art}
            </svg>
          ))}
        </div>
      ))}
    </div>
  );
}
