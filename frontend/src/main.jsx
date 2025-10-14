import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { ThemeProvider, createTheme } from '@mui/material/styles';

// Logo-aligned palette with refined contrast
const palette = {
  mode: 'light',
  primary: { main: '#0a84d6', contrastText: '#ffffff' },
  secondary: { main: '#3b3f44', contrastText: '#ffffff' },
  background: { default: '#f6f8fb', paper: '#ffffff' },
  text: { primary: '#2f3337', secondary: '#6c747b' },
  divider: '#e1e6ec'
};

const theme = createTheme({
  palette,
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: 'Inter, Segoe UI, Roboto, Arial, sans-serif',
    h5: { fontWeight: 700, letterSpacing: 0.2 },
    h6: { fontWeight: 600, letterSpacing: 0.15 },
    body1: { fontSize: 14.5, lineHeight: 1.6 },
    body2: { fontSize: 13.5, lineHeight: 1.55 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0.2 }
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: palette.background.default }
      }
    },
    MuiAppBar: {
      styleOverrides: {
        colorDefault: {
          backgroundColor: '#ffffff',
          color: palette.text.primary,
          borderBottom: `1px solid ${palette.divider}`,
          boxShadow: 'none'
        }
      }
    },
    MuiToolbar: {
      styleOverrides: { root: { minHeight: 56 } }
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          border: `1px solid ${palette.divider}`
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 8 }
      }
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 6,
          paddingLeft: 14,
          paddingRight: 14,
          '&:hover': { filter: 'brightness(0.98)' }
        },
        outlined: {
          borderColor: palette.divider,
          '&:hover': { borderColor: '#c7d1db', backgroundColor: '#f7fbff' }
        }
      }
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          margin: '2px 6px',
          '&.Mui-selected': { backgroundColor: '#e9f3fb' },
          '&:hover': { backgroundColor: '#f3f6fa' }
        }
      }
    },
    MuiMenu: {
      styleOverrides: {
        paper: { border: `1px solid ${palette.divider}` }
      }
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          '& th': {
            backgroundColor: '#f2f6fb',
            color: '#4b5258',
            fontWeight: 600,
            borderBottom: `1px solid ${palette.divider}`
          }
        }
      }
    },
    MuiTextField: {
      defaultProps: { size: 'small' }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#c7d1db' }
        }
      }
    }
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <App />
      </ThemeProvider>
    </Provider>
  </React.StrictMode>
);
