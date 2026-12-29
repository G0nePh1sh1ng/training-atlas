import type { Muscle } from "@/lib/atlas/muscles";

/** Half figures on a 200 x 430 grid, mirrored across x = 100. */
const OUTLINE =
  "M100 50 L110 50 C111 61 114 67 124 70 C139 72 151 78 155 92 C159 104 158 116 160 130 C163 146 169 160 172 176 C175 192 177 203 179 213 C183 222 185 232 181 240 C178 246 172 244 170 236 C168 228 166 220 165 212 C160 196 154 182 150 166 C147 154 144 142 142 128 C141 140 138 152 135 164 C133 176 135 186 138 198 C143 214 146 232 145 252 C144 274 140 292 137 306 C139 320 139 334 136 350 C133 368 129 384 128 398 C129 406 135 412 137 418 C135 424 120 424 114 420 C112 412 114 404 114 396 C112 378 109 362 109 346 C108 334 109 320 109 308 C107 286 104 262 102 234 L100 232 Z";
const HEAD = "M100 5 C112 5 118 14 118 26 C118 37 111 47 104 50 L100 51 Z";

interface Region {
  muscle: Muscle;
  path: string;
}

const FRONT: Region[] = [
  {
    muscle: "traps",
    path: "M110 58 C112 67 121 71 133 73 C123 77 112 77 102 76 L102 73 C107 70 109 65 110 58Z",
  },
  {
    muscle: "shoulders",
    path: "M136 74 C148 77 154 86 156 102 C157 112 157 118 155 123 C149 116 145 106 141 98 C137 90 131 82 126 78 C129 76 132 75 136 74Z",
  },
  {
    muscle: "chest",
    path: "M102 80 C110 78 119 79 125 81 C134 88 139 97 139 105 C135 115 126 120 116 118 C109 117 104 115 102 112Z",
  },
  {
    muscle: "biceps",
    path: "M143 108 C148 114 153 121 155 127 C158 138 160 148 159 156 C155 158 151 156 149 150 C145 138 142 122 143 108Z",
  },
  {
    muscle: "forearms",
    path: "M151 161 C155 162 160 161 162 157 C167 169 172 187 175 208 C172 212 168 212 166 209 C161 194 155 178 151 161Z",
  },
  {
    muscle: "abdominals",
    path: "M102 116 C107 119 112 121 117 121 L118 136 L102 135Z",
  },
  { muscle: "abdominals", path: "M102 138 L118 139 L118 155 L102 154Z" },
  { muscle: "abdominals", path: "M102 157 L118 158 C118 178 112 194 102 206Z" },
  {
    muscle: "abdominals",
    path: "M121 122 C128 121 134 118 138 114 C139 130 136 146 133 160 C131 170 132 178 133 185 C128 188 122 186 119 182 C122 162 122 140 121 122Z",
  },
  {
    muscle: "abductors",
    path: "M135 189 C139 196 142 206 144 218 C140 208 134 200 123 197 C126 193 130 190 135 189Z",
  },
  {
    muscle: "adductors",
    path: "M103 211 C108 211 113 207 118 201 C113 214 110 227 109 243 C107 246 106 246 105 244 C103 232 102 222 103 211Z",
  },
  {
    muscle: "quadriceps",
    path: "M121 200 C130 200 136 204 140 212 C144 230 144 250 141 269 C139 284 135 296 131 302 C126 300 122 292 119 280 C114 256 113 224 121 200Z",
  },
  {
    muscle: "quadriceps",
    path: "M113 236 C113 258 115 278 119 292 C120 299 118 304 114 303 C110 296 108 274 107 254 C108 246 110 240 113 236Z",
  },
  {
    muscle: "calves",
    path: "M131 317 C136 326 136 340 133 354 C131 366 128 376 126 385 C122 370 123 344 131 317Z",
  },
  {
    muscle: "calves",
    path: "M112 320 C117 330 119 350 117 376 C113 362 110 340 112 320Z",
  },
];

const BACK: Region[] = [
  {
    muscle: "traps",
    path: "M101 53 L109 54 C111 64 119 70 134 74 C126 80 118 84 114 92 C109 104 105 118 101 130Z",
  },
  {
    muscle: "shoulders",
    path: "M138 75 C149 78 155 88 156 104 C157 112 156 118 154 122 C147 116 140 104 132 97 C127 93 123 88 122 84 C126 80 132 77 138 75Z",
  },
  {
    muscle: "upper_back",
    path: "M119 87 C124 94 131 100 138 107 C139 112 138 116 136 119 C126 118 115 116 107 119 C111 106 114 95 119 87Z",
  },
  {
    muscle: "lats",
    path: "M106 123 C117 120 128 122 138 123 C138 138 134 152 129 165 C122 160 111 148 103 134Z",
  },
  {
    muscle: "lower_back",
    path: "M101 135 C108 148 118 160 128 168 C128 174 128 179 127 183 C117 181 108 184 101 190Z",
  },
  {
    muscle: "triceps",
    path: "M142 111 C148 117 153 122 156 126 C160 137 161 148 160 155 C155 158 151 155 149 149 C145 138 142 125 142 111Z",
  },
  {
    muscle: "forearms",
    path: "M151 161 C155 162 160 161 162 157 C167 169 172 187 175 208 C172 212 168 212 166 209 C161 194 155 178 151 161Z",
  },
  {
    muscle: "abductors",
    path: "M131 181 C137 187 142 198 144 212 C140 200 133 190 121 186 C124 184 127 182 131 181Z",
  },
  {
    muscle: "glutes",
    path: "M101 195 C108 187 119 186 129 191 C138 197 143 208 141 219 C134 231 116 233 103 227 C102 216 101 205 101 195Z",
  },
  {
    muscle: "adductors",
    path: "M103.5 231 L108 233 C107 246 108 262 110 278 C107 264 104 246 103.5 231Z",
  },
  {
    muscle: "hamstrings",
    path: "M111 234 C119 236 126 235 126 234 C127 252 125 270 121 283 C117 288 116 297 114 303 C110 288 109 258 111 234Z",
  },
  {
    muscle: "hamstrings",
    path: "M129 233 C134 232 138 230 142 226 C145 246 142 270 137 290 C135 298 133 302 130 304 C127 292 125 286 124 283 C128 268 130 250 129 233Z",
  },
  {
    muscle: "calves",
    path: "M112 313 C115 306 120 308 121 315 C122 328 122 340 121 351 C118 358 114 356 112 350 C109 336 109 323 112 313Z",
  },
  {
    muscle: "calves",
    path: "M124 315 C125 306 130 304 134 312 C138 326 138 342 134 354 C130 360 126 357 124 351 C123 340 123 328 124 315Z",
  },
];

/** Depth lines, as on a sea chart, drawn from the outline itself. */
const DEPTHS = [
  { width: 92, color: "#a5d3d6" },
  { width: 58, color: "#bbdfdf" },
  { width: 28, color: "#d3ecea" },
];

export function BodyMap({
  fills,
  label,
  selected,
  onSelect,
  onHover,
}: {
  fills: Record<Muscle, string>;
  label: string;
  selected: Muscle | null;
  onSelect: (muscle: Muscle) => void;
  onHover: (muscle: Muscle | null, event?: React.PointerEvent) => void;
}) {
  return (
    <svg aria-label={label} className="body-map" role="img" viewBox="0 0 420 458">
      <g strokeLinejoin="round">
        {DEPTHS.map((depth) => (
          <g
            fill={depth.color}
            key={depth.width}
            stroke={depth.color}
            strokeWidth={depth.width}
          >
            <Silhouette x={5} />
            <Silhouette x={215} />
          </g>
        ))}
      </g>
      {(
        [
          ["Front", 5, FRONT],
          ["Back", 215, BACK],
        ] as const
      ).map(([side, x, regions]) => (
        <g key={side}>
          <g fill="#fffdf6" stroke="#12344d" strokeWidth="2.2">
            <Silhouette x={x} />
          </g>
          <g fill="#fffdf6">
            <Silhouette x={x} />
          </g>
          <g transform={`translate(${x} 6)`}>
            {["", "translate(200) scale(-1 1)"].map((transform) => (
              <g key={transform} transform={transform || undefined}>
                {regions.map((region, index) => (
                  <path
                    className="region"
                    d={region.path}
                    data-dim={selected !== null && selected !== region.muscle}
                    fill={fills[region.muscle]}
                    key={index}
                    onClick={() => onSelect(region.muscle)}
                    onPointerLeave={() => onHover(null)}
                    onPointerMove={(event) => onHover(region.muscle, event)}
                  />
                ))}
              </g>
            ))}
          </g>
          <text className="body-side" textAnchor="middle" x={x + 100} y="452">
            {side}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Silhouette({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 6)`}>
      <path d={`${OUTLINE} ${HEAD}`} />
      <path d={`${OUTLINE} ${HEAD}`} transform="translate(200) scale(-1 1)" />
    </g>
  );
}
