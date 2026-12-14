import { Prisma, PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

async function seedInitialAdmin() {
    try {
        const username = process.env.ADMIN_USERNAME?.trim();
        const password = process.env.ADMIN_PASSWORD;

        if (!username || !password) {
            throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD must be set.');
        }

        if (password.length < 6) {
            throw new Error('ADMIN_PASSWORD must be at least 6 characters.');
        }

        const existingUsers = await prisma.users.count();
        if (existingUsers > 0) {
            throw new Error('Refusing to seed: an account already exists.');
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const email = process.env.ADMIN_EMAIL?.trim() || null;
        const fullName = process.env.ADMIN_FULL_NAME?.trim() || null;

        const admin = await prisma.$transaction(
            async (transaction) => {
                const userCount = await transaction.users.count();
                if (userCount > 0) {
                    throw new Error('Refusing to seed: an account already exists.');
                }

                return transaction.users.create({
                    data: {
                        Id: randomUUID(),
                        Username: username,
                        PasswordHash: passwordHash,
                        Role: 'admin',
                        IsActive: true,
                        CreatedAt: new Date(),
                        UpdatedAt: new Date(),
                        FullName: fullName,
                        Email: email,
                    },
                    select: {
                        Id: true,
                        Username: true,
                        Role: true,
                    },
                });
            },
            { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );

        console.log(`Created initial ${admin.Role} account "${admin.Username}".`);
    } finally {
        await prisma.$disconnect();
    }
}

seedInitialAdmin().catch((error: unknown) => {
    console.error(
        'Admin seed failed:',
        error instanceof Error ? error.message : error,
    );
    process.exitCode = 1;
});
