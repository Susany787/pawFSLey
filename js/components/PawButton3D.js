const PAW_PALM_PATH =
  "M 60 48 C 84 48, 104 65, 104 82.5 C 104 96, 92.5 103.5, 80 101.5 C 71 100, 66 95.5, 60 95.5 C 54 95.5, 49 100, 40 101.5 C 27.5 103.5, 16 96, 16 82.5 C 16 65, 36 48, 60 48 Z";

const PAW_TOES = [
  { cx: 17.5, cy: 44.5, rx: 13.5, ry: 14.5, rot: -18 },
  { cx: 43.5, cy: 22.5, rx: 14, ry: 15.5, rot: -6 },
  { cx: 76.5, cy: 22.5, rx: 14, ry: 15.5, rot: 6 },
  { cx: 102.5, cy: 44.5, rx: 13.5, ry: 14.5, rot: 18 },
];

function renderPawShapes(className, yOffset = 0) {
  const toes = PAW_TOES.map(
    (toe) =>
      `<ellipse class="${className}" cx="${toe.cx}" cy="${toe.cy + yOffset}" rx="${toe.rx}" ry="${toe.ry}" transform="rotate(${toe.rot} ${toe.cx} ${toe.cy + yOffset})" />`,
  ).join("");
  const palm =
    yOffset === 0
      ? `<path class="${className}" d="${PAW_PALM_PATH}" />`
      : `<path class="${className}" d="${PAW_PALM_PATH}" transform="translate(0 ${yOffset})" />`;
  return `${toes}${palm}`;
}

function renderExtrusionWall() {
  const tiers = [0, 1, 2, 3, 4];
  return tiers
    .map(
      (tier) =>
        `<g class="paw3d-slice paw3d-slice--${tier}">${renderPawShapes(
          tier === 0 ? "paw3d-wall-shape paw3d-wall-base" : "paw3d-wall-shape",
          11,
        )}</g>`,
    )
    .join("");
}

function renderCenterIcon(state, levelNum) {
  if (state === "done") {
    const checkPath = "M 47.5 83 L 56 91 L 73 74";
    return `
      <g class="paw3d-icon paw3d-icon--check" aria-hidden="true">
        <path class="paw3d-check-extrude" d="${checkPath}" transform="translate(0 3.4)" />
        <path class="paw3d-check-face" d="${checkPath}" />
      </g>
    `;
  }

  if (state === "open") {
    const num = String(levelNum ?? "");
    const fontSize = num.length >= 2 ? 30 : 34;
    return `
      <g class="paw3d-icon paw3d-icon--num" aria-hidden="true">
        <text class="paw3d-num-extrude" x="60" y="83" font-size="${fontSize}" text-anchor="middle" dominant-baseline="central" transform="translate(0 3.2)">${num}</text>
        <text class="paw3d-num-face" x="60" y="83" font-size="${fontSize}" text-anchor="middle" dominant-baseline="central">${num}</text>
      </g>
    `;
  }

  return `
    <g class="paw3d-icon paw3d-icon--lock" aria-hidden="true">
      <g class="paw3d-lock-extrude" transform="translate(0 3.6)">
        <path d="M 51 77 V 72 A 9 9 0 0 1 69 72 V 77" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" />
        <rect x="45" y="75.5" width="30" height="22" rx="6" fill="currentColor" />
      </g>
      <g class="paw3d-lock-face">
        <path d="M 51 77 V 72 A 9 9 0 0 1 69 72 V 77" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" />
        <rect x="45" y="75.5" width="30" height="22" rx="6" fill="currentColor" />
      </g>
      <g class="paw3d-lock-keyhole">
        <circle cx="60" cy="84.5" r="3.9" />
        <rect x="58" y="86.5" width="4" height="6.2" rx="2" />
      </g>
    </g>
  `;
}

export function renderPawButton3D({ state, levelNum }) {
  return `
    <svg class="paw3d-svg paw3d-svg--${state}" viewBox="0 0 120 124" fill="none" aria-hidden="true">
      <g class="paw3d-ground-shadow">
        ${renderPawShapes("paw3d-shadow-shape", 14.5)}
      </g>
      <g class="paw3d-wall">
        ${renderExtrusionWall()}
      </g>
      <g class="paw3d-top">
        <g class="paw3d-face">
          ${renderPawShapes("paw3d-face-shape", 11)}
        </g>
        ${renderCenterIcon(state, levelNum)}
      </g>
    </svg>
  `;
}

export function renderLegendPawIcon(state) {
  return `
    <svg class="map-legend-paw map-legend-paw--${state}" viewBox="0 0 120 118" fill="none" aria-hidden="true">
      ${renderPawShapes("map-legend-paw-wall", 7)}
      ${renderPawShapes("map-legend-paw-face", 0)}
    </svg>
  `;
}
