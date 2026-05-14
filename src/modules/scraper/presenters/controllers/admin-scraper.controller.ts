import { Body, Controller, ForbiddenException, Post, Req, UseGuards } from '@nestjs/common';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { isSuperAdmin } from '@mod/admin/domain';
import { CampusInfoImportOptions, CampusInfoScraperService } from '../../application/services/campusinfo-scraper.service';
import { campusInfoImportSchema } from '../http/zod-schema/request/campusinfo-import.schema';

@UseGuards(AdminAuthGuard)
@Controller('admin/import')
export class AdminScraperController {
  constructor(private readonly campusInfoScraper: CampusInfoScraperService) {}

  @Post('drafts')
  importDrafts(@Body(new ZodValidationPipe(campusInfoImportSchema)) body: Omit<CampusInfoImportOptions, 'authorId'>, @Req() req: any) {
    if (!isSuperAdmin(req?.admin?.role)) {
      throw new ForbiddenException('Only a super admin can import external draft content');
    }

    return this.campusInfoScraper.importDrafts({
      ...body,
      authorId: req.admin.id,
    });
  }

  @Post('campusinfo')
  importCampusInfo(@Body(new ZodValidationPipe(campusInfoImportSchema)) body: Omit<CampusInfoImportOptions, 'authorId'>, @Req() req: any) {
    return this.importDrafts(body, req);
  }
}
