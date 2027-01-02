import { useState } from 'react'
import { apiRequest } from '../api/client'
import Icon from '../components/Icon'
import RequestState from '../components/RequestState'
import useApi from '../hooks/useApi'

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

function initialValue(feature) {
  if (feature.type === 'categorical') return feature.options?.[0] ?? ''
  return feature.default ?? feature.min ?? ''
}

function ModelSummary({ info }) {
  const forest = info.models?.find((item) => item.model === 'Random Forest')
  if (!forest) return null

  return (
    <section className="model-summary panel" aria-label="Model evaluation">
      <div>
        <div className="section-title-group">
          <span className="section-icon"><Icon name="model" /></span>
          <div>
            <p className="eyebrow">Held-out test results</p>
            <h2>Random Forest</h2>
          </div>
        </div>
        <p className="model-summary-note">{info.train_size?.toLocaleString('en-US')} training rows · {info.test_size?.toLocaleString('en-US')} test rows</p>
      </div>
      <div className="model-metrics">
        <div><span>Typical absolute error (MAE)</span><strong>{currency.format(forest.mae)}</strong></div>
        <div><span>Root mean squared error</span><strong>{currency.format(forest.rmse)}</strong></div>
        <div><span>Test R²</span><strong>{(forest.r2 * 100).toFixed(1)}%</strong></div>
      </div>
      <p className="chart-caption">Evaluation metrics are not a confidence interval for an individual prediction.</p>
    </section>
  )
}

function PredictionForm({ info }) {
  const [values, setValues] = useState({})
  const [prediction, setPrediction] = useState(null)
  const [requestError, setRequestError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const features = info.input_features || []

  function updateValue(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setPrediction(null)
    setRequestError('')
  }

  async function submitPrediction(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return

    const formData = new FormData(event.currentTarget)
    const payload = Object.fromEntries(features.map((feature) => {
      const value = formData.get(feature.name)
      return [feature.name, feature.type === 'categorical' ? value : Number(value)]
    }))

    setSubmitting(true)
    setPrediction(null)
    setRequestError('')
    try {
      setPrediction(await apiRequest('/predict', { method: 'POST', body: payload }))
    } catch (error) {
      setRequestError(error.message || 'The salary estimate could not be calculated. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="prediction-layout">
      <form className="prediction-form panel" onSubmit={submitPrediction}>
        <div className="prediction-form-heading">
          <div className="section-title-group">
            <span className="section-icon"><Icon name="briefcase" /></span>
            <div>
              <p className="eyebrow">Model inputs</p>
              <h2>Describe the role</h2>
            </div>
          </div>
          <span className="model-type-tag">Regression · USD</span>
        </div>
        <p className="prediction-intro">
          Fields are generated from the loaded model’s training features. Category choices and numeric bounds come from the API.
        </p>
        <div className="prediction-fields">
          {features.map((feature) => {
            const value = values[feature.name] ?? initialValue(feature)
            const helper = feature.type === 'integer' && feature.training_range
              ? `Training data range: ${feature.training_range.min}–${feature.training_range.max}`
              : null
            return (
              <label className="prediction-field" key={feature.name}>
                <span>{feature.label}</span>
                {feature.type === 'categorical' ? (
                  <select
                    name={feature.name}
                    value={value}
                    onChange={(event) => updateValue(feature.name, event.target.value)}
                    required={feature.required}
                  >
                    {feature.options.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                ) : (
                  <input
                    name={feature.name}
                    type="number"
                    value={value}
                    min={feature.min}
                    max={feature.max}
                    step={feature.type === 'integer' ? 1 : 'any'}
                    onChange={(event) => updateValue(feature.name, event.target.value)}
                    required={feature.required}
                  />
                )}
                {helper && <small>{helper}</small>}
                {feature.min !== undefined && feature.max !== undefined && (
                  <small>Accepted input: {feature.min}–{feature.max}</small>
                )}
              </label>
            )
          })}
        </div>
        {requestError && <p className="prediction-error" role="alert">{requestError}</p>}
        <button className="prediction-submit" type="submit" disabled={submitting || !features.length}>
          {submitting ? 'Estimating salary…' : 'Estimate salary'} <span aria-hidden="true">→</span>
        </button>
      </form>

      <aside className="prediction-result-column">
        <section className={`prediction-result panel${prediction ? ' has-prediction' : ''}`} aria-live="polite">
          <div className="section-title-group">
            <span className="section-icon"><Icon name="salary" /></span>
            <div>
              <p className="eyebrow">Model output</p>
              <h2>{info.target?.label || 'Predicted salary'}</h2>
            </div>
          </div>
          {prediction ? (
            <>
              <strong className="prediction-value">{currency.format(prediction.predicted_salary_usd)}</strong>
              <span className="prediction-unit">per year · {info.target?.unit || 'USD'}</span>
              <p className="prediction-note">{prediction.note}</p>
            </>
          ) : (
            <p className="prediction-placeholder">Your model estimate will appear here after you submit the role details.</p>
          )}
          <p className="prediction-disclaimer">
            This is a regression estimate, not a probability or confidence score.
          </p>
        </section>
        <ModelSummary info={info} />
      </aside>
    </div>
  )
}

export default function PredictPage() {
  const modelInfo = useApi('/model-info')

  return (
    <section className="page-section prediction-page" aria-label="Salary prediction">
      <RequestState loading={modelInfo.loading} error={modelInfo.error} retry={modelInfo.retry}>
        {modelInfo.data && <PredictionForm info={modelInfo.data} />}
      </RequestState>
    </section>
  )
}
