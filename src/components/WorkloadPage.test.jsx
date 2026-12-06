import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import WorkloadPage from './WorkloadPage';

const { listTasks, logout } = vi.hoisted(() => ({
  listTasks: vi.fn(),
  logout: vi.fn(),
}));

vi.mock('../api/tasks', () => ({ listTasks }));
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ logout }) }));

describe('WorkloadPage', () => {
  beforeEach(() => {
    listTasks.mockResolvedValue([]);
    logout.mockReset();
  });

  it('counts fetched assignments and flags a clearly higher workload', async () => {
    listTasks.mockResolvedValue([
      { id: 1, assignedTo: 'Alex' },
      { id: 2, assignedTo: 'Alex' },
      { id: 3, assignedTo: 'Alex' },
      { id: 4, assignedTo: 'Alex' },
      { id: 5, assignedTo: 'Blair' },
      { id: 6, assignedTo: 'Blair' },
    ]);

    render(
      <MemoryRouter>
        <WorkloadPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('4 tasks · Higher load')).toBeInTheDocument();
    expect(screen.getByText('2 tasks')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Alex assigned task load' }))
      .toHaveAttribute('aria-valuenow', '100');
    expect(screen.getByRole('progressbar', { name: 'Blair assigned task load' }))
      .toHaveAttribute('aria-valuenow', '50');
  });
});
