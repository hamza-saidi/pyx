import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchContacts } from '../features/contacts/contactsSlice';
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

const Dashboard = () => {
  const dispatch = useDispatch();
  const { items: contacts, loading: contactsLoading } = useSelector((state) => state.contacts);
  const { items: segments, loading: segmentsLoading } = useSelector((state) => state.segments);
  const { items: tags, loading: tagsLoading } = useSelector((state) => state.contacts);
  const [stats, setStats] = useState({});

  useEffect(() => {
    dispatch(fetchContacts());
    dispatch(fetchSegments());
    dispatch(fetchTags());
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

    const bySexe = contacts.reduce((acc, c) => {
      if (c.sexe) {
        acc[c.sexe] = (acc[c.sexe] || 0) + 1;
      }
      return acc;
    }, {});

    const prospects = contacts.filter(c => c.statut === 'prospect').length;
    const clients = contacts.filter(c => c.statut === 'client').length;
    const conversionRate = totalContacts > 0 ? Math.round((clients / totalContacts) * 100) : 0;

    setStats({
      totalContacts,
      activeContacts,
      inactiveContacts,
      newThisMonth,
      members,
      entreprises,
      byVille,
      bySexe,
      prospects,
      clients,
      conversionRate
    });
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
          <Button variant="contained" startIcon={<PersonAddIcon />} sx={{ borderRadius: 3 }}>
            Ajouter Contact
          </Button>
          <Button variant="outlined" startIcon={<FilterListIcon />} sx={{ borderRadius: 3 }}>
            Créer Segment
          </Button>
          <Button variant="outlined" startIcon={<CampaignIcon />} sx={{ borderRadius: 3 }}>
            Nouvelle Campagne
          </Button>
        </Box>
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            bgcolor: 'primary.main', 
            color: 'white',
            borderRadius: 3,
            boxShadow: 3,
            '&:hover': { transform: 'translateY(-4px)', transition: '0.3s' }
          }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {stats.totalContacts || 0}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.8 }}>
                    Total Contacts
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 56, height: 56 }}>
                  <PeopleIcon fontSize="large" />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            bgcolor: 'success.main', 
            color: 'white',
            borderRadius: 3,
            boxShadow: 3,
            '&:hover': { transform: 'translateY(-4px)', transition: '0.3s' }
          }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {stats.activeContacts || 0}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.8 }}>
                    Contacts Actifs
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 56, height: 56 }}>
                  <TrendingUpIcon fontSize="large" />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            bgcolor: 'info.main', 
            color: 'white',
            borderRadius: 3,
            boxShadow: 3,
            '&:hover': { transform: 'translateY(-4px)', transition: '0.3s' }
          }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {stats.newThisMonth || 0}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.8 }}>
                    Nouveaux ce mois
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 56, height: 56 }}>
                  <CalendarIcon fontSize="large" />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            bgcolor: 'warning.main', 
            color: 'white',
            borderRadius: 3,
            boxShadow: 3,
            '&:hover': { transform: 'translateY(-4px)', transition: '0.3s' }
          }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="h4" fontWeight={700}>
                    {stats.conversionRate || 0}%
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.8 }}>
                    Taux conversion
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 56, height: 56 }}>
                  <TrendingUpIcon fontSize="large" />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={3} mb={4}>
        {/* Répartition par type */}
        <Grid item xs={12} md={6}>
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
                  outerRadius={80}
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

        {/* Répartition par ville */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 2 }}>
            <Typography variant="h6" fontWeight={600} mb={2}>
              Top 5 des Villes
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={Object.entries(stats.byVille || {})
                .sort(([,a], [,b]) => b - a)
                .slice(0, 5)
                .map(([ville, count]) => ({ ville, count }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="ville" />
                <YAxis />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#8884d8" radius={[4, 4, 0, 0]} />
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
                      primary={`${contact.prenom} ${contact.nom}`}
                      secondary={`${contact.email} • ${contact.ville || 'Ville non spécifiée'}`}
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