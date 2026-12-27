(function () {
  'use strict';

  const KEY4 = '0;0.42;0.58;1';
  const KEY3 = '0;0.5;1';

  function morph(d1, d2, dur) {
    return `<animate attributeName="d" values="${d1};${d2};${d2};${d1}" keyTimes="${KEY4}" dur="${dur}s" repeatCount="indefinite"/>`;
  }

  function morph3(d1, d2, dur) {
    return `<animate attributeName="d" values="${d1};${d2};${d1}" keyTimes="${KEY3}" dur="${dur}s" repeatCount="indefinite"/>`;
  }

  function headMove(x1, y1, x2, y2, r, dur) {
    return `<circle class="demo-head" cx="${x1}" cy="${y1}" r="${r}">
      <animate attributeName="cx" values="${x1};${x2};${x2};${x1}" keyTimes="${KEY4}" dur="${dur}s" repeatCount="indefinite"/>
      <animate attributeName="cy" values="${y1};${y2};${y2};${y1}" keyTimes="${KEY4}" dur="${dur}s" repeatCount="indefinite"/>
    </circle>`;
  }

  function wrap(label, content, extraClass) {
    return `<svg class="exercise-demo ${extraClass || ''}" viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">
      <rect width="320" height="200" rx="20" fill="#111116"/>
      <circle cx="282" cy="20" r="92" fill="#7C3AED" opacity=".10"/>
      <circle cx="16" cy="190" r="64" fill="#A855F7" opacity=".06"/>
      <path d="M24 26h14M31 19v14" stroke="#8B5CF6" stroke-width="2" stroke-linecap="round" opacity=".55"/>
      <circle cx="288" cy="176" r="3" fill="#8B5CF6" opacity=".55"/>
      <circle cx="278" cy="184" r="1.6" fill="#8B5CF6" opacity=".35"/>
      ${content}
    </svg>`;
  }

  const floorVar = {
    squats: `
      <line x1="34" y1="176" x2="286" y2="176" class="demo-floor"/>
      <ellipse cx="162" cy="177" rx="64" ry="6" fill="#000" opacity=".5"/>
      <path class="demo-limb-far" d="M150 112 L153 144 L155 171">${morph('M150 112 L153 144 L155 171', 'M146 132 L186 141 L164 171', '2.4')}</path>
      <path class="demo-limb" d="M148 112 L151 144 L153 171">${morph('M148 112 L151 144 L153 171', 'M144 132 L184 140 L166 171', '2.4')}</path>
      <path class="demo-torso" d="M148 112 L162 68">${morph('M148 112 L162 68', 'M144 132 L181 92', '2.4')}</path>
      <path class="demo-limb" d="M162 68 L180 82 L202 76">${morph('M162 68 L180 82 L202 76', 'M181 92 L205 104 L229 94', '2.4')}</path>
      <path class="demo-limb-far" d="M156 68 L172 86 L190 84">${morph('M156 68 L172 86 L190 84', 'M176 94 L198 108 L220 100', '2.4')}</path>
      ${headMove(165, 50, 191, 74, 13, '2.4')}
      <path class="demo-hint" d="M92 132v34M85 140l7-8 7 8M85 158l7 8 7-8">
        <animate attributeName="opacity" values=".25;.85;.25" dur="2.4s" repeatCount="indefinite"/>
      </path>`,
    'reverse-lunges': `
      <line x1="34" y1="176" x2="286" y2="176" class="demo-floor"/>
      <ellipse cx="148" cy="177" rx="66" ry="6" fill="#000" opacity=".45"/>
      <path class="demo-limb-far" d="M128 171 L142 142 L150 108">${morph('M128 171 L142 142 L150 108', 'M102 175 L113 154 L146 126', '2.6')}</path>
      <path class="demo-limb" d="M160 171 L154 140 L150 108">${morph('M160 171 L154 140 L150 108', 'M172 171 L178 140 L146 126', '2.6')}</path>
      <path class="demo-torso" d="M150 108 L161 66">${morph('M150 108 L161 66', 'M146 126 L168 86', '2.6')}</path>
      <path class="demo-limb" d="M161 68 L143 88 L127 96">${morph('M161 68 L143 88 L127 96', 'M168 88 L186 100 L204 92', '2.6')}</path>
      <path class="demo-limb-far" d="M161 68 L181 86 L199 82">${morph('M161 68 L181 86 L199 82', 'M168 88 L188 104 L206 98', '2.6')}</path>
      ${headMove(167, 48, 175, 68, 13, '2.6')}
      <path class="demo-hint" d="M228 118v34M221 126l7-8 7 8M221 144l7 8 7-8">
        <animate attributeName="opacity" values=".2;.8;.2" dur="2.6s" repeatCount="indefinite"/>
      </path>`,
    'glute-bridges': `
      <line x1="34" y1="162" x2="286" y2="162" class="demo-floor"/>
      <rect x="52" y="158" width="224" height="7" rx="3.5" fill="#1D1D26"/>
      <circle class="demo-glow" cx="170" cy="146" r="17">
        <animate attributeName="cy" values="146;118;118;146" keyTimes="${KEY4}" dur="2.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values=".15;.55;.55;.15" keyTimes="${KEY4}" dur="2.2s" repeatCount="indefinite"/>
      </circle>
      <path class="demo-limb-far" d="M170 151 L216 119 L246 158">${morph('M170 151 L216 119 L246 158', 'M170 124 L216 111 L246 158', '2.2')}</path>
      <path class="demo-limb-far" d="M100 152 L78 155" />
      <path class="demo-limb" d="M172 150 L212 116 L242 158">${morph('M172 150 L212 116 L242 158', 'M172 122 L212 108 L242 158', '2.2')}</path>
      <path class="demo-torso" d="M98 150 L172 150">${morph('M98 150 L172 150', 'M98 150 L172 122', '2.2')}</path>
      <path class="demo-limb" d="M98 150 L80 154" />
      <circle class="demo-head" cx="72" cy="136" r="12"/>
      <path class="demo-hint" d="M268 140V112M261 120l7-8 7 8">
        <animate attributeName="opacity" values=".25;.85;.25" dur="2.2s" repeatCount="indefinite"/>
      </path>`,
    'calf-raises': `
      <line x1="34" y1="178" x2="286" y2="178" class="demo-floor"/>
      <ellipse cx="160" cy="178" rx="46" ry="5" fill="#000" opacity=".5">
        <animate attributeName="rx" values="46;32;32;46" keyTimes="${KEY4}" dur="1.9s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values=".5;.28;.28;.5" keyTimes="${KEY4}" dur="1.9s" repeatCount="indefinite"/>
      </ellipse>
      <ellipse cx="146" cy="173" rx="12" ry="5" fill="#C4B5FD"/>
      <ellipse cx="175" cy="173" rx="12" ry="5" fill="#C4B5FD"/>
      <path class="demo-limb" d="M160 112 L147 144 L146 169">${morph('M160 112 L147 144 L146 169', 'M160 100 L149 136 L146 169', '1.9')}</path>
      <path class="demo-limb" d="M160 112 L173 144 L175 169">${morph('M160 112 L173 144 L175 169', 'M160 100 L171 136 L175 169', '1.9')}</path>
      <path class="demo-limb" d="M160 66 L136 90 L131 112">${morph('M160 66 L136 90 L131 112', 'M160 54 L136 78 L131 100', '1.9')}</path>
      <path class="demo-limb" d="M160 66 L184 90 L189 112">${morph('M160 66 L184 90 L189 112', 'M160 54 L184 78 L189 100', '1.9')}</path>
      <path class="demo-torso" d="M160 60 L160 112">${morph('M160 60 L160 112', 'M160 48 L160 100', '1.9')}</path>
      <circle class="demo-head" cx="160" cy="44" r="13">
        <animate attributeName="cy" values="44;32;32;44" keyTimes="${KEY4}" dur="1.9s" repeatCount="indefinite"/>
      </circle>
      <path class="demo-hint" d="M102 126V96M95 104l7-8 7 8">
        <animate attributeName="opacity" values=".2;.9;.9;.2" keyTimes="${KEY4}" dur="1.9s" repeatCount="indefinite"/>
      </path>`,
    'dead-bug': `
      <line x1="34" y1="168" x2="286" y2="168" class="demo-floor"/>
      <rect x="40" y="164" width="242" height="7" rx="3.5" fill="#1D1D26"/>
      <circle class="demo-glow" cx="126" cy="141" r="18">
        <animate attributeName="opacity" values=".2;.55;.55;.2" keyTimes="${KEY4}" dur="2.6s" repeatCount="indefinite"/>
      </circle>
      <circle class="demo-head" cx="56" cy="131" r="12"/>
      <path class="demo-limb-far" d="M96 140 L60 128">${morph('M96 140 L60 128', 'M96 140 L106 104', '2.6')}</path>
      <path class="demo-limb-far" d="M170 146 L214 150 L258 152">${morph('M170 146 L214 150 L258 152', 'M170 144 L202 114 L234 118', '2.6')}</path>
      <path class="demo-limb" d="M88 136 L98 100">${morph('M88 136 L98 100', 'M88 136 L54 124', '2.6')}</path>
      <path class="demo-limb" d="M168 140 L200 110 L232 114">${morph('M168 140 L200 110 L232 114', 'M168 142 L212 146 L256 146', '2.6')}</path>
      <path class="demo-torso" d="M76 139 L168 141"/>
      <path class="demo-hint" d="M284 108h-24M268 101l-8 7 8 7M284 140h-18M274 134l-8 6 8 6">
        <animate attributeName="opacity" values=".2;.75;.75;.2" keyTimes="${KEY4}" dur="2.6s" repeatCount="indefinite"/>
      </path>`,
    'wall-push-ups': `
      <line x1="28" y1="176" x2="286" y2="176" class="demo-floor"/>
      <rect x="262" y="34" width="14" height="142" rx="4" fill="#24242E"/>
      <path d="M266 48h6M266 64h6M266 80h6M266 96h6M266 112h6M266 128h6M266 144h6" stroke="#8B5CF6" stroke-width="2" opacity=".38" stroke-linecap="round"/>
      <ellipse cx="116" cy="176" rx="46" ry="5" fill="#000" opacity=".45"/>
      <circle class="demo-glow" cx="214" cy="100" r="19">
        <animate attributeName="cx" values="214;226;226;214" keyTimes="${KEY4}" dur="2.3s" repeatCount="indefinite"/>
        <animate attributeName="cy" values="100;110;110;100" keyTimes="${KEY4}" dur="2.3s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values=".2;.5;.5;.2" keyTimes="${KEY4}" dur="2.3s" repeatCount="indefinite"/>
      </circle>
      <path class="demo-limb-far" d="M92 172 L204 105">${morph('M92 172 L204 105', 'M92 172 L216 115', '2.3')}</path>
      <path class="demo-torso" d="M98 172 L214 98">${morph('M98 172 L214 98', 'M98 172 L226 108', '2.3')}</path>
      <path class="demo-limb-far" d="M212 102 L236 118 L262 108">${morph('M212 102 L236 118 L262 108', 'M224 112 L244 126 L262 110', '2.3')}</path>
      <path class="demo-limb" d="M214 100 L240 114 L262 104">${morph('M214 100 L240 114 L262 104', 'M226 110 L246 122 L262 106', '2.3')}</path>
      ${headMove(226, 82, 238, 92, 12, '2.3')}
      <path class="demo-hint" d="M58 92h28M78 84l8 8-8 8M58 120h18M68 113l8 7-8 7">
        <animate attributeName="opacity" values=".2;.7;.7;.2" keyTimes="${KEY4}" dur="2.3s" repeatCount="indefinite"/>
      </path>`,
    'bird-dog': `
      <line x1="34" y1="176" x2="286" y2="176" class="demo-floor"/>
      <rect x="44" y="172" width="234" height="7" rx="3.5" fill="#1D1D26"/>
      <circle class="demo-glow" cx="158" cy="124" r="18">
        <animate attributeName="opacity" values=".18;.5;.5;.18" keyTimes="${KEY4}" dur="2.5s" repeatCount="indefinite"/>
      </circle>
      <path class="demo-limb-far" d="M118 126 L116 172"/>
      <path class="demo-limb-far" d="M182 126 L176 150 L148 172"/>
      <path class="demo-limb" d="M194 124 L196 150 L230 172">${morph('M194 124 L196 150 L230 172', 'M194 124 L234 112 L272 108', '2.5')}</path>
      <path class="demo-limb" d="M134 126 L134 172">${morph('M134 126 L134 172', 'M134 126 L88 108', '2.5')}</path>
      <path class="demo-torso" d="M122 122 L192 122"/>
      <circle class="demo-head" cx="106" cy="108" r="12"/>
      <path class="demo-hint" d="M68 126H42M52 118l-10 8 10 8M284 88h-24M268 81l-8 7 8 7">
        <animate attributeName="opacity" values=".15;.75;.75;.15" keyTimes="${KEY4}" dur="2.5s" repeatCount="indefinite"/>
      </path>`,
    'scapular-mobility': `
      <line x1="34" y1="176" x2="286" y2="176" class="demo-floor"/>
      <ellipse cx="160" cy="177" rx="42" ry="5" fill="#000" opacity=".45"/>
      <circle class="demo-ring" cx="145" cy="70" r="35">
        <animateTransform attributeName="transform" type="rotate" from="0 145 70" to="360 145 70" dur="4.4s" repeatCount="indefinite"/>
      </circle>
      <circle class="demo-ring" cx="175" cy="70" r="35">
        <animateTransform attributeName="transform" type="rotate" from="360 175 70" to="0 175 70" dur="4.4s" repeatCount="indefinite"/>
      </circle>
      <path class="demo-limb" d="M160 116 L147 146 L145 173"/>
      <path class="demo-limb" d="M160 116 L173 146 L175 173"/>
      <path class="demo-torso" d="M160 58 L160 116"/>
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0 145 70" to="360 145 70" dur="4.4s" repeatCount="indefinite"/>
        <path class="demo-limb" d="M145 70 L122 88 L119 110"/>
        <circle cx="145" cy="70" r="5" fill="#C4B5FD"/>
      </g>
      <g>
        <animateTransform attributeName="transform" type="rotate" from="360 175 70" to="0 175 70" dur="4.4s" repeatCount="indefinite"/>
        <path class="demo-limb" d="M175 70 L198 88 L201 110"/>
        <circle cx="175" cy="70" r="5" fill="#C4B5FD"/>
      </g>
      <circle class="demo-head" cx="160" cy="43" r="13"/>
      <text x="276" y="62" text-anchor="middle" class="demo-text">slow</text>
      <text x="276" y="80" text-anchor="middle" class="demo-text-sm">circles</text>`,
    'split-squats': `
      <line x1="34" y1="176" x2="286" y2="176" class="demo-floor"/>
      <ellipse cx="146" cy="177" rx="62" ry="6" fill="#000" opacity=".45"/>
      <path class="demo-limb-far" d="M150 108 L134 144 L112 172">${morph('M150 108 L134 144 L112 172', 'M146 128 L124 156 L108 174', '2.6')}</path>
      <path class="demo-limb" d="M150 108 L169 140 L176 172">${morph('M150 108 L169 140 L176 172', 'M146 128 L182 140 L176 172', '2.6')}</path>
      <path class="demo-torso" d="M150 108 L158 64">${morph('M150 108 L158 64', 'M146 128 L168 86', '2.6')}</path>
      <path class="demo-limb" d="M158 66 L177 82 L192 76">${morph('M158 66 L177 82 L192 76', 'M168 88 L188 102 L208 94', '2.6')}</path>
      <path class="demo-limb-far" d="M156 68 L174 88 L188 84">${morph('M156 68 L174 88 L188 84', 'M166 92 L184 108 L202 102', '2.6')}</path>
      ${headMove(160, 46, 176, 68, 13, '2.6')}
      <path class="demo-hint" d="M96 96v58" stroke-dasharray="3 6"/>
      <path class="demo-hint" d="M228 120v32M221 128l7-8 7 8M221 144l7 8 7-8">
        <animate attributeName="opacity" values=".2;.8;.2" dur="2.6s" repeatCount="indefinite"/>
      </path>`,
    'wall-sit': `
      <line x1="28" y1="176" x2="286" y2="176" class="demo-floor"/>
      <rect x="254" y="32" width="14" height="144" rx="4" fill="#24242E"/>
      <path d="M258 46h6M258 62h6M258 78h6M258 94h6M258 110h6M258 126h6M258 142h6M258 158h6" stroke="#8B5CF6" stroke-width="2" opacity=".38" stroke-linecap="round"/>
      <ellipse cx="214" cy="177" rx="52" ry="6" fill="#000" opacity=".45"/>
      <circle class="demo-glow" cx="210" cy="133" r="21">
        <animate attributeName="opacity" values=".18;.55;.18" dur="1.8s" repeatCount="indefinite"/>
      </circle>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 1.2;0 0" dur="0.9s" repeatCount="indefinite"/>
        <path class="demo-limb" d="M180 132 L180 174"/>
        <path class="demo-torso" d="M245 90 L237 132"/>
        <path class="demo-limb" d="M237 132 L181 132"/>
        <path class="demo-limb" d="M243 96 L213 110 L193 116"/>
        <path class="demo-limb-far" d="M241 92 L217 101 L198 106"/>
        <circle class="demo-head" cx="242" cy="74" r="13"/>
      </g>
      <g transform="translate(66 64)">
        <circle r="27" class="demo-ring-bg"/>
        <circle r="27" class="demo-ring" stroke-dasharray="132 170" transform="rotate(-90)">
          <animate attributeName="stroke-dashoffset" values="0;170" dur="4s" repeatCount="indefinite"/>
        </circle>
        <text x="0" y="5" text-anchor="middle" class="demo-text">30s</text>
      </g>
      <text x="66" y="112" text-anchor="middle" class="demo-text-sm">steady hold</text>`
  };

  function walkFigure(dur, brisk) {
    const lean = brisk ? -5 : 0;
    const bob = brisk ? -4 : -3;
    const keyTimes = brisk ? '0;0.3;0.7;1' : '0;0.3;0.7;1';
    return `
      <line x1="34" y1="176" x2="286" y2="176" class="demo-floor"/>
      <g class="demo-speed" opacity="${brisk ? '.85' : '.35'}">
        <path d="M70 72h34M48 94h42M82 118h24M38 142h36" stroke="#8B5CF6" stroke-width="3" stroke-linecap="round"/>
        <animateTransform attributeName="transform" type="translate" from="0 0" to="-26 0" dur="${brisk ? '0.55' : '1.1'}s" repeatCount="indefinite"/>
        <path d="M70 72h34M48 94h42M82 118h24M38 142h36" stroke="#8B5CF6" stroke-width="3" stroke-linecap="round" transform="translate(86 0)"/>
        <path d="M70 72h34M48 94h42M82 118h24M38 142h36" stroke="#8B5CF6" stroke-width="3" stroke-linecap="round" transform="translate(172 0)"/>
        <path d="M70 72h34M48 94h42M82 118h24M38 142h36" stroke="#8B5CF6" stroke-width="3" stroke-linecap="round" transform="translate(258 0)"/>
      </g>
      <ellipse cx="160" cy="177" rx="56" ry="5" fill="#000" opacity=".42"/>
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 ${bob};0 0" keyTimes="0;0.5;1" dur="${dur}s" repeatCount="indefinite"/>
        <path class="demo-limb-far" d="M156 112 L136 140 L114 170">${morph3('M156 112 L136 140 L114 170', 'M158 112 L180 138 L200 172', dur)}</path>
        <path class="demo-limb-far" d="M160 64 L180 82 L198 86">${morph3('M160 64 L180 82 L198 86', 'M160 64 L140 84 L120 98', dur)}</path>
        <path class="demo-limb" d="M156 112 L178 138 L188 172">${morph3('M156 112 L178 138 L188 172', 'M158 112 L138 140 L126 171', dur)}</path>
        <path class="demo-limb" d="M160 64 L140 84 L122 96">${morph3('M160 64 L140 84 L122 96', 'M160 64 L180 82 L200 78', dur)}</path>
        <path class="demo-torso" d="M${160 + lean} 60 L${156 + lean} 112"/>
        <circle class="demo-head" cx="${164 + lean}" cy="44" r="13"/>
      </g>
      <g class="demo-ground-dashes" opacity=".7">
        <path d="M20 184h24M68 184h12M104 184h28M166 184h14M204 184h26M256 184h20" stroke="#3A3A48" stroke-width="3" stroke-linecap="round"/>
        <path d="M20 184h24M68 184h12M104 184h28M166 184h14M204 184h26M256 184h20" stroke="#3A3A48" stroke-width="3" stroke-linecap="round" transform="translate(300 0)"/>
        <animateTransform attributeName="transform" type="translate" from="0 0" to="-300 0" dur="${brisk ? '3.4' : '5.2'}s" repeatCount="indefinite"/>
      </g>`;
  }

  window.IRON_DEMOS = {
    squats: wrap('Side-view illustration of a bodyweight squat', floorVar.squats),
    'reverse-lunges': wrap('Side-view illustration of a reverse lunge', floorVar['reverse-lunges']),
    'glute-bridges': wrap('Side-view illustration of a glute bridge', floorVar['glute-bridges']),
    'calf-raises': wrap('Front-view illustration of a calf raise', floorVar['calf-raises']),
    'dead-bug': wrap('Illustration of the dead bug core exercise', floorVar['dead-bug']),
    'wall-push-ups': wrap('Side-view illustration of a wall push-up', floorVar['wall-push-ups']),
    'bird-dog': wrap('Side-view illustration of the bird dog exercise', floorVar['bird-dog']),
    'scapular-mobility': wrap('Illustration of gentle shoulder circles', floorVar['scapular-mobility']),
    walking: wrap('Side-view illustration of walking', walkFigure('1.15', false)),
    'split-squats': wrap('Side-view illustration of a split squat', floorVar['split-squats']),
    'wall-sit': wrap('Side-view illustration of a wall sit hold', floorVar['wall-sit']),
    'brisk-walking': wrap('Side-view illustration of brisk walking', walkFigure('0.92', true))
  };
})();
