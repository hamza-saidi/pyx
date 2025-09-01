import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchContacts,
  addContact,
  updateContact,
  deleteContact,
  disableContact,
  enableContact,
  addTagToContact,
  removeTagFromContact,
} from '../features/contacts/contactsSlice';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, CircularProgress, Tooltip, alpha
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import BlockIcon from '@mui/icons-material/Block';
import AddIcon from '@mui/icons-material/Add';
import { fetchTags } from '../features/tags/tagsSlice';
import { fetchSegments } from '../features/segments/segmentsSlice';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { useTheme } from '@mui/material/styles';
import InputBase from '@mui/material/InputBase';
import SearchIcon from '@mui/icons-material/Search';

const emptyContact = {
  prenom: '', nom: '', email: '', telephone: '', sexe: '', handicap: '', home_club: '', date_naissance: '', nationalite: '', type_client: '', ville: '', entreprise: '', remarques: '', actif: true, date_creation: '', adresse: '', code_postal: '', pays: '', statut: '', source: '', metadata: '', historique: '', date_inscription: '', consentement_rgpd: false
};

const Contacts = () => {
  const dispatch = useDispatch();
  const { items, loading, error, total } = useSelector((state) => state.contacts);
  const { items: tags } = useSelector((state) => state.tags || { items: [] });
  const { items: segments } = useSelector((state) => state.segments || { items: [] });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptyContact);
  const [filterTag, setFilterTag] = useState('');
  const [filterSegment, setFilterSegment] = useState('');
  const [search, setSearch] = useState('');
  const [filterActive, setFilterActive] = useState('');
  const theme = useTheme();
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil((total || 0) / 25));

  useEffect(() => { dispatch(fetchTags()); dispatch(fetchSegments()); }, [dispatch]);
  useEffect(() => { dispatch(fetchContacts({ page: currentPage, limit: 25 })); }, [dispatch, currentPage]);

  const handleOpen = (contact = null) => {
    setEdit(contact);
    setForm(contact ? { ...contact } : emptyContact);
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (edit) {
      dispatch(updateContact({ id: edit.id, data: form }));
    } else {
      dispatch(addContact(form));
    }
    setOpen(false);
  };

  const handleDelete = (id) => dispatch(deleteContact(id));
  const handleDisable = (id) => dispatch(disableContact(id));
  const handleEnable = (id) => dispatch(enableContact(id));
  const handlePageChange = (newPage) => { setCurrentPage(newPage); };
  // Ajout/suppression de tags sur un contact
  const handleTagChange = (contact, tagId) => {
    // Si le tag est déjà présent, on le retire, sinon on l'ajoute
    const hasTag = contact.tags?.some(t => t.id === tagId);
    if (hasTag) {
      dispatch(removeTagFromContact({ contactId: contact.id, tagId }));
    } else {
      // Récupérer le nom du tag depuis la liste des tags disponibles
      const tag = tags.find(t => t.id === tagId);
      dispatch(addTagToContact({ contactId: contact.id, tagId, tagName: tag?.nom || 'Tag inconnu' }));
    }
  };

  // Filtrage côté UI (pour simplifier)
  const filteredItems = items.filter(c => {
    // Filtre par tag
    if (filterTag && !c.tags?.some(t => t.id === filterTag)) return false;
    
    // Filtre par segment (appliquer les critères du segment)
    if (filterSegment) {
      const selectedSegment = segments.find(s => s.id === filterSegment);
      if (selectedSegment && selectedSegment.criteres) {
        let criteres = selectedSegment.criteres;
        
        // Parser les critères si c'est une chaîne JSON
        if (typeof criteres === 'string') {
          try {
            criteres = JSON.parse(criteres);
          } catch (e) {
            console.error('Erreur parsing critères segment:', e);
            return false;
          }
        }
        
        // Vérifier chaque critère
        if (criteres.type_client && criteres.type_client !== '' && c.type_client !== criteres.type_client) return false;
        if (criteres.ville && criteres.ville !== '' && c.ville !== criteres.ville) return false;
        if (criteres.sexe && criteres.sexe !== '' && c.sexe !== criteres.sexe) return false;
        if (criteres.nationalite && criteres.nationalite !== '' && c.nationalite !== criteres.nationalite) return false;
        if (criteres.actif !== undefined && c.actif !== criteres.actif) return false;
        
        // Filtres pour handicap (min et max)
        if (criteres.handicap_min && criteres.handicap_min !== '' && c.handicap && parseFloat(c.handicap) < parseFloat(criteres.handicap_min)) return false;
        if (criteres.handicap_max && criteres.handicap_max !== '' && c.handicap && parseFloat(c.handicap) > parseFloat(criteres.handicap_max)) return false;
      }
    }
    
    // Filtre par actif/désactivé
    if (filterActive !== '' && (filterActive === 'true' ? !c.actif : c.actif)) return false;
    
    // Filtre par recherche
    if (search !== '' && ![c.nom, c.prenom, c.email, c.telephone, c.ville, c.entreprise, c.home_club, c.nationalite, c.code_postal, c.pays, c.remarques].some(val => (val || '').toLowerCase().includes(search.toLowerCase()))) return false;
    
    return true;
  });

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight={700} color="primary.main">Contacts</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()} sx={{ borderRadius: 3, fontWeight: 600, fontSize: 18, px: 3, py: 1 }}>Ajouter</Button>
      </Box>
      <Box display="flex" gap={2} mb={3} p={2} bgcolor={theme => alpha(theme.palette.primary.light, 0.08)} borderRadius={3} boxShadow={1} alignItems="center" flexWrap="wrap">
        <Typography fontWeight={500}>Filtrer :</Typography>
        <Select value={filterTag} onChange={e => setFilterTag(e.target.value)} displayEmpty sx={{ minWidth: 160, borderRadius: 2, bgcolor: 'white', boxShadow: 1 }}>
          <MenuItem value=''>Tous les tags</MenuItem>
          {tags.map(tag => <MenuItem key={tag.id} value={tag.id}>{tag.nom}</MenuItem>)}
        </Select>
        <Select value={filterSegment} onChange={e => setFilterSegment(e.target.value)} displayEmpty sx={{ minWidth: 180, borderRadius: 2, bgcolor: 'white', boxShadow: 1 }}>
          <MenuItem value=''>Tous les segments</MenuItem>
          {segments.map(seg => <MenuItem key={seg.id} value={seg.id}>{seg.nom}</MenuItem>)}
        </Select>
        <Select value={filterActive} onChange={e => setFilterActive(e.target.value)} displayEmpty sx={{ minWidth: 160, borderRadius: 2, bgcolor: 'white', boxShadow: 1 }}>
          <MenuItem value=''>Tous</MenuItem>
          <MenuItem value='true'>Actifs</MenuItem>
          <MenuItem value='false'>Désactivés</MenuItem>
        </Select>
        <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: 'white', borderRadius: 2, boxShadow: 1, px: 2, minWidth: 280 }}>
          <SearchIcon color="action" />
          <InputBase
            placeholder="Recherche intelligente..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            sx={{ ml: 1, flex: 1, fontSize: 17 }}
          />
        </Box>
        
        {/* Indicateur de filtrage */}
        {(filterTag || filterSegment || filterActive || search) && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
            <Typography variant="body2" color="text.secondary">
              {filteredItems.length} client{filteredItems.length > 1 ? 's' : ''} affiché{filteredItems.length > 1 ? 's' : ''}
            </Typography>
            {filterSegment && (
              <Chip
                label={`Segment: ${segments.find(s => s.id === filterSegment)?.nom || 'Inconnu'}`}
                size="small"
                color="primary"
                variant="outlined"
              />
            )}
          </Box>
        )}
      </Box>
      {loading ? <Box display="flex" justifyContent="center" mt={6}><CircularProgress size={60} /></Box> : error ? <Typography color="error">{error}</Typography> : (
        <TableContainer component={Paper} sx={{ borderRadius: 4, boxShadow: 3 }}>
          <Table size="medium" sx={{ minWidth: 900 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: theme => alpha(theme.palette.primary.light, 0.12) }}>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Prénom</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Nom</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Téléphone</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Sexe</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Statut</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Ville</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Entreprise</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Tags</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Segments</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 18 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredItems.map((c) => (
                <TableRow key={c.id} sx={!c.actif ? { bgcolor: '#f5f5f5' } : {}} hover>
                  <TableCell sx={{ fontSize: 17 }}>{c.prenom}</TableCell>
                  <TableCell sx={{ fontSize: 17 }}>{c.nom}</TableCell>
                  <TableCell sx={{ fontSize: 17 }}>{c.email}</TableCell>
                  <TableCell sx={{ fontSize: 17 }}>{c.telephone}</TableCell>
                  <TableCell sx={{ fontSize: 17 }}>{c.sexe}</TableCell>
                  <TableCell sx={{ fontSize: 17 }}>{c.statut}</TableCell>
                  <TableCell sx={{ fontSize: 17 }}>{c.ville}</TableCell>
                  <TableCell sx={{ fontSize: 17 }}>{c.entreprise}</TableCell>
                  <TableCell>
                    {(c.tags || []).map(tag => (
                      <Chip key={tag.id} label={tag.nom} onDelete={() => handleTagChange(c, tag.id)} color="secondary" size="medium" sx={{ mr: 0.5, mb: 0.5, borderRadius: 2, fontWeight: 600, fontSize: 15, bgcolor: theme => alpha(theme.palette.secondary.light, 0.18) }} />
                    ))}
                    <Select
                      value=""
                      displayEmpty
                      onChange={e => handleTagChange(c, e.target.value)}
                      sx={{ minWidth: 80, ml: 1, borderRadius: 2, bgcolor: 'white', fontSize: 15 }}
                    >
                      <MenuItem value="">Ajouter tag</MenuItem>
                      {tags.filter(tag => !(c.tags || []).some(t => t.id === tag.id)).map(tag => (
                        <MenuItem key={tag.id} value={tag.id}>{tag.nom}</MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell>
                    {/* Affichage des segments correspondants au client */}
                    {segments.filter(segment => {
                      if (!segment.criteres || typeof segment.criteres !== 'object') return false;
                      const criteres = segment.criteres;
                      
                      // Vérifier si le client correspond aux critères du segment
                      // Type client
                      if (criteres.type_client && criteres.type_client !== '' && c.type_client !== criteres.type_client) return false;
                      
                      // Ville
                      if (criteres.ville && criteres.ville !== '' && c.ville !== criteres.ville) return false;
                      
                      // Sexe
                      if (criteres.sexe && criteres.sexe !== '' && c.sexe !== criteres.sexe) return false;
                      
                      // Nationalité
                      if (criteres.nationalite && criteres.nationalite !== '' && c.nationalite !== criteres.nationalite) return false;
                      
                      // Actif
                      if (criteres.actif !== undefined && c.actif !== criteres.actif) return false;
                      
                      // Handicap min
                      if (criteres.handicap_min && criteres.handicap_min !== '' && c.handicap && parseFloat(c.handicap) < parseFloat(criteres.handicap_min)) return false;
                      
                      // Handicap max
                      if (criteres.handicap_max && criteres.handicap_max !== '' && c.handicap && parseFloat(c.handicap) > parseFloat(criteres.handicap_max)) return false;
                      
                      return true;
                    }).map(segment => (
                      <Chip
                        key={segment.id}
                        label={segment.nom}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ mr: 0.5, mb: 0.5, fontSize: 12 }}
                      />
                    ))}
                  </TableCell>
                  <TableCell>
                    <Tooltip title="Modifier"><IconButton onClick={() => handleOpen(c)} sx={{ borderRadius: 2, bgcolor: '#e3f2fd', mr: 1, '&:hover': { bgcolor: '#bbdefb' } }}><EditIcon fontSize="medium" /></IconButton></Tooltip>
                    <Tooltip title="Supprimer"><IconButton onClick={() => handleDelete(c.id)} sx={{ borderRadius: 2, bgcolor: '#ffebee', mr: 1, '&:hover': { bgcolor: '#ffcdd2' } }}><DeleteIcon fontSize="medium" /></IconButton></Tooltip>
                    {c.actif
                      ? <Tooltip title="Désactiver"><IconButton onClick={() => handleDisable(c.id)} sx={{ borderRadius: 2, bgcolor: '#fffde7', '&:hover': { bgcolor: '#fff9c4' } }}><BlockIcon fontSize="medium" /></IconButton></Tooltip>
                      : <Tooltip title="Activer"><IconButton onClick={() => handleEnable(c.id)} sx={{ borderRadius: 2, bgcolor: '#e8f5e9', '&:hover': { bgcolor: '#c8e6c9' } }}><BlockIcon fontSize="medium" color="success" /></IconButton></Tooltip>
                    }
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      <Box display="flex" justifyContent="flex-end" alignItems="center" mt={2} gap={2}>
        <Typography variant="body2" color="text.secondary">
          Page {currentPage} / {totalPages}
        </Typography>
        <Button disabled={currentPage <= 1} onClick={() => handlePageChange(currentPage - 1)}>Précédent</Button>
        <Button disabled={currentPage >= totalPages} onClick={() => handlePageChange(currentPage + 1)}>Suivant</Button>
      </Box>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{edit ? 'Modifier' : 'Ajouter'} un client</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField label="Prénom" name="prenom" value={form.prenom} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Nom" name="nom" value={form.nom} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Email" name="email" value={form.email} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Téléphone" name="telephone" value={form.telephone} onChange={handleChange} fullWidth margin="normal" />
            <Select label="Sexe" name="sexe" value={form.sexe} onChange={handleChange} fullWidth displayEmpty sx={{ my: 1 }}>
              <MenuItem value="">Sexe</MenuItem>
              <MenuItem value="Homme">Homme</MenuItem>
              <MenuItem value="Femme">Femme</MenuItem>
              <MenuItem value="Autre">Autre</MenuItem>
            </Select>
            <TextField label="Handicap" name="handicap" value={form.handicap} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Home Club" name="home_club" value={form.home_club} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Date de naissance" name="date_naissance" type="date" value={form.date_naissance ? form.date_naissance.slice(0,10) : ''} onChange={handleChange} fullWidth margin="normal" InputLabelProps={{ shrink: true }} />
            <TextField label="Nationalité" name="nationalite" value={form.nationalite} onChange={handleChange} fullWidth margin="normal" />
            <Select label="Type client" name="type_client" value={form.type_client} onChange={handleChange} fullWidth displayEmpty sx={{ my: 1 }}>
              <MenuItem value="">Type client</MenuItem>
              <MenuItem value="membre">Membre</MenuItem>
              <MenuItem value="entreprise">Entreprise</MenuItem>
            </Select>
            <TextField label="Ville" name="ville" value={form.ville} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Entreprise" name="entreprise" value={form.entreprise} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Remarques" name="remarques" value={form.remarques} onChange={handleChange} fullWidth margin="normal" multiline minRows={2} />
            <TextField label="Adresse" name="adresse" value={form.adresse} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Code postal" name="code_postal" value={form.code_postal} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Pays" name="pays" value={form.pays} onChange={handleChange} fullWidth margin="normal" />
            <Select label="Statut" name="statut" value={form.statut} onChange={handleChange} fullWidth displayEmpty sx={{ my: 1 }}>
              <MenuItem value="">Statut</MenuItem>
              <MenuItem value="prospect">Prospect</MenuItem>
              <MenuItem value="client">Client</MenuItem>
              <MenuItem value="archivé">Archivé</MenuItem>
            </Select>
            <TextField label="Source" name="source" value={form.source} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Metadata (JSON)" name="metadata" value={form.metadata} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Historique (JSON)" name="historique" value={form.historique} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Date inscription" name="date_inscription" type="date" value={form.date_inscription ? form.date_inscription.slice(0,10) : ''} onChange={handleChange} fullWidth margin="normal" InputLabelProps={{ shrink: true }} />
            <Select label="Consentement RGPD" name="consentement_rgpd" value={form.consentement_rgpd} onChange={e => setForm({ ...form, consentement_rgpd: e.target.value === 'true' })} fullWidth displayEmpty sx={{ my: 1 }}>
              <MenuItem value={true}>Oui</MenuItem>
              <MenuItem value={false}>Non</MenuItem>
            </Select>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Annuler</Button>
            <Button type="submit" variant="contained">{edit ? 'Enregistrer' : 'Ajouter'}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default Contacts; 