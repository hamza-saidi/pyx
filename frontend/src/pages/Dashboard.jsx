import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchContacts } from '../features/contacts/contactsSlice';
import axios from '../api/axios';
import { fetchSegments } from '../features/segments/segmentsSlice';
import { fetchTags } from '../features/tags/tagsSlice';
import {
  Box, Typography, Grid, Paper, Card, CardContent, CardActions, Button,
  Chip, Avatar, List, ListItem, ListItemText, ListItemAvatar,
  Divider, IconButton, Tooltip, CircularProgress
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  People as PeopleIcon,
  PersonAdd as PersonAddIcon,
  FilterList as FilterListIcon,
  Email as EmailIcon,
  TrendingUp as TrendingUpIcon,
  LocationOn as LocationIcon,
  Business as BusinessIcon,
  Person as PersonIcon,
  CalendarToday as CalendarIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Campaign as CampaignIcon
} from '@mui/icons-material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items: contacts, loading: contactsLoading } = useSelector((state) => state.contacts);
  const { items: segments, loading: segmentsLoading } = useSelector((state) => state.segments);
  const { items: tags, loading: tagsLoading } = useSelector((state) => state.tags || { items: [], loading: false });
  const [stats, setStats] = useState({});

  useEffect(() => {
    dispatch(fetchContacts());
    dispatch(fetchSegments());
    dispatch(fetchTags());
    // fetch server-side summary stats (faster for big DB)
    (async () => {
      try {
        const res = await axios.get('/contacts/stats/summary');
        setStats((prev) => ({ ...prev, ...res.data }));
      } catch (e) {
        // fallback to client calc if server stats unavailable
      }
    })();
  }, [dispatch]);

  useEffect(() => {
    if (contacts.length > 0) {
      calculateStats();
    }
  }, [contacts]);

  const calculateStats = () => {
    const now = new Date();
    const thisMonth = now.getMonth();
    const thisYear = now.getFullYear();

    const totalContacts = contacts.length;
    const activeContacts = contacts.filter(c => c.actif).length;
    const inactiveContacts = totalContacts - activeContacts;
    
    const newThisMonth = contacts.filter(c => {
      const created = new Date(c.date_creation);
      return created.getMonth() === thisMonth && created.getFullYear() === thisYear;
    }).length;

    const members = contacts.filter(c => c.type_client === 'membre').length;
    const entreprises = contacts.filter(c => c.type_client === 'entreprise').length;
    
    const byVille = contacts.reduce((acc, c) => {
      if (c.ville) {
        acc[c.ville] = (acc[c.ville] || 0) + 1;
      }
      return acc;
    }, {});

    const bySexe = stats.bySexe && Object.keys(stats.bySexe).length ? stats.bySexe : contacts.reduce((acc, c) => {
      if (c.sexe) { acc[c.sexe] = (acc[c.sexe] || 0) + 1; }
      return acc;
    }, {});

    const byPays = stats.byPays && Object.keys(stats.byPays).length ? stats.byPays : contacts.reduce((acc, c) => {
      if (c.pays) { acc[c.pays] = (acc[c.pays] || 0) + 1; }
      return acc;
    }, {});

    // Compute topTags from contacts' embedded tags if server not provided
    let computedTopTags = stats.topTags;
    if (!computedTopTags || computedTopTags.length === 0) {
      const tagCounts = {};
      contacts.forEach(c => {
        (c.tags || []).forEach(t => {
          const key = t.nom || t.name || t;
          if (!key) return;
          tagCounts[key] = (tagCounts[key] || 0) + 1;
        });
      });
      computedTopTags = Object.entries(tagCounts)
        .map(([nom, count]) => ({ nom, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 15);
    }

    const prospects = contacts.filter(c => c.statut === 'prospect').length;
    const clients = contacts.filter(c => c.statut === 'client').length;
    const conversionRate = totalContacts > 0 ? Math.round((clients / totalContacts) * 100) : 0;

    setStats((prev) => ({
      ...prev,
      totalContacts,
      activeContacts,
      inactiveContacts,
      newThisMonth,
      members,
      entreprises,
      byVille,
      bySexe,
      byPays,
      prospects,
      clients,
      conversionRate,
      topTags: computedTopTags
    }));
  };

  const getTopSegments = () => {
    return segments
      .map(segment => ({
        nom: segment.nom,
        nb_clients: segment.nb_clients || 0
      }))
      .sort((a, b) => b.nb_clients - a.nb_clients)
      .slice(0, 5);
  };

  const getRecentContacts = () => {
    return [...contacts]
      .sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation))
      .slice(0, 5);
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  // --- Reusable KPI card renderer ---
  const renderKpiCard = ({ label, value, color, Icon, trend }) => (
    <Card sx={{
      bgcolor: alpha(color, 0.06),
      color: '#2f3337',
      border: `1px solid ${alpha(color, 0.18)}`,
      borderRadius: 2,
      boxShadow: 0,
      transition: 'transform .2s ease, box-shadow .2s ease',
      '&:hover': { transform: 'translateY(-2px)', boxShadow: 2 }
    }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="h5" fontWeight={700}>{value}</Typography>
            <Typography variant="body2" color="text.secondary">{label}</Typography>
            {trend && (
              <Typography variant="caption" sx={{ mt: .5, display: 'inline-block', color }}>
                {trend.delta > 0 ? '📈' : trend.delta < 0 ? '📉' : '➖'} {trend.delta > 0 ? '+' : ''}{trend.delta}% vs. dernier mois
              </Typography>
            )}
          </Box>
          <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 52, height: 52 }}>
            <Icon />
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  );

  if (contactsLoading || segmentsLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', p: 3 }}>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h3" fontWeight={700} color="primary.main">
          Dashboard Contacts
        </Typography>
        <Box display="flex" gap={2}>
          <Button variant="contained" startIcon={<PersonAddIcon />} sx={{ borderRadius: 2 }} onClick={() => navigate('/contacts?add=1')}>
            Ajouter Contact
          </Button>
          <Button variant="outlined" startIcon={<FilterListIcon />} sx={{ borderRadius: 2 }} onClick={() => navigate('/segments?create=1')}>
            Créer Segment
          </Button>
          <Button variant="outlined" startIcon={<CampaignIcon />} sx={{ borderRadius: 2 }} onClick={() => navigate('/campagnes?create=1')}>
            Nouvelle Campagne
          </Button>
        </Box>
      </Box>

      {/* KPI Cards (refactored) */}
      <Grid container spacing={2.5} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          {renderKpiCard({
            label: 'Total Contacts',
            value: stats.totalContacts || 0,
            color: '#0a84d6',
            Icon: PeopleIcon,
            trend: { delta: 5 }
          })}
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          {renderKpiCard({
            label: 'Contacts Actifs',
            value: stats.activeContacts || 0,
            color: '#12b886',
            Icon: TrendingUpIcon,
            trend: { delta: 3 }
          })}
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          {renderKpiCard({
            label: 'Nouveaux ce mois',
            value: stats.newThisMonth || 0,
            color: '#3b5bdb',
            Icon: CalendarIcon,
            trend: { delta: 2 }
          })}
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          {renderKpiCard({
            label: 'Taux conversion',
            value: `${stats.conversionRate || 0}%`,
            color: '#f59f00',
            Icon: TrendingUpIcon,
            trend: { delta: -2 }
          })}
        </Grid>
      </Grid>
      {/* Charts Row 2: Genders %, Top Categories, Top Distributions */}
      <Grid container spacing={3} mb={4}>
        {/* Genders % */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>
              Répartition par Genre (H/F/Autre)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={Object.entries(stats.bySexe || {}).map(([name, value]) => ({ name, value }))}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`sex-cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Top Categories */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>
              Top Catégories
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={(stats.topCategories || []).slice(0, 10).map(c => ({ nom: c.nom, count: c.count }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nom" interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#00C49F" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Top Distributions */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>
              Top Distributions
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={(stats.topDistributions || []).slice(0, 10).map(d => ({ nom: d.nom, count: d.count }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nom" interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#8884d8" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
      {/* Charts Row */}
      <Grid container spacing={3} mb={4}>
        {/* Répartition par type */}
        <Grid item xs={12} md={12}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>
              Répartition par Type de Client
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Membres', value: stats.members || 0, color: '#0088FE' },
                    { name: 'Entreprises', value: stats.entreprises || 0, color: '#00C49F' }
                  ]}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {COLORS.map((color, index) => (
                    <Cell key={`cell-${index}`} fill={color} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      

      {/* Charts Row 3: Countries, Top Tags */}
      <Grid container spacing={3} mb={4}>
        {/* Countries */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>
              Répartition par Pays (Top 10)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={Object.entries(stats.byPays || {})
                .sort(([,a], [,b]) => b - a)
                .slice(0, 10)
                .map(([pays, count]) => ({ pays, count }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="pays" interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#FFBB28" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Top Tags */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>
              Top Tags (Top 15)
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={(stats.topTags || []).map(t => ({ nom: t.nom, count: t.count }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nom" interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#FF8042" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Segments et Contacts Récents */}
      <Grid container spacing={3}>
        {/* Top Segments */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2} display="flex" alignItems="center">
              <FilterListIcon sx={{ mr: 1 }} />
              Top 5 des Segments
            </Typography>
            <List>
              {getTopSegments().map((segment, index) => (
                <React.Fragment key={segment.nom}>
                  <ListItem>
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: COLORS[index % COLORS.length] }}>
                        {index + 1}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={segment.nom}
                      secondary={`${segment.nb_clients} clients`}
                    />
                    <Chip 
                      label={segment.nb_clients} 
                      color="primary" 
                      variant="outlined"
                      size="small"
                    />
                  </ListItem>
                  {index < getTopSegments().length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Contacts Récents */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2} display="flex" alignItems="center">
              <PersonIcon sx={{ mr: 1 }} />
              Contacts Récents
            </Typography>
            <List>
              {getRecentContacts().map((contact, index) => (
                <React.Fragment key={contact.id}>
                  <ListItem>
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: COLORS[index % COLORS.length] }}>
                        {contact.prenom?.[0] || contact.nom?.[0] || '?'}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={`${contact.prenom || ''} ${contact.nom || ''}`}
                      secondary={`${contact.email || ''} • ${contact.ville || 'Ville non spécifiée'}`}
                    />
                    <Box display="flex" gap={1}>
                      <Chip 
                        label={contact.type_client || 'N/A'} 
                        size="small" 
                        variant="outlined"
                        color={contact.type_client === 'membre' ? 'primary' : 'secondary'}
                      />
                      <IconButton size="small">
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </ListItem>
                  {index < getRecentContacts().length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard; 