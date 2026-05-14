import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/auth.module';
import { PrismaService } from '@/prisma/prisma.service';
import { CampusInfoScraperService } from './application/services/campusinfo-scraper.service';
import { AdminScraperController } from './presenters/controllers/admin-scraper.controller';

@Module({
  imports: [AuthModule],
  controllers: [AdminScraperController],
  providers: [CampusInfoScraperService, PrismaService],
  exports: [CampusInfoScraperService],
})
export class ScraperModule {}
