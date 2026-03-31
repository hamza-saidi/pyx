import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchStatistics, fetchDashboard, fetchComparison, fetchSegmentStats } from '../features/statistics/statisticsSlice';
import { fetchCampaigns } from '../features/campaigns/campaignsSlice';
import { fetchSegments } from '../features/segments/segmentsSlice';
import {
  Box, Typography, CircularProgress, MenuItem, Select, FormControl, InputLabel, Paper,
  Grid, Card, CardContent, CardHeader, Tabs, Tab, Chip, Alert, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Tooltip, Divider, LinearProgress
} from '@mui/material';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, Legend,
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, CartesianGrid
} from 'recharts';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Remove as RemoveIcon,
  Campaign as CampaignIcon,
  People as PeopleIcon,
  Event as EventIcon,
  Email as EmailIcon,
  Visibility as VisibilityIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';

const Statistics = () => {
  const dispatch = useDispatch();
  const { items: campaigns = [] } = useSelector((state) => state.campaigns || {});
  const { items: segments = [] } = useSelector((state) => state.segments || {});
  const { data, dashboard, comparison, segmentStats, loading, error } = useSelector((state) => state.statistics);
  
  const [searchParams] = useSearchParams();
  const initialTab = parseInt(searchParams.get('tab') || '0', 10);
  const initialCampaignId = parseInt(searchParams.get('campaignId') || '', 10) || searchParams.get('campaignId') || '';

  const [selectedCampaign, setSelectedCampaign] = useState(initialCampaignId);
  const [selectedSegment, setSelectedSegment] = useState('');
  const [selectedEvent, setSelectedEvent] = useState('');
  const [periode, setPeriode] = useState('30j');
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    dispatch(fetchCampaigns());
    dispatch(fetchSegments());
    dispatch(fetchDashboard(periode));
  }, [dispatch, periode]);

  useEffect(() => {
    if (selectedCampaign) {
      dispatch(fetchStatistics(selectedCampaign));
    }
  }, [dispatch, selectedCampaign]);

  useEffect(() => {
    if (selectedSegment) {
      dispatch(fetchSegmentStats(selectedSegment));
    }
  }, [dispatch, selectedSegment]);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
    if (newValue === 1) {
      dispatch(fetchComparison({ periode1: '30j', periode2: '60j' }));
    }
  };

  const getVariationIcon = (variation) => {
    if (variation > 0) return <TrendingUpIcon color="success" />;
    if (variation < 0) return <TrendingDownIcon color="error" />;
    return <RemoveIcon color="action" />;
  };

  const getVariationColor = (variation) => {
    if (variation > 0) return 'success.main';
    if (variation < 0) return 'error.main';
    return 'text.secondary';
  };

  const formatDateTime = (value) => value ? new Date(value).toLocaleString() : '—';
  const getLastInteraction = (item) => item.date_clic || item.date_ouverture || item.date_envoi;
  const formatStatusChip = (statut) => {
    const colorMap = {
      envoyé: 'default',
      livré: 'default',
      ouvert: 'success',
      cliqué: 'warning',
      erreur: 'error',
      bounce: 'error',
      spam: 'error'
    };
    return (
      <Chip
        label={statut || '—'}
        size="small"
        color={colorMap[statut] || 'default'}
        sx={{ textTransform: 'capitalize' }}
      />
    );
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          📊 Tableau de Bord & Statistiques
        </Typography>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>Période</InputLabel>
          <Select
            value={periode}
            label="Période"
            onChange={(e) => {
              setPeriode(e.target.value);
              dispatch(fetchDashboard(e.target.value));
            }}
          >
            <MenuItem value="7j">7 jours</MenuItem>
            <MenuItem value="30j">30 jours</MenuItem>
            <MenuItem value="90j">90 jours</MenuItem>
            <MenuItem value="1an">1 an</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Tabs value={activeTab} onChange={handleTabChange} sx={{ mb: 3 }}>
        <Tab label="Vue d'ensemble" />
        <Tab label="Comparaisons" />
        <Tab label="Campagnes" />
        
        <Tab label="Segments" />
      </Tabs>

      {/* Vue d'ensemble */}
      {activeTab === 0 && dashboard && (
        <Box>
          {/* Métriques principales */}
          <Grid container spacing={3} mb={4}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center">
                    <CampaignIcon color="primary" sx={{ mr: 1 }} />
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Campagnes
                      </Typography>
                      <Typography variant="h4">
                        {dashboard.metriques_globales.total_campagnes}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center">
                    <EmailIcon color="success" sx={{ mr: 1 }} />
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Emails envoyés
                      </Typography>
                      <Typography variant="h4">
                        {dashboard.metriques_globales.total_envois}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center">
                    <PeopleIcon color="info" sx={{ mr: 1 }} />
                    <Box>
                      <Typography color="textSecondary" gutterBottom>
                        Contacts
                      </Typography>
                      <Typography variant="h4">
                        {dashboard.metriques_globales.total_contacts}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
          </Grid>

          {/* Performance email */}
          <Grid container spacing={3} mb={4}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Performance Email" />
                <CardContent>
                  <Box mb={2}>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography>Taux d'ouverture</Typography>
                      <Typography variant="h6" color="primary">
                        {dashboard.performance_email.taux_ouverture}%
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={dashboard.performance_email.taux_ouverture} 
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                  <Box mb={2}>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography>Taux de clic</Typography>
                      <Typography variant="h6" color="success">
                        {dashboard.performance_email.taux_clic}%
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={dashboard.performance_email.taux_clic} 
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Répartition des campagnes" />
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={dashboard.repartition_campagnes.map((stat, index) => ({
                          name: `${stat.statut} (${stat.type})`,
                          value: stat.count
                        }))}
                        cx="50%"
                        cy="50%"
                        outerRadius={60}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {dashboard.repartition_campagnes.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Graphiques de performance */}
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Card>
                <CardHeader title="Performance des campagnes par statut" />
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={dashboard.repartition_campagnes}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="statut" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Bar dataKey="count" fill="#8884d8" name="Nombre de campagnes" />
                      <Bar dataKey="total_envoyes" fill="#82ca9d" name="Total envoyés" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card>
                <CardHeader title="Répartition des contacts" />
                <CardContent>
                  <Box>
                    {dashboard.repartition_contacts.map((stat, index) => (
                      <Box key={stat.type_client} mb={2}>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                          <Typography variant="body2">
                            {stat.type_client === 'membre' ? 'Membres' : 'Entreprises'}
                          </Typography>
                          <Typography variant="h6">
                            {stat.count}
                          </Typography>
                        </Box>
                        <LinearProgress 
                          variant="determinate" 
                          value={(stat.count / dashboard.metriques_globales.total_contacts) * 100} 
                          sx={{ height: 6, borderRadius: 3 }}
                        />
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* Comparaisons */}
      {activeTab === 1 && comparison && (
        <Box>
          <Typography variant="h5" mb={3}>Comparaison des performances</Typography>
          
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Période récente" />
                <CardContent>
                  <Typography variant="body2" color="textSecondary" mb={2}>
                    {new Date(comparison.periode1.date_debut).toLocaleDateString()} - {new Date(comparison.periode1.date_fin).toLocaleDateString()}
                  </Typography>
                  <Box>
                    <Typography>Campagnes: {comparison.periode1.stats.campagnes}</Typography>
                    <Typography>Emails: {comparison.periode1.stats.envois}</Typography>
                    <Typography>Taux ouverture: {comparison.periode1.stats.taux_ouverture}%</Typography>
                    <Typography>Taux clic: {comparison.periode1.stats.taux_clic}%</Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card>
                <CardHeader title="Période précédente" />
                <CardContent>
                  <Typography variant="body2" color="textSecondary" mb={2}>
                    {new Date(comparison.periode2.date_debut).toLocaleDateString()} - {new Date(comparison.periode2.date_fin).toLocaleDateString()}
                  </Typography>
                  <Box>
                    <Typography>Campagnes: {comparison.periode2.stats.campagnes}</Typography>
                    <Typography>Emails: {comparison.periode2.stats.envois}</Typography>
                    <Typography>Taux ouverture: {comparison.periode2.stats.taux_ouverture}%</Typography>
                    <Typography>Taux clic: {comparison.periode2.stats.taux_clic}%</Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Variations */}
          <Card sx={{ mt: 3 }}>
            <CardHeader title="Variations (%)" />
            <CardContent>
              <Grid container spacing={2}>
                {Object.entries(comparison.variations).map(([key, value]) => (
                  <Grid item xs={6} sm={3} key={key}>
                    <Box textAlign="center">
                      <Box display="flex" justifyContent="center" alignItems="center" mb={1}>
                        {getVariationIcon(value)}
                      </Box>
                      <Typography variant="h6" color={getVariationColor(value)}>
                        {value > 0 ? '+' : ''}{value}%
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {key === 'campagnes' ? 'Campagnes' :
                         key === 'envois' ? 'Emails' :
                         key === 'taux_ouverture' ? 'Ouverture' :
                         key === 'taux_clic' ? 'Clics' : 'Contacts'}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>

          {/* Analyse */}
          <Card sx={{ mt: 3 }}>
            <CardHeader title="Analyse automatique" />
            <CardContent>
              {comparison.analyse.map((analyse, index) => (
                <Alert key={index} severity="info" sx={{ mb: 1 }}>
                  {analyse}
                </Alert>
              ))}
            </CardContent>
          </Card>
        </Box>
      )}

      {/* Campagnes */}
      {activeTab === 2 && (
        <Box>
          <Typography variant="h5" mb={3}>Statistiques des campagnes</Typography>
          
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Campagne</InputLabel>
            <Select 
              value={selectedCampaign} 
              label="Campagne" 
              onChange={(e) => setSelectedCampaign(e.target.value)}
            >
              {campaigns.map((c) => (
                <MenuItem key={c.id} value={c.id}>{c.titre}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {data && (
            <Box>
              <Grid container spacing={3} mb={3}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent>
                      <Typography color="text.secondary" gutterBottom>Ouverts</Typography>
                      <Typography variant="h4">{data.stats_en_temps_reel?.ouverts || 0}</Typography>
                      <Typography variant="body2" color="text.secondary">sur {data.stats_en_temps_reel?.envoyes || 0} envois</Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent>
                      <Typography color="text.secondary" gutterBottom>Clics</Typography>
                      <Typography variant="h4">{data.stats_en_temps_reel?.clics || 0}</Typography>
                      <Typography variant="body2" color="text.secondary">Interactions enregistrées</Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent>
                      <Typography color="text.secondary" gutterBottom>Taux d'ouverture</Typography>
                      <Typography variant="h4">
                        {data.stats_en_temps_reel?.taux_ouverture || 0}%
                      </Typography>
                      <LinearProgress 
                        variant="determinate" 
                        value={parseFloat(data.stats_en_temps_reel?.taux_ouverture || 0)} 
                        sx={{ mt: 2, height: 6, borderRadius: 3 }}
                      />
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Card>
                    <CardContent>
                      <Typography color="text.secondary" gutterBottom>Taux de clic</Typography>
                      <Typography variant="h4">
                        {data.stats_en_temps_reel?.taux_clic || 0}%
                      </Typography>
                      <LinearProgress 
                        variant="determinate" 
                        value={parseFloat(data.stats_en_temps_reel?.taux_clic || 0)} 
                        color="success"
                        sx={{ mt: 2, height: 6, borderRadius: 3 }}
                      />
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              <Grid container spacing={3} mb={3}>
                <Grid item xs={12} md={8}>
                  <Card>
                    <CardHeader title="Activité quotidienne" />
                    <CardContent>
                      <ResponsiveContainer width="100%" height={280}>
                        <AreaChart data={data.timeline || []}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" />
                          <YAxis allowDecimals={false} />
                          <RechartsTooltip />
                          <Legend />
                          <Area type="monotone" dataKey="envoyes" name="Envoyés" stroke="#8884d8" fill="#8884d8" fillOpacity={0.2} />
                          <Area type="monotone" dataKey="ouverts" name="Ouverts" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.3} />
                          <Area type="monotone" dataKey="clics" name="Clics" stroke="#ffc658" fill="#ffc658" fillOpacity={0.4} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Card sx={{ height: '100%' }}>
                    <CardHeader title="Contacts les plus engagés" />
                    <CardContent>
                      {data.top_contacts && data.top_contacts.length > 0 ? (
                        data.top_contacts.map((contact) => (
                          <Box key={contact.id} mb={2}>
                            <Typography variant="subtitle2">{contact.nom}</Typography>
                            <Typography variant="body2" color="text.secondary">{contact.email}</Typography>
                            <Box display="flex" justifyContent="space-between" mt={1}>
                              <Typography variant="caption">Ouvertures: {contact.nombre_ouvertures || 0}</Typography>
                              <Typography variant="caption">Clics: {contact.nombre_clics || 0}</Typography>
                            </Box>
                          </Box>
                        ))
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          Pas encore d'activité sur cette campagne.
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              <Card>
                <CardHeader
                  title="Activité des contacts"
                  subheader="Dernières interactions suite à la campagne"
                />
                <CardContent>
                  {data.contact_activity && data.contact_activity.length > 0 ? (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Contact</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Dernière action</TableCell>
                            <TableCell>Ouvertures</TableCell>
                            <TableCell>Clics</TableCell>
                            <TableCell>Statut</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {data.contact_activity.slice(0, 15).map((activity) => (
                            <TableRow key={activity.id}>
                              <TableCell>{activity.nom}</TableCell>
                              <TableCell>{activity.email}</TableCell>
                              <TableCell>{formatDateTime(getLastInteraction(activity))}</TableCell>
                              <TableCell>{activity.nombre_ouvertures || 0}</TableCell>
                              <TableCell>{activity.nombre_clics || 0}</TableCell>
                              <TableCell>{formatStatusChip(activity.statut)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Aucune interaction enregistrée pour cette campagne pour le moment.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Box>
          )}
        </Box>
      )}

      

      {/* Segments */}
      {activeTab === 3 && (
        <Box>
          <Typography variant="h5" mb={3}>Statistiques par segment</Typography>
          
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Segment</InputLabel>
            <Select 
              value={selectedSegment} 
              label="Segment" 
              onChange={(e) => setSelectedSegment(e.target.value)}
            >
              {segments.map((s) => (
                <MenuItem key={s.id} value={s.id}>{s.nom}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {segmentStats && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card>
                  <CardHeader title="Métriques du segment" />
                  <CardContent>
                    <Box>
                      <Box display="flex" justifyContent="space-between" mb={2}>
                        <Typography>Campagnes</Typography>
                        <Typography variant="h6" color="primary">
                          {segmentStats.statistiques.total_campagnes}
                        </Typography>
                      </Box>
                      <Box display="flex" justifyContent="space-between" mb={2}>
                        <Typography>Emails envoyés</Typography>
                        <Typography variant="h6" color="success">
                          {segmentStats.statistiques.total_envois}
                        </Typography>
                      </Box>
                      <Box display="flex" justifyContent="space-between" mb={2}>
                        <Typography>Ouverts</Typography>
                        <Typography variant="h6" color="info">
                          {segmentStats.statistiques.total_ouverts}
                        </Typography>
                      </Box>
                      <Box display="flex" justifyContent="space-between" mb={2}>
                        <Typography>Clics</Typography>
                        <Typography variant="h6" color="warning">
                          {segmentStats.statistiques.total_clics}
                        </Typography>
                      </Box>
                      <Box display="flex" justifyContent="space-between">
                        <Typography>Taux d'ouverture</Typography>
                        <Typography variant="h6" color="primary">
                          {segmentStats.statistiques.taux_ouverture}%
                        </Typography>
                      </Box>
                      <Box display="flex" justifyContent="space-between">
                        <Typography>Taux de clic</Typography>
                        <Typography variant="h6" color="success">
                          {segmentStats.statistiques.taux_clic}%
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={6}>
                <Card>
                  <CardHeader title="Performance par campagne" />
                  <CardContent>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Campagne</TableCell>
                            <TableCell align="right">Envoyés</TableCell>
                            <TableCell align="right">Ouverts</TableCell>
                            <TableCell align="right">Clics</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {segmentStats.performance_par_campagne.map((campagne) => (
                            <TableRow key={campagne.id}>
                              <TableCell>{campagne.titre}</TableCell>
                              <TableCell align="right">{campagne.nb_envoyes}</TableCell>
                              <TableCell align="right">{campagne.nb_ouverts}</TableCell>
                              <TableCell align="right">{campagne.nb_clics}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}
        </Box>
      )}
    </Box>
  );
};

export default Statistics; 