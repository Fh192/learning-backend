import { faker } from '@faker-js/faker';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  MembershipRole,
  PrismaClient,
  TaskPriority,
  TaskStatus,
  type Prisma,
} from '../src/generated/prisma/client.js';
import * as argon2 from 'argon2'

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

// Stable UUIDs in a dedicated namespace let createMany skip existing seed rows.
function seedId(entity: number, index: number) {
  return `7a5cf10a-0000-800${entity}-8000-${String(index).padStart(12, '0')}`;
}

async function seed(db: Prisma.TransactionClient) {
  faker.seed(42);
  const now = new Date();
  const users = await Promise.all(Array.from({ length: 1000 }, async (_, i) => ({
    id: seedId(1, i),
    name: faker.person.fullName(),
    email: `taskflow-seed-${i}@example.test`,
    passwordHash: await argon2.hash(`password_${i}`)
  })));
  const workspaces = Array.from({ length: 100 }, (_, i) => ({
    id: seedId(2, i),
    name: faker.company.name(),
  }));

  await db.user.createMany({ data: users, skipDuplicates: true });
  await db.workspace.createMany({ data: workspaces, skipDuplicates: true });

  const memberships: Prisma.MembershipCreateManyInput[] = [];
  const projects: Prisma.ProjectCreateManyInput[] = [];

  for (const { id: workspaceId } of workspaces) {
    const members = faker.helpers.arrayElements(users, 50);
    for (const [i, user] of members.entries()) {
      const role =
        i === 0
          ? MembershipRole.OWNER
          : faker.datatype.boolean(0.1)
            ? MembershipRole.ADMIN
            : MembershipRole.MEMBER;
      memberships.push({
        id: seedId(3, memberships.length),
        workspaceId,
        userId: user.id,
        role,
      });
    }

    for (let i = 0; i < 10; i++) {
      projects.push({
        id: seedId(4, projects.length),
        workspaceId,
        name: faker.commerce.productName(),
        description: faker.commerce.productDescription(),
      });
    }
  }

  await db.membership.createMany({ data: memberships, skipDuplicates: true });
  await db.project.createMany({ data: projects, skipDuplicates: true });

  const memberIds = new Map<string, string[]>();
  for (const { workspaceId, userId } of await db.membership.findMany({
    where: { workspaceId: { in: workspaces.map((w) => w.id) } },
    select: { workspaceId: true, userId: true },
    orderBy: { id: 'asc' },
  })) {
    if (!memberIds.has(workspaceId)) memberIds.set(workspaceId, []);
    memberIds.get(workspaceId)!.push(userId);
  }

  // Each batch covers one workspace, with 1,000 tasks and 3,000 comments.
  for (const [index, workspace] of workspaces.entries()) {
    const ids = memberIds.get(workspace.id)!;
    const randomMember = () => faker.helpers.arrayElement(ids);
    const tasks: Prisma.TaskCreateManyInput[] = [];
    const comments: Prisma.CommentCreateManyInput[] = [];

    for (const project of projects.filter(
      (p) => p.workspaceId === workspace.id,
    )) {
      for (let i = 0; i < 100; i++) {
        const taskIndex = index * 1000 + tasks.length;
        const taskId = seedId(5, taskIndex);
        const createdAt = faker.date.recent({ days: 180, refDate: now });
        const deletedAt = faker.datatype.boolean(0.15)
          ? faker.date.between({ from: createdAt, to: now })
          : null;

        tasks.push({
          id: taskId,
          projectId: project.id!,
          creatorId: randomMember(),
          assigneeId: randomMember(),
          title: faker.lorem.words(5),
          status: faker.helpers.enumValue(TaskStatus),
          priority: faker.helpers.enumValue(TaskPriority),
          createdAt,
          updatedAt: deletedAt ?? createdAt,
          dueDate: faker.date.soon({ days: 90, refDate: createdAt }),
          deletedAt,
        });

        for (let j = 0; j < 3; j++) {
          const date = faker.date.between({
            from: createdAt,
            to: deletedAt ?? now,
          });
          comments.push({
            id: seedId(6, taskIndex * 3 + j),
            taskId,
            authorId: randomMember(),
            content: faker.lorem.sentence(),
            createdAt: date,
            updatedAt: date,
          });
        }
      }
    }

    await db.task.createMany({ data: tasks, skipDuplicates: true });
    await db.comment.createMany({ data: comments, skipDuplicates: true });
  }
}

try {
  await prisma.$transaction(seed, { timeout: 600_000 });
  console.log('Taskflow seed completed');
} finally {
  await prisma.$disconnect();
}
