import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
      },
      colors: {
        // Глубокий синий Каспия
        deep: {
          50: "#e8f1fa",
          100: "#c5dcf2",
          200: "#8fbce5",
          300: "#5497d4",
          400: "#2c74bd",
          500: "#1a5599",
          600: "#123f78",
          700: "#0d2f5c",
          800: "#092144",
          900: "#061730",
          950: "#040e1f",
        },
        // Бирюза прибрежных вод
        caspian: {
          50: "#ecfdfa",
          100: "#cdfaf2",
          200: "#9ff3e6",
          300: "#65e6d6",
          400: "#34cfc0",
          500: "#16b3a6",
          600: "#0e9088",
          700: "#10726e",
          800: "#115b58",
          900: "#134b49",
          950: "#042f2e",
        },
        // Коралловый акцент
        coral: {
          50: "#fff3ee",
          100: "#ffe4d7",
          200: "#ffc5ad",
          300: "#ff9d78",
          400: "#ff6a42",
          500: "#fe431b",
          600: "#ef2a0e",
          700: "#c61c09",
          800: "#9d1a0e",
          900: "#7e1a0f",
          950: "#440905",
        },
      },
      backgroundImage: {
        // Многослойный "каспийский" фон: свечения-ауроры + глубинный градиент
        "sea-gradient":
          "radial-gradient(80rem 42rem at 85% -10%, rgba(52,207,192,0.16), transparent 60%), radial-gradient(55rem 38rem at -10% 35%, rgba(255,106,66,0.10), transparent 55%), radial-gradient(90rem 50rem at 50% 115%, rgba(20,140,180,0.20), transparent 62%), linear-gradient(168deg, #03101f 0%, #062138 28%, #0a3050 54%, #0d5560 78%, #0f8b85 100%)",
        "card-gradient":
          "linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 100%)",
        "coral-gradient": "linear-gradient(135deg, #ff6a42 0%, #fe431b 100%)",
      },
      boxShadow: {
        glass: "0 8px 32px 0 rgba(4, 14, 31, 0.37)",
        "glow-caspian": "0 0 40px -8px rgba(52, 207, 192, 0.45)",
        "glow-coral": "0 0 40px -8px rgba(255, 106, 66, 0.45)",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-14px)" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        wave: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "float 9s ease-in-out infinite",
        "fade-in-up": "fadeInUp 0.7s ease-out both",
        wave: "wave 18s linear infinite",
        shimmer: "shimmer 3s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
