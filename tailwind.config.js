
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  content: ["./app/**/*.{js,jsx}", "./lib/**/*.{js,jsx}"],
  theme: {
    extend: {
      screens: {
        xs: "420px"
      },
      backgroundColor: { black: token("hero-black") },
      colors: {
        canvas: token("canvas"),
        surface: token("surface"),
        raised: token("raised"),
        ink: {
          DEFAULT: token("ink"),
          2: token("ink-2"),
          3: token("ink-3")
        },
        line: token("line"),
        danger: token("danger"),
        warn: token("warn"),
        accent: {
          DEFAULT: token("accent"),
          ink: token("accent-ink"),
          fg: token("on-accent")
        }
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mark: ["Chakra Petch", "Inter", "system-ui", "sans-serif"]
      },
      boxShadow: {
        card: "var(--shadow-card)",
        pop: "var(--shadow-pop)"
      }
    }
  },
  plugins: []
};
