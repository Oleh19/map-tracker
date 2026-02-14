import { Box, Button, Paper, Stack, TextField, Typography } from '@mui/material'
import type { FormEvent } from 'react'

import { AUTH_KEY_MIN_LENGTH, toNormalizedAuthKey } from '@/modules/tracker/model/constants'

type AuthKeyFormProps = {
  readonly value: string
  readonly errorMessage: string | null
  readonly onChange: (value: string) => void
  readonly onSubmit: () => void
}

const ROOT_BOX_SX = {
  width: '100%',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  p: { xs: 2, sm: 3 },
} as const

const FORM_PAPER_SX = {
  width: '100%',
  maxWidth: 420,
  p: { xs: 2.5, sm: 3 },
} as const

const FORM_STACK_SX = { width: '100%' } as const

export const AuthKeyForm = ({
  value,
  errorMessage,
  onChange,
  onSubmit,
}: AuthKeyFormProps) => {
  const normalizedValue = toNormalizedAuthKey(value)
  const isDisabled = normalizedValue.length < AUTH_KEY_MIN_LENGTH

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isDisabled) {
      return
    }
    onSubmit()
  }

  return (
    <Box sx={ROOT_BOX_SX}>
      <Paper component="form" onSubmit={handleSubmit} sx={FORM_PAPER_SX}>
        <Stack spacing={2} sx={FORM_STACK_SX}>
          <Typography variant="h5">Map Tracker</Typography>
          <Typography variant="body2" color="text.secondary">
            Enter your unique key to authorize and load live objects
          </Typography>
          <TextField
            label="Authorization Key"
            value={value}
            onChange={event => onChange(event.target.value)}
            error={Boolean(errorMessage)}
            helperText={errorMessage ?? `Minimum ${AUTH_KEY_MIN_LENGTH} symbols`}
            autoComplete="off"
            spellCheck={false}
            fullWidth
          />
          <Button type="submit" variant="contained" disabled={isDisabled} fullWidth>
            Authorize
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}
