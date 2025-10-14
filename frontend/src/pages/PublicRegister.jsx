import React, { useState } from 'react';
import { Box, Container, Paper, Stepper, Step, StepLabel, TextField, Button, Typography, MenuItem, Select, FormControl, InputLabel, Alert } from '@mui/material';
import api from '../api/axios';

const steps = ['Identité', 'Coordonnées', 'Préférences'];

export default function PublicRegister() {
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    prenom: '',
    nom: '',
    email: '',
    telephone: '',
    sexe: '',
    nationalite: '',
    type_client: '',
    entreprise: '',
  });

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const next = () => setActiveStep(s => Math.min(s + 1, steps.length - 1));
  const back = () => setActiveStep(s => Math.max(s - 1, 0));

  const handleSubmit = async () => {
    setError(''); setSuccess(''); setLoading(true);
    try {
      await api.post('/contacts/public', {
        prenom: form.prenom,
        nom: form.nom,
        email: form.email,
        telephone: form.telephone,
        sexe: form.sexe,
        nationalite: form.nationalite,
        type_client: form.type_client,
        entreprise: form.type_client === 'entreprise' ? form.entreprise : '',
        actif: true
      });
      setSuccess('Inscription réussie ! Merci.');
      setActiveStep(steps.length - 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ p: 3, borderRadius: 3 }}>
        <Typography variant="h5" gutterBottom>Inscription Contact</Typography>
        <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
          {steps.map(label => <Step key={label}><StepLabel>{label}</StepLabel></Step>)}
        </Stepper>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
        {activeStep === 0 && (
          <Box>
            <TextField fullWidth label="Prénom" name="prenom" value={form.prenom} onChange={handleChange} margin="normal" required />
            <TextField fullWidth label="Nom" name="nom" value={form.nom} onChange={handleChange} margin="normal" required />
            <FormControl fullWidth margin="normal">
              <InputLabel>Sexe</InputLabel>
              <Select label="Sexe" name="sexe" value={form.sexe} onChange={handleChange}>
                <MenuItem value="">Non précisé</MenuItem>
                <MenuItem value="Homme">Homme</MenuItem>
                <MenuItem value="Femme">Femme</MenuItem>
                <MenuItem value="Autre">Autre</MenuItem>
              </Select>
            </FormControl>
          </Box>
        )}
        {activeStep === 1 && (
          <Box>
            <TextField fullWidth label="Email" type="email" name="email" value={form.email} onChange={handleChange} margin="normal" required />
            <TextField fullWidth label="Téléphone" name="telephone" value={form.telephone} onChange={handleChange} margin="normal" />
            <TextField fullWidth label="Nationalité" name="nationalite" value={form.nationalite} onChange={handleChange} margin="normal" />
          </Box>
        )}
        {activeStep === 2 && (
          <Box>
            <FormControl fullWidth margin="normal">
              <InputLabel>Type de client</InputLabel>
              <Select label="Type de client" name="type_client" value={form.type_client} onChange={handleChange}>
                <MenuItem value="">Non précisé</MenuItem>
                <MenuItem value="membre">Membre</MenuItem>
                <MenuItem value="entreprise">Entreprise</MenuItem>
              </Select>
            </FormControl>
            {form.type_client === 'entreprise' && (
              <TextField fullWidth label="Entreprise" name="entreprise" value={form.entreprise} onChange={handleChange} margin="normal" />
            )}
          </Box>
        )}
        <Box display="flex" justifyContent="space-between" mt={2}>
          <Button disabled={activeStep === 0 || loading} onClick={back}>Précédent</Button>
          {activeStep < steps.length - 1 ? (
            <Button variant="contained" onClick={next} disabled={loading || (activeStep === 0 && (!form.prenom.trim() || !form.nom.trim())) || (activeStep === 1 && !form.email.trim())}>Suivant</Button>
          ) : (
            <Button variant="contained" onClick={handleSubmit} disabled={loading || !form.email.trim()}>Envoyer</Button>
          )}
        </Box>
      </Paper>
    </Container>
  );
}
