import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
      colors: {
        // Primary blue colors
        primary: "#1E40AF",
        primaryLight: "#3B82F6",
        primaryDark: "#1E3A8A",
        // Secondary gray colors
        secondary: "#64748B",
        secondaryLight: "#94A3B8",
        // Accent cyan colors
        accent: "#0EA5E9",
        accentLight: "#E0F2FE",
        // Semantic colors
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",
        // Background colors
        bgMain: "#EFF6FF",
        bgCard: "#FFFFFF",
        bgSidebar: "#1E293B",
        // Keep old colors for backward compatibility during migration
        uiSky: "#0EA5E9",
        uiSkyLight: "#E0F2FE",
        uiPurple: "#1E40AF",
        uiPurpleLight: "#DBEAFE",
        uiYellow: "#3B82F6",
        uiYellowLight: "#EFF6FF",
      },
    },
  },
  plugins: [],
};
export default config;