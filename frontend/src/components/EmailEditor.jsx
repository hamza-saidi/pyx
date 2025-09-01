import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Typography,
  Paper,
  Tabs,
  Tab,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Tooltip,
  Alert,
  Divider
} from '@mui/material';
import {
  Code as CodeIcon,
  Visibility as PreviewIcon,
  Send as SendIcon,
  Save as SaveIcon,
  Undo as UndoIcon,
  Redo as RedoIcon,
  FormatBold as BoldIcon,
  FormatItalic as ItalicIcon,
  FormatUnderline as UnderlineIcon,
  FormatListBulleted as ListIcon,
  FormatListNumbered as NumberedListIcon,
  Link as LinkIcon,
  Image as ImageIcon,
  TableChart as TableIcon
} from '@mui/icons-material';

const EmailEditor = ({ 
  value = '', 
  onChange, 
  onSave, 
  onSend, 
  onTest,
  loading = false,
  readOnly = false 
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const [htmlContent, setHtmlContent] = useState(value);
  const [textContent, setTextContent] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [history, setHistory] = useState([value]);
  const [historyIndex, setHistoryIndex] = useState(0);

  useEffect(() => {
    setHtmlContent(value);
    setHistory([value]);
    setHistoryIndex(0);
  }, [value]);

  useEffect(() => {
    // Convertir HTML vers texte pour l'onglet texte
    if (activeTab === 1) {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlContent;
      setTextContent(tempDiv.textContent || tempDiv.innerText || '');
    }
  }, [htmlContent, activeTab]);

  const handleHtmlChange = (newContent) => {
    setHtmlContent(newContent);
    onChange?.(newContent);
    
    // Ajouter à l'historique
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newContent);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleTextChange = (newContent) => {
    setTextContent(newContent);
    // Convertir le texte en HTML basique
    const htmlContent = newContent
      .split('\n')
      .map(line => `<p>${line}</p>`)
      .join('');
    setHtmlContent(htmlContent);
    onChange?.(htmlContent);
  };

  const addToHistory = (newContent) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newContent);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const content = history[newIndex];
      setHtmlContent(content);
      onChange?.(content);
    }
  };

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const content = history[newIndex];
      setHtmlContent(content);
      onChange?.(content);
    }
  };

  const insertTag = (tag) => {
    const textarea = document.getElementById('html-editor');
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = htmlContent.substring(start, end);
      
      let replacement = '';
      switch (tag) {
        case 'bold':
          replacement = `<strong>${selectedText}</strong>`;
          break;
        case 'italic':
          replacement = `<em>${selectedText}</em>`;
          break;
        case 'underline':
          replacement = `<u>${selectedText}</u>`;
          break;
        case 'link':
          replacement = `<a href="#" target="_blank">${selectedText}</a>`;
          break;
        case 'image':
          replacement = `<img src="" alt="" style="max-width: 100%; height: auto;" />`;
          break;
        case 'table':
          replacement = `
<table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse; width: 100%;">
  <thead>
    <tr>
      <th>Colonne 1</th>
      <th>Colonne 2</th>
      <th>Colonne 3</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Donnée 1</td>
      <td>Donnée 2</td>
      <td>Donnée 3</td>
    </tr>
  </tbody>
</table>`;
          break;
        case 'list':
          replacement = `<ul>\n  <li>${selectedText || 'Élément de liste'}</li>\n</ul>`;
          break;
        case 'numbered-list':
          replacement = `<ol>\n  <li>${selectedText || 'Élément de liste'}</li>\n</ol>`;
          break;
        default:
          replacement = tag;
      }
      
      const newContent = htmlContent.substring(0, start) + replacement + htmlContent.substring(end);
      handleHtmlChange(newContent);
    }
  };

  const insertVariable = (variable) => {
    const textarea = document.getElementById('html-editor');
    if (textarea) {
      const start = textarea.selectionStart;
      const newContent = htmlContent.substring(0, start) + variable + htmlContent.substring(start);
      handleHtmlChange(newContent);
    }
  };

  const toolbarButtons = [
    { icon: <BoldIcon />, tooltip: 'Gras', action: () => insertTag('bold') },
    { icon: <ItalicIcon />, tooltip: 'Italique', action: () => insertTag('italic') },
    { icon: <UnderlineIcon />, tooltip: 'Souligné', action: () => insertTag('underline') },
    { icon: <LinkIcon />, tooltip: 'Lien', action: () => insertTag('link') },
    { icon: <ImageIcon />, tooltip: 'Image', action: () => insertTag('image') },
    { icon: <TableIcon />, tooltip: 'Tableau', action: () => insertTag('table') },
    { icon: <ListIcon />, tooltip: 'Liste à puces', action: () => insertTag('list') },
    { icon: <NumberedListIcon />, tooltip: 'Liste numérotée', action: () => insertTag('numbered-list') }
  ];

  const variables = [
    { label: 'Email du destinataire', value: '{{email}}' },
    { label: 'Lien de désabonnement', value: '{{unsubscribe_link}}' },
    { label: 'Pixel de tracking', value: '{{tracking_pixel}}' }
  ];

  return (
    <Box>
      {/* Barre d'outils */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item>
            <Typography variant="h6" component="span">
              Éditeur d'Email
            </Typography>
          </Grid>
          
          <Grid item xs />
          
          {/* Boutons d'historique */}
          <Grid item>
            <Tooltip title="Annuler">
              <IconButton onClick={undo} disabled={historyIndex <= 0}>
                <UndoIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Rétablir">
              <IconButton onClick={redo} disabled={historyIndex >= history.length - 1}>
                <RedoIcon />
              </IconButton>
            </Tooltip>
          </Grid>

          {/* Boutons d'action */}
          <Grid item>
            <Button
              variant="outlined"
              startIcon={<SaveIcon />}
              onClick={() => onSave?.(htmlContent)}
              disabled={loading}
              sx={{ mr: 1 }}
            >
              Sauvegarder
            </Button>
            <Button
              variant="outlined"
              startIcon={<SendIcon />}
              onClick={() => onSend?.(htmlContent)}
              disabled={loading}
              sx={{ mr: 1 }}
            >
              Envoyer
            </Button>
            <Button
              variant="outlined"
              startIcon={<SendIcon />}
              onClick={() => onTest?.(htmlContent)}
              disabled={loading}
            >
              Test
            </Button>
          </Grid>
        </Grid>

        {/* Barre d'outils de formatage */}
        <Divider sx={{ my: 2 }} />
        <Grid container spacing={1} alignItems="center">
          {toolbarButtons.map((button, index) => (
            <Grid item key={index}>
              <Tooltip title={button.tooltip}>
                <IconButton onClick={button.action} size="small">
                  {button.icon}
                </IconButton>
              </Tooltip>
            </Grid>
          ))}
          
          <Grid item sx={{ ml: 2 }}>
            <Typography variant="body2" component="span" sx={{ mr: 1 }}>
              Variables:
            </Typography>
            {variables.map((variable, index) => (
              <Chip
                key={index}
                label={variable.label}
                size="small"
                onClick={() => insertVariable(variable.value)}
                sx={{ mr: 1, cursor: 'pointer' }}
              />
            ))}
          </Grid>
        </Grid>
      </Paper>

      {/* Onglets */}
      <Paper sx={{ mb: 2 }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab icon={<CodeIcon />} label="HTML" />
          <Tab icon={<PreviewIcon />} label="Aperçu" />
          <Tab label="Texte" />
        </Tabs>
      </Paper>

      {/* Contenu de l'éditeur */}
      {activeTab === 0 && (
        <TextField
          id="html-editor"
          fullWidth
          multiline
          rows={20}
          value={htmlContent}
          onChange={(e) => handleHtmlChange(e.target.value)}
          placeholder="<h1>Titre de votre email</h1><p>Contenu de votre email...</p>"
          variant="outlined"
          disabled={readOnly}
          sx={{
            '& .MuiInputBase-input': {
              fontFamily: 'monospace',
              fontSize: '14px'
            }
          }}
        />
      )}

      {activeTab === 1 && (
        <Paper sx={{ p: 3, minHeight: '500px' }}>
          <div 
            dangerouslySetInnerHTML={{ __html: htmlContent }}
            style={{
              fontFamily: 'Arial, sans-serif',
              lineHeight: '1.6'
            }}
          />
        </Paper>
      )}

      {activeTab === 2 && (
        <TextField
          fullWidth
          multiline
          rows={20}
          value={textContent}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Contenu texte de votre email..."
          variant="outlined"
          disabled={readOnly}
        />
      )}

      {/* Avertissement pour les variables */}
      <Alert severity="info" sx={{ mt: 2 }}>
        <Typography variant="body2">
          <strong>Variables disponibles:</strong> Utilisez {{email}} pour l'email du destinataire, 
          {{unsubscribe_link}} pour le lien de désabonnement, et {{tracking_pixel}} pour le pixel de tracking.
        </Typography>
      </Alert>
    </Box>
  );
};

export default EmailEditor; 