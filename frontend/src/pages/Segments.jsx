import React, { useEffect, useState } from 'react';
import countries from 'i18n-iso-countries';
import frLocale from 'i18n-iso-countries/langs/fr.json';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchSegments,
  addSegment,
  updateSegment,
  deleteSegment,
  previewSegmentCount,
  detachSegmentCampaigns,
  fetchSegmentContacts,
  clearContactsPreview,
} from '../features/segments/segmentsSlice';
import { fetchCategories } from '../features/categories/categoriesSlice';
import { fetchDistributions } from '../features/distributions/distributionsSlice';
import { fetchTags } from '../features/tags/tagsSlice';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip, Chip, Select, MenuItem, FormControl, InputLabel, Switch, FormControlLabel, Divider, RadioGroup, Radio
} from '@mui/material';
import Autocomplete from '@mui/material/Autocomplete';
import { alpha } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import PeopleIcon from '@mui/icons-material/People';
import FilterListIcon from '@mui/icons-material/FilterList';

countries.registerLocale(frLocale);
const countryList = countries.getNames('fr', { select: 'official' });

const emptySegment = { 
  nom: '', 
  criteres: {
    type_client: '',
    ville: '',
    actif: true,
    handicap_min: '',
    handicap_max: '',
    sexe: '',
    nationalite: '' ,
    category_id: '',
    distribution_id: '',
    tag_ids: []
  }
};

const Segments = () => {
  const dispatch = useDispatch();
  const { items, loading, error, previewCount, previewLoading, contactsPreview, contactsPreviewForId, contactsPreviewLoading } = useSelector((state) => state.segments);
  const { items: categories } = useSelector((state) => state.categories || { items: [] });
  const { items: distributions } = useSelector((state) => state.distributions || { items: [] });
  const { items: tags } = useSelector((state) => state.tags || { items: [] });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptySegment);
  const [blockDialog, setBlockDialog] = useState({ open: false, segmentId: null, campaigns: [], selected: {} });

  useEffect(() => { 
    dispatch(fetchSegments());
    dispatch(fetchCategories());
    dispatch(fetchDistributions());
    dispatch(fetchTags());
  }, [dispatch]);

  const [debounceTimer, setDebounceTimer] = useState(null);
  const debouncedPreview = (criteres) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const t = setTimeout(() => {
      const cleaned = {};
      Object.entries(criteres || {}).forEach(([k, v]) => {
        if (Array.isArray(v) ? v.length > 0 : v !== '' && v !== null && v !== undefined) cleaned[k] = v;
      });
      dispatch(previewSegmentCount(cleaned));
    }, 400);
    setDebounceTimer(t);
  };

  const handleOpen = (segment = null) => {
    setEdit(segment);
    if (segment) {
      let criteres = segment.criteres;
      if (typeof criteres === 'string') {
        try { criteres = JSON.parse(criteres); } catch { criteres = {}; }
      }
      const normalized = {
        ...criteres,
        tag_ids: Array.isArray(criteres?.tag_ids) ? criteres.tag_ids : (criteres?.tag_ids ? [criteres.tag_ids] : []),
        nationalite: typeof criteres?.nationalite === 'string' ? criteres.nationalite : '',
      };
      setForm({ ...segment, criteres: normalized });
      debouncedPreview(normalized);
    } else {
      setForm({ ...emptySegment });
      debouncedPreview(emptySegment.criteres);
    }
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  
  const handleCriteriaChange = (field, value) => {
    const next = { ...form, criteres: { ...form.criteres, [field]: value } };
    setForm(next);
    debouncedPreview(next.criteres);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Nettoyer les critères vides
    const criteresNettoyes = {};
    Object.entries(form.criteres).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) criteresNettoyes[key] = value;
      } else if (value !== '' && value !== null && value !== undefined) {
        criteresNettoyes[key] = value;
      }
    });
    
    const data = { ...form, criteres: criteresNettoyes };
    if (edit) {
      await dispatch(updateSegment({ id: edit.id, data }));
    } else {
      await dispatch(addSegment(data));
    }
    await dispatch(fetchSegments());
    setOpen(false);
  };

  const handleDelete = async (id) => {
    try {
      await dispatch(deleteSegment(id)).unwrap();
      await dispatch(fetchSegments());
    } catch (e) {
      console.error('Suppression segment échouée:', e);
      const msg = typeof e === 'string' ? e : (e?.message || 'Suppression impossible: le segment est peut-être utilisé par des campagnes.');
      if (e?.campaigns && Array.isArray(e.campaigns)) {
        const sel = {};
        e.campaigns.forEach(c => { sel[c.id] = true; });
        setBlockDialog({ open: true, segmentId: id, campaigns: e.campaigns, selected: sel, message: msg });
      } else {
        alert(msg);
      }
    }
  };

  const toggleCampaignSelect = (cid) => {
    setBlockDialog(prev => ({ ...prev, selected: { ...prev.selected, [cid]: !prev.selected[cid] } }));
  };

  const detachSelectedCampaigns = async () => {
    const ids = Object.entries(blockDialog.selected).filter(([, v]) => v).map(([k]) => Number(k));
    if (ids.length === 0) return;
    await dispatch(detachSegmentCampaigns({ id: blockDialog.segmentId, campaignIds: ids }));
    setBlockDialog({ open: false, segmentId: null, campaigns: [], selected: {} });
    // Retry deletion
    await handleDelete(blockDialog.segmentId);
  };

  // Exemples de segments prêts à l'emploi
  const segmentsExamples = [
    { nom: 'Membres actifs', criteres: { type_client: 'membre', actif: true } },
    { nom: 'Clients entreprise', criteres: { type_client: 'entreprise' } },
    { nom: 'Golfeurs de Tunis', criteres: { ville: 'Tunis' } },
    { nom: 'Handicap < 10', criteres: { handicap_max: 10 } },
    { nom: 'Femmes golfeuses', criteres: { sexe: 'Femme' } }
  ];

  const createExampleSegment = (example) => {
    setForm({ nom: example.nom, criteres: { ...example.criteres } });
    setEdit(null);
    setOpen(true);
    debouncedPreview(example.criteres);
  };

  const renderCriteriaChips = (rawCriteres, tagsList, categoriesList, distributionsList) => {
    // Parse if rawCriteres is a JSON string
    let criteres = rawCriteres;
    if (typeof criteres === 'string') {
      try {
        criteres = JSON.parse(criteres);
      } catch {
        return null;
      }
    }
    if (!criteres || typeof criteres !== 'object') return null;

    const chips = [];
    const labelMap = {
      type_client: 'Type',
      ville: 'Ville',
      sexe: 'Sexe',
      nationalite: 'Nationalité',
      category_id: 'Catégorie',
      distribution_id: 'Distribution',
      tag_ids: 'Tags',
      actif: 'Actif',
      handicap_min: 'Handicap ≥',
      handicap_max: 'Handicap ≤',
    };

    // Handicap range combined
    if (criteres.handicap_min !== undefined || criteres.handicap_max !== undefined) {
      const min = criteres.handicap_min;
      const max = criteres.handicap_max;
      if (min !== '' || max !== '') {
        chips.push(
          <Chip key="handicap_range" label={`Handicap ${min !== '' && min !== undefined ? min : '0'} - ${max !== '' && max !== undefined ? max : '54'}`} size="small" color="secondary" variant="outlined" sx={{ fontSize: 12 }} />
        );
      }
    }

    Object.entries(criteres).forEach(([key, value]) => {
      if (key === 'handicap_min' || key === 'handicap_max') return; // already handled
      if (value === '' || value === null || value === undefined) return;
      let display = value;
      if (key === 'tag_ids') {
        const ids = Array.isArray(value) ? value : [value];
        const names = (tagsList || []).filter(t => ids.includes(t.id)).map(t => t.nom);
        display = names.length > 0 ? names.join(', ') : (Array.isArray(value) ? value.join(', ') : value);
      }
      if (key === 'category_id') {
        const c = (categoriesList || []).find(c => c.id === value);
        display = c ? c.nom : value;
      }
      if (key === 'distribution_id') {
        const d = (distributionsList || []).find(d => d.id === value);
        display = d ? d.nom : value;
      }
      if (key === 'actif') display = value ? 'Oui' : 'Non';
      // Defensive: avoid rendering objects directly in template strings
      if (typeof display === 'object') {
        display = '';
      }
      const label = labelMap[key] || key;
      chips.push(
        <Chip key={key} label={`${label}: ${display}`} size="small" color="secondary" variant="outlined" sx={{ fontSize: 12 }} />
      );
    });
    return chips;
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight={700} color="primary.main">Segments</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()} sx={{ borderRadius: 3, fontWeight: 600, fontSize: 18, px: 3, py: 1 }}>Créer un segment</Button>
      </Box>

      {/* Exemples de segments */}
      <Box mb={3} p={2} bgcolor={theme => alpha(theme.palette.info.light, 0.08)} borderRadius={3} boxShadow={1}>
        <Typography variant="h6" fontWeight={600} mb={2} display="flex" alignItems="center">
          <FilterListIcon sx={{ mr: 1 }} />
          Exemples de segments prêts à l'emploi
        </Typography>
        <Box display="flex" gap={1} flexWrap="wrap">
          {segmentsExamples.map((example, index) => (
            <Chip
              key={index}
              label={example.nom}
              onClick={() => createExampleSegment(example)}
              color="info"
              variant="outlined"
              sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'info.light' } }}
            />
          ))}
        </Box>
      </Box>

      {loading ? <Box display="flex" justifyContent="center" mt={6}><CircularProgress size={60} /></Box> : error ? <Typography color="error">{error}</Typography> : (
        <TableContainer component={Paper} sx={{ borderRadius: 4, boxShadow: 3 }}>
          <Table size="medium">
            <TableHead>
              <TableRow sx={{ bgcolor: theme => alpha(theme.palette.primary.light, 0.12) }}>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Nom du segment</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Critères</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Clients</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((s) => (
                <TableRow key={s.id} hover>
                  <TableCell sx={{ fontSize: 17, fontWeight: 600 }}>{s.nom}</TableCell>
                  <TableCell>
                    <Box display="flex" gap={1} flexWrap="wrap">
                      {renderCriteriaChips(s.criteres, tags, categories, distributions)}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={1}>
                      <PeopleIcon color="action" />
                      <Typography variant="body2" color="text.secondary">
                        {s.nb_clients ?? 'Calculer...'}
                      </Typography>
                      <Button size="small" onClick={() => dispatch(fetchSegmentContacts(s.id))} disabled={contactsPreviewLoading && contactsPreviewForId===s.id} sx={{ ml: 1 }}>
                        Voir
                      </Button>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Tooltip title="Modifier">
                      <IconButton onClick={() => handleOpen(s)} sx={{ borderRadius: 2, bgcolor: '#e3f2fd', mr: 1, '&:hover': { bgcolor: '#bbdefb' } }}>
                        <EditIcon fontSize="medium" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Supprimer">
                      <IconButton onClick={() => handleDelete(s.id)} sx={{ borderRadius: 2, bgcolor: '#ffebee', '&:hover': { bgcolor: '#ffcdd2' } }}>
                        <DeleteIcon fontSize="medium" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontSize: 24, fontWeight: 600 }}>
          {edit ? 'Modifier' : 'Créer'} un segment
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField 
              label="Nom du segment" 
              name="nom" 
              value={form.nom} 
              onChange={handleChange} 
              fullWidth 
              margin="normal" 
              required 
              sx={{ fontSize: 18 }}
            />
            
            <Divider sx={{ my: 3 }} />
            <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
              <Typography variant="h6" fontWeight={600}>Critères de sélection</Typography>
              <Box display="flex" alignItems="center" gap={1}>
                <PeopleIcon color="action" />
                <Typography variant="body2" color="text.secondary">
                  {previewLoading ? 'Calcul...' : (previewCount ?? '-')}
                </Typography>
              </Box>
            </Box>
            
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Type de client</Typography>
                <RadioGroup row value={form.criteres.type_client} onChange={(e) => handleCriteriaChange('type_client', e.target.value)}>
                  <FormControlLabel value="" control={<Radio />} label="Tous" />
                  <FormControlLabel value="membre" control={<Radio />} label="Membre" />
                  <FormControlLabel value="entreprise" control={<Radio />} label="Entreprise" />
                </RadioGroup>
              </Box>

              <FormControl fullWidth>
                <InputLabel>Ville</InputLabel>
                <TextField
                  value={form.criteres.ville}
                  onChange={(e) => handleCriteriaChange('ville', e.target.value)}
                  label="Ville"
                  placeholder="Ex: Tunis, Sousse..."
                />
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Sexe</InputLabel>
                <Select
                  value={form.criteres.sexe}
                  onChange={(e) => handleCriteriaChange('sexe', e.target.value)}
                  label="Sexe"
                >
                  <MenuItem value="">Tous</MenuItem>
                  <MenuItem value="Homme">Homme</MenuItem>
                  <MenuItem value="Femme">Femme</MenuItem>
                </Select>
              </FormControl>

              <Autocomplete
                options={Object.values(countryList)}
                value={form.criteres.nationalite || ''}
                onChange={(_, v) => handleCriteriaChange('nationalite', v || '')}
                renderInput={(params) => <TextField {...params} label="Nationalité" />}
                clearOnEscape
              />

              <TextField
                label="Handicap minimum"
                type="number"
                value={form.criteres.handicap_min}
                onChange={(e) => handleCriteriaChange('handicap_min', e.target.value)}
                placeholder="Ex: 0"
                inputProps={{ min: 0, max: 54, step: 0.1 }}
              />

              <TextField
                label="Handicap maximum"
                type="number"
                value={form.criteres.handicap_max}
                onChange={(e) => handleCriteriaChange('handicap_max', e.target.value)}
                placeholder="Ex: 20"
                inputProps={{ min: 0, max: 54, step: 0.1 }}
              />
              <Autocomplete
                options={categories || []}
                getOptionLabel={(o) => o?.nom || ''}
                value={(categories || []).find(c => c.id === form.criteres.category_id) || null}
                onChange={(_, v) => handleCriteriaChange('category_id', v ? v.id : '')}
                renderInput={(params) => <TextField {...params} label="Catégorie" />}
                clearOnEscape
              />

              <Autocomplete
                options={distributions || []}
                getOptionLabel={(o) => o?.nom || ''}
                value={(distributions || []).find(d => d.id === form.criteres.distribution_id) || null}
                onChange={(_, v) => handleCriteriaChange('distribution_id', v ? v.id : '')}
                renderInput={(params) => <TextField {...params} label="Distribution" />}
                clearOnEscape
              />

              <Autocomplete
                multiple
                options={tags || []}
                getOptionLabel={(o) => o?.nom || ''}
                value={(tags || []).filter(t => (form.criteres.tag_ids || []).includes(t.id))}
                onChange={(_, v) => handleCriteriaChange('tag_ids', v.map(x => x.id))}
                renderInput={(params) => <TextField {...params} label="Tags" />}
                clearOnEscape
              />
            </Box>

            <FormControlLabel
              control={
                <Switch
                  checked={form.criteres.actif}
                  onChange={(e) => handleCriteriaChange('actif', e.target.checked)}
                />
              }
              label="Clients actifs uniquement"
              sx={{ mt: 2 }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 3 }}>
            <Button onClick={handleClose} size="large">Annuler</Button>
            <Button type="submit" variant="contained" size="large" sx={{ borderRadius: 2, px: 4 }}>
              {edit ? 'Enregistrer' : 'Créer le segment'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Dialog: preview contacts for a segment */}
      <Dialog open={!!contactsPreviewForId} onClose={() => dispatch(clearContactsPreview())} maxWidth="sm" fullWidth>
        <DialogTitle>Contacts du segment</DialogTitle>
        <DialogContent>
          {contactsPreviewLoading ? (
            <Box display="flex" justifyContent="center" my={3}><CircularProgress /></Box>
          ) : (
            <Box>
              {(!contactsPreview || contactsPreview.length === 0) ? (
                <Typography variant="body2" color="text.secondary">Aucun contact</Typography>
              ) : (
                contactsPreview.slice(0, 50).map(c => (
                  <Box key={c.id} sx={{ py: 1, borderBottom: '1px solid #eee' }}>
                    <Typography sx={{ fontWeight: 600 }}>{c.prenom} {c.nom} <Typography component="span" color="text.secondary">• {c.email}</Typography></Typography>
                    <Typography variant="caption" color="text.secondary">Sexe: {c.sexe || '-'} • Nationalité: {c.nationalite || '-'} • Ville: {c.ville || '-'}</Typography>
                  </Box>
                ))
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => dispatch(clearContactsPreview())}>Fermer</Button>
        </DialogActions>
      </Dialog>
      {/* Dialog: blocking campaigns with detach */}
      <Dialog open={blockDialog.open} onClose={() => setBlockDialog({ open: false, segmentId: null, campaigns: [], selected: {} })} maxWidth="sm" fullWidth>
        <DialogTitle>Segment utilisé par des campagnes</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Pour supprimer ce segment, détachez-le des campagnes suivantes.
          </Typography>
          <Box>
            {blockDialog.campaigns.map(c => (
              <Box key={c.id} display="flex" alignItems="center" justifyContent="space-between" sx={{ py: 1, borderBottom: '1px solid #eee' }}>
                <Box>
                  <Typography sx={{ fontWeight: 600 }}>{c.titre}</Typography>
                  <Typography variant="caption" color="text.secondary">ID: {c.id} • Statut: {c.statut}</Typography>
                </Box>
                <FormControlLabel
                  control={<Switch checked={!!blockDialog.selected[c.id]} onChange={() => toggleCampaignSelect(c.id)} />}
                  label={blockDialog.selected[c.id] ? 'Sélectionné' : 'Sélectionner'}
                />
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBlockDialog({ open: false, segmentId: null, campaigns: [], selected: {} })}>Annuler</Button>
          <Button variant="contained" onClick={detachSelectedCampaigns}>Détacher sélectionnées</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Segments; 