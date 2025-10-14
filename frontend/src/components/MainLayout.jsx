import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  Box, Drawer, List, ListItem, ListItemIcon, ListItemText, Toolbar, Typography, IconButton, Divider, Button, Tooltip
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import ContactsIcon from '@mui/icons-material/Contacts';
import LabelIcon from '@mui/icons-material/Label';
import GroupWorkIcon from '@mui/icons-material/GroupWork';
import EmailIcon from '@mui/icons-material/Email';
import BarChartIcon from '@mui/icons-material/BarChart';
import CakeIcon from '@mui/icons-material/Cake';
import ArticleIcon from '@mui/icons-material/Article';
import PeopleIcon from '@mui/icons-material/People';

const expandedWidth = 220;
const collapsedWidth = 88;

const navItems = [
  { label: 'Dashboard', path: '/', icon: <BarChartIcon /> },
  { label: 'Contacts', path: '/contacts', icon: <ContactsIcon /> },
  { label: 'Tags', path: '/tags', icon: <LabelIcon /> },
  { label: 'Segments', path: '/segments', icon: <GroupWorkIcon /> },
  { label: 'Campagnes', path: '/campagnes', icon: <EmailIcon /> },
  { label: 'Statistiques', path: '/statistics', icon: <BarChartIcon /> },
  { label: 'Anniversaires', path: '/birthdays', icon: <CakeIcon /> },
  { label: 'Modèles d’email', path: '/templates', icon: <ArticleIcon /> },
];

const adminNav = { label: 'Utilisateurs', path: '/users', icon: <PeopleIcon /> };

const MainLayout = ({ children }) => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [expanded, setExpanded] = React.useState(true);

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  const handleToggleExpand = () => setExpanded((e) => !e);
  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const drawerContent = (
    <Box display="flex" flexDirection="column" height="100%">
      <Toolbar sx={{ px: 2, justifyContent: 'space-between' }}>
        <Box display="flex" alignItems="center" gap={1} sx={{ cursor: 'pointer', overflow: 'hidden' }} onClick={() => navigate('/') }>
          <Box component="img" src="/logo.svg" alt="Pylon Pyx" sx={{ height: 28 }} />
          {expanded && (
            <Typography variant="subtitle1" fontWeight={700} noWrap>Pylon Pyx</Typography>
          )}
        </Box>
        <IconButton size="small" onClick={handleToggleExpand} aria-label={expanded ? 'Réduire' : 'Agrandir'}>
          {expanded ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        </IconButton>
      </Toolbar>
      <Divider />
      <List sx={{ px: expanded ? 1 : 0.5, pt: 1, pb: 0, flexGrow: 1 }}>
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <ListItem
              button
              key={item.path}
              component={Link}
              to={item.path}
              selected={active}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                minHeight: 44,
                px: expanded ? 1.5 : 1,
                '&.Mui-selected': { bgcolor: 'action.selected' },
                '&:hover': { bgcolor: 'action.hover' }
              }}
            >
              <ListItemIcon sx={{ minWidth: 0, mr: expanded ? 1.5 : 0, justifyContent: 'center' }}>
                {expanded ? item.icon : (
                  <Tooltip title={item.label} placement="right">
                    <Box display="inline-flex">{item.icon}</Box>
                  </Tooltip>
                )}
              </ListItemIcon>
              {expanded && <ListItemText primary={item.label} />}
            </ListItem>
          );
        })}
        {user?.role === 'admin' && (
          <ListItem
            button
            key={adminNav.path}
            component={Link}
            to={adminNav.path}
            selected={location.pathname === adminNav.path}
            sx={{ borderRadius: 1.5, mb: 0.5, minHeight: 44, px: expanded ? 1.5 : 1, '&.Mui-selected': { bgcolor: 'action.selected' }, '&:hover': { bgcolor: 'action.hover' } }}
          >
            <ListItemIcon sx={{ minWidth: 0, mr: expanded ? 1.5 : 0, justifyContent: 'center' }}>
              {expanded ? adminNav.icon : (
                <Tooltip title={adminNav.label} placement="right">
                  <Box display="inline-flex">{adminNav.icon}</Box>
                </Tooltip>
              )}
            </ListItemIcon>
            {expanded && <ListItemText primary={adminNav.label} />}
          </ListItem>
        )}
      </List>
      <Divider />
      <Box p={expanded ? 2 : 1} display="flex" justifyContent={expanded ? 'flex-start' : 'center'}>
        {expanded ? (
          <Box width="100%">
            <Typography variant="body2">Connecté en tant que :</Typography>
            <Typography variant="subtitle2" noWrap>{user?.nom || user?.email}</Typography>
            <Button fullWidth variant="outlined" color="secondary" size="small" sx={{ mt: 1 }} onClick={handleLogout}>
              Déconnexion
            </Button>
          </Box>
        ) : (
          <Tooltip title={user?.nom || user?.email || ''} placement="right">
            <IconButton color="secondary" onClick={handleLogout} aria-label="Quitter">
              <ExitToAppIcon />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <Box
        component="nav"
        sx={{ width: { sm: expanded ? expandedWidth : collapsedWidth }, flexShrink: { sm: 0 } }}
        aria-label="navigation principale"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: expandedWidth }
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: expanded ? expandedWidth : collapsedWidth,
              overflowX: 'hidden'
            }
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{ flexGrow: 1, p: 3, width: { sm: `calc(100% - ${expanded ? expandedWidth : collapsedWidth}px)` } }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

export default MainLayout; 