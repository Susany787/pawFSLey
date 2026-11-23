export function renderWavingParsley(className = "") {
  return `
    <svg
      viewBox="0 0 220 220"
      class="${className}"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Parsley the puppy waving hello happily"
    >
      <g class="animate-tail-wag" style="transform-origin: 164px 168px">
        <path
          d="M160 172 C182 162, 198 136, 188 122 C180 112, 166 126, 158 148"
          fill="#C98448"
          stroke="#5A3317"
          stroke-width="5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </g>
      <path
        d="M84 128 C78 158, 76 188, 90 198 C108 206, 146 205, 160 194 C170 184, 168 150, 154 128 Z"
        fill="#D69254"
        stroke="#5A3317"
        stroke-width="5"
        stroke-linejoin="round"
      />
      <path d="M98 132 C94 150, 102 168, 120 174 C138 168, 146 150, 140 132 Z" fill="#EAB078" />
      <ellipse cx="144" cy="196" rx="18" ry="11" fill="#C98448" stroke="#5A3317" stroke-width="4.5" />
      <path d="M106 148 L104 192 C104 202, 124 204, 128 194 L128 152" fill="#DF9D60" stroke="#5A3317" stroke-width="4.5" stroke-linecap="round" />

      <g class="animate-paw-wave" style="transform-origin: 88px 138px">
        <path
          d="M90 144 C70 132, 52 112, 44 92 C38 78, 54 66, 66 78 C76 90, 88 108, 98 124"
          fill="#DF9D60"
          stroke="#5A3317"
          stroke-width="5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <ellipse cx="54" cy="87" rx="7" ry="6" fill="#6F4121" />
        <circle cx="47" cy="77" r="2.6" fill="#6F4121" />
        <circle cx="54" cy="74" r="2.6" fill="#6F4121" />
        <circle cx="61" cy="77" r="2.6" fill="#6F4121" />
        <path d="M27 80 Q24 68, 33 58" stroke="#9A6B4A" stroke-width="3.2" stroke-linecap="round" opacity="0.85" />
        <path d="M18 86 Q14 71, 25 58" stroke="#9A6B4A" stroke-width="2.8" stroke-linecap="round" opacity="0.6" />
      </g>

      <path
        d="M84 125 C106 136, 138 136, 156 123 C158 132, 154 140, 146 144 C126 152, 102 150, 86 140 C80 136, 80 128, 84 125 Z"
        fill="#7E4FD4"
        stroke="#5A3317"
        stroke-width="4.5"
        stroke-linejoin="round"
      />
      <circle cx="116" cy="153" r="10" fill="#FFD452" stroke="#5A3317" stroke-width="3.5" />
      <circle cx="116" cy="155" r="3.2" fill="#B36B00" />
      <circle cx="111.5" cy="150.5" r="1.5" fill="#B36B00" />
      <circle cx="116" cy="149" r="1.5" fill="#B36B00" />
      <circle cx="120.5" cy="150.5" r="1.5" fill="#B36B00" />

      <path d="M80 62 C58 64, 48 94, 58 112 C66 122, 82 110, 84 90 Z" fill="#B87139" stroke="#5A3317" stroke-width="5" stroke-linejoin="round" />
      <path d="M158 60 C180 62, 192 92, 182 110 C174 120, 158 110, 154 88 Z" fill="#B87139" stroke="#5A3317" stroke-width="5" stroke-linejoin="round" />

      <path
        d="M76 82 C74 52, 98 34, 122 36 C146 34, 168 54, 164 84 C168 106, 152 132, 120 134 C88 134, 72 108, 76 82 Z"
        fill="#DF9D60"
        stroke="#5A3317"
        stroke-width="5"
        stroke-linejoin="round"
      />
      <path d="M114 36 C116 26, 124 26, 125 35 C130 28, 136 31, 133 38" fill="#DF9D60" stroke="#5A3317" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />

      <path d="M92 67 Q98 62, 104 66" stroke="#8C4E22" stroke-width="3.5" stroke-linecap="round" />
      <path d="M134 66 Q140 62, 146 67" stroke="#8C4E22" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="99" cy="82" r="7" fill="#3B2110" />
      <circle cx="96.5" cy="79.5" r="2.4" fill="#FFFFFF" />
      <circle cx="140" cy="82" r="7" fill="#3B2110" />
      <circle cx="137.5" cy="79.5" r="2.4" fill="#FFFFFF" />

      <ellipse cx="86" cy="94" rx="8" ry="4.5" fill="#F07B7B" opacity="0.72" />
      <ellipse cx="152" cy="94" rx="8" ry="4.5" fill="#F07B7B" opacity="0.72" />

      <ellipse cx="119" cy="93" rx="9" ry="6.5" fill="#4A2813" />
      <ellipse cx="116" cy="91" rx="2.5" ry="1.4" fill="#8C593A" />
      <path d="M107 104 Q113 111, 119 103 Q125 111, 131 104" stroke="#4A2813" stroke-width="3.8" stroke-linecap="round" fill="none" />
      <path d="M113 107 C113 119, 126 119, 126 107 Z" fill="#F2728C" stroke="#4A2813" stroke-width="3" />

      <path d="M58 46 L61 38 L64 46 L72 49 L64 52 L61 60 L58 52 L50 49 Z" fill="#F4A4C0" />
      <path d="M174 44 L176 38 L178 44 L184 46 L178 48 L176 54 L174 48 L168 46 Z" fill="#9E8CF2" />
      <circle cx="170" cy="70" r="3" fill="#FFD452" />
      <circle cx="42" cy="116" r="2.8" fill="#77C6C0" />
    </svg>
  `;
}
