import { Suspense, lazy } from 'react'

const TrackerDashboard = lazy(async () => {
  const module = await import('@/modules/tracker')
  return { default: module.TrackerDashboard }
})
const App = () => (
  <Suspense fallback={null}>
    <TrackerDashboard />
  </Suspense>
)

export default App
