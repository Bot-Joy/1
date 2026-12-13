/* Shared physical mission scroll, extracted intact from Guanlan. Callers supply chapter content. */
window.DaoanRitual = { mission({left, right, unfurl=true, label='审计任务书'}) { return `<section class="missionScrollStage" aria-label="${label}">
    <article class="missionScroll ${unfurl ? 'unfurling' : ''}">
      <div class="msRoller left" aria-hidden="true">
        <span class="msRollerCap top"></span>
        <span class="msRollerShaft"></span>
        <span class="msRollerCap bot"></span>
      </div>
      <div class="msCanvas">
        <svg class="msFretSvg" viewBox="0 0 1000 540" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="msGoldLine" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#8b5d26" stop-opacity=".68"/>
              <stop offset="50%" stop-color="#b4833e" stop-opacity=".46"/>
              <stop offset="100%" stop-color="#7c4e1c" stop-opacity=".68"/>
            </linearGradient>
          </defs>
          <rect x="14" y="14" width="972" height="512" fill="none" stroke="url(#msGoldLine)" stroke-width="1.35" vector-effect="non-scaling-stroke"/>
          <rect x="21" y="21" width="958" height="498" fill="none" stroke="#996b30" stroke-width=".75" opacity=".52" vector-effect="non-scaling-stroke"/>
          <!-- 四角细回纹折角 -->
          <g fill="none" stroke="#8a5a24" stroke-width="1.2" opacity=".78" vector-effect="non-scaling-stroke">
            <path d="M14 40 H31 V26 H24 V33 H28 M40 14 V31"/>
            <path d="M986 40 H969 V26 H976 V33 H972 M960 14 V31"/>
            <path d="M14 500 H31 V514 H24 V507 H28 M40 526 V509"/>
            <path d="M986 500 H969 V514 H976 V507 H972 M960 526 V509"/>
          </g>
        </svg>
        <div class="msInner">
          <div class="msLeft">${left}</div>
          <div class="msDivider" aria-hidden="true"></div>
          <div class="msRight">${right}
          </div>
        </div>
      </div>
      <div class="msRoller right" aria-hidden="true">
        <span class="msRollerCap top"></span>
        <span class="msRollerShaft"></span>
        <span class="msRollerCap bot"></span>
      </div>
    </article>
  </section>`; } };
