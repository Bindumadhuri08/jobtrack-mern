import { describe, it, expect } from 'vitest';
import { validateApplication, validateRegister } from '../utils/validation.js';

const base = { company: 'A', position: 'B', jobUrl: '', appliedDate: '2026-12-10', followUpDate: '', notes: '' };

describe('validateApplication', () => {
  it('accepts a valid application', () => {
    expect(validateApplication(base)).toEqual({});
  });

  it('rejects a non-http URL and a follow-up before the applied date', () => {
    const errors = validateApplication({ ...base, jobUrl: 'javascript:alert(1)', followUpDate: '2026-12-01' });
    expect(Object.keys(errors).sort()).toEqual(['followUpDate', 'jobUrl']);
  });
});

describe('validateRegister', () => {
  it('requires a letter and a number in the password and matching confirmation', () => {
    const errors = validateRegister({ name: 'Asha', email: 'a@b.co', password: 'abcdefgh', confirmPassword: 'x' });
    expect(errors.password).toMatch(/letter and a number/);
    expect(errors.confirmPassword).toBe('Passwords do not match');
  });
});
