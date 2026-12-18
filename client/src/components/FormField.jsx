/**
 * Label + input + error message, wired for accessibility:
 * the input gets aria-invalid and points to its error with aria-describedby.
 * Pass `as="select"` or `as="textarea"` for other controls.
 */
export default function FormField({ label, name, error, as: Control = 'input', children, hint, ...props }) {
  const id = `field-${name}`;
  const errorId = `${id}-error`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...props}
      >
        {children}
      </Control>
      {hint && !error && <small className="field__hint">{hint}</small>}
      {error && (
        <small id={errorId} className="field__error">
          {error}
        </small>
      )}
    </div>
  );
}
