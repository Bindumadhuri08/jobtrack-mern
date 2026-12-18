import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ApplicationForm from '../components/ApplicationForm.jsx';

describe('ApplicationForm', () => {
  it('shows required-field errors and does not submit an empty form', async () => {
    const onSubmit = vi.fn();
    render(<ApplicationForm onSubmit={onSubmit} submitLabel="Add" />);

    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getByText('Company is required')).toBeInTheDocument();
    expect(screen.getByText('Position is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Company *')).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the entered values', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ApplicationForm onSubmit={onSubmit} submitLabel="Add" />);

    await userEvent.type(screen.getByLabelText('Company *'), 'Frigga Cloud');
    await userEvent.type(screen.getByLabelText('Position *'), 'Intern');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'interview');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ company: 'Frigga Cloud', position: 'Intern', status: 'interview' }),
    );
  });

  it('shows field errors returned by the API next to the input', async () => {
    const apiError = {
      response: {
        status: 400,
        data: { error: { message: 'Validation failed', details: [{ field: 'jobUrl', message: 'Job URL is not allowed' }] } },
      },
    };
    const onSubmit = vi.fn().mockRejectedValue(apiError);
    render(<ApplicationForm onSubmit={onSubmit} submitLabel="Add" />);

    await userEvent.type(screen.getByLabelText('Company *'), 'X');
    await userEvent.type(screen.getByLabelText('Position *'), 'Y');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Job URL is not allowed')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Validation failed');
    expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled();
  });
});
