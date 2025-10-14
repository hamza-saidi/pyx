import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchTemplates,
  addTemplate,
  updateTemplate,
  deleteTemplate,
  suggestTemplate,
} from '../features/templates/templatesSlice';
import {
  Box, Typography, Button, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip, Select, InputLabel, FormControl, Grid
} from '@mui/material';
import { MenuItem } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SearchIcon from '@mui/icons-material/Search';
import SortIcon from '@mui/icons-material/Sort';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useNavigate } from 'react-router-dom';
import { useDispatch as useReduxDispatch } from 'react-redux';
import { addCampaign } from '../features/campaigns/campaignsSlice';
import EmailEditor from '../components/EmailEditor';

const emptyTemplate = { nom: '', contenu_html: '', design_json: null, blocks_json: null };

const Templates = () => {
  const dispatch = useDispatch();
  const rDispatch = useReduxDispatch();
  const navigate = useNavigate();
  const { items, loading, error, suggestion } = useSelector((state) => state.templates);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptyTemplate);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiParams, setAiParams] = useState({ type: 'anniversaire', ton: 'amical', longueur: 'moyen', sujet: '' });
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [preview, setPreview] = useState(null);

  useEffect(() => { dispatch(fetchTemplates()); }, [dispatch]);

  const handleOpen = (template = null) => {
    setEdit(template);
    setForm(template ? { ...template } : emptyTemplate);
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleHtmlChange = (html) => setForm((f) => ({ ...f, contenu_html: html }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const html = (form.contenu_html || '').trim();
      const payload = { nom: form.nom, contenu_html: html, design_json: null, blocks_json: null };
      if (edit) {
        await dispatch(updateTemplate({ id: edit.id, data: payload }));
      } else {
        await dispatch(addTemplate(payload));
      }
      setOpen(false);
    } catch (err) {
      alert(err.message || 'Erreur enregistrement modèle');
    }
  };

  const handleDelete = (id) => dispatch(deleteTemplate(id));

  const handleDuplicate = async (t) => {
    const base = t?.nom || 'Modèle';
    const name = `${base} (copie)`;
    const payload = { nom: name, contenu_html: t?.contenu_html || '', design_json: t?.design_json || null, blocks_json: t?.blocks_json || null };
    try {
      await dispatch(addTemplate(payload));
    } catch (err) {
      alert('Duplication échouée');
    }
  };

  const handleOpenAI = () => { setAiOpen(true); };
  const handleCloseAI = () => { setAiOpen(false); };
  const handleSuggest = () => { dispatch(suggestTemplate(aiParams)); };
  const handleUseSuggestion = () => {
    if (suggestion) {
      setEdit(null);
      setForm({ nom: suggestion.sujet || 'Modèle AI', contenu_html: suggestion.contenu_html || '' });
      setOpen(true);
      setAiOpen(false);
    }
  };

  // Prebuilt golf club templates (name + HTML)
  const gallery = [
    {
      name: 'Newsletter Club – Hebdo',
      html: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;padding:24px"><tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;font-family:Arial, sans-serif;color:#333">
        <tr><td style="padding:16px;background:#1b5e20;color:#fff;font-size:20px;font-weight:bold">Votre Golf Club</td></tr>
        <tr><td style="padding:20px">
          <h2 style="color:#1b5e20;margin:0 0 12px">Actualités de la semaine</h2>
          <p>Chers membres, retrouvez les dernières nouvelles du club, résultats des compétitions et événements à venir.</p>
          <h3 style="margin:20px 0 8px">Compétitions</h3>
          <ul style="margin:0 0 16px;padding-left:18px">
            <li>Stableford du samedi – Résultats et photos</li>
            <li>Pro-Am de dimanche – Inscriptions ouvertes</li>
          </ul>
          <a href="#" style="display:inline-block;background:#1b5e20;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Voir le calendrier</a>
          <p style="margin:20px 0 0;font-size:12px;color:#777">Utilisez {{unsubscribe_link}} pour vous désabonner.</p>
        </td></tr>
        </table></td></tr></table>`.trim()
    },
    {
      name: 'Offre Green Fee – Spéciale',
      html: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;padding:24px"><tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;font-family:Arial, sans-serif;color:#333">
        <tr><td style="padding:16px;background:#0d47a1;color:#fff;font-size:20px;font-weight:bold">Offre Green Fee</td></tr>
        <tr><td style="padding:20px;text-align:center">
          <h1 style="color:#0d47a1;margin:0 0 8px">-20% ce week-end</h1>
          <p>Profitez d’un tarif préférentiel sur toutes les réservations.</p>
          <a href="#" style="display:inline-block;background:#0d47a1;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none">Réserver maintenant</a>
          <p style="margin:20px 0 0;font-size:12px;color:#777">Offre valable jusqu’à dimanche minuit.</p>
        </td></tr>
        </table></td></tr></table>`.trim()
    },
    {
      name: 'Accueil Nouveaux Membres',
      html: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;padding:24px"><tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;font-family:Arial, sans-serif;color:#333">
        <tr><td style="padding:16px;background:#00695c;color:#fff;font-size:20px;font-weight:bold">Bienvenue au club</td></tr>
        <tr><td style="padding:20px">
          <p>Bonjour {{prenom}},</p>
          <p>Nous sommes ravis de vous compter parmi nos membres. Découvrez les avantages, les compétitions et la vie du club.</p>
          <ul style="margin:0 0 16px;padding-left:18px">
            <li>Accès au parcours 7/7</li>
            <li>Tarifs préférentiels proshop</li>
            <li>Événements membres toute l’année</li>
          </ul>
          <a href="#" style="display:inline-block;background:#00695c;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Découvrir</a>
        </td></tr>
        </table></td></tr></table>`.trim()
    },
    {
      name: 'Rappel Compétition',
      html: `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;padding:24px"><tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;font-family:Arial, sans-serif;color:#333">
        <tr><td style="padding:16px;background:#b71c1c;color:#fff;font-size:20px;font-weight:bold">Rappel Compétition</td></tr>
        <tr><td style="padding:20px">
          <p>Dernier rappel pour vous inscrire à la compétition de samedi.</p>
          <p>Shotgun à 9h00, remise des prix à 16h00.</p>
          <a href="#" style="display:inline-block;background:#b71c1c;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">Je m’inscris</a>
        </td></tr>
        </table></td></tr></table>`.trim()
    }
  ];

  const copyToClipboard = async (html) => {
    try { await navigator.clipboard.writeText(html); alert('Modèle copié !'); } catch { alert('Copie impossible'); }
  };

  const createCampaignFromTemplate = async (name, html) => {
    try {
      const payload = { titre: name, sujet: name, contenu_html: html, type_campagne: 'newsletter' };
      const res = await rDispatch(addCampaign(payload));
      const id = res?.payload?.campagne?.id || res?.payload?.id;
      if (id) {
        navigate(`/campagnes?edit=${id}`);
      } else {
        alert('Création de campagne échouée');
      }
    } catch {
      alert('Création de campagne échouée');
    }
  };

  const PreviewDialog = () => (
    <Dialog open={!!preview} onClose={() => setPreview(null)} maxWidth="md" fullWidth>
      <DialogTitle>Aperçu – {preview?.nom}</DialogTitle>
      <DialogContent>
        <Paper variant="outlined" sx={{ p: 0, height: 560, overflow: 'hidden' }}>
          <iframe title="template-preview" style={{ width: '100%', height: '100%', border: 0 }} srcDoc={`<!doctype html><html><head><meta charset='utf-8'/><meta name='viewport' content='width=device-width,initial-scale=1'/></head><body>${preview?.contenu_html || ''}</body></html>`} />
        </Paper>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setPreview(null)}>Fermer</Button>
        <Button variant="outlined" onClick={() => copyToClipboard(preview?.contenu_html || '')}>Copier HTML</Button>
        <Button variant="contained" onClick={() => { createCampaignFromTemplate(preview?.nom, preview?.contenu_html); setPreview(null); }}>Créer campagne</Button>
      </DialogActions>
    </Dialog>
  );

  const normalized = (items || []).map((t) => ({
    ...t,
    _createdAt: t.date_creation ? new Date(t.date_creation) : null,
  }));
  const filtered = normalized.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (t.nom || '').toLowerCase().includes(q);
  });
  const sorted = filtered.sort((a, b) => {
    switch (sortBy) {
      case 'date_asc':
        return (a._createdAt?.getTime() || 0) - (b._createdAt?.getTime() || 0);
      case 'name_asc':
        return (a.nom || '').localeCompare(b.nom || '');
      case 'name_desc':
        return (b.nom || '').localeCompare(a.nom || '');
      case 'date_desc':
      default:
        return (b._createdAt?.getTime() || 0) - (a._createdAt?.getTime() || 0);
    }
  });

  return (
    <Box sx={{ overflowX: 'hidden' }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Modèles d’email</Typography>
        <Box display="flex" gap={1}>
          <Button variant="outlined" onClick={handleOpenAI}>Suggérer (AI)</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()}>Ajouter</Button>
        </Box>
      </Box>

      <Box display="flex" flexWrap="wrap" alignItems="center" gap={2} mb={2}>
        <TextField
          placeholder="Rechercher un modèle…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          InputProps={{ startAdornment: <SearchIcon fontSize="small" style={{ marginRight: 8 }} /> }}
        />
        <FormControl size="small">
          <InputLabel id="sort-by-label"><SortIcon fontSize="small" style={{ verticalAlign: 'middle', marginRight: 6 }} />Trier</InputLabel>
          <Select labelId="sort-by-label" value={sortBy} label="Trier" onChange={(e) => setSortBy(e.target.value)}>
            <MenuItem value="date_desc">Plus récents</MenuItem>
            <MenuItem value="date_asc">Plus anciens</MenuItem>
            <MenuItem value="name_asc">Nom A→Z</MenuItem>
            <MenuItem value="name_desc">Nom Z→A</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {loading ? <CircularProgress /> : error ? <Typography color="error">{error}</Typography> : (
        <>
          {/* Virtualized grid calculations */}
          <Grid container spacing={2}>
            {sorted.map((t) => (
              <Grid item xs={12} md={6} key={t.id} sx={{ minWidth: 0 }}>
                <Paper variant="outlined" sx={{ p: 1, display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
                  <Typography variant="subtitle1" fontWeight={700} mb={1} noWrap title={t.nom} sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.nom}</Typography>
                  <Paper
                    variant="outlined"
                    sx={{
                              p: 0.5,
                      flex: 1,
                      maxHeight: 240,
                      overflowY: 'auto',
                      overflowX: 'hidden',
                      bgcolor: '#fafafa',
                      '& table': { width: '100% !important', maxWidth: '100%', tableLayout: 'fixed' },
                      '& img': { maxWidth: '100% !important', height: 'auto !important' },
                      '& iframe': { maxWidth: '100%' },
                      '& *': { boxSizing: 'border-box', maxWidth: '100%' }
                    }}
                    onClick={() => setPreview(t)}
                  >
                    <div dangerouslySetInnerHTML={{ __html: t.contenu_html || '' }} />
                  </Paper>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mt={1}>
                    <Typography variant="caption" color="text.secondary">{t.date_creation ? new Date(t.date_creation).toLocaleDateString() : ''}</Typography>
                    <Box>
                      <Tooltip title="Aperçu"><IconButton size="small" onClick={() => setPreview(t)}><VisibilityIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Dupliquer"><IconButton size="small" onClick={() => handleDuplicate(t)}><ContentCopyIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Modifier"><IconButton size="small" onClick={() => handleOpen(t)}><EditIcon fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title="Supprimer"><IconButton size="small" onClick={() => handleDelete(t.id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>
                    </Box>
                  </Box>
                  <Box display="flex" justifyContent="flex-end" gap={1} mt={1}>
                    <Button size="small" variant="outlined" onClick={() => createCampaignFromTemplate(t.nom, t.contenu_html)}>Créer campagne</Button>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
          
        </>
      )}

      <Box mt={3}>
        <Typography variant="h6" gutterBottom>Modèles prêts à l’emploi (Golf Club)</Typography>
        <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '1fr 1fr' }} gap={2}>
          {gallery.map((g, idx) => (
            <Paper key={idx} variant="outlined" sx={{ p: 1.5, minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} mb={1}>{g.name}</Typography>
              <Paper variant="outlined" sx={{ p: 1, maxHeight: 260, overflowY: 'auto', overflowX: 'hidden', bgcolor: '#fafafa', '& table': { width: '100% !important' }, '& img': { maxWidth: '100% !important', height: 'auto !important' } }}>
                <div dangerouslySetInnerHTML={{ __html: g.html }} />
              </Paper>
              <Box display="flex" justifyContent="flex-end" mt={1} gap={1}>
                <Button size="small" startIcon={<ContentCopyIcon />} onClick={() => copyToClipboard(g.html)}>Copier</Button>
                <Button size="small" variant="contained" onClick={() => handleOpen({ nom: g.name, contenu_html: g.html })}>Utiliser</Button>
                <Button size="small" variant="outlined" startIcon={<PlayArrowIcon />} onClick={() => createCampaignFromTemplate(g.name, g.html)}>Créer campagne</Button>
              </Box>
            </Paper>
          ))}
        </Box>
      </Box>
      <PreviewDialog />
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>{edit ? 'Modifier' : 'Ajouter'} un modèle</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField label="Nom" name="nom" value={form.nom} onChange={handleChange} fullWidth margin="normal" required />
            <Typography variant="subtitle1" mt={2} mb={1}>Contenu</Typography>
            <EmailEditor value={form.contenu_html} onChange={handleHtmlChange} />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Annuler</Button>
            <Button type="submit" variant="contained">{edit ? 'Enregistrer' : 'Ajouter'}</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={aiOpen} onClose={handleCloseAI} maxWidth="md" fullWidth>
        <DialogTitle>Suggérer un modèle (AI)</DialogTitle>
        <DialogContent>
          <Box display="flex" gap={2} mb={2}>
            <TextField select fullWidth label="Type" value={aiParams.type} onChange={(e)=>setAiParams(p=>({...p, type: e.target.value}))}>
              <MenuItem value="anniversaire">Anniversaire</MenuItem>
              <MenuItem value="newsletter">Newsletter</MenuItem>
              <MenuItem value="promotion">Promotion</MenuItem>
              <MenuItem value="rappel">Rappel</MenuItem>
            </TextField>
            <TextField select fullWidth label="Ton" value={aiParams.ton} onChange={(e)=>setAiParams(p=>({...p, ton: e.target.value}))}>
              <MenuItem value="amical">Amical</MenuItem>
              <MenuItem value="professionnel">Professionnel</MenuItem>
              <MenuItem value="festif">Festif</MenuItem>
            </TextField>
            <TextField select fullWidth label="Longueur" value={aiParams.longueur} onChange={(e)=>setAiParams(p=>({...p, longueur: e.target.value}))}>
              <MenuItem value="court">Court</MenuItem>
              <MenuItem value="moyen">Moyen</MenuItem>
              <MenuItem value="long">Long</MenuItem>
            </TextField>
          </Box>
          <TextField fullWidth label="Sujet (optionnel)" value={aiParams.sujet} onChange={(e)=>setAiParams(p=>({...p, sujet: e.target.value}))} />
          <Box mt={2}>
            <Button variant="contained" onClick={handleSuggest}>Générer</Button>
          </Box>
          {suggestion && (
            <Box mt={2}>
              <Typography variant="subtitle2">Sujet suggéré</Typography>
              <Typography variant="body2">{suggestion.sujet}</Typography>
              <Typography variant="subtitle2" mt={2}>Contenu</Typography>
              <Paper variant="outlined" sx={{ p: 2, maxHeight: 300, overflow: 'auto' }}>
                <div dangerouslySetInnerHTML={{ __html: suggestion.contenu_html }} />
              </Paper>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAI}>Fermer</Button>
          <Button onClick={handleUseSuggestion} variant="contained" disabled={!suggestion}>Utiliser cette suggestion</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Templates; 