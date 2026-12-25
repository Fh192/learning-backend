import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { TasksService } from './tasks.service.js';

function setup() {
  const task = {
    findMany: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    update: vi.fn(),
    updateManyAndReturn: vi.fn().mockResolvedValue([{ id: 'task' }]),
    create: vi.fn(),
  };
  const project = { findFirst: vi.fn() };
  const service = new TasksService({ task, project } as unknown as PrismaService);
  return { service, task, project };
}

const member = { project: { workspace: { memberships: { some: { userId: 'user' } } } } };
const manager = {
  project: { workspace: { memberships: { some: {
    userId: 'user', role: { in: ['ADMIN', 'OWNER'] },
  } } } },
};
const editors = [{ creatorId: 'user', ...member }, manager];

describe('TasksService access filters', () => {
  it('scopes deleted tasks to managed workspaces even without projectId', async () => {
    const { service, task } = setup();
    await service.findAll({ deleted: true }, 'user');
    expect(task.findMany.mock.calls[0][0].where).toMatchObject({
      deletedAt: { not: null }, ...manager,
    });
  });

  it('requires current membership even for the creator deleting a task', async () => {
    const { service, task } = setup();
    await service.delete('task', 'user');
    expect(task.update.mock.calls[0][0].where).toEqual({
      id: 'task', deletedAt: null, OR: editors,
    });
  });

  it('restricts restore to managers and deleted tasks', async () => {
    const { service, task } = setup();
    await service.restore('task', 'user');
    expect(task.update.mock.calls[0][0].where).toEqual({
      id: 'task', deletedAt: { not: null }, ...manager,
    });
  });

  it('allows the current assignee to change status alone', async () => {
    const { service, task } = setup();
    await service.update('task', { status: 'DONE', title: undefined }, 'user');
    expect(task.updateManyAndReturn.mock.calls[0][0].where).toEqual({
      id: 'task', deletedAt: null, OR: [...editors, { assigneeId: 'user', ...member }],
    });
  });

  it.each([{ title: 'new' }, { assigneeId: null }, { dueDate: null }])(
    'denies an assignee a mixed status patch with %o',
    async extra => {
      const { service, task } = setup();
      task.updateManyAndReturn.mockResolvedValue([]);
      task.findUniqueOrThrow.mockResolvedValue({ id: 'task' });
      await expect(service.update('task', { status: 'DONE', ...extra }, 'user'))
        .rejects.toThrow(ForbiddenException);
      expect(task.updateManyAndReturn.mock.calls[0][0].where.OR).toEqual(editors);
      expect(task.updateManyAndReturn).toHaveBeenCalledTimes(1);
    },
  );

  it('checks the new assignee independently of the editor', async () => {
    const { service, task } = setup();
    await service.update('task', { assigneeId: 'other' }, 'user');
    expect(task.updateManyAndReturn.mock.calls[0][0].where).toEqual({
      id: 'task', deletedAt: null, OR: editors,
      project: { workspace: { memberships: { some: { userId: 'other' } } } },
    });
  });

  it('skips creation if the project does not include both users', async () => {
    const { service, task, project } = setup();
    project.findFirst.mockResolvedValue(null);
    await expect(service.create({ projectId: 'p', title: 'task', assigneeId: 'other' }, 'user'))
      .rejects.toThrow(ForbiddenException);
    expect(project.findFirst.mock.calls[0][0].where.AND).toEqual([
      member.project, { workspace: { memberships: { some: { userId: 'other' } } } },
    ]);
    expect(task.create).not.toHaveBeenCalled();
  });
});
