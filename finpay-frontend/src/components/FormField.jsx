import { Children, cloneElement, isValidElement } from 'react'

function FormField({ id, label, icon, error, hint, children }) {
  const describedBy = [
    hint && !error ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ].filter(Boolean).join(' ') || undefined
  const fieldChildren = Children.map(children, (child) => {
    if (!isValidElement(child) || child.type !== 'input') return child
    return cloneElement(child, {
      'aria-describedby': describedBy,
      'aria-invalid': Boolean(error),
      'aria-required': true,
    })
  })

  return (
    <div className={`form-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-control">
        <span className="field-icon">{icon}</span>
        {fieldChildren}
      </div>
      {hint && !error && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  )
}

export default FormField
