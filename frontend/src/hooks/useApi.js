import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../api/client'

export default function useApi(path, { method = 'GET', params, body, enabled = true } = {}) {
  const [attempt, setAttempt] = useState(0)
  const paramsKey = JSON.stringify(params || {})
  const bodyKey = JSON.stringify(body)
  const requestKey = JSON.stringify({ path, method, paramsKey, bodyKey, enabled, attempt })
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!enabled) return undefined

    const controller = new AbortController()
    apiRequest(path, {
      method,
      params: JSON.parse(paramsKey),
      body: bodyKey === undefined ? undefined : JSON.parse(bodyKey),
      signal: controller.signal,
    })
      .then((data) => setResult({ requestKey, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setResult({ requestKey, data: null, error })
        }
      })

    return () => controller.abort()
  }, [path, method, paramsKey, bodyKey, enabled, attempt, requestKey])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  const currentResult = enabled && result?.requestKey === requestKey ? result : null
  return {
    data: currentResult?.data ?? null,
    error: currentResult?.error ?? null,
    loading: enabled && !currentResult,
    retry,
  }
}
