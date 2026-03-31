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
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';

import AutorenewIcon from '@mui/icons-material/Autorenew';

const expandedWidth = 260; // Slightly wider for Mailchimp feel
const collapsedWidth = 80;

const navItems = [
  { label: 'Dashboard', path: '/', icon: <BarChartIcon /> },
  { label: 'Audience', path: '/contacts', icon: <ContactsIcon /> }, // "Audience" is a Mailchimp term
  { label: 'Tags', path: '/tags', icon: <LabelIcon /> },
  { label: 'Segments', path: '/segments', icon: <GroupWorkIcon /> },
  { label: 'Audience Health', path: '/health', icon: <AutoFixHighIcon /> },
  { label: 'Campaigns', path: '/campagnes', icon: <EmailIcon /> },
  { label: 'Automations', path: '/automations', icon: <AutorenewIcon /> },
];

const adminNav = { label: 'Admin Users', path: '/users', icon: <PeopleIcon /> };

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
    <Box display="flex" flexDirection="column" height="100%" sx={{ bgcolor: '#3b3f44', color: '#FFFFFF' }}>
      <Toolbar sx={{ px: 3, py: 4, justifyContent: 'space-between' }}>
        <Box display="flex" alignItems="center" gap={2} sx={{ cursor: 'pointer', overflow: 'hidden' }} onClick={() => navigate('/') }>
          <Box component="img" src="/logo.svg" alt="Pylon Pyx" sx={{ height: 32, filter: 'brightness(0) invert(1)' }} />
          {expanded && (
            <Typography variant="h6" sx={{ fontFamily: 'Georgia, serif', color: '#0a84d6' }}>Pylon Pyx</Typography>
          )}
        </Box>
      </Toolbar>
      
      <List sx={{ px: 2, flexGrow: 1 }}>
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
                borderRadius: 0,
                mb: 1,
                minHeight: 48,
                px: 2,
                color: '#FFFFFF !important',
                bgcolor: active ? '#0a84d6 !important' : 'transparent',
                '&:hover': { bgcolor: active ? '#0a84d6' : 'rgba(255,255,255,0.1)' },
                '& .MuiListItemIcon-root': { color: '#FFFFFF', minWidth: 40 },
                '& .MuiListItemText-primary': { color: '#FFFFFF', fontWeight: active ? 700 : 500 }
              }}
            >
              <ListItemIcon>
                {expanded ? item.icon : (
                  <Tooltip title={item.label} placement="right">
                    <Box display="inline-flex">{item.icon}</Box>
                  </Tooltip>
                )}
              </ListItemIcon>
              {expanded && <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 15 }} />}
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
            sx={{
              borderRadius: 0,
              mb: 1,
              minHeight: 48,
              px: 2,
              color: '#FFFFFF !important',
              bgcolor: location.pathname === adminNav.path ? '#0a84d6 !important' : 'transparent',
              '&:hover': { bgcolor: location.pathname === adminNav.path ? '#0a84d6' : 'rgba(255,255,255,0.1)' },
              '& .MuiListItemIcon-root': { color: '#FFFFFF', minWidth: 40 },
              '& .MuiListItemText-primary': { color: '#FFFFFF', fontWeight: 600 }
            }}
          >
            <ListItemIcon>
              {expanded ? adminNav.icon : (
                <Tooltip title={adminNav.label} placement="right">
                  <Box display="inline-flex">{adminNav.icon}</Box>
                </Tooltip>
              )}
            </ListItemIcon>
            {expanded && <ListItemText primary={adminNav.label} primaryTypographyProps={{ fontSize: 15 }} />}
          </ListItem>
        )}
      </List>

      <Box p={3} sx={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        {expanded ? (
          <Box>
            <Typography variant="caption" sx={{ color: '#bfc9cf', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Account</Typography>
            <Typography variant="subtitle2" noWrap sx={{ mt: 0.5, mb: 2, color: '#FFFFFF' }}>{user?.nom || user?.email}</Typography>
            <Button 
              fullWidth 
              variant="contained" 
              color="secondary" 
              size="small" 
              onClick={handleLogout}
              sx={{ border: 'none', '&:hover': { border: 'none' } }}
            >
              Sign Out
            </Button>
          </Box>
        ) : (
          <Tooltip title="Sign Out" placement="right">
            <IconButton sx={{ color: '#FFFFFF' }} onClick={handleLogout}>
              <ExitToAppIcon />
            </IconButton>
          </Tooltip>
        )}
        <IconButton 
          onClick={handleToggleExpand} 
          sx={{ color: '#FFFFFF', mt: 2, mx: 'auto', display: 'flex' }}
        >
          {expanded ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        </IconButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#FFFFFF' }}>
      <Box
        component="nav"
        sx={{ width: { sm: expanded ? expandedWidth : collapsedWidth }, flexShrink: { sm: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          PaperProps={{ sx: { bgcolor: '#3b3f44', borderRight: 'none' } }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: expandedWidth, border: 'none' }
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          PaperProps={{ sx: { bgcolor: '#3b3f44', borderRight: 'none' } }}
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: expanded ? expandedWidth : collapsedWidth,
              overflowX: 'hidden',
              border: 'none'
            }
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{ 
          flexGrow: 1, 
          p: { xs: 2, sm: 4, md: 6 }, // More whitespace
          width: { sm: `calc(100% - ${expanded ? expandedWidth : collapsedWidth}px)` },
          maxWidth: '1600px', // Prevent too wide layouts
          mx: 'auto'
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

export default MainLayout; 