import React, { useState, useEffect, useRef } from 'react';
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
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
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
  FormatListBulleted as ListIcon,
  FormatListNumbered as NumberedListIcon,
  Link as LinkIcon,
  Image as ImageIcon,
  TableChart as TableIcon
} from '@mui/icons-material';
import UnderlineIcon from '@mui/icons-material/FormatUnderlined';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import grapesjs from 'grapesjs';
import 'grapesjs/dist/css/grapes.min.css';
import axios from '../api/axios';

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
  const quillRef = useRef(null);
  const gjsRef = useRef(null);
  const gjsEditorRef = useRef(null);
  const [gjsReady, setGjsReady] = useState(false);
  const [builderTheme, setBuilderTheme] = useState({ primary: '#1976d2', font: 'Arial, sans-serif' });
  const [builderDevice, setBuilderDevice] = useState('Desktop');
  const [builderTemplate, setBuilderTemplate] = useState('blank');
  const [textToHtmlOpen, setTextToHtmlOpen] = useState(false);
  const [plainText, setPlainText] = useState('');
  const [convertLoading, setConvertLoading] = useState(false);
  const isComplexHtml = React.useMemo(() => /\<(table|html|head|body|tr|td|style)[\s>]/i.test(htmlContent || ''), [htmlContent]);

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
    if (activeTab === 3 && gjsRef.current && !gjsEditorRef.current) {
      const editor = grapesjs.init({
        container: gjsRef.current,
        height: '520px',
        fromElement: false,
        storageManager: false,
        canvas: {
          styles: [
            'https://unpkg.com/normalize.css@8.0.1/normalize.css'
          ]
        },
        blockManager: { appendTo: null },
        styleManager: {
          sectors: [
            { name: 'Texte', open: true, properties: ['color', 'font-size', 'font-weight', 'text-align'] },
            { name: 'Espace', open: false, properties: ['padding', 'margin'] },
            { name: 'Arrière-plan', open: false, properties: ['background-color'] }
          ]
        }
      });

      // Blocs prédéfinis
      const bm = editor.BlockManager;
      bm.add('hero', {
        label: 'Héro',
        category: 'Sections',
        content: `
          <section style="padding:24px; text-align:center; background:#f5f7fb;">
            <h1 style="margin:0 0 8px; font-size:28px;">Titre principal</h1>
            <p style="margin:0 0 16px; color:#555">Sous-titre inspirant pour votre campagne</p>
            <a href="#" style="display:inline-block; background:#1976d2; color:#fff; padding:10px 18px; border-radius:6px; text-decoration:none;">Appel à l'action</a>
          </section>
        `
      });
      bm.add('two-cols', {
        label: '2 Colonnes',
        category: 'Sections',
        content: `
          <table style="width:100%;"><tr>
            <td style="width:50%; padding:12px; vertical-align:top;"><h3>Titre</h3><p>Texte colonne gauche.</p></td>
            <td style="width:50%; padding:12px; vertical-align:top;"><h3>Titre</h3><p>Texte colonne droite.</p></td>
          </tr></table>
        `
      });
      bm.add('image', {
        label: 'Image',
        category: 'Contenu',
        content: '<img src="https://via.placeholder.com/600x200" style="max-width:100%; height:auto;" />'
      });
      bm.add('text', {
        label: 'Texte',
        category: 'Contenu',
        content: '<p>Votre texte ici...</p>'
      });
      bm.add('button', {
        label: 'Bouton',
        category: 'Contenu',
        content: '<a href="#" style="display:inline-block; background:#1976d2; color:#fff; padding:10px 18px; border-radius:6px; text-decoration:none;">Bouton</a>'
      });

      // Charger le HTML existant si présent
      if (htmlContent && htmlContent.trim().length > 0) {
        try {
          editor.setComponents(htmlContent);
        } catch (_) {}
      }

      gjsEditorRef.current = editor;
      setGjsReady(true);
    }
  }, [htmlContent, activeTab]);

  const applyTemplateToBuilder = (template) => {
    const editor = gjsEditorRef.current;
    if (!editor) return;
    const primary = builderTheme.primary;
    const font = builderTheme.font;
    const templates = {
      blank: '<section style="padding:24px; font-family:'+font+'; color:#333"></section>',
      welcome: `
        <section style="padding:24px; font-family:${font}; color:#333">
          <h1 style="margin:0 0 12px; font-size:28px; color:${primary}">Bienvenue {{prenom}}</h1>
          <p>Nous sommes ravis de vous compter parmi nous.</p>
          <a href="{{view_in_browser_link}}" style="display:inline-block; background:${primary}; color:#fff; padding:10px 18px; border-radius:6px; text-decoration:none;">Voir en ligne</a>
        </section>
      `,
      newsletter: `
        <section style="padding:24px; font-family:${font}; color:#333">
          <h2 style="color:${primary}; margin-top:0">Actualités du club</h2>
          <h3>Titre d'article</h3>
          <p>Résumé de votre contenu...</p>
          <hr/>
          <h3>Titre d'article</h3>
          <p>Résumé de votre contenu...</p>
        </section>
      `,
      promo: `
        <section style="padding:24px; font-family:${font}; color:#333; text-align:center">
          <h1 style="color:${primary}; margin:0 0 8px">-20% cette semaine</h1>
          <p>Profitez de notre offre spéciale</p>
          <a href="#" style="display:inline-block; background:${primary}; color:#fff; padding:12px 22px; border-radius:6px; text-decoration:none;">J'en profite</a>
        </section>
      `
    };
    editor.setComponents(templates[template] || templates.blank);
  };

  const applyThemeToBuilder = () => {
    const editor = gjsEditorRef.current;
    if (!editor) return;
    const css = `body { font-family: ${builderTheme.font}; } a { background: ${builderTheme.primary}; } .btn-primary { background:${builderTheme.primary}; color:#fff; }`;
    const html = editor.getHtml();
    editor.setComponents(`${html}`);
    editor.addComponents('');
    // Note: Grapes injecte styles via StyleManager; on applique la couleur dans les éléments bouton via classes.
  };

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
    const quill = quillRef.current?.getEditor?.();
    if (quill) {
      quill.history.undo();
      return;
    }
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const content = history[newIndex];
      setHtmlContent(content);
      onChange?.(content);
    }
  };

  const redo = () => {
    const quill = quillRef.current?.getEditor?.();
    if (quill) {
      quill.history.redo();
      return;
    }
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const content = history[newIndex];
      setHtmlContent(content);
      onChange?.(content);
    }
  };

  const insertTag = (tag) => {
    const quill = quillRef.current?.getEditor?.();
    if (quill) {
      const range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };
      switch (tag) {
        case 'bold':
          quill.format('bold', true);
          break;
        case 'italic':
          quill.format('italic', true);
          break;
        case 'underline':
          quill.format('underline', true);
          break;
        case 'link': {
          const url = window.prompt('URL du lien', 'https://');
          if (url) {
            quill.format('link', url);
          }
          break;
        }
        case 'image': {
          const url = window.prompt('URL de l\'image', 'https://');
          if (url) {
            quill.insertEmbed(range.index, 'image', url, 'user');
          }
          break;
        }
        case 'table': {
          const html = `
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
          quill.clipboard.dangerouslyPasteHTML(range.index, html);
          break;
        }
        case 'list':
          quill.format('list', 'bullet');
          break;
        case 'numbered-list':
          quill.format('list', 'ordered');
          break;
        default:
          break;
      }
      return;
    }
    // Fallback textarea editing (rarely used now)
    const textarea = document.getElementById('html-editor');
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = htmlContent.substring(start, end);
      let replacement = selectedText;
      if (tag === 'bold') replacement = `<strong>${selectedText}</strong>`;
      if (tag === 'italic') replacement = `<em>${selectedText}</em>`;
      if (tag === 'underline') replacement = `<u>${selectedText}</u>`;
      if (tag === 'list') replacement = `<ul>\n  <li>${selectedText || 'Élément de liste'}</li>\n</ul>`;
      if (tag === 'numbered-list') replacement = `<ol>\n  <li>${selectedText || 'Élément de liste'}</li>\n</ol>`;
      const newContent = htmlContent.substring(0, start) + replacement + htmlContent.substring(end);
      handleHtmlChange(newContent);
    }
  };

  const insertVariable = (variable) => {
    const quill = quillRef.current?.getEditor?.();
    if (quill) {
      const range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };
      quill.insertText(range.index, variable, 'user');
      quill.setSelection(range.index + variable.length, 0);
      return;
    }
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
    { label: 'Pixel de tracking', value: '{{tracking_pixel}}' },
    { label: 'Voir dans le navigateur', value: '{{view_in_browser_link}}' },
    { label: 'Lien préférences', value: '{{preferences_link}}' }
  ];

  // Helper to get freshest content (uses Builder content if active)
  const getCurrentContent = () => {
    try {
      if (activeTab === 3 && gjsEditorRef.current) {
        const editor = gjsEditorRef.current;
        const html = editor.getHtml();
        const css = editor.getCss();
        return `${html}\n<style>${css}</style>`;
        }
    } catch (_) {}
    return htmlContent;
  };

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
              <span>
              <IconButton onClick={undo} disabled={historyIndex <= 0}>
                <UndoIcon />
              </IconButton>
               </span>
            </Tooltip>
            <Tooltip title="Rétablir">
              <span>
              <IconButton onClick={redo} disabled={historyIndex >= history.length - 1}>
                <RedoIcon />
              </IconButton>
              </span>
            </Tooltip>
          </Grid>

          {/* Boutons d'action */}
          <Grid item>
            <Button
              variant="outlined"
              onClick={() => setTextToHtmlOpen(true)}
              disabled={loading}
              sx={{ mr: 1 }}
            >
              Générer depuis texte
            </Button>
            <Button
              variant="outlined"
              startIcon={<SaveIcon />}
              onClick={() => {
                const content = getCurrentContent();
                // synchronise local state so preview/tab 1 shows latest
                if (content !== htmlContent) {
                  handleHtmlChange(content);
                }
                onSave?.(content);
              }}
              disabled={loading}
              sx={{ mr: 1 }}
            >
              Sauvegarder
            </Button>
            <Button
              variant="outlined"
              startIcon={<SendIcon />}
              onClick={() => {
                const content = getCurrentContent();
                if (content !== htmlContent) {
                  handleHtmlChange(content);
                }
                onSend?.(content);
              }}
              disabled={loading}
              sx={{ mr: 1 }}
            >
              Envoyer
            </Button>
            <Button
              variant="outlined"
              startIcon={<SendIcon />}
              onClick={() => {
                const content = getCurrentContent();
                if (content !== htmlContent) {
                  handleHtmlChange(content);
                }
                onTest?.(content);
              }}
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
          <Tab label="Builder (drag & drop)" />
        </Tabs>
      </Paper>

      {/* Contenu de l'éditeur */}
      {activeTab === 0 && (
        isComplexHtml ? (
          <TextField
            fullWidth
            multiline
            rows={20}
            value={htmlContent}
            onChange={(e) => handleHtmlChange(e.target.value)}
            placeholder="Collez/éditez le HTML de votre email (préservé tel quel)"
            variant="outlined"
            disabled={readOnly}
          />
        ) : (
          <ReactQuill
            ref={quillRef}
            theme="snow"
            value={htmlContent}
            onChange={handleHtmlChange}
            placeholder="Rédigez votre email ici..."
            modules={{
              toolbar: [
                [{ header: [1, 2, 3, false] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{ color: [] }, { background: [] }],
                [{ script: 'sub' }, { script: 'super' }],
                [{ list: 'ordered' }, { list: 'bullet' }],
                [{ indent: '-1' }, { indent: '+1' }],
                [{ align: [] }],
                ['link', 'image'],
                ['clean']
              ],
              history: { delay: 500, maxStack: 100, userOnly: true }
            }}
            formats={[
              'header', 'bold', 'italic', 'underline', 'strike', 'blockquote',
              'list', 'bullet', 'indent', 'link', 'image', 'align', 'color', 'background', 'script'
            ]}
            readOnly={readOnly}
            style={{ minHeight: 320 }}
          />
        )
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

      {activeTab === 3 && (
        <Box>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
            <Box display="flex" alignItems="center" gap={2}>
              <Typography variant="subtitle2" color="text.secondary">Composez par blocs</Typography>
              <Select size="small" value={builderTemplate} onChange={(e)=>{ setBuilderTemplate(e.target.value); applyTemplateToBuilder(e.target.value); }}>
                <MenuItem value="blank">Vide</MenuItem>
                <MenuItem value="welcome">Bienvenue</MenuItem>
                <MenuItem value="newsletter">Newsletter</MenuItem>
                <MenuItem value="promo">Promotion</MenuItem>
              </Select>
              <TextField size="small" type="color" value={builderTheme.primary} onChange={(e)=> setBuilderTheme(prev=>({ ...prev, primary: e.target.value }))} />
              <Select size="small" value={builderTheme.font} onChange={(e)=> setBuilderTheme(prev=>({ ...prev, font: e.target.value }))}>
                <MenuItem value="Arial, sans-serif">Arial</MenuItem>
                <MenuItem value="Helvetica, Arial, sans-serif">Helvetica</MenuItem>
                <MenuItem value="Georgia, serif">Georgia</MenuItem>
                <MenuItem value="'Times New Roman', serif">Times</MenuItem>
              </Select>
              <Button size="small" onClick={applyThemeToBuilder}>Appliquer thème</Button>
              <Select size="small" value={builderDevice} onChange={(e)=>{ setBuilderDevice(e.target.value); if (gjsEditorRef.current) gjsEditorRef.current.setDevice(e.target.value); }}>
                <MenuItem value="Desktop">Desktop</MenuItem>
                <MenuItem value="Tablet">Tablet</MenuItem>
                <MenuItem value="Mobile portrait">Mobile</MenuItem>
              </Select>
            </Box>
            <Button variant="contained" size="small" onClick={() => {
              if (gjsEditorRef.current) {
                const editor = gjsEditorRef.current;
                const html = editor.getHtml();
                const css = editor.getCss();
                const combined = `${html}\n<style>${css}</style>`;
                handleHtmlChange(combined);
              }
            }}>Appliquer au contenu</Button>
          </Box>
          <Box ref={gjsRef} sx={{ border: '1px solid #ddd', minHeight: 520 }} />
        </Box>
      )}

      {/* Avertissement pour les variables */}
      <Alert severity="info" sx={{ mt: 2 }}>
        <Typography variant="body2">
          <strong>Variables disponibles:</strong> Utilisez {'{{email}}'} pour l'email du destinataire, {'{{unsubscribe_link}}'} pour le lien de désabonnement, {'{{view_in_browser_link}}'} pour l'affichage web, {'{{preferences_link}}'} pour les préférences, et {'{{tracking_pixel}}'} pour le pixel d'ouverture.
        </Typography>
      </Alert>

      {/* Dialog: Générer depuis texte */}
      <Dialog open={textToHtmlOpen} onClose={()=>setTextToHtmlOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Générer un email depuis du texte</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={1}>Collez un texte simple; nous le transformerons en un email stylé.</Typography>
          <TextField fullWidth multiline rows={8} value={plainText} onChange={(e)=>setPlainText(e.target.value)} placeholder="Texte brut..." />
          <Box display="flex" gap={2} mt={2}>
            <TextField size="small" type="color" label="Couleur principale" value={builderTheme.primary} onChange={(e)=> setBuilderTheme(prev=>({ ...prev, primary: e.target.value }))} />
            <Select size="small" value={builderTheme.font} onChange={(e)=> setBuilderTheme(prev=>({ ...prev, font: e.target.value }))}>
              <MenuItem value="Arial, sans-serif">Arial</MenuItem>
              <MenuItem value="Helvetica, Arial, sans-serif">Helvetica</MenuItem>
              <MenuItem value="Georgia, serif">Georgia</MenuItem>
              <MenuItem value="'Times New Roman', serif">Times</MenuItem>
            </Select>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setTextToHtmlOpen(false)}>Annuler</Button>
          <Button variant="contained" disabled={convertLoading || !plainText.trim()} onClick={async()=>{
            try {
              setConvertLoading(true);
              const res = await axios.post('/templates/text-to-html', { texte: plainText, theme: builderTheme });
              if (res.data?.contenu_html) {
                handleHtmlChange(res.data.contenu_html);
                setTextToHtmlOpen(false);
              }
            } catch (e) {
              console.error('text-to-html error', e);
            } finally {
              setConvertLoading(false);
            }
          }}>{convertLoading ? 'Génération...' : 'Générer'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default EmailEditor; 