import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TaskForm from './TaskForm';

describe('TaskForm', () => {
  it('requires a title and assignee and rejects whitespace-only values', () => {
    const onSave = vi.fn();
    const { container } = render(<TaskForm onSave={onSave} onCancel={vi.fn()} />);
    const title = screen.getByLabelText('Task title');
    const assignee = screen.getByLabelText('Assigned to');

    expect(title).toBeRequired();
    expect(assignee).toBeRequired();

    fireEvent.change(title, { target: { value: '   ' } });
    fireEvent.change(assignee, { target: { value: 'Alex' } });
    fireEvent.submit(container.querySelector('form'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a task title and an assignee.',
    );
    expect(onSave).not.toHaveBeenCalled();
  });

  it('trims required values before saving a valid task', () => {
    const onSave = vi.fn();
    const { container } = render(<TaskForm onSave={onSave} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Task title'), {
      target: { value: '  Draft report  ' },
    });
    fireEvent.change(screen.getByLabelText('Assigned to'), {
      target: { value: ' Alex ' },
    });
    fireEvent.submit(container.querySelector('form'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Draft report',
        assignedTo: 'Alex',
      }),
    );
  });
});
