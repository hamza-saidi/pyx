import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Switch, CircularProgress, 
  Alert, Tooltip as MuiTooltip, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, MenuItem, Select, InputLabel, FormControl, IconButton
} from '@mui/material';
import {
  Cake as CakeIcon,
  Autorenew as AutorenewIcon,
  Add as AddIcon,
  DeleteOutline as DeleteIcon,
  FlashOn as FlashOnIcon,
  Label as LabelIcon,
  Email as EmailIcon
} from '@mui/icons-material';
import axios from '../api/axios';

const AutomationCard = ({ automation, onToggle, onDelete }) => {
  const [toggling, setToggling] = useState(false);

  const handleToggle = async (e) => {
    const newStatus = e.target.checked;
    setToggling(true);
    await onToggle(automation.id, newStatus);
    setToggling(false);
  };

  const getIcon = (type) => {
    switch(type) {
      case 'birthday': return <CakeIcon sx={{ color: '#0a84d6', fontSize: 32 }} />;
      default: return <AutorenewIcon sx={{ color: '#0a84d6', fontSize: 32 }} />;
    }
  };

  const getDescription = (auto) => {
    if (auto.type === 'birthday') {
      return "Send a 'Happy Birthday' email automatically every morning at 8:00 AM to contacts with the 'Membre VIP' tag whose birthday is today.";
    }
    
    // Custom automation description
    try {
      const c = typeof auto.config === 'string' ? JSON.parse(auto.config) : auto.config;
      let desc = '';
      if (c.trigger === 'contact_added') desc += 'When a new contact is added';
      else if (c.trigger === 'tag_added') desc += `When the tag '${c.condition}' is added`;
      return desc + ', automatically send the selected template.';
    } catch(e) {
      return "Custom background automation.";
    }
  };

  return (
    <Card sx={{ 
      border: '1px solid',
      borderColor: automation.actif ? '#0a84d6' : '#bfc9cf',
      borderRadius: 2,
      transition: 'all 0.3s ease',
      boxShadow: automation.actif ? '0 4px 12px rgba(10, 132, 214, 0.1)' : 'none',
      cursor: 'default',
      position: 'relative',
      overflow: 'visible'
    }}>
      {automation.type === 'custom' && (
        <IconButton 
          size="small" 
          onClick={() => onDelete(automation.id)}
          sx={{ position: 'absolute', top: -12, right: -12, bgcolor: 'error.main', color: 'white', '&:hover': { bgcolor: 'error.dark' }, boxShadow: 2 }}
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      )}

      <CardContent sx={{ p: 4, display: 'flex', flexDirection: 'column', height: '100%' }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box display="flex" alignItems="center" gap={2}>
            <Box sx={{ p: 1.5, borderRadius: '50%', bgcolor: 'rgba(10, 132, 214, 0.08)' }}>
              {getIcon(automation.type)}
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>{automation.nom}</Typography>
              <Typography variant="body2" color={automation.actif ? "success.main" : "text.secondary"} sx={{ fontWeight: 500 }}>
                {automation.actif ? "Active" : "Inactive"}
              </Typography>
            </Box>
          </Box>
          <MuiTooltip title={automation.actif ? "Turn Off" : "Turn On"}>
             <Switch 
                checked={automation.actif} 
                onChange={handleToggle} 
                disabled={toggling}
                color="primary"
             />
          </MuiTooltip>
        </Box>
        
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2, flexGrow: 1, lineHeight: 1.6 }}>
          {getDescription(automation)}
        </Typography>

        {automation.type === 'birthday' && automation.config && automation.config.tagFilter && (
            <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid #eee' }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: '#8a9298', letterSpacing: 0.5 }}>
                TARGET TAG
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {automation.config.tagFilter}
              </Typography>
            </Box>
        )}
      </CardContent>
    </Card>
  );
};

const Automations = () => {
  const [automations, setAutomations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Builder State
  const [openBuilder, setOpenBuilder] = useState(false);
  const [tags, setTags] = useState([]);
  const [templates, setTemplates] = useState([]);
  
  const [nom, setNom] = useState('');
  const [trigger, setTrigger] = useState('contact_added');
  const [condition, setCondition] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchAutomations = async () => {
    try {
      const res = await axios.get('/automations');
      setAutomations(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load automations.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const [tRes, tempRes] = await Promise.all([
        axios.get('/tags'),
        axios.get('/templates')
      ]);
      setTags(tRes.data);
      setTemplates(tempRes.data);
    } catch(e) {
      console.error("Failed to load tags or templates");
    }
  };

  useEffect(() => {
    fetchAutomations();
    fetchDependencies();
  }, []);

  const handleToggle = async (id, actif) => {
    try {
      await axios.put(`/automations/${id}/toggle`, { actif });
      setAutomations(automations.map(a => a.id === id ? { ...a, actif } : a));
    } catch (err) {
      alert("Failed to toggle automation status.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this automation?")) return;
    try {
      await axios.delete(`/automations/${id}`);
      setAutomations(automations.filter(a => a.id !== id));
    } catch (err) {
      alert("Failed to delete automation.");
    }
  };

  const handleSaveCustom = async () => {
    if (!nom || !templateId || (trigger === 'tag_added' && !condition)) {
      alert("Please fill in all required fields.");
      return;
    }

    setSaving(true);
    try {
      const config = {
        trigger,
        condition: trigger === 'tag_added' ? condition : null,
        action_template_id: templateId
      };

      const res = await axios.post('/automations', { nom, config });
      setAutomations([...automations, res.data]);
      setOpenBuilder(false);
      
      // Reset form
      setNom(''); setTrigger('contact_added'); setCondition(''); setTemplateId('');
    } catch(err) {
      alert(err.response?.data?.message || 'Failed to save automation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={6}>
        <Box>
          <Typography variant="h3" sx={{ fontFamily: 'Georgia, serif', mb: 1 }}>
            Customer Journeys
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Set up automatic rules to communicate with your audience instantly.
          </Typography>
        </Box>
        <Button 
          variant="contained" 
          startIcon={<AddIcon />} 
          onClick={() => setOpenBuilder(true)}
          sx={{ px: 3, py: 1.5, borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
        >
          Create Automation
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 4 }}>{error}</Alert>}

      {loading ? (
        <Box display="flex" justifyContent="center" py={10}>
          <CircularProgress />
        </Box>
      ) : automations.length === 0 ? (
        <Box textAlign="center" py={10} sx={{ border: '1px dashed #bfc9cf', borderRadius: 2 }}>
          <Typography color="text.secondary">No automations configured yet.</Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {automations.map((automation) => (
            <Grid item xs={12} sm={6} md={4} key={automation.id}>
              <AutomationCard automation={automation} onToggle={handleToggle} onDelete={handleDelete} />
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={openBuilder} onClose={() => setOpenBuilder(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontFamily: 'Georgia, serif', pb: 1 }}>Build Customer Journey</DialogTitle>
        <DialogContent dividers>
          <Box display="flex" flexDirection="column" gap={3} pt={1}>
            <TextField 
              label="Journey Name" 
              placeholder="e.g., Welcome New Members"
              fullWidth 
              value={nom} 
              onChange={e => setNom(e.target.value)} 
            />

            <Box sx={{ p: 2, bgcolor: '#f4f6f8', borderRadius: 2, border: '1px solid #e0e6eb' }}>
              <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: 'text.secondary' }}>
                 <FlashOnIcon fontSize="small" /> TRIGGER (When this happens...)
              </Typography>
              <FormControl fullWidth size="small">
                <Select value={trigger} onChange={e => setTrigger(e.target.value)}>
                  <MenuItem value="contact_added">When a new contact is added to Audience</MenuItem>
                  <MenuItem value="tag_added">When a specific Tag is applied to a contact</MenuItem>
                </Select>
              </FormControl>
              
              {trigger === 'tag_added' && (
                <FormControl fullWidth size="small" sx={{ mt: 2 }}>
                  <InputLabel>Select Target Tag</InputLabel>
                  <Select 
                    value={condition} 
                    onChange={e => setCondition(e.target.value)}
                    label="Select Target Tag"
                  >
                    {tags.map(t => (
                      <MenuItem key={t.id} value={t.nom}>{t.nom}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </Box>

            <Box sx={{ p: 2, bgcolor: '#f4f6f8', borderRadius: 2, border: '1px solid #e0e6eb' }}>
              <Typography variant="subtitle2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: 'text.secondary' }}>
                 <EmailIcon fontSize="small" /> ACTION (Do this...)
              </Typography>
              <FormControl fullWidth size="small">
                <InputLabel>Send Email Template</InputLabel>
                <Select 
                  value={templateId} 
                  onChange={e => setTemplateId(e.target.value)}
                  label="Send Email Template"
                >
                  {templates.map(t => (
                    <MenuItem key={t.id} value={t.id}>{t.nom}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenBuilder(false)} color="inherit">Cancel</Button>
          <Button onClick={handleSaveCustom} variant="contained" disabled={saving}>
            {saving ? 'Saving...' : 'Activate Automation'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Automations;
