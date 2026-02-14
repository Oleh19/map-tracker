import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import {
  Alert,
  AppBar,
  Box,
  Chip,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material'
import { observer } from 'mobx-react-lite'
import { useMemo } from 'react'

import { createTrackerApi } from '@/modules/tracker/api/trackerApi'
import { useTracker } from '@/modules/tracker/hooks/useTracker'
import { POLLING_INTERVAL_MS } from '@/modules/tracker/model/constants'
import { selectObjectsList, selectTrackerStats } from '@/modules/tracker/model/selectors'
import type { TrackerStats } from '@/modules/tracker/model/selectors'
import type { TrackerStatus } from '@/modules/tracker/model/types'
import { createTrackerStore } from '@/modules/tracker/state/trackerStore'
import { AuthKeyForm } from '@/modules/tracker/ui/AuthKeyForm'
import { TrackerMap } from '@/modules/tracker/ui/TrackerMap'

type MetricChip = {
  readonly key: string
  readonly label: string
  readonly color?: 'success' | 'warning'
}

type TrackerMetricsBarProps = {
  readonly metricChips: readonly MetricChip[]
  readonly status: TrackerStatus
}
type StatusChipConfig = {
  readonly label: string
  readonly color: 'default' | 'info' | 'success' | 'error'
}

const ROOT_BOX_SX = {
  width: '100%',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
} as const

const TOOLBAR_SX = {
  gap: { xs: 1, sm: 1.5 },
  flexWrap: 'wrap',
  alignItems: 'center',
  py: { xs: 0.5, sm: 1 },
  px: { xs: 1, sm: 2 },
} as const

const TITLE_SX = {
  flexGrow: { xs: 0, sm: 1 },
  minWidth: { xs: 'auto', sm: 180 },
  fontSize: { xs: '1.1rem', sm: '1.25rem' },
  width: { xs: '100%', sm: 'auto' },
  mb: { xs: 0.5, sm: 0 },
} as const

const METRICS_STACK_SX = {
  width: { xs: '100%', sm: 'auto' },
  flexWrap: 'wrap',
  rowGap: 0.5,
  justifyContent: { xs: 'flex-start', sm: 'flex-end' },
  flexGrow: { xs: 1, sm: 0 },
} as const

const METRIC_CHIP_SX = {
  minWidth: { xs: 'auto', sm: 112 },
  height: { xs: 24, sm: 32 },
  fontSize: { xs: '0.7rem', sm: '0.8125rem' },
  '& .MuiChip-label': {
    fontVariantNumeric: 'tabular-nums',
    px: { xs: 1, sm: 1.5 },
  },
} as const

const TOTAL_CHIP_SX = {
  minWidth: { xs: 'auto', sm: 112 },
  height: { xs: 24, sm: 32 },
  fontSize: { xs: '0.7rem', sm: '0.8125rem' },
  backgroundColor: '#000',
  color: '#fff',
  '& .MuiChip-label': {
    fontVariantNumeric: 'tabular-nums',
    color: '#fff',
    px: { xs: 1, sm: 1.5 },
  },
} as const

const STATUS_CHIP_SX = {
  minWidth: { xs: 'auto', sm: 126 },
  height: { xs: 24, sm: 32 },
  fontSize: { xs: '0.7rem', sm: '0.8125rem' },
  '& .MuiChip-label': {
    fontVariantNumeric: 'tabular-nums',
    px: { xs: 1, sm: 1.5 },
  },
} as const

const LOGOUT_BUTTON_SX = {
  p: { xs: 0.5, sm: 1 },
} as const

const ERROR_ALERT_SX = { borderRadius: 0 } as const
const MAP_CONTAINER_SX = { width: '100%', flex: 1 } as const

const STATUS_CHIP_CONFIG_BY_STATUS: Readonly<Record<TrackerStatus, StatusChipConfig>> = {
  idle: { label: 'Status: idle', color: 'default' },
  loading: { label: 'Status: loading', color: 'info' },
  ready: { label: 'Status: ready', color: 'success' },
  error: { label: 'Status: error', color: 'error' },
}

const createMetricChips = (stats: TrackerStats): readonly MetricChip[] => [
  { key: 'total', label: `Total: ${stats.total}` },
  { key: 'active', label: `Active: ${stats.active}`, color: 'success' },
  { key: 'lost', label: `Lost: ${stats.lost}`, color: 'warning' },
]

const TrackerMetricsBar = ({ metricChips, status }: TrackerMetricsBarProps) => {
  const statusChipConfig = STATUS_CHIP_CONFIG_BY_STATUS[status]
  return (
    <>
      <Stack direction="row" spacing={1} sx={METRICS_STACK_SX}>
        {metricChips.map(chip => (
          <Chip
            key={chip.key}
            size="small"
            color={chip.color}
            label={chip.label}
            sx={chip.key === 'total' ? TOTAL_CHIP_SX : METRIC_CHIP_SX}
          />
        ))}
      </Stack>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: { xs: '100%', sm: 'auto' } }}>
        <Chip
          size="small"
          color={statusChipConfig.color}
          label={statusChipConfig.label}
          sx={STATUS_CHIP_SX}
        />
      </Box>
    </>
  )
}

const TrackerDashboardView = () => {
  const store = useMemo(() => createTrackerStore(), [])
  const api = useMemo(() => createTrackerApi(), [])
  const objectsById = store.objectsById
  const stats = useMemo(() => selectTrackerStats(objectsById), [objectsById])
  const metricChips = useMemo(() => createMetricChips(stats), [stats])
  const objects = useMemo(() => selectObjectsList(objectsById), [objectsById])

  useTracker({
    store,
    api,
    pollingIntervalMs: POLLING_INTERVAL_MS,
  })

  if (!store.isAuthorized) {
    return (
      <AuthKeyForm
        value={store.authKey}
        errorMessage={store.errorMessage}
        onChange={store.setAuthKey}
        onSubmit={store.authorize}
      />
    )
  }

  return (
    <Box sx={ROOT_BOX_SX}>
      <AppBar position="static">
        <Toolbar sx={TOOLBAR_SX}>
          <Typography variant="h6" sx={TITLE_SX}>
            Object Tracking
          </Typography>
          <TrackerMetricsBar metricChips={metricChips} status={store.status} />
          <IconButton color="inherit" onClick={store.logout} aria-label="Logout" sx={LOGOUT_BUTTON_SX}>
            <LogoutRoundedIcon sx={{ fontSize: { xs: '1.2rem', sm: '1.5rem' } }} />
          </IconButton>
        </Toolbar>
      </AppBar>

      {store.errorMessage ? (
        <Alert severity="error" sx={ERROR_ALERT_SX}>
          {store.errorMessage}
        </Alert>
      ) : null}

      <Box sx={MAP_CONTAINER_SX}>
        <TrackerMap objects={objects} />
      </Box>
    </Box>
  )
}

export const TrackerDashboard = observer(TrackerDashboardView)
