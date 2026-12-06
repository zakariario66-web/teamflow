import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ReportPage from './ReportPage';

const { listTasks, logout } = vi.hoisted(() => ({
  listTasks: vi.fn(),
  logout: vi.fn(),
}));

vi.mock('../api/tasks', () => ({ listTasks }));
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ logout }) }));

describe('ReportPage', () => {
  beforeEach(() => {
    listTasks.mockResolvedValue([]);
    logout.mockReset();
  });

  it('shows total and completed counts from fetched tasks', async () => {
    listTasks.mockResolvedValue([
      { id: 1, assignedTo: 'Alex', status: 'Done' },
      { id: 2, assignedTo: 'Alex', status: 'In Progress' },
      { id: 3, assignedTo: 'Blair', status: 'Done' },
    ]);

    render(
      <MemoryRouter>
        <ReportPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Alex' })).toBeInTheDocument();
    expect(screen.getByText('This report summarizes task counts only. There is no activity_log table yet for a true contribution history.')).toBeInTheDocument();

    const alexCard = screen.getByRole('heading', { name: 'Alex' }).closest('article');
    const alexStats = within(alexCard);
    expect(alexStats.getByText('Total assigned tasks').parentElement)
      .toHaveTextContent('2');
    expect(alexStats.getByText('Completed (Done)').parentElement)
      .toHaveTextContent('1');
    expect(screen.getByRole('heading', { name: 'Blair' }).closest('article'))
      .toHaveTextContent('1');
  });
});
