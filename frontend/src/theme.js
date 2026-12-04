import { createTheme } from "@mui/material";

export const theme = createTheme({
  typography: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Inter Variable", Inter, "Segoe UI", Helvetica, Arial, sans-serif',
    htmlFontSize: 16,
    fontSize: 16,
    fontWeightLight: 400,
    fontWeightRegular: 500,
    fontWeightMedium: 600,
    fontWeightBold: 700,
    h1: {
      fontSize: "clamp(2.4rem, 2rem + 2vw, 3.6rem)",
      fontWeight: 700,
      lineHeight: 1.08,
      letterSpacing: "-0.035em",
    },
    h2: {
      fontSize: "clamp(2rem, 1.7rem + 1.5vw, 3rem)",
      fontWeight: 700,
      lineHeight: 1.1,
      letterSpacing: "-0.03em",
    },
    h3: {
      fontSize: "clamp(1.8rem, 1.5rem + 1vw, 2.5rem)",
      fontWeight: 700,
      lineHeight: 1.15,
      letterSpacing: "-0.025em",
    },
    h4: {
      fontSize: "clamp(1.6rem, 1.35rem + 1vw, 2.2rem)",
      fontWeight: 700,
      lineHeight: 1.15,
      letterSpacing: "-0.025em",
    },
    h5: {
      fontSize: "1.4rem",
      fontWeight: 700,
      lineHeight: 1.25,
      letterSpacing: "-0.015em",
    },
    h6: {
      fontSize: "1.2rem",
      fontWeight: 700,
      lineHeight: 1.3,
      letterSpacing: "-0.01em",
    },
    subtitle1: { fontSize: "1.05rem", fontWeight: 600, lineHeight: 1.4 },
    subtitle2: { fontSize: "1rem", fontWeight: 700, lineHeight: 1.4 },
    body1: {
      fontWeight: 500,
      fontSize: "1rem",
      lineHeight: 1.5,
      letterSpacing: "-0.015em",
    },
    body2: {
      fontWeight: 500,
      fontSize: "0.9rem",
      lineHeight: 1.5,
      letterSpacing: "-0.005em",
    },
    caption: {
      fontWeight: 500,
      fontSize: "0.9rem",
      lineHeight: 1.5,
      letterSpacing: "-0.005em",
    },
    overline: {
      fontWeight: 600,
      fontSize: "0.8rem",
      lineHeight: 1.5,
      letterSpacing: 0,
    },
    button: {
      fontSize: "0.9rem",
      fontWeight: 600,
      lineHeight: 1.4,
      letterSpacing: 0,
      textTransform: "none",
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: { fontSize: "125%" },
        body: {
          fontOpticalSizing: "auto",
          fontFeatureSettings: '"kern" 1, "liga" 1, "calt" 1',
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { minHeight: 44 },
        sizeSmall: { fontSize: "0.85rem" },
        sizeLarge: { fontSize: "1rem" },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { minWidth: 44, minHeight: 44 } },
    },
    MuiAlert: {
      styleOverrides: {
        root: { alignItems: "center" },
        icon: { alignItems: "center", alignSelf: "center", padding: 0 },
        message: { padding: 0 },
        action: { alignItems: "center", paddingTop: 0 },
      },
    },
    MuiTypography: { styleOverrides: { root: { overflowWrap: "anywhere" } } },
    MuiContainer: {
      styleOverrides: {
        root: ({ theme }) => ({
          paddingLeft: "max(16px, env(safe-area-inset-left))",
          paddingRight: "max(16px, env(safe-area-inset-right))",
          [theme.breakpoints.up("sm")]: {
            paddingLeft: "max(24px, env(safe-area-inset-left))",
            paddingRight: "max(24px, env(safe-area-inset-right))",
          },
        }),
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          fontSize: "0.85rem",
          textTransform: "none",
          letterSpacing: 0,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, fontSize: "0.8rem", height: "1.8rem" },
        sizeSmall: { fontSize: "0.75rem", height: "1.5rem" },
      },
    },
    MuiTableCell: { styleOverrides: { root: { fontSize: "0.9rem" } } },
  },
});
