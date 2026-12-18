"use client";

import React, { useEffect, useState } from "react";

export const SplashScreen = ({ onComplete }: { onComplete?: () => void }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const hasSeen = sessionStorage.getItem('gjs_splash_shown');
        if (hasSeen) {
          setIsVisible(false);
          return;
        }
        sessionStorage.setItem('gjs_splash_shown', 'true');
        setIsVisible(true);
      }
    } catch {
      setIsVisible(false);
      return;
    }

    // Auto dismiss quickly (e.g. 1 second)
    const timer = setTimeout(() => {
      dismissSplash();
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const dismissSplash = () => {
    setIsVisible(false);
    if (onComplete) {
      setTimeout(onComplete, 300); // wait for fade out animation
    }
  };

  if (!isVisible && !onComplete) return null;

  return (
    <>
      <style>{`
        .splash-screen {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background-color: #0B0B14; /* dark modern cosmic obsidian background */
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          z-index: 99999;
          cursor: pointer;
          opacity: 1;
          transition: opacity 0.5s ease-in-out;
          font-family: var(--font-source-sans, 'Source Sans 3', system-ui, -apple-system, sans-serif);
        }

        .splash-screen.fade-out {
          opacity: 0;
          pointer-events: none;
        }

        .splash-stage {
          width: 300px;
          height: 300px;
          position: relative;
        }

        .splash-stage svg {
          width: 100%;
          height: 100%;
        }

        .splash-shape {
          animation: converge 1.5s cubic-bezier(0.25, 1, 0.5, 1) forwards;
          animation-delay: var(--delay);
          opacity: 0;
          transform-origin: center;
        }

        @keyframes converge {
          0% {
            transform: translate(var(--dx), var(--dy)) rotate(var(--rot));
            opacity: 0;
          }
          20% {
            opacity: 1;
          }
          100% {
            transform: translate(0, 0) rotate(0deg);
            opacity: 0; /* shapes disappear as logo appears */
          }
        }

        .splash-logo-group {
          opacity: 0;
          animation: fadeInScale 1.5s ease-out 1.2s forwards;
          transform-origin: center;
        }

        @keyframes fadeInScale {
          0% {
            opacity: 0;
            transform: scale(0.8);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        .splash-glow {
          opacity: 0;
          animation: glowPulse 2s ease-in-out 1.2s infinite alternate;
          transform-origin: center;
        }

        @keyframes glowPulse {
          0% {
            opacity: 0;
            transform: scale(0.9);
          }
          100% {
            opacity: 0.7;
            transform: scale(1.1);
          }
        }

        .splash-wordmark {
          margin-top: 20px;
          font-size: 2.2rem;
          font-weight: 800;
          letter-spacing: 1px;
          opacity: 0;
          animation: slideUpFade 1s ease-out 1.5s forwards;
          display: flex;
          gap: 2px;
        }

        .splash-wordmark .go { color: #36A7AC; }
        .splash-wordmark .job { color: #4A7183; }
        .splash-wordmark .sync { color: #296A74; }

        @keyframes slideUpFade {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .splash-load-track {
          width: 200px;
          height: 4px;
          background-color: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
          margin-top: 40px;
          overflow: hidden;
          position: relative;
          opacity: 0;
          animation: fadeIn 0.5s ease-out 1.5s forwards;
        }

        .splash-load-bar {
          height: 100%;
          width: 0;
          background-color: #36A7AC;
          animation: loadProgress 2.5s ease-in-out forwards;
        }

        @keyframes loadProgress {
          0% {
            width: 0;
          }
          100% {
            width: 100%;
          }
        }

        .splash-skip-hint {
          margin-top: 20px;
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.4);
          opacity: 0;
          animation: fadeIn 1s ease-out 2s forwards;
          letter-spacing: 1px;
        }

        @keyframes fadeIn {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
      `}</style>
      <div
        id="splash-screen"
        className={`splash-screen ${!isVisible ? "fade-out" : ""}`}
        onClick={dismissSplash}
      >
        <div className="splash-stage">
          <svg viewBox="0 0 400 400">
            {/* glow */}
            <defs>
              <radialGradient id="splashGlowGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#36A7AC" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#36A7AC" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle
              className="splash-glow"
              cx="200"
              cy="185"
              r="115"
              fill="url(#splashGlowGrad)"
            />

            {/* abstract shapes converging into the mark */}
            <g
              className="splash-shape"
              style={{ "--dx": "-40px", "--dy": "-360px", "--rot": "-70deg", "--delay": "0s" } as React.CSSProperties}
            >
              <polygon points="170,150 190,150 178,172" fill="#36A7AC" />
            </g>
            <g
              className="splash-shape"
              style={{ "--dx": "330px", "--dy": "-260px", "--rot": "60deg", "--delay": ".06s" } as React.CSSProperties}
            >
              <circle cx="232" cy="158" r="13" fill="#4A7183" />
            </g>
            <g
              className="splash-shape"
              style={{ "--dx": "-20px", "--dy": "340px", "--rot": "90deg", "--delay": ".12s" } as React.CSSProperties}
            >
              <polygon points="200,124 214,144 186,144" fill="#1B2D56" />
            </g>
            <g
              className="splash-shape"
              style={{ "--dx": "-360px", "--dy": "60px", "--rot": "-45deg", "--delay": ".18s" } as React.CSSProperties}
            >
              <polygon points="150,196 176,204 156,226" fill="#296A74" />
            </g>
            <g
              className="splash-shape"
              style={{ "--dx": "360px", "--dy": "120px", "--rot": "110deg", "--delay": ".24s" } as React.CSSProperties}
            >
              <circle cx="238" cy="210" r="11" fill="#36A7AC" />
            </g>
            <g
              className="splash-shape"
              style={{ "--dx": "60px", "--dy": "360px", "--rot": "-90deg", "--delay": ".3s" } as React.CSSProperties}
            >
              <rect x="186" y="222" width="30" height="18" rx="4" transform="rotate(18 200 231)" fill="#152443" />
            </g>
            <g
              className="splash-shape"
              style={{ "--dx": "-300px", "--dy": "-160px", "--rot": "40deg", "--delay": ".16s" } as React.CSSProperties}
            >
              <polygon points="182,178 196,178 189,192" fill="#4A7183" />
            </g>
            <g
              className="splash-shape"
              style={{ "--dx": "300px", "--dy": "-40px", "--rot": "-30deg", "--delay": ".34s" } as React.CSSProperties}
            >
              <circle cx="214" cy="188" r="8" fill="#296A74" />
            </g>

            {/* the actual logo mark, fades/settles in over the shapes */}
            <g className="splash-logo-group">
              <svg x="120" y="105" width="160" height="160" viewBox="0 0 381 381">
                <g transform="translate(0,381) scale(0.1,-0.1)" stroke="none">
                  <path fill="#4A7183" d="M2473 3649 c-18 -5 -33 -14 -33 -19 0 -6 -7 -10 -15 -10 -8 0 -15 -7 -15 -15 0 -12 19 -15 108 -15 162 0 314 -43 502 -143 247 -130 450 -308 450 -393 0 -24 5 -34 15 -34 8 0 15 -4 15 -10 0 -5 7 -10 15 -10 11 0 15 13 15 53 0 243 -772 678 -1057 596z M902 3175 c-39 -44 -122 -191 -122 -215 0 -7 12 -10 31 -8 28 3 36 11 67 71 53 102 61 97 151 -84 130 -265 325 -533 806 -1109 403 -482 553 -723 604 -965 15 -75 18 -80 44 -83 35 -4 36 32 6 151 -59 235 -232 500 -654 1002 -457 543 -683 868 -816 1174 -26 61 -52 107 -61 109 -9 2 -34 -18 -56 -43z M676 1334 c-11 -28 -6 -54 9 -54 8 0 15 -9 15 -20 0 -50 110 -224 209 -332 130 -141 262 -218 374 -218 68 0 137 20 137 39 0 6 7 11 15 11 9 0 18 6 21 14 3 8 14 16 25 19 22 6 25 32 5 53 -19 19 -19 19 -57 -17 -78 -73 -151 -78 -268 -18 -141 72 -307 262 -407 463 -37 76 -64 96 -78 60z" />
                  <path fill="#152443" d="M2470 3142 c0 -44 147 -292 271 -459 118 -157 444 -473 488 -473 19 0 12 35 -9 50 -11 8 -20 20 -20 26 0 16 -64 84 -78 84 -6 0 -30 21 -54 47 -24 25 -72 76 -108 112 -66 66 -180 204 -180 217 0 4 -13 20 -30 36 -16 15 -30 33 -30 38 0 6 -4 10 -10 10 -5 0 -10 8 -10 18 0 9 -21 36 -45 60 -25 24 -45 50 -45 57 0 27 -13 45 -31 45 -12 0 -19 7 -19 19 0 30 -11 51 -26 51 -10 0 -14 12 -14 40 0 36 -2 40 -25 40 -18 0 -25 -5 -25 -18z M720 2154 c0 -26 45 -144 88 -231 78 -158 153 -261 387 -533 93 -107 178 -210 189 -227 29 -46 49 -44 40 5 -9 50 -38 104 -63 120 -12 7 -21 18 -21 25 0 7 -17 31 -38 53 -21 21 -48 53 -59 69 -12 17 -47 57 -77 90 -31 33 -69 78 -84 100 -15 22 -52 72 -83 110 -31 39 -63 86 -73 105 -9 19 -30 55 -46 80 -16 25 -35 56 -41 70 -34 77 -53 110 -65 110 -9 0 -14 12 -14 35 0 28 -4 35 -20 35 -12 0 -20 -7 -20 -16z M430 954 c0 -66 155 -253 298 -361 137 -103 357 -212 463 -229 34 -6 39 -4 39 14 0 15 -14 25 -57 42 -32 12 -68 26 -81 31 -13 5 -33 9 -46 9 -13 0 -26 6 -29 13 -4 11 -55 46 -162 110 -19 12 -80 56 -119 87 -10 8 -32 30 -49 48 -17 17 -35 32 -42 32 -6 0 -26 20 -44 45 -18 25 -36 45 -41 45 -12 0 -80 105 -80 124 0 10 -9 16 -25 16 -20 0 -25 -5 -25 -26z M1890 360 c-147 -28 -303 -35 -370 -17 -72 20 -280 29 -280 13 0 -35 336 -73 501 -57 142 14 289 48 289 67 0 18 -20 17 -140 -6z" />
                  <path fill="#1B2D56" d="M2399 3583 c-27 -32 -18 -214 15 -315 15 -49 32 -88 37 -88 5 0 9 -11 9 -24 0 -14 7 -31 15 -40 8 -8 15 -22 15 -30 0 -9 7 -16 15 -16 9 0 15 -9 15 -24 0 -35 10 -56 26 -56 8 0 14 -10 14 -25 0 -16 6 -25 15 -25 9 0 15 -9 15 -25 0 -24 2 -25 40 -19 38 6 40 5 40 -20 0 -16 -5 -26 -15 -26 -8 0 -15 -7 -15 -15 0 -10 11 -15 35 -15 36 0 85 -32 85 -56 0 -7 4 -14 8 -16 21 -8 92 -112 92 -134 0 -17 6 -24 20 -24 25 0 200 -177 200 -202 0 -13 8 -18 26 -18 42 0 74 -42 74 -96 0 -37 3 -44 20 -44 11 0 20 -7 20 -15 0 -11 11 -15 36 -15 33 0 36 2 30 23 -34 122 -76 300 -76 323 0 40 29 148 40 152 6 2 10 7 10 11 0 4 56 64 125 133 123 124 150 168 106 168 -14 0 -20 10 -24 40 -7 56 -70 136 -165 211 -42 34 -83 64 -92 67 -8 3 -19 11 -25 18 -16 20 -191 116 -286 156 -146 63 -230 83 -351 82 -60 0 -108 4 -108 8 0 14 -27 9 -41 -9z M872 2998 c-28 -57 -59 -131 -69 -165 -17 -60 -19 -63 -50 -63 -29 0 -33 -4 -42 -37 -35 -133 -42 -340 -17 -483 9 -47 16 -88 16 -92 0 -5 9 -8 21 -8 18 0 20 -5 17 -47 l-3 -48 35 -3 c40 -4 50 -15 50 -58 0 -23 5 -33 20 -37 14 -4 20 -14 20 -35 0 -21 6 -31 20 -35 21 -6 40 -44 40 -83 0 -16 6 -24 18 -25 16 0 36 -24 151 -175 21 -28 62 -75 90 -105 43 -45 51 -60 51 -91 0 -36 2 -38 31 -38 l31 0 -6 -45 c-6 -37 -4 -45 8 -45 10 0 16 -9 16 -25 0 -14 9 -30 20 -37 11 -7 20 -19 20 -26 0 -7 7 -15 15 -18 8 -4 15 -12 15 -19 0 -7 7 -15 15 -19 8 -3 15 -12 15 -21 0 -8 5 -15 10 -15 6 0 10 -7 10 -15 0 -8 4 -15 8 -15 20 0 41 -98 41 -187 l-1 -93 -36 -30 c-57 -47 -133 -66 -207 -51 -104 20 -115 23 -115 31 0 4 -26 23 -57 43 -115 70 -295 282 -359 422 -35 74 -68 76 -121 5 -20 -27 -43 -50 -49 -50 -7 0 -14 -3 -16 -7 -1 -5 -20 -21 -41 -36 -50 -38 -67 -73 -60 -125 3 -23 10 -42 14 -42 5 0 9 -9 9 -20 0 -15 7 -20 29 -20 29 0 41 -14 41 -51 0 -10 5 -19 10 -19 6 0 10 -7 10 -15 0 -9 9 -15 25 -15 16 0 32 -11 47 -30 12 -16 27 -30 33 -30 7 0 25 -15 42 -33 17 -17 39 -39 50 -47 10 -8 39 -31 63 -50 25 -20 62 -44 83 -55 20 -11 37 -25 37 -32 0 -7 5 -13 10 -13 6 0 10 -16 10 -36 0 -34 2 -36 26 -30 44 11 84 -2 84 -28 0 -19 11 -27 78 -49 151 -50 201 -60 290 -53 77 6 82 5 82 -14 0 -16 7 -20 30 -20 23 0 30 5 30 19 0 16 9 18 70 18 61 0 70 -2 70 -18 0 -12 7 -19 20 -19 11 0 20 5 20 10 0 6 18 10 40 10 22 0 40 5 40 11 0 7 18 8 55 4 44 -6 55 -5 55 7 0 22 44 42 75 34 21 -5 31 -2 41 13 10 13 31 22 69 26 37 5 55 12 55 21 0 9 12 14 35 14 19 0 35 5 35 10 0 6 9 10 19 10 30 0 51 11 51 26 0 8 9 14 20 14 11 0 20 7 20 15 0 8 8 15 18 15 18 0 62 38 62 53 0 4 14 26 30 49 37 50 38 68 5 68 -25 0 -25 1 -25 78 0 205 -129 456 -427 827 -201 252 -396 485 -405 485 -4 0 -8 5 -8 11 0 13 -101 141 -137 175 -13 12 -23 24 -23 28 0 11 -113 156 -122 156 -4 0 -8 6 -8 14 0 7 -11 25 -25 40 -14 15 -25 31 -25 35 0 4 -11 19 -24 33 -12 14 -26 33 -29 42 -4 9 -24 42 -45 74 -52 77 -160 273 -188 342 -33 81 -44 77 -102 -42z" />
                  <path fill="#296A74" d="M2417 3610 c-9 -11 -17 -27 -17 -34 0 -8 -5 -16 -12 -18 -7 -3 -9 -14 -4 -31 8 -35 56 -40 56 -5 0 12 7 29 16 39 11 12 14 27 10 44 -8 30 -25 32 -49 5z M1144 3334 c-7 -29 14 -85 58 -152 15 -24 28 -47 28 -53 0 -46 263 -456 420 -654 84 -106 373 -466 481 -600 429 -531 518 -683 574 -976 19 -103 24 -119 36 -119 35 0 178 177 231 284 42 87 53 176 23 176 -9 0 -15 -9 -15 -24 0 -13 -3 -26 -7 -28 -5 -1 -26 -37 -47 -78 -91 -174 -156 -233 -171 -154 -27 145 -104 330 -191 459 -83 124 -113 162 -625 800 -420 524 -558 727 -730 1078 -35 71 -55 83 -65 41z M797 2990 c-15 -33 -27 -66 -27 -73 0 -7 -4 -17 -9 -22 -12 -14 -51 -142 -58 -192 -5 -36 -3 -43 11 -43 9 0 16 -4 16 -10 0 -5 6 -10 14 -10 9 0 16 17 21 47 7 46 52 189 90 284 17 43 17 48 2 63 -24 25 -30 20 -60 -44z M3460 3027 c0 -7 -13 -28 -30 -47 -29 -35 -39 -70 -20 -70 13 0 60 49 60 61 0 5 7 9 15 9 14 0 35 29 35 49 0 6 -13 11 -30 11 -18 0 -30 -5 -30 -13z M3160 2509 c0 -63 37 -194 70 -246 17 -26 30 -53 30 -60 0 -7 7 -13 15 -13 19 0 19 10 -2 93 -10 39 -23 67 -30 67 -8 0 -13 14 -13 39 0 21 -3 66 -6 100 -7 59 -8 61 -35 61 -27 0 -29 -3 -29 -41z M663 1300 c-3 -11 -9 -20 -14 -20 -6 0 -13 -8 -16 -17 -8 -21 -121 -133 -134 -133 -19 0 -8 -28 14 -34 35 -9 35 -9 94 49 37 37 64 55 81 55 20 0 23 4 18 23 -3 12 -6 39 -6 60 0 41 -27 54 -37 17z M1472 868 c-6 -6 -12 -18 -12 -24 0 -7 -12 -19 -27 -26 -33 -16 -47 -78 -18 -78 27 0 107 88 103 113 -3 25 -28 33 -46 15z M2437 768 c-3 -35 -9 -75 -13 -90 -6 -26 -4 -28 25 -28 40 0 51 26 51 116 0 64 0 64 -29 64 -28 0 -29 -2 -34 -62z" />
                  <path fill="#36A7AC" d="M1620 3580 c-41 -4 -100 -13 -130 -18 -30 -6 -71 -14 -90 -17 -33 -7 -95 -32 -150 -62 -14 -7 -53 -27 -87 -44 -51 -25 -63 -36 -63 -55 0 -21 5 -24 38 -24 37 0 39 -2 71 -67 173 -354 298 -538 730 -1077 701 -874 735 -925 803 -1203 19 -80 25 -93 42 -93 24 1 81 75 140 183 34 62 39 67 71 67 41 0 53 29 62 148 3 39 10 72 14 72 28 0 -1 323 -35 391 -9 18 -16 38 -16 46 0 17 -37 92 -57 114 -18 22 -53 90 -53 105 0 7 -6 19 -13 26 -7 7 -36 45 -65 83 -29 39 -56 75 -61 81 -4 5 -14 21 -21 34 -7 14 -24 33 -38 44 -35 28 -72 66 -72 74 0 4 -16 25 -35 47 -19 22 -35 43 -35 47 0 5 -18 26 -39 49 -22 22 -54 66 -72 97 -17 31 -53 84 -79 117 -41 52 -100 158 -100 179 0 3 -11 23 -25 44 -13 21 -34 71 -46 112 -12 41 -30 96 -40 122 -11 26 -19 55 -20 65 -1 37 -57 158 -95 204 -65 80 -138 112 -259 115 -55 1 -134 -1 -175 -6z" />
                </g>
              </svg>
            </g>
          </svg>
        </div>

        <div className="splash-wordmark">
          <span className="part go">Go</span>
          <span className="part job">Job</span>
          <span className="part sync">Sync</span>
        </div>

        <div className="splash-load-track">
          <div className="splash-load-bar"></div>
        </div>
        <div className="splash-skip-hint">Click anywhere to skip</div>
      </div>
    </>
  );
};
