import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { applicationsApi } from '../api/applicationsApi.js';
import { getErrorMessage } from '../api/http.js';
import ApplicationForm from '../components/ApplicationForm.jsx';
import Spinner from '../components/Spinner.jsx';
import Alert from '../components/Alert.jsx';
import { toDateInput } from '../utils/dates.js';

/** Turn an API record into form values (dates as YYYY-MM-DD, never null). */
const toFormValues = (a) => ({
  company: a.company,
  position: a.position,
  status: a.status,
  location: a.location || '',
  workMode: a.workMode || 'onsite',
  jobUrl: a.jobUrl || '',
  appliedDate: toDateInput(a.appliedDate),
  followUpDate: toDateInput(a.followUpDate),
  salary: a.salary || '',
  notes: a.notes || '',
});

/** /applications/new and /applications/:id/edit share this page. */
export default function ApplicationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [initialValues, setInitialValues] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    applicationsApi
      .get(id)
      .then((application) => !cancelled && setInitialValues(toFormValues(application)))
      .catch((error) => !cancelled && setLoadError(getErrorMessage(error)));
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  const handleSubmit = async (values) => {
    if (isEdit) await applicationsApi.update(id, values);
    else await applicationsApi.create(values);
    navigate('/applications');
  };

  return (
    <section className="narrow">
      <h1>{isEdit ? 'Edit application' : 'Add application'}</h1>
      {loadError && <Alert>{loadError}</Alert>}
      {isEdit && !initialValues && !loadError && <Spinner label="Loading application" />}
      {(!isEdit || initialValues) && (
        <ApplicationForm
          initialValues={initialValues || undefined}
          onSubmit={handleSubmit}
          onCancel={() => navigate(-1)}
          submitLabel={isEdit ? 'Save changes' : 'Add application'}
        />
      )}
    </section>
  );
}
