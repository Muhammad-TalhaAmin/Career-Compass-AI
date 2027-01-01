import { useMemo, useState } from 'react'
import { FiltersContext } from './filters'
import useApi from '../hooks/useApi'

export function FiltersProvider({ children }) {
  const options = useApi('/options')
  const [filters, setFilters] = useState({
    country: '',
    job_role: '',
    experience_level: '',
    year: '',
  })
  const value = useMemo(
    () => ({ ...options, filters, setFilters }),
    [options, filters],
  )

  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>
}
