import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { PrismaService } from '@/prisma/prisma.service';
import { AdminFinanceController } from './presenters/controllers/admin-finance.controller';
import { FinanceService } from './application/services/finance.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminFinanceController],
  providers: [FinanceService, PrismaService],
})
export class FinanceModule {}
