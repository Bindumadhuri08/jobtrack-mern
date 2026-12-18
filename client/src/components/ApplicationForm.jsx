import { useState } from 'react';
import FormField from './FormField.jsx';
import Alert from './Alert.jsx';
import { STATUSES, WORK_MODES } from '../constants.js';
import { validateApplication } from '../utils/validation.js';
import { getErrorMessage, getFieldErrors } from '../api/http.js';
import { todayInput } from '../utils/dates.js';

// A function (not a constant) so "today" is computed when the form opens.
export const emptyApplication = () => ({
  company: '',
  position: '',
  status: 'applied',
  location: '',
  workMode: 'onsite',
  jobUrl: '',
  appliedDate: todayInput(),
  followUpDate: '',
  salary: '',
  notes: '',
});

/**
 * Shared by "Add" and "Edit".
 * onSubmit(values) must return a promise; if it rejects with an API error,
 * field errors from the server are shown next to the matching inputs.
 */
export default function ApplicationForm({ initialValues, onSubmit, submitLabel = 'Save', onCancel }) {
  const [values, setValues] = useState(() => initialValues || emptyApplication());
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    // Clear a field's error as soon as the user edits it.
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const clientErrors = validateApplication(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <Alert>{formError}</Alert>

      <div className="form__grid">
        <FormField label="Company *" name="company" value={values.company} onChange={handleChange} error={errors.company} maxLength={100} autoFocus />
        <FormField label="Position *" name="position" value={values.position} onChange={handleChange} error={errors.position} maxLength={100} />

        <FormField label="Status" name="status" as="select" value={values.status} onChange={handleChange} error={errors.status}>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </FormField>
        <FormField label="Work mode" name="workMode" as="select" value={values.workMode} onChange={handleChange} error={errors.workMode}>
          {WORK_MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </FormField>
        <FormField label="Salary" name="salary" type="number" value={values.salary} onChange={handleChange} error={errors.salary} min={0} hint="0 if not applicable" />

        <FormField label="Location" name="location" value={values.location} onChange={handleChange} error={errors.location} maxLength={100} />
        <FormField label="Job URL" name="jobUrl" type="url" placeholder="https://" value={values.jobUrl} onChange={handleChange} error={errors.jobUrl} />

        <FormField label="Applied on" name="appliedDate" type="date" value={values.appliedDate} onChange={handleChange} error={errors.appliedDate} />
        <FormField
          label="Follow up on"
          name="followUpDate"
          type="date"
          value={values.followUpDate}
          onChange={handleChange}
          error={errors.followUpDate}
          min={values.appliedDate || undefined}
          hint="Shows on the dashboard when it is due"
        />
      </div>

      <FormField
        label="Notes"
        name="notes"
        as="textarea"
        rows={4}
        value={values.notes}
        onChange={handleChange}
        error={errors.notes}
        hint={`${values.notes.length}/2000`}
        maxLength={2000}
      />

      <div className="form__actions">
        {onCancel && (
          <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
