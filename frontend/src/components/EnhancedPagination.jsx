import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Select,
  MenuItem,
  TextField,
  IconButton,
  Tooltip,
  Paper,
  Stack,
  Divider
} from '@mui/material';
import {
  FirstPage,
  LastPage,
  NavigateBefore,
  NavigateNext,
  KeyboardArrowLeft,
  KeyboardArrowRight
} from '@mui/icons-material';

const EnhancedPagination = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  loading = false
}) => {
  const [jumpToPage, setJumpToPage] = useState('');

  // Calculate display range
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 7;
    
    if (totalPages <= maxVisiblePages) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Smart pagination for large numbers
      if (currentPage <= 4) {
        // Near start: show 1,2,3,4,5,...,last
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        // Near end: show 1,...,last-4,last-3,last-2,last-1,last
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // Middle: show 1,...,current-1,current,current+1,...,last
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  const handleJumpToPage = () => {
    const page = parseInt(jumpToPage);
    if (page >= 1 && page <= totalPages) {
      onPageChange(page);
      setJumpToPage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleJumpToPage();
    }
  };

  const pageNumbers = getPageNumbers();

  return (
    <Paper 
      elevation={2} 
      sx={{ 
        p: 2, 
        mt: 2, 
        borderRadius: 2,
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
        {/* Left side - Info and page size */}
        <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            Affichage {startItem}-{endItem} sur {totalItems} contacts
          </Typography>
          
          <Divider orientation="vertical" flexItem />
          
          <Box display="flex" alignItems="center" gap={1}>
            <Typography variant="body2" color="text.secondary">
              Par page:
            </Typography>
            <Select
              value={pageSize}
              onChange={(e) => onPageSizeChange(e.target.value)}
              size="small"
              sx={{ minWidth: 80, bgcolor: 'white' }}
              disabled={loading}
            >
              <MenuItem value={25}>25</MenuItem>
              <MenuItem value={50}>50</MenuItem>
              <MenuItem value={100}>100</MenuItem>
              <MenuItem value={200}>200</MenuItem>
            </Select>
          </Box>
        </Box>

        {/* Right side - Navigation */}
        <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
          {/* Jump to page */}
          <Box display="flex" alignItems="center" gap={1}>
            <Typography variant="body2" color="text.secondary">
              Aller à:
            </Typography>
            <TextField
              size="small"
              value={jumpToPage}
              onChange={(e) => setJumpToPage(e.target.value)}
              onKeyPress={handleKeyPress}
              sx={{ width: 60, bgcolor: 'white' }}
              disabled={loading}
            />
            <Button
              size="small"
              variant="outlined"
              onClick={handleJumpToPage}
              disabled={loading || !jumpToPage}
              sx={{ minWidth: 'auto', px: 1 }}
            >
              OK
            </Button>
          </Box>

          <Divider orientation="vertical" flexItem />

          {/* Navigation buttons */}
          <Stack direction="row" spacing={0.5}>
            {/* First page */}
            <Tooltip title="Première page">
              <IconButton
                onClick={() => onPageChange(1)}
                disabled={currentPage <= 1 || loading}
                size="small"
                sx={{ 
                  bgcolor: 'white',
                  '&:hover': { bgcolor: '#e3f2fd' },
                  '&:disabled': { bgcolor: '#f5f5f5' }
                }}
              >
                <FirstPage fontSize="small" />
              </IconButton>
            </Tooltip>

            {/* Previous page */}
            <Tooltip title="Page précédente">
              <IconButton
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1 || loading}
                size="small"
                sx={{ 
                  bgcolor: 'white',
                  '&:hover': { bgcolor: '#e3f2fd' },
                  '&:disabled': { bgcolor: '#f5f5f5' }
                }}
              >
                <NavigateBefore fontSize="small" />
              </IconButton>
            </Tooltip>

            {/* Page numbers */}
            {pageNumbers.map((page, index) => (
              <React.Fragment key={index}>
                {page === '...' ? (
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      px: 1, 
                      py: 0.5, 
                      display: 'flex', 
                      alignItems: 'center',
                      color: 'text.secondary'
                    }}
                  >
                    ...
                  </Typography>
                ) : (
                  <Button
                    variant={currentPage === page ? "contained" : "outlined"}
                    onClick={() => onPageChange(page)}
                    disabled={loading}
                    size="small"
                    sx={{
                      minWidth: 40,
                      bgcolor: currentPage === page ? 'primary.main' : 'white',
                      color: currentPage === page ? 'white' : 'text.primary',
                      '&:hover': {
                        bgcolor: currentPage === page ? 'primary.dark' : '#e3f2fd'
                      }
                    }}
                  >
                    {page}
                  </Button>
                )}
              </React.Fragment>
            ))}

            {/* Next page */}
            <Tooltip title="Page suivante">
              <IconButton
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= totalPages || loading}
                size="small"
                sx={{ 
                  bgcolor: 'white',
                  '&:hover': { bgcolor: '#e3f2fd' },
                  '&:disabled': { bgcolor: '#f5f5f5' }
                }}
              >
                <NavigateNext fontSize="small" />
              </IconButton>
            </Tooltip>

            {/* Last page */}
            <Tooltip title="Dernière page">
              <IconButton
                onClick={() => onPageChange(totalPages)}
                disabled={currentPage >= totalPages || loading}
                size="small"
                sx={{ 
                  bgcolor: 'white',
                  '&:hover': { bgcolor: '#e3f2fd' },
                  '&:disabled': { bgcolor: '#f5f5f5' }
                }}
              >
                <LastPage fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>
      </Stack>

      {/* Page info */}
      <Box display="flex" justifyContent="center" mt={1}>
        <Typography variant="caption" color="text.secondary">
          Page {currentPage} sur {totalPages} • {totalItems.toLocaleString()} contacts au total
        </Typography>
      </Box>
    </Paper>
  );
};

export default EnhancedPagination;


