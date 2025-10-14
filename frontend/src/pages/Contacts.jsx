import React, { useEffect, useState, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import countries from "i18n-iso-countries";
import frLocale from "i18n-iso-countries/langs/fr.json";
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
import Autocomplete from '@mui/material/Autocomplete';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import BlockIcon from '@mui/icons-material/Block';
import AddIcon from '@mui/icons-material/Add';
import { fetchTags } from '../features/tags/tagsSlice';
import { fetchSegments } from '../features/segments/segmentsSlice';
import { fetchCategories } from '../features/categories/categoriesSlice';
import { fetchDistributions } from '../features/distributions/distributionsSlice';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import { useTheme } from '@mui/material/styles';
import InputBase from '@mui/material/InputBase';
import SearchIcon from '@mui/icons-material/Search';
import EnhancedPagination from '../components/EnhancedPagination';
import LoadingOverlay from '../components/LoadingOverlay';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import DownloadIcon from '@mui/icons-material/Download';
import ClearIcon from '@mui/icons-material/Clear';

countries.registerLocale(frLocale);

const countryList = countries.getNames("fr", { select: "official" })
// UI helper to render empty values consistently
const renderVal = (v) => {
  const s = (v === null || v === undefined) ? '' : String(v).trim();
  return s ? s : (<span style={{ color: '#9aa0a6', fontStyle: 'italic' }}>—</span>);
};
const emptyContact = {
  prenom: '',
  nom: '',
  email: '',
  telephone: '',
  sexe: '',
  handicap: '',
  home_club: '',
  date_naissance: '',
  nationalite: '',
  type_client: '',
  entreprise: '',
  adresse: '',
  code_postal: '',
  statut: '',
  source: '',
  category_id: '',
  distribution_id: '',
  tags_id: []
};

const Contacts = () => {
  const dispatch = useDispatch();
  const { items, loading, error, total } = useSelector((state) => state.contacts);
  const { items: tags } = useSelector((state) => state.tags || { items: [] });
  const { items: segments } = useSelector((state) => state.segments || { items: [] });
  const { items: categories } = useSelector((state) => state.categories || { items: [] });
  const { items: distributions } = useSelector((state) => state.distributions || { items: [] });
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(emptyContact);
  const [filterTag, setFilterTag] = useState('');
  const [filterSegment, setFilterSegment] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterDistribution, setFilterDistribution] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterActive, setFilterActive] = useState('');
  const theme = useTheme();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortBy, setSortBy] = useState('date_creation');
  const [sortOrder, setSortOrder] = useState('DESC');
  const fileInputRef = useRef(null);
  const [addingTagForId, setAddingTagForId] = useState(null);
  const [tagInput, setTagInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState({ open: false, id: null, error: '' });
  
  const totalPages = Math.max(1, Math.ceil((total || 0) / pageSize));

  useEffect(() => { dispatch(fetchTags()); dispatch(fetchSegments()); dispatch(fetchCategories()); dispatch(fetchDistributions()); }, [dispatch]);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch((search || '').trim()), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => { setCurrentPage(1); }, [debouncedSearch]);
  useEffect(() => { dispatch(fetchContacts({ page: currentPage, limit: pageSize, search: debouncedSearch, categoryId: filterCategory || '', distributionId: filterDistribution || '', tagIds: filterTag || '', segmentIds: filterSegment || '', sort: sortBy, order: sortOrder })); }, [dispatch, currentPage, pageSize, debouncedSearch, filterCategory, filterDistribution, filterTag, filterSegment, sortBy, sortOrder]);

  const [emailError, setEmailError] = useState('');

  const handleOpen = (contact = null) => {
    setEdit(contact);
    if (contact) {
      setForm({
        prenom: contact.prenom || '',
        nom: contact.nom || '',
        email: contact.email || '',
        telephone: contact.telephone || '',
        sexe: contact.sexe || '',
        handicap: contact.handicap || '',
        home_club: contact.home_club || '',
        date_naissance: contact.date_naissance || '',
        nationalite: contact.nationalite || '',
        type_client: contact.type_client || '',
        entreprise: contact.type_client === 'entreprise' ? contact.entreprise : '',
        adresse: contact.adresse || '',
        code_postal: contact.code_postal || '',
        // statut/source removed
        category_id: contact.category_id || contact.category?.id || '',
        distribution_id: contact.distribution_id || contact.distribution?.id || '',
        tags_id: (contact.tags || []).map(t => t.id)
      });
    } else {
      setForm(emptyContact);
    }
    setEmailError('');
    setOpen(true);
  };
  const handleClose = () => setOpen(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    if (name === 'email') {
      const normalized = (value || '').trim().toLowerCase();
      const exists = items.some(c => c.email?.toLowerCase() === normalized && (!edit || c.id !== edit.id));
      setEmailError(exists ? 'Cet email existe déjà' : '');
    }
    setForm(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (emailError) return;
    const payload = {
      prenom: form.prenom,
      nom: form.nom,
      email: form.email,
      telephone: form.telephone,
      sexe: form.sexe,
      handicap: form.handicap,
      home_club: form.home_club,
      date_naissance: form.date_naissance || null,
      nationalite: form.nationalite,
      type_client: form.type_client,
      entreprise: form.type_client === 'entreprise' ? form.entreprise : '',
      adresse: form.adresse,
      code_postal: form.code_postal,
      // source removed
      // statut removed; keep contact active by default on create, or preserve existing when editing
      actif: edit ? undefined : true,
      category_id: form.category_id || null,
      distribution_id: form.distribution_id || null
    };
    // Remove undefined keys to avoid overwriting on edit
    const cleanPayload = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined));
    try {
      if (edit) {
        const action = await dispatch(updateContact({ id: edit.id, data: cleanPayload }));
        if (action.error) {
          if (String(action.payload || action.error.message || '').toLowerCase().includes('existe déjà')) {
            setEmailError('Cet email existe déjà');
          }
          return;
        }
        const currentTagIds = new Set((edit.tags || []).map(t => t.id));
        const desiredTagIds = new Set(form.tags_id || []);
        for (const tagId of currentTagIds) {
          if (!desiredTagIds.has(tagId)) {
            await dispatch(removeTagFromContact({ contactId: edit.id, tagId }));
          }
        }
        for (const tagId of desiredTagIds) {
          if (!currentTagIds.has(tagId)) {
            const tagName = (tags.find(t => t.id === tagId)?.nom) || '';
            await dispatch(addTagToContact({ contactId: edit.id, tagId, tagName }));
          }
        }
        // Refresh list to get server-expanded associations
        await dispatch(fetchContacts({ page: currentPage, limit: pageSize, search: debouncedSearch, categoryId: filterCategory || '', distributionId: filterDistribution || '', tagIds: filterTag || '', segmentIds: filterSegment || '' }));
      } else {
        const action = await dispatch(addContact(cleanPayload));
        if (action.error) {
          if (String(action.payload || action.error.message || '').toLowerCase().includes('existe déjà')) {
            setEmailError('Cet email existe déjà');
          }
          return;
        }
        const created = action.payload;
        if (created && created.id && (form.tags_id || []).length) {
          for (const tagId of form.tags_id) {
            const tagName = (tags.find(t => t.id === tagId)?.nom) || '';
            await dispatch(addTagToContact({ contactId: created.id, tagId, tagName }));
          }
        }
        // Refresh list to include the new contact and associations
        await dispatch(fetchContacts({ page: currentPage, limit: pageSize, search: debouncedSearch, categoryId: filterCategory || '', distributionId: filterDistribution || '', tagIds: filterTag || '', segmentIds: filterSegment || '' }));
      }
      setOpen(false);
    } catch (err) {
    }
  };

  const handleDelete = async (id, force = false) => {
    const res = await dispatch(deleteContact({ id, force }));
    if (res.meta?.requestStatus === 'rejected') {
      setConfirmDelete(prev => ({ ...prev, error: res.payload || 'Suppression impossible' }));
      return;
    }
    // refresh current page to reflect deletion
    dispatch(fetchContacts({ page: currentPage, limit: pageSize, search: debouncedSearch, categoryId: filterCategory || '', distributionId: filterDistribution || '', tagIds: filterTag || '', segmentIds: filterSegment || '', sort: sortBy, order: sortOrder }));
  };
  const handleDisable = (id) => dispatch(disableContact(id));
  const handleEnable = (id) => dispatch(enableContact(id));
  const handlePageChange = (newPage) => { setCurrentPage(newPage); };
  
  // Import/Export handlers
  const handleImport = async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('http://localhost:5000/api/contacts/import', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Import échoué');
      }
      // refresh first page
      setCurrentPage(1);
      dispatch(fetchContacts({ page: 1, limit: pageSize, search: debouncedSearch }));
    } catch (e) {
      console.error('Import error:', e);
    } finally {
      if (event.target) event.target.value = '';
    }
  };

  const handleExport = async (format) => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.append('search', debouncedSearch);
    if (filterCategory) params.append('categoryId', filterCategory);
    if (filterDistribution) params.append('distributionId', filterDistribution);
    if (filterTag) params.append('tagIds', filterTag);
    if (filterSegment) params.append('segmentIds', filterSegment);
    const isExcel = format === 'excel';
    const url = `http://localhost:5000/api/contacts/export/${isExcel ? 'excel' : 'csv'}?${params.toString()}`;
    try {
      const res = await fetch(url, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
      if (!res.ok) throw new Error('Export échoué');
      const blob = await res.blob();
      const dl = document.createElement('a');
      dl.href = window.URL.createObjectURL(blob);
      dl.download = isExcel ? 'contacts.xlsx' : 'contacts.csv';
      document.body.appendChild(dl);
      dl.click();
      document.body.removeChild(dl);
      window.URL.revokeObjectURL(dl.href);
    } catch (e) {
      console.error('Export error:', e);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/contacts/export/template', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
      if (!res.ok) throw new Error('Téléchargement du template échoué');
      const blob = await res.blob();
      const dl = document.createElement('a');
      dl.href = window.URL.createObjectURL(blob);
      dl.download = 'template_contacts.xlsx';
      document.body.appendChild(dl);
      dl.click();
      document.body.removeChild(dl);
      window.URL.revokeObjectURL(dl.href);
    } catch (e) {
      console.error('Template error:', e);
    }
  };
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

  // Filtrage côté UI uniquement pour les filtres non supportés côté serveur
  const filteredItems = items.filter(c => {
    // Filtre par actif/désactivé (pas encore supporté côté serveur)
    if (filterActive !== '' && (filterActive === 'true' ? !c.actif : c.actif)) return false;
    
    return true;
  });

  const handlePageSizeChange = (newPageSize) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight={700} color="primary.main">Contacts</Typography>
        <Box display="flex" gap={2} alignItems="center">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".csv,.xlsx,.xls"
            style={{ display: 'none' }}
          />
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={() => handleDownloadTemplate?.()}>Template</Button>
          <Button variant="outlined" startIcon={<FileUploadIcon />} onClick={() => fileInputRef.current?.click()}>Importer</Button>
          <Button variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => handleExport?.('excel')}>Export</Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpen()} sx={{ borderRadius: 3, fontWeight: 600, fontSize: 18, px: 3, py: 1 }}>Ajouter</Button>
        </Box>
      </Box>
      <Box mb={3} p={2} bgcolor={theme => alpha(theme.palette.primary.light, 0.06)} borderRadius={3} boxShadow={1}>
        <Box display="flex" alignItems="center" gap={2} flexWrap="wrap" mb={1}>
          <Typography fontWeight={600}>Filtres</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: 'white', borderRadius: 2, boxShadow: 1, pl: 2, pr: 1, minWidth: 320 }}>
            <SearchIcon color="action" />
            <InputBase
              placeholder="Recherche (Entrée pour lancer) ..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setDebouncedSearch((search || '').trim()); } }}
              sx={{ ml: 1, flex: 1, fontSize: 15 }}
            />
            {search && (
              <IconButton size="small" onClick={() => { setSearch(''); setDebouncedSearch(''); }}>
                <ClearIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
        </Box>
        <Box display="grid" gridTemplateColumns="repeat(4, minmax(200px, 1fr))" gap={2} alignItems="center">
          <Autocomplete
          options={tags || []}
          getOptionLabel={(o) => o?.nom || ''}
          value={(tags || []).find(t => t.id === filterTag) || null}
          onChange={(_, v) => { setFilterTag(v ? v.id : ''); setCurrentPage(1); }}
          renderInput={(params) => <TextField {...params} label="Tag" size="small" />}
          sx={{ bgcolor: 'white', borderRadius: 2, boxShadow: 1 }}
          clearOnEscape
        />
          <Autocomplete
          options={segments || []}
          getOptionLabel={(o) => o?.nom || ''}
          value={(segments || []).find(s => s.id === filterSegment) || null}
          onChange={(_, v) => { setFilterSegment(v ? v.id : ''); setCurrentPage(1); }}
          renderInput={(params) => <TextField {...params} label="Segment" size="small" />}
          sx={{ bgcolor: 'white', borderRadius: 2, boxShadow: 1 }}
          clearOnEscape
        />
        {/* Catégorie */}
          <Autocomplete
          options={(() => {
            const categories = (items || [])
              .map(c => c.category)
              .filter(Boolean)
              .reduce((acc, cat) => {
                if (cat && cat.id && !acc.find(c => c.id === cat.id)) {
                  acc.push(cat);
                }
                return acc;
              }, []);
            return categories;
          })()}
          getOptionLabel={(o) => (o && typeof o === 'object' && o.nom) ? o.nom : ''}
          value={(() => {
            const categories = (items || [])
              .map(c => c.category)
              .filter(Boolean)
              .reduce((acc, cat) => {
                if (cat && cat.id && !acc.find(c => c.id === cat.id)) {
                  acc.push(cat);
                }
                return acc;
              }, []);
            return categories.find(c => c && c.id === filterCategory) || null;
          })()}
          onChange={(_, v) => { setFilterCategory(v && v.id ? v.id : ''); setCurrentPage(1); }}
          renderInput={(params) => <TextField {...params} label="Catégorie" size="small" />}
          sx={{ bgcolor: 'white', borderRadius: 2, boxShadow: 1 }}
          clearOnEscape
        />
        {/* Distribution */}
          <Autocomplete
          options={(() => {
            const distributions = (items || [])
              .map(c => c.distribution)
              .filter(Boolean)
              .reduce((acc, dist) => {
                if (dist && dist.id && !acc.find(d => d.id === dist.id)) {
                  acc.push(dist);
                }
                return acc;
              }, []);
            return distributions;
          })()}
          getOptionLabel={(o) => (o && typeof o === 'object' && o.nom) ? o.nom : ''}
          value={(() => {
            const distributions = (items || [])
              .map(c => c.distribution)
              .filter(Boolean)
              .reduce((acc, dist) => {
                if (dist && dist.id && !acc.find(d => d.id === dist.id)) {
                  acc.push(dist);
                }
                return acc;
              }, []);
            return distributions.find(d => d && d.id === filterDistribution) || null;
          })()}
          onChange={(_, v) => { setFilterDistribution(v && v.id ? v.id : ''); setCurrentPage(1); }}
          renderInput={(params) => <TextField {...params} label="Distribution" size="small" />}
          sx={{ bgcolor: 'white', borderRadius: 2, boxShadow: 1 }}
          clearOnEscape
        />
          <Select value={filterActive} onChange={e => setFilterActive(e.target.value)} displayEmpty sx={{ borderRadius: 2, bgcolor: 'white', boxShadow: 1 }}>
            <MenuItem value=''>Tous</MenuItem>
            <MenuItem value='true'>Actifs</MenuItem>
            <MenuItem value='false'>Désactivés</MenuItem>
          </Select>
        </Box>
 
        {/* Indicateur de filtrage */}
        {(filterTag || filterSegment || filterActive || debouncedSearch) && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
            <Typography variant="body2" color="text.secondary">
              {filteredItems.length} client{filteredItems.length > 1 ? 's' : ''} affiché{filteredItems.length > 1 ? 's' : ''} (sur {total || 0}{debouncedSearch ? ` - recherche: "${debouncedSearch}"` : ''})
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
      {loading ? <LoadingOverlay /> : error ? <Typography color="error">{error}</Typography> : (
        <TableContainer component={Paper} sx={{ borderRadius: 4, boxShadow: 3, maxHeight: 620, overflowX: 'auto' }}>
          <Table size="small" stickyHeader sx={{ minWidth: 1100 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: theme => alpha(theme.palette.primary.light, 0.12) }}>
                {[
                  { key: 'email', label: 'Email', sticky: true },
                  { key: 'prenom', label: 'Prénom' },
                  { key: 'nom', label: 'Nom' },
                  { key: 'telephone', label: 'Téléphone' },
                  { key: 'sexe', label: 'Sexe' },
                  { key: 'statut', label: 'Statut' },
                  { key: 'nationalite', label: 'Nationalité' },
                  { key: 'entreprise', label: 'Entreprise' },
                  { key: 'category_id', label: 'Catégorie' },
                  { key: 'distribution_id', label: 'Distribution' },
                  { key: 'tags', label: 'Tags' },
                  { key: 'segments', label: 'Segments' },
                  { key: 'actions', label: 'Actions' }
                ].map((col) => (
                  <TableCell key={col.key} sx={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', ...(col.sticky ? { position: 'sticky', left: 0, zIndex: 2, background: '#fff', borderRight: '2px solid #e0e0e0' } : {}) }}>
                    {col.label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredItems.map((c) => (
                <TableRow key={c.id} sx={{ ...( !c.actif ? { bgcolor: '#fafafa' } : {}), '&:nth-of-type(odd)': { bgcolor: '#fcfcff' } }} hover>
                  <TableCell sx={{ fontSize: 14, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer', position: 'sticky', left: 0, background: '#fff', zIndex: 1, borderRight: '2px solid #e0e0e0', borderBottom: '1px dashed #e5e7eb' }} title={c.email} onClick={() => navigator.clipboard?.writeText(c.email)}>{c.email}</TableCell>
                  <TableCell sx={{ fontSize: 14, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.prenom}>{renderVal(c.prenom)}</TableCell>
                  <TableCell sx={{ fontSize: 14, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.nom}>{renderVal(c.nom)}</TableCell>
                  <TableCell sx={{ fontSize: 14, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.telephone}>{renderVal(c.telephone)}</TableCell>
                  <TableCell sx={{ fontSize: 14 }}>{renderVal(c.sexe)}</TableCell>
                  <TableCell sx={{ fontSize: 14 }}>{renderVal(c.statut)}</TableCell>
                  <TableCell sx={{ fontSize: 14, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.nationalite}>{renderVal(c.nationalite)}</TableCell>
                  <TableCell sx={{ fontSize: 14, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.entreprise}>{renderVal(c.entreprise)}</TableCell>
                  <TableCell sx={{ fontSize: 14 }}>
                    {c.category ? (
                      <Chip
                        label={c.category.nom || ''}
                        size="small"
                        color="primary"
                        sx={{ 
                          borderRadius: 2, 
                          fontWeight: 600, 
                          fontSize: 12,
                          bgcolor: theme => alpha(theme.palette.primary.light, 0.18)
                        }}
                      />
                    ) : (
                      <Chip label="Aucune" size="small" variant="outlined" sx={{ fontSize: 11, color: '#9aa0a6', borderColor: '#e0e0e0' }} />
                    )}
                  </TableCell>
                  <TableCell sx={{ fontSize: 14 }}>
                    {c.distribution ? (
                      <Chip
                        label={c.distribution.nom || ''}
                        size="small"
                        color="secondary"
                        sx={{ 
                          borderRadius: 2, 
                          fontWeight: 600, 
                          fontSize: 12,
                          bgcolor: theme => alpha(theme.palette.secondary.light, 0.18)
                        }}
                      />
                    ) : (
                      <Chip label="Aucune" size="small" variant="outlined" sx={{ fontSize: 11, color: '#9aa0a6', borderColor: '#e0e0e0' }} />
                    )}
                  </TableCell>
                  <TableCell sx={{ maxWidth: 200 }}>
                    {(c.tags || []).map(tag => (
                      <Chip 
                        key={tag.id} 
                        label={tag.nom || ''} 
                        onDelete={() => handleTagChange(c, tag.id)} 
                        color="secondary" 
                        size="small" 
                        sx={{ 
                          mr: 0.5, 
                          mb: 0.5, 
                          borderRadius: 2, 
                          fontWeight: 600, 
                          fontSize: 12, 
                          bgcolor: theme => alpha(theme.palette.secondary.light, 0.18) 
                        }} 
                      />
                    ))}
                    {addingTagForId === c.id ? (
                      <Autocomplete
                        size="small"
                        options={tags.filter(tag => !(c.tags || []).some(t => t.id === tag.id))}
                        getOptionLabel={(o) => o?.nom || ''}
                        sx={{ width: 180, display: 'inline-block', ml: 1, verticalAlign: 'middle' }}
                        value={null}
                        inputValue={tagInput}
                        onInputChange={(_, v) => setTagInput(v)}
                        onChange={(_, v) => {
                          if (v && v.id) handleTagChange(c, v.id);
                          setAddingTagForId(null);
                          setTagInput('');
                        }}
                        renderInput={(params) => (
                          <TextField {...params} placeholder="Rechercher tag" onBlur={() => { setAddingTagForId(null); setTagInput(''); }} />
                        )}
                        openOnFocus
                        clearOnBlur
                        autoHighlight
                      />
                    ) : (
                      <IconButton size="small" sx={{ ml: 1 }} onClick={() => { setAddingTagForId(c.id); setTagInput(''); }}>
                        <AddIcon fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                  <TableCell>
                    {/* Affichage des segments correspondants au client */}
                    {segments.filter(segment => {
                      if (!segment.criteres || (typeof segment.criteres !== 'object' && typeof segment.criteres !== 'string')) return false;
                      let criteres = segment.criteres;
                      // Support JSON string criteres
                      if (typeof criteres === 'string') {
                        try { criteres = JSON.parse(criteres); } catch (_) { return false; }
                      }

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

                      // Category
                      if (criteres.category_id && criteres.category_id !== '' && (c.category?.id || c.category_id) !== criteres.category_id) return false;

                      // Distribution
                      if (criteres.distribution_id && criteres.distribution_id !== '' && (c.distribution?.id || c.distribution_id) !== criteres.distribution_id) return false;

                      // Tags (any match by default)
                      if (Array.isArray(criteres.tag_ids) && criteres.tag_ids.length > 0) {
                        const contactTagIds = new Set((c.tags || []).map(t => t.id));
                        const anyMatch = criteres.tag_ids.some(id => contactTagIds.has(id));
                        if (!anyMatch) return false;
                      }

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
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Tooltip title="Modifier">
                        <IconButton size="small" onClick={() => handleOpen(c)} sx={{ borderRadius: 2, bgcolor: '#e3f2fd', '&:hover': { bgcolor: '#bbdefb' } }}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Supprimer">
                        <IconButton size="small" onClick={() => setConfirmDelete({ open: true, id: c.id })} sx={{ borderRadius: 2, bgcolor: '#ffebee', '&:hover': { bgcolor: '#ffcdd2' } }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {c.actif ? (
                        <Tooltip title="Désactiver">
                          <IconButton size="small" onClick={() => handleDisable(c.id)} sx={{ borderRadius: 2, bgcolor: '#fffde7', '&:hover': { bgcolor: '#fff9c4' } }}>
                            <BlockIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Tooltip title="Activer">
                          <IconButton size="small" onClick={() => handleEnable(c.id)} sx={{ borderRadius: 2, bgcolor: '#e8f5e9', '&:hover': { bgcolor: '#c8e6c9' } }}>
                            <BlockIcon fontSize="small" color="success" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {/* no extra controls */}
      <EnhancedPagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={total || 0}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        loading={loading}
      />
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{edit ? 'Modifier' : 'Ajouter'} un client</DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField label="Prénom" name="prenom" value={form.prenom} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Nom" name="nom" value={form.nom} onChange={handleChange} fullWidth margin="normal" required />
            <TextField label="Email" name="email" type="email" value={form.email} onChange={handleChange} fullWidth margin="normal" required error={!!emailError} helperText={emailError || ''} />
            <TextField label="Téléphone" name="telephone" value={form.telephone} onChange={handleChange} fullWidth margin="normal" />
            <Select label="Sexe" name="sexe" value={form.sexe} onChange={handleChange} fullWidth displayEmpty sx={{ my: 1 }}>
              <MenuItem value="">Sexe</MenuItem>
              <MenuItem value="Homme">Homme</MenuItem>
              <MenuItem value="Femme">Femme</MenuItem>
            </Select>
            <TextField label="Handicap" name="handicap" type="number" value={form.handicap} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Home Club" name="home_club" value={form.home_club} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Date de naissance" name="date_naissance" type="date" value={form.date_naissance ? form.date_naissance.slice(0,10) : ''} onChange={handleChange} fullWidth margin="normal" InputLabelProps={{ shrink: true }} />
            <Select
  label="Nationalité"
  name="nationalite"
  value={form.nationalite}
  onChange={handleChange}
  fullWidth
  displayEmpty
  sx={{ my: 1 }}
>
  <MenuItem value="">
    Nationalité
  </MenuItem>
  {Object.entries(countryList).map(([code, name]) => (
    <MenuItem key={code} value={name}>
      {name}
    </MenuItem>
  ))}
</Select>
            <Box sx={{ my: 1 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Type client</Typography>
              <RadioGroup row name="type_client" value={form.type_client} onChange={handleChange}>
                <FormControlLabel value="membre" control={<Radio />} label="Membre" />
                <FormControlLabel value="entreprise" control={<Radio />} label="Entreprise" />
              </RadioGroup>
            </Box>
            {form.type_client === 'entreprise' && (
              <TextField label="Entreprise" name="entreprise" value={form.entreprise} onChange={handleChange} fullWidth margin="normal" />
            )}
            <TextField label="Adresse" name="adresse" value={form.adresse} onChange={handleChange} fullWidth margin="normal" />
            <TextField label="Code postal" name="code_postal" value={form.code_postal} onChange={handleChange} fullWidth margin="normal" />
            {/* statut & source removed from form per requirements */}
            <Select label="Catégorie" name="category_id" value={form.category_id} onChange={handleChange} fullWidth displayEmpty sx={{ my: 1 }}>
              <MenuItem value="">Catégorie</MenuItem>
              {(categories || []).map((c) => (
                <MenuItem key={c.id} value={c.id}>{c.nom}</MenuItem>
              ))}
            </Select>
            <Select label="Distribution" name="distribution_id" value={form.distribution_id} onChange={handleChange} fullWidth displayEmpty sx={{ my: 1 }}>
              <MenuItem value="">Distribution</MenuItem>
              {(distributions || []).map((d) => (
                <MenuItem key={d.id} value={d.id}>{d.nom}</MenuItem>
              ))}
            </Select>
            <Autocomplete
              multiple
              options={tags || []}
              getOptionLabel={(o) => o?.nom || ''}
              value={(tags || []).filter(t => (form.tags_id || []).includes(t.id))}
              onChange={(_, v) => setForm({ ...form, tags_id: v.map(x => x.id) })}
              renderInput={(params) => <TextField {...params} label="Tags" />}
              sx={{ my: 1 }}
              clearOnEscape
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Annuler</Button>
            <Button type="submit" variant="contained" disabled={!!emailError}>{edit ? 'Enregistrer' : 'Ajouter'}</Button>
          </DialogActions>
        </form>
      </Dialog>
      <Dialog open={confirmDelete.open} onClose={() => setConfirmDelete({ open: false, id: null, error: '' })}>
        <DialogTitle>Supprimer le contact</DialogTitle>
        <DialogContent>
          <Typography>Cette action est irréversible. Confirmez la suppression ?</Typography>
          {confirmDelete.error && (
            <Typography color="error" sx={{ mt: 1 }}>{confirmDelete.error}</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete({ open: false, id: null, error: '' })}>Annuler</Button>
          {confirmDelete.error ? (
            <Button color="error" variant="outlined" onClick={() => { const id = confirmDelete.id; setConfirmDelete({ open: false, id: null, error: '' }); handleDelete(id, true); }}>Forcer la suppression</Button>
          ) : null}
          <Button color="error" variant="contained" onClick={() => { const id = confirmDelete.id; handleDelete(id); }}>Supprimer</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Contacts; 