import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TaskCard from './TaskCard';

describe('TaskCard', () => {
  it('renders the task details and current status', () => {
    const task = {
      id: 12,
      title: 'Prepare kickoff',
      description: 'Draft the agenda',
      assignedTo: 'Alex',
      status: 'In Progress',
      priority: 'High',
      dueDate: '2026-03-01',
    };

    render(
      <TaskCard
        task={task}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Prepare kickoff' })).toBeInTheDocument();
    expect(screen.getByText('Draft the agenda')).toBeInTheDocument();
    expect(screen.getByText('Assigned to: Alex')).toBeInTheDocument();
    expect(screen.getByRole('time')).toHaveAttribute('dateTime', '2026-03-01');
    expect(screen.getByLabelText('Move Prepare kickoff to')).toHaveValue('In Progress');
    expect(screen.getByRole('button', { name: 'Drag Prepare kickoff' })).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
  });
});
