import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchSegments,
  addSegment,
  updateSegment,
  deleteSegment,
} from '../features/segments/segmentsSlice';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip, Chip, Select, MenuItem, FormControl, InputLabel, Switch, FormControlLabel, Divider
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import PeopleIcon from '@mui/icons-material/People';
import FilterListIcon from '@mui/icons-material/FilterList';

const emptySegment = { 
  nom: '', 
  criteres: {
    type_client: '',
    ville: '',
    actif: true,
    handicap_min: '',
    handicap_max: '',
    sexe: '',
    nationalite: ''
  }
};

const Segments = () => {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.segments);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptySegment);

  useEffect(() => { dispatch(fetchSegments()); }, [dispatch]);

  const handleOpen = (segment = null) => {
    setEdit(segment);
    setForm(segment ? { ...segment, criteres: { ...segment.criteres } } : { ...emptySegment });
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  
  const handleCriteriaChange = (field, value) => {
    setForm({ ...form, criteres: { ...form.criteres, [field]: value } });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Nettoyer les critères vides
    const criteresNettoyes = {};
    Object.entries(form.criteres).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        criteresNettoyes[key] = value;
      }
    });
    
    const data = { ...form, criteres: criteresNettoyes };
    if (edit) {
      dispatch(updateSegment({ id: edit.id, data }));
    } else {
      dispatch(addSegment(data));
    }
    setOpen(false);
  };

  const handleDelete = (id) => dispatch(deleteSegment(id));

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
                      {Object.entries(s.criteres).map(([key, value]) => (
                        <Chip
                          key={key}
                          label={`${key}: ${value}`}
                          size="small"
                          color="secondary"
                          variant="outlined"
                          sx={{ fontSize: 12 }}
                        />
                      ))}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={1}>
                      <PeopleIcon color="action" />
                      <Typography variant="body2" color="text.secondary">
                        {s.nb_clients || 'Calculer...'}
                      </Typography>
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
            <Typography variant="h6" fontWeight={600} mb={2}>Critères de sélection</Typography>
            
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
              <FormControl fullWidth>
                <InputLabel>Type de client</InputLabel>
                <Select
                  value={form.criteres.type_client}
                  onChange={(e) => handleCriteriaChange('type_client', e.target.value)}
                  label="Type de client"
                >
                  <MenuItem value="">Tous les types</MenuItem>
                  <MenuItem value="membre">Membre</MenuItem>
                  <MenuItem value="entreprise">Entreprise</MenuItem>
                </Select>
              </FormControl>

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
                  <MenuItem value="Autre">Autre</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Nationalité</InputLabel>
                <TextField
                  value={form.criteres.nationalite}
                  onChange={(e) => handleCriteriaChange('nationalite', e.target.value)}
                  label="Nationalité"
                  placeholder="Ex: Tunisienne, Française..."
                />
              </FormControl>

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
    </Box>
  );
};

export default Segments; 