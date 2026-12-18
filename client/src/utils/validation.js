// Client-side checks give instant feedback. They mirror the server rules
// (server/src/validators), but the server stays the source of truth.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns { field: message } - empty object means valid. */
export function validateApplication(values) {
  const errors = {};
  if (!values.company.trim()) errors.company = 'Company is required';
  else if (values.company.trim().length > 100) errors.company = 'Company is too long';
  if (!values.position.trim()) errors.position = 'Position is required';
  else if (values.position.trim().length > 100) errors.position = 'Position is too long';
  if (values.jobUrl.trim() && !/^https?:\/\/\S+$/i.test(values.jobUrl.trim())) {
    errors.jobUrl = 'Job URL must start with http:// or https://';
  }
  
  if (values.appliedDate && values.followUpDate && values.followUpDate < values.appliedDate) {
    errors.followUpDate = 'Follow-up date cannot be before the applied date';
  }
  if (values.salary !== undefined && values.salary !== '' && (isNaN(values.salary) || values.salary < 0)) {
    errors.salary = 'Salary must be a non-negative number';
  }
  if (values.notes.length > 2000) errors.notes = 'Notes must be at most 2000 characters';
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must contain a letter and a number';
  }
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}
