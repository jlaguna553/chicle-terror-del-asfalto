import { useId, type SVGProps } from "react";

const INK = "#42242c";

type ArtProps = Omit<SVGProps<SVGSVGElement>, "children">;

/** Avatar cuadrado del chicle para el HUD y la marca. */
export function ChicleAvatar(props: ArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <radialGradient id={`av-${uid}`} cx="34%" cy="27%" r="82%">
          <stop offset="0" stopColor="#ffe1ed" />
          <stop offset="0.36" stopColor="#ffa8cc" />
          <stop offset="0.75" stopColor="#ff72a8" />
          <stop offset="1" stopColor="#e84a89" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="13" fill="#62c7c0" />
      <path d="M0 44 Q16 34 32 42 T64 38 V64 H0 Z" fill="#4fb5ae" opacity="0.65" />
      <circle cx="53" cy="12" r="9" fill="#84d8d0" opacity="0.55" />
      <circle cx="11" cy="17" r="2" fill="#fff" opacity="0.45" />
      <circle cx="51" cy="30" r="1.6" fill="#fff" opacity="0.4" />
      <ellipse cx="33" cy="54" rx="20" ry="5" fill="#2b7773" opacity="0.35" />
      {/* pegote inferior */}
      <path
        d="M22 45 C22 52 25 56 28 56 C31 56 31 50 34 50 C37 50 37 59 41 59 C45 59 46 51 45 45 Z"
        fill="#f35c97"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M14 36 C10 27 14 16 25 13 C31 7 39 8 42 13 C49 11 55 16 54 23 C60 27 59 36 53 40 C52 47 45 50 39 47 C35 51 28 49 26 45 C20 46 15 42 14 36 Z"
        fill={`url(#av-${uid})`}
        stroke={INK}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <ellipse
        cx="24"
        cy="22"
        rx="7.5"
        ry="3"
        fill="#fff"
        fillOpacity="0.5"
        transform="rotate(-32 24 22)"
      />
      <circle cx="17.5" cy="31" r="1.8" fill="#fff" fillOpacity="0.4" />
      {/* carita */}
      <ellipse cx="21.5" cy="29" rx="4.2" ry="6.1" fill="#fffaf1" stroke={INK} strokeWidth="2.2" />
      <ellipse cx="37.2" cy="28" rx="4.2" ry="6.1" fill="#fffaf1" stroke={INK} strokeWidth="2.2" />
      <circle cx="22.8" cy="29.4" r="2.1" fill="#3a1f2c" />
      <circle cx="38.4" cy="28.4" r="2.1" fill="#3a1f2c" />
      <circle cx="22.1" cy="28.5" r="0.8" fill="#fff" />
      <circle cx="37.7" cy="27.5" r="0.8" fill="#fff" />
      <path
        d="M25 36.2 Q30.5 39.6 36.5 35.4 Q35 44.2 29.8 43.8 Q25.8 43.4 25 36.2 Z"
        fill="#5b1b34"
        stroke={INK}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M28 42 Q30.4 40.2 33.2 41.6 Q31.6 44 29.8 43.7 Q28.5 43.2 28 42 Z" fill="#ff7c9c" />
      <ellipse cx="14.2" cy="36.5" rx="3.4" ry="1.8" fill="#ff4f88" opacity="0.35" />
      <ellipse cx="45" cy="34.5" rx="3.1" ry="1.7" fill="#ff4f88" opacity="0.35" />
    </svg>
  );
}

/**
 * Mascota grande: chicle con tentáculos, objetos incrustados y carita feliz.
 * Se usa en el menú y en la pantalla de resultados.
 */
export function BlobMascot(props: ArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const body =
    "M78 126 C71 94 95 64 127 60 C146 52 177 56 201 70 C229 85 238 115 225 146 C215 177 187 198 154 198 C128 202 98 189 85 165 C78 154 76 140 78 126 Z";
  const tentacles = [
    "M120 72 C98 50 115 32 84 23",
    "M86 116 C58 99 38 116 19 116",
    "M112 170 C92 190 91 209 67 214",
    "M190 166 C216 182 210 206 240 211",
    "M218 101 C245 94 250 66 273 69",
    "M218 144 C242 147 252 156 265 146",
  ];
  const bulbs: Array<[number, number, number]> = [
    [82, 22, 18],
    [17, 116, 17],
    [65, 214, 17],
    [242, 211, 18],
    [275, 69, 18],
    [265, 146, 12.5],
  ];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 250"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <radialGradient id={`body-${uid}`} cx="33%" cy="25%" r="86%">
          <stop offset="0" stopColor="#ffe4ee" />
          <stop offset="0.3" stopColor="#ffb0d1" />
          <stop offset="0.66" stopColor="#ff76ab" />
          <stop offset="1" stopColor="#e94b89" />
        </radialGradient>
        <linearGradient id={`sole-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf2df" />
          <stop offset="1" stopColor="#d7c5a7" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <path d={body} />
        </clipPath>
        <clipPath id={`mouth-${uid}`}>
          <path d="M118 142 Q131 135 148 139 Q165 134 179 141 Q173 172 147 173 Q123 171 118 142 Z" />
        </clipPath>
      </defs>

      <ellipse cx="150" cy="236" rx="102" ry="12" fill="rgba(46,28,22,0.16)" />

      {/* tentáculos */}
      {tentacles.map((d, index) => (
        <g key={d}>
          <path d={d} fill="none" stroke={INK} strokeWidth="31" strokeLinecap="round" />
          <path d={d} fill="none" stroke="#ff7eb2" strokeWidth="22.5" strokeLinecap="round" />
          <path
            d={d}
            fill="none"
            stroke="#ffc5de"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeDasharray={`${20 + index * 3} ${200 - index * 8}`}
            transform="translate(-2.4 -3.2)"
            opacity="0.7"
          />
        </g>
      ))}
      {bulbs.map(([cx, cy, r], index) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={r + 4} fill={INK} />
          <circle cx={cx} cy={cy} r={r} fill="#ff7eb2" />
          <ellipse
            cx={cx - r * 0.3}
            cy={cy - r * 0.36}
            rx={r * 0.38}
            ry={r * 0.22}
            fill="#fff"
            fillOpacity="0.55"
            transform={`rotate(${index % 2 === 0 ? -30 : 24} ${cx - r * 0.3} ${cy - r * 0.36})`}
          />
        </g>
      ))}
      {/* gotitas decorativas */}
      <g>
        <circle cx="35" cy="149" r="6" fill="#ff86b7" stroke={INK} strokeWidth="3" />
        <circle cx="287" cy="110" r="5" fill="#ff86b7" stroke={INK} strokeWidth="2.8" />
        <circle cx="102" cy="235" r="4.2" fill="#ff86b7" stroke={INK} strokeWidth="2.6" />
      </g>

      {/* cuerpo */}
      <path d={body} fill={`url(#body-${uid})`} />
      <g clipPath={`url(#clip-${uid})`}>
        <ellipse cx="160" cy="190" rx="90" ry="40" fill="#cf3a7a" opacity="0.2" />
        <path
          d="M73 115 C92 68 128 54 166 57"
          fill="none"
          stroke="#fff"
          strokeWidth="13"
          strokeLinecap="round"
          opacity="0.24"
        />
        <ellipse
          cx="116"
          cy="86"
          rx="27"
          ry="11.5"
          fill="#fff"
          fillOpacity="0.5"
          transform="rotate(-28 116 86)"
        />
        <circle cx="95" cy="108" r="6.5" fill="#fff" fillOpacity="0.45" />
        <circle cx="207" cy="82" r="4.6" fill="#fff" fillOpacity="0.3" />
        {/* burbujitas */}
        <circle cx="101" cy="131" r="7" fill="none" stroke="#fff" strokeWidth="3" opacity="0.25" />
        <circle cx="193" cy="165" r="5" fill="none" stroke="#fff" strokeWidth="2.6" opacity="0.22" />
      </g>
      <path d={body} fill="none" stroke={INK} strokeWidth="6.5" strokeLinejoin="round" />

      {/* objetos incrustados */}
      <g transform="rotate(12 207 132)">
        <circle cx="207" cy="132" r="18.5" fill={INK} />
        <circle cx="207" cy="132" r="15.2" fill="#ffc744" />
        <circle cx="207" cy="132" r="11.4" fill="#ffdc6d" stroke="#bd7a1e" strokeWidth="2.2" />
        <path
          d="M207 123.4l2.6 5.3 5.8.85-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.85 2.6-5.3z"
          fill="#fff6c7"
          stroke="#a96812"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M197.5 124.5a11.6 11.6 0 0 1 6.5-5.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      </g>
      <g transform="rotate(-32 96 160)">
        <circle cx="84" cy="160" r="12" fill={INK} />
        <circle cx="84" cy="160" r="8.4" fill="#e1a94b" />
        <circle cx="84" cy="160" r="3.8" fill="#a86f28" />
        <rect x="94" y="154.5" width="34" height="11" rx="5" fill={INK} />
        <rect x="96" y="157" width="30" height="6" rx="3" fill="#e1a94b" />
        <rect x="115" y="161" width="4.2" height="9" rx="1.6" fill={INK} />
        <rect x="116" y="161" width="2.2" height="7.2" rx="0.8" fill="#e1a94b" />
        <rect x="122" y="161" width="4.2" height="10" rx="1.6" fill={INK} />
        <rect x="123" y="161" width="2.2" height="8.2" rx="0.8" fill="#e1a94b" />
        <path d="M79 155a8.6 8.6 0 0 1 6-2.4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      </g>
      <g transform="rotate(16 154 174)">
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={154 + Math.cos(a) * 13.4}
              cy={174 + Math.sin(a) * 13.4}
              r={3.8}
              fill={INK}
            />
          );
        })}
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <circle
              key={`f-${i}`}
              cx={154 + Math.cos(a) * 13.4}
              cy={174 + Math.sin(a) * 13.4}
              r={2.4}
              fill="#4eb9ad"
            />
          );
        })}
        <circle cx="154" cy="174" r="13.4" fill={INK} />
        <circle cx="154" cy="174" r="11" fill="#4eb9ad" />
        <circle cx="154" cy="174" r="7.8" fill="none" stroke="#fff" strokeWidth="2" opacity="0.6" />
        <path
          d="M154 168.4l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6 1.8-3.6z"
          fill="#237e76"
        />
      </g>

      {/* cejas */}
      <path d="M112 87 Q124 80 137 86" fill="none" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
      <path d="M160 83 Q174 76 188 84" fill="none" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />

      {/* ojos */}
      <g>
        <ellipse cx="126" cy="111" rx="14.5" ry="18.5" fill="#fffaf1" stroke={INK} strokeWidth="5.5" />
        <ellipse cx="170" cy="109" rx="14.5" ry="18.5" fill="#fffaf1" stroke={INK} strokeWidth="5.5" />
        <circle cx="131.2" cy="106.8" r="7.4" fill="#3a1f2c" />
        <circle cx="174.6" cy="104.6" r="7.4" fill="#3a1f2c" />
        <circle cx="128.8" cy="104.2" r="2.7" fill="#fff" />
        <circle cx="172.2" cy="102" r="2.7" fill="#fff" />
        <circle cx="134.2" cy="110.4" r="1.25" fill="#fff" fillOpacity="0.8" />
        <circle cx="177.6" cy="108.2" r="1.25" fill="#fff" fillOpacity="0.8" />
      </g>

      {/* mejillas */}
      <ellipse cx="101" cy="137" rx="13" ry="7.2" fill="#ff4f88" opacity="0.34" />
      <ellipse cx="198" cy="134" rx="12" ry="6.8" fill="#ff4f88" opacity="0.34" />

      {/* boca abierta */}
      <path
        d="M118 142 Q131 135 148 139 Q165 134 179 141 Q173 172 147 173 Q123 171 118 142 Z"
        fill="#5b1b34"
        stroke={INK}
        strokeWidth="5.5"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#mouth-${uid})`}>
        <ellipse cx="149" cy="167" rx="20" ry="10" fill="#ff6f91" />
        <ellipse cx="144" cy="163" rx="7" ry="3.2" fill="#ff9ab2" opacity="0.6" transform="rotate(-14 144 163)" />
        <path d="M124 139 Q136 135 147 138 L147 146 Q137 144 127 148 Z" fill="#fff7e8" />
        <path d="M151 138 Q164 135 175 140 L172 148 Q163 144 151 146 Z" fill="#fff7e8" />
      </g>
      <path
        d="M118 142 Q131 135 148 139 Q165 134 179 141 Q173 172 147 173 Q123 171 118 142 Z"
        fill="none"
        stroke={INK}
        strokeWidth="5.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Tenis gigante ilustrado para el hero del menú. */
export function SneakerArt(props: ArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 200"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <defs>
        <linearGradient id={`blue-${uid}`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#6a9ada" />
          <stop offset="0.45" stopColor="#4177bd" />
          <stop offset="1" stopColor="#274e82" />
        </linearGradient>
        <linearGradient id={`sole-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8e9" />
          <stop offset="0.55" stopColor="#f0e3cc" />
          <stop offset="1" stopColor="#cebca0" />
        </linearGradient>
      </defs>
      <ellipse cx="156" cy="179" rx="124" ry="15" fill="rgba(43,27,21,0.24)" />
      <g transform="rotate(-8 150 100)" strokeLinejoin="round" strokeLinecap="round">
        {/* suela */}
        <path
          d="M18 124 C15 146 36 166 72 168 L222 168 C258 168 288 151 288 127 C288 114 272 110 248 112 L66 116 C42 117 22 115 18 124 Z"
          fill={`url(#sole-${uid})`}
          stroke={INK}
          strokeWidth="7"
        />
        <path
          d="M30 143 C68 153 114 146 155 146 C201 146 246 153 281 137"
          fill="none"
          stroke="#c8b89f"
          strokeWidth="4.4"
        />
        <g fill="none" stroke="#b9a88f" strokeWidth="3.2">
          <path d="M39 151l5 11M48 151l5 12M57 151l5 12M66 150l5 13M75 150l5 13M84 149l4 13" />
        </g>
        {/* corte superior */}
        <path
          d="M37 120 C30 98 48 82 73 77 C90 62 115 57 138 66 C160 53 188 51 213 58 C234 63 254 71 269 88 C284 103 284 117 273 124 C254 132 226 130 198 125 L74 129 C54 131 41 129 37 120 Z"
          fill={`url(#blue-${uid})`}
          stroke={INK}
          strokeWidth="7"
        />
        {/* sombra interior */}
        <path
          d="M56 126 C110 118 160 120 208 124 C238 128 260 128 276 121 C264 132 235 132 198 127 L74 131 C64 132 57 130 56 126 Z"
          fill="#142c4f"
          opacity="0.35"
        />
        {/* abertura del tobillo */}
        <ellipse
          cx="226"
          cy="65"
          rx="31"
          ry="11.5"
          fill="#1c365d"
          stroke={INK}
          strokeWidth="6"
          transform="rotate(8 226 65)"
        />
        <path
          d="M199 65 Q224 74 252 68"
          fill="none"
          stroke="#5d87bf"
          strokeWidth="4.2"
        />
        {/* franja lateral */}
        <path
          d="M95 126 C118 110 155 107 198 119"
          fill="none"
          stroke={INK}
          strokeWidth="20"
        />
        <path
          d="M95 126 C118 110 155 107 198 119"
          fill="none"
          stroke="#f5ead4"
          strokeWidth="13"
        />
        <path
          d="M99 124 C121 111 154 109 193 119"
          fill="none"
          stroke="#2d5a94"
          strokeWidth="2.6"
        />
        {/* talón */}
        <path
          d="M261 87 C282 97 286 112 277 125 L260 129 C270 114 266 101 251 91 Z"
          fill="#f5ead4"
          stroke={INK}
          strokeWidth="5.2"
        />
        <path
          d="M268 103l2 3.7 4.1.6-3 2.9.7 4.1-3.8-2-3.7 2 .7-4.1-3-2.9 4.1-.6 1.9-3.7z"
          fill="#3f73b8"
          stroke={INK}
          strokeWidth="1.8"
        />
        {/* lengüeta */}
        <path
          d="M118 93 Q143 63 188 61 L213 76 Q179 79 155 108 L133 114 Z"
          fill="#f8eedb"
          stroke={INK}
          strokeWidth="5.5"
        />
        {/* agujetas */}
        <g fill="none">
          <path d="M136 69 C142 82 151 96 162 108" stroke={INK} strokeWidth="12.5" />
          <path d="M136 69 C142 82 151 96 162 108" stroke="#fff9ec" strokeWidth="7.2" />
          <path d="M151 64 C157 77 166 90 177 101" stroke={INK} strokeWidth="12.5" />
          <path d="M151 64 C157 77 166 90 177 101" stroke="#fff9ec" strokeWidth="7.2" />
          <path d="M167 62 C173 73 181 84 191 93" stroke={INK} strokeWidth="12.5" />
          <path d="M167 62 C173 73 181 84 191 93" stroke="#fff9ec" strokeWidth="7.2" />
          <path d="M183 63 C188 71 194 78 201 84" stroke={INK} strokeWidth="12.5" />
          <path d="M183 63 C188 71 194 78 201 84" stroke="#fff9ec" strokeWidth="7.2" />
        </g>
        {/* ojales */}
        <g>
          {[
            [134, 68],
            [164, 109],
            [149, 63],
            [179, 102],
            [165, 61],
            [192, 94],
            [181, 62],
            [202, 85],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="5" fill="#e3caa0" stroke={INK} strokeWidth="3.2" />
              <circle cx={cx} cy={cy} r="1.9" fill={INK} />
            </g>
          ))}
        </g>
        {/* puntera de goma */}
        <path
          d="M35 121 C30 101 46 85 69 82 C90 79 108 87 115 102 C120 113 117 124 110 128 L57 131 C44 131 37 129 35 121 Z"
          fill="#f9f0de"
          stroke={INK}
          strokeWidth="6.5"
        />
        <path
          d="M46 112 C50 96 63 89 79 90"
          fill="none"
          stroke="#fff"
          strokeWidth="5.5"
          opacity="0.8"
        />
        <ellipse cx="88" cy="118" rx="13" ry="5.5" fill="rgba(150,128,98,0.25)" transform="rotate(-10 88 118)" />
        <ellipse cx="55" cy="99" rx="5" ry="3" fill="rgba(150,128,98,0.2)" />
        <path d="M103 89 C108 98 110 109 107 121" fill="none" stroke="rgba(66,36,44,0.4)" strokeWidth="2.6" strokeDasharray="4 5" />
        {/* costura */}
        <path
          d="M73 79 C93 58 136 52 184 56 C210 58 238 64 260 80"
          fill="none"
          stroke="rgba(255,244,218,0.6)"
          strokeWidth="2.8"
          strokeDasharray="5 6"
        />
        {/* brillos */}
        <ellipse cx="139" cy="54" rx="30" ry="7" fill="#fff" opacity="0.2" transform="rotate(-8 139 54)" />
        <path d="M262 113 C267 117 271 121 276 122" fill="none" stroke="#fff" strokeWidth="4.5" opacity="0.45" />
      </g>
    </svg>
  );
}
