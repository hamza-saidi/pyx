import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCampagnes, createCampagne, updateCampagne, deleteCampagne, programmerCampagne, annulerCampagne } from '../features/campagnes/campagnesSlice';
import { fetchSegments } from '../features/segments/segmentsSlice';
import { fetchTags } from '../features/tags/tagsSlice';
import {
  Box, Typography, Grid, Paper, Card, CardContent, CardActions, Button,
  Chip, Avatar, List, ListItem, ListItemText, ListItemAvatar,
  Divider, IconButton, Tooltip, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, Select, MenuItem, FormControl,
  InputLabel, Switch, FormControlLabel, Alert, Snackbar, Pagination
} from '@mui/material';
import {
  Campaign as CampaignIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Schedule as ScheduleIcon,
  Cancel as CancelIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Drafts as DraftsIcon,
  Send as SendIcon,
  FilterList as FilterIcon,
  Search as SearchIcon,
  People as PeopleIcon,
  TrendingUp as TrendingIcon
} from '@mui/icons-material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { fr } from 'date-fns/locale';

const Campagnes = () => {
  const dispatch = useDispatch();
  const { items: campagnes, loading, total, page, totalPages } = useSelector((state) => state.campagnes);
  const { items: segments } = useSelector((state) => state.segments);
  const { items: tags } = useSelector((state) => state.tags);
  
  const [openDialog, setOpenDialog] = useState(false);
  const [openProgrammer, setOpenProgrammer] = useState(false);
  const [selectedCampagne, setSelectedCampagne] = useState(null);
  const [filterStatut, setFilterStatut] = useState('');
  const [filterType, setFilterType] = useState('');
  const [search, setSearch] = useState('');
  const [dateProgrammation, setDateProgrammation] = useState(new Date());
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  
  // État pour le formulaire de création
  const [formData, setFormData] = useState({
    titre: '',
    sujet: '',
    contenu_html: '',
    contenu_texte: '',
    type_campagne: 'newsletter',
    priorite: 'normale',
    segment_id: '',
    limite_envois: ''
  });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    dispatch(fetchCampagnes());
    dispatch(fetchSegments());
    dispatch(fetchTags());
  }, [dispatch]);

  useEffect(() => {
    if (filterStatut || filterType || search) {
      dispatch(fetchCampagnes({ statut: filterStatut, type: filterType, search }));
    }
  }, [filterStatut, filterType, search, dispatch]);

  const handleDelete = async (id) => {
    try {
      await dispatch(deleteCampagne(id)).unwrap();
      showSnackbar('Campagne supprimée avec succès', 'success');
    } catch (error) {
      showSnackbar(error.message || 'Erreur lors de la suppression', 'error');
    }
  };

  const handleProgrammer = async () => {
    try {
      await dispatch(programmerCampagne({ 
        id: selectedCampagne.id, 
        date_programmation: dateProgrammation 
      })).unwrap();
      showSnackbar('Campagne programmée avec succès', 'success');
      setOpenProgrammer(false);
      setSelectedCampagne(null);
    } catch (error) {
      showSnackbar(error.message || 'Erreur lors de la programmation', 'error');
    }
  };

  const handleAnnuler = async (id) => {
    try {
      await dispatch(annulerCampagne(id)).unwrap();
      showSnackbar('Campagne annulée avec succès', 'success');
    } catch (error) {
      showSnackbar(error.message || 'Erreur lors de l\'annulation', 'error');
    }
  };

  const handleCreateCampagne = async () => {
    try {
      const campagneData = {
        ...formData,
        segment_id: formData.segment_id || null,
        limite_envois: formData.limite_envois ? parseInt(formData.limite_envois) : null
      };
      if (isEditing && selectedCampagne) {
        await dispatch(updateCampagne({ id: selectedCampagne.id, campagneData })).unwrap();
        showSnackbar('Campagne mise à jour avec succès', 'success');
      } else {
        await dispatch(createCampagne(campagneData)).unwrap();
        showSnackbar('Campagne créée avec succès', 'success');
      }
      setOpenDialog(false);
      setIsEditing(false);
      setSelectedCampagne(null);
      setFormData({
        titre: '',
        sujet: '',
        contenu_html: '',
        contenu_texte: '',
        type_campagne: 'newsletter',
        priorite: 'normale',
        segment_id: '',
        limite_envois: ''
      });
    } catch (error) {
      showSnackbar(error.message || 'Erreur lors de la création', 'error');
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const showSnackbar = (message, severity = 'success') => {
    // Si message est un objet d'erreur, extraire le message
    let displayMessage = message;
    if (message && typeof message === 'object') {
      if (message.message) {
        displayMessage = message.message;
      } else if (message.error) {
        displayMessage = message.error;
      } else {
        displayMessage = 'Une erreur est survenue';
      }
    }
    
    setSnackbar({ open: true, message: displayMessage, severity });
  };

  const getStatutColor = (statut) => {
    switch (statut) {
      case 'brouillon': return 'default';
      case 'programmée': return 'warning';
      case 'en_cours': return 'info';
      case 'envoyée': return 'success';
      case 'annulée': return 'error';
      case 'erreur': return 'error';
      default: return 'default';
    }
  };

  const getStatutIcon = (statut) => {
    switch (statut) {
      case 'brouillon': return <DraftsIcon />;
      case 'programmée': return <ScheduleIcon />;
      case 'en_cours': return <PlayIcon />;
      case 'envoyée': return <CheckCircleIcon />;
      case 'annulée': return <CancelIcon />;
      case 'erreur': return <ErrorIcon />;
      default: return <CampaignIcon />;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'newsletter': return 'primary';
      case 'promotion': return 'secondary';
      case 'notification': return 'info';
      case 'invitation': return 'success';
      default: return 'default';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Non définie';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={fr}>
      <Box sx={{ maxWidth: 1400, mx: 'auto', p: 3 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
          <Typography variant="h3" fontWeight={700} color="primary.main">
            Campagnes d'Emails
          </Typography>
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            sx={{ borderRadius: 3 }}
            onClick={() => setOpenDialog(true)}
          >
            Nouvelle Campagne
          </Button>
        </Box>

        {/* Filtres */}
        <Paper sx={{ p: 3, mb: 3, borderRadius: 3, boxShadow: 2 }}>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                label="Rechercher"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                }}
                size="small"
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Statut</InputLabel>
                <Select
                  value={filterStatut}
                  onChange={(e) => setFilterStatut(e.target.value)}
                  label="Statut"
                >
                  <MenuItem value="">Tous</MenuItem>
                  <MenuItem value="brouillon">Brouillon</MenuItem>
                  <MenuItem value="programmée">Programmée</MenuItem>
                  <MenuItem value="en_cours">En cours</MenuItem>
                  <MenuItem value="envoyée">Envoyée</MenuItem>
                  <MenuItem value="annulée">Annulée</MenuItem>
                  <MenuItem value="erreur">Erreur</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  label="Type"
                >
                  <MenuItem value="">Tous</MenuItem>
                  <MenuItem value="newsletter">Newsletter</MenuItem>
                  <MenuItem value="promotion">Promotionnelle</MenuItem>
                  <MenuItem value="notification">Informationnelle</MenuItem>
                  <MenuItem value="invitation">Invitation</MenuItem>
                  <MenuItem value="autre">Autre</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <Typography variant="body2" color="text.secondary">
                {total} campagne{total > 1 ? 's' : ''}
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        {/* Liste des campagnes */}
        <Grid container spacing={3}>
          {campagnes.map((campagne) => (
            <Grid item xs={12} md={6} lg={4} key={campagne.id}>
              <Card sx={{ 
                height: '100%', 
                borderRadius: 3, 
                boxShadow: 2,
                '&:hover': { transform: 'translateY(-4px)', transition: '0.3s' }
              }}>
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                    <Chip
                      icon={getStatutIcon(campagne.statut)}
                      label={campagne.statut}
                      color={getStatutColor(campagne.statut)}
                      size="small"
                    />
                    <Chip
                      label={campagne.type_campagne}
                      color={getTypeColor(campagne.type_campagne)}
                      variant="outlined"
                      size="small"
                    />
                  </Box>
                  
                  <Typography variant="h6" fontWeight={600} mb={1} noWrap>
                    {campagne.titre}
                  </Typography>
                  
                  <Typography variant="body2" color="text.secondary" mb={2} noWrap>
                    {campagne.sujet}
                  </Typography>

                  <Box display="flex" alignItems="center" gap={1} mb={2}>
                    <PeopleIcon fontSize="small" color="action" />
                    <Typography variant="body2" color="text.secondary">
                      {campagne.segment?.nom || 'Aucun segment'}
                    </Typography>
                  </Box>

                  <Typography variant="caption" color="text.secondary">
                    Créée le {formatDate(campagne.date_creation)}
                  </Typography>
                  
                  {campagne.date_programmation && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      Programmée le {formatDate(campagne.date_programmation)}
                    </Typography>
                  )}
                </CardContent>

                <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                  <Box display="flex" gap={1}>
                    <Tooltip title="Modifier">
                      <IconButton 
                        size="small" 
                        color="primary"
                        onClick={() => {
                          setSelectedCampagne(campagne);
                          setFormData({
                            titre: campagne.titre || '',
                            sujet: campagne.sujet || '',
                            contenu_html: campagne.contenu_html || '',
                            contenu_texte: campagne.contenu_texte || '',
                            type_campagne: campagne.type_campagne || 'newsletter',
                            priorite: campagne.priorite || 'normale',
                            segment_id: campagne.segment_id || '',
                            limite_envois: campagne.limite_envois || ''
                          });
                          setIsEditing(true);
                          setOpenDialog(true);
                        }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    
                    {campagne.statut === 'brouillon' && (
                      <Tooltip title="Programmer">
                        <IconButton 
                          size="small" 
                          color="warning"
                          onClick={() => {
                            setSelectedCampagne(campagne);
                            setOpenProgrammer(true);
                          }}
                        >
                          <ScheduleIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    
                    {campagne.statut === 'programmée' && (
                      <Tooltip title="Annuler">
                        <IconButton 
                          size="small" 
                          color="error"
                          onClick={() => handleAnnuler(campagne.id)}
                        >
                          <CancelIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                  
                  <Tooltip title="Supprimer">
                    <IconButton 
                      size="small" 
                      color="error"
                      onClick={() => handleDelete(campagne.id)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Pagination */}
        {totalPages > 1 && (
          <Box display="flex" justifyContent="center" mt={4}>
            <Pagination 
              count={totalPages} 
              page={page} 
              onChange={(e, value) => dispatch(fetchCampagnes({ page: value }))}
              color="primary"
              size="large"
            />
          </Box>
        )}

        {/* Dialog Nouvelle Campagne */}
        <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="md" fullWidth>
          <DialogTitle>{isEditing ? 'Modifier la campagne' : 'Nouvelle Campagne'}</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" mb={3}>
              Créez une nouvelle campagne d'email pour vos contacts
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Titre de la campagne"
                  placeholder="Ex: Newsletter mensuelle"
                  size="small"
                  value={formData.titre}
                  onChange={(e) => handleInputChange('titre', e.target.value)}
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Sujet de l'email"
                  placeholder="Ex: Découvrez nos nouveautés"
                  size="small"
                  value={formData.sujet}
                  onChange={(e) => handleInputChange('sujet', e.target.value)}
                />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>Type de campagne</InputLabel>
                  <Select 
                    label="Type de campagne"
                    value={formData.type_campagne}
                    onChange={(e) => handleInputChange('type_campagne', e.target.value)}
                  >
                    <MenuItem value="newsletter">Newsletter</MenuItem>
                    <MenuItem value="promotionnelle">Promotionnelle</MenuItem>
                    <MenuItem value="informationnelle">Informationnelle</MenuItem>
                    <MenuItem value="personnalisée">Personnalisée</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>Priorité</InputLabel>
                  <Select 
                    label="Priorité"
                    value={formData.priorite}
                    onChange={(e) => handleInputChange('priorite', e.target.value)}
                  >
                    <MenuItem value="basse">Basse</MenuItem>
                    <MenuItem value="normale">Normale</MenuItem>
                    <MenuItem value="haute">Haute</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>Segment cible</InputLabel>
                  <Select 
                    label="Segment cible"
                    value={formData.segment_id}
                    onChange={(e) => handleInputChange('segment_id', e.target.value)}
                  >
                    <MenuItem value="">Aucun segment</MenuItem>
                    {segments.map(segment => (
                      <MenuItem key={segment.id} value={segment.id}>
                        {segment.nom}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Limite d'envois"
                  type="number"
                  placeholder="Illimité"
                  size="small"
                  value={formData.limite_envois}
                  onChange={(e) => handleInputChange('limite_envois', e.target.value)}
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Contenu HTML"
                  multiline
                  rows={6}
                  placeholder="<h1>Titre</h1><p>Contenu de votre email...</p>"
                  size="small"
                  value={formData.contenu_html}
                  onChange={(e) => handleInputChange('contenu_html', e.target.value)}
                />
              </Grid>
              
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Contenu texte (version alternative)"
                  multiline
                  rows={3}
                  placeholder="Version texte simple de votre email..."
                  size="small"
                  value={formData.contenu_texte}
                  onChange={(e) => handleInputChange('contenu_texte', e.target.value)}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => { setOpenDialog(false); setIsEditing(false); setSelectedCampagne(null); }}>Annuler</Button>
            <Button variant="contained" onClick={handleCreateCampagne}>{isEditing ? 'Enregistrer' : 'Créer'}</Button>
          </DialogActions>
        </Dialog>

        {/* Dialog Programmer */}
        <Dialog open={openProgrammer} onClose={() => setOpenProgrammer(false)}>
          <DialogTitle>Programmer la campagne</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" mb={2}>
              Choisissez la date et l'heure d'envoi
            </Typography>
            <DateTimePicker
              label="Date et heure d'envoi"
              value={dateProgrammation}
              onChange={setDateProgrammation}
              renderInput={(params) => <TextField {...params} fullWidth />}
              minDateTime={new Date()}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenProgrammer(false)}>Annuler</Button>
            <Button variant="contained" onClick={handleProgrammer}>
              Programmer
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <Alert 
            onClose={() => setSnackbar({ ...snackbar, open: false })} 
            severity={snackbar.severity}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </LocalizationProvider>
  );
};

export default Campagnes;
