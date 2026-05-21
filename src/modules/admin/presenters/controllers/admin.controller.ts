import { Body, Controller, DefaultValuePipe, ForbiddenException, Get, Param, ParseIntPipe, Post, Put, Query, Req, UseGuards, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ZodValidationPipe } from '@/common/pipes/zod-validation.pipe';
import { PaginationResult } from '@/common/types';
import { AdminInboundPortService } from '@mod/admin/application/ports/inbound';
import { ChangePasswordDto, CreateAdminDto, UpdateAdminDto, UpdateAdminStatusDto, UpdateAdminVerificationDto } from '@mod/admin/application/dto';
import { Admin, isSuperAdmin } from '@mod/admin/domain';
import { changePasswordSchema, createAdminSchema, updateAdminSchema, updateAdminStatusSchema, updateAdminVerificationSchema } from '../http/zod-schema/request';
import { FileInterceptor } from '@nestjs/platform-express';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { Express } from 'express';

export interface AdminPublicResponse {
  id: string;
  name: string;
  displayName: string;
  email: string;
  shortBio?: string;
  role: string;
  profilePicture?: string;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

@Controller('admin')
@UseGuards(AdminAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminInboundPortService) {}

  @Post()
  async create(@Body(new ZodValidationPipe(createAdminSchema)) createAdminDto: CreateAdminDto, @Req() req: any): Promise<AdminPublicResponse> {
    this.assertSuperAdmin(req?.admin);
    const admin = await this.adminService.create(createAdminDto);
    return this.toPublic(admin);
  }

  @Get('me')
  async me(@Req() req: any): Promise<AdminPublicResponse> {
    const admin = await this.adminService.findById(req?.admin?.id);
    if (!admin) {
      throw new ForbiddenException('Admin account is unavailable');
    }

    return this.toPublic(admin);
  }

  @Get()
  async findAll(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number, @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number, @Req() req: any): Promise<PaginationResult<AdminPublicResponse>> {
    this.assertSuperAdmin(req?.admin);
    const result = await this.adminService.findAll(page, limit);
    return {
      ...result,
      items: result.items.map((admin) => this.toPublic(admin)),
    };
  }

  // @Get(':id')
  // async findById(@Param('id') id: string, @Req() req: any): Promise<AdminPublicResponse | null> {
  //   this.assertSelfOrSuperAdmin(req?.admin, id);
  //   const admin = await this.adminService.findById(id);
  //   return admin ? this.toPublic(admin) : null;
  // }

  @Put(':id')
  async update(@Param('id') id: string, @Body(new ZodValidationPipe(updateAdminSchema)) updateAdminDto: UpdateAdminDto, @Req() req: any): Promise<AdminPublicResponse> {
    this.assertSuperAdmin(req?.admin);
    const admin = await this.adminService.update(id, updateAdminDto);
    return this.toPublic(admin);
  }

  @Put(':id/status')
  async updateStatus(@Param('id') id: string, @Body(new ZodValidationPipe(updateAdminStatusSchema)) updateAdminStatusDto: UpdateAdminStatusDto, @Req() req: any): Promise<AdminPublicResponse> {
    this.assertSuperAdmin(req?.admin);
    const admin = await this.adminService.updateStatus(id, updateAdminStatusDto);
    return this.toPublic(admin);
  }

  @Put(':id/verify')
  async updateVerification(@Param('id') id: string, @Body(new ZodValidationPipe(updateAdminVerificationSchema)) updateAdminVerificationDto: UpdateAdminVerificationDto, @Req() req: any): Promise<AdminPublicResponse> {
    this.assertSuperAdmin(req?.admin);
    const admin = await this.adminService.updateVerification(id, updateAdminVerificationDto);
    return this.toPublic(admin);
  }

  @Put(':id/password')
  changePassword(@Param('id') id: string, @Body(new ZodValidationPipe(changePasswordSchema)) changePasswordDto: ChangePasswordDto, @Req() req: any): Promise<boolean> {
    this.assertSelfOrSuperAdmin(req?.admin, id);
    return this.adminService.changePassword(id, changePasswordDto);
  }

  @Post('upload/image')
  @UseInterceptors(FileInterceptor('image'))
  async uploadProfilePicture(@UploadedFile() file: Express.Multer.File) {
    return { data: { url: await this.adminService.uploadProfilePicture(file) } };
  }

  private assertSuperAdmin(admin?: { role?: string }): void {
    if (!isSuperAdmin(admin?.role)) {
      throw new ForbiddenException('Only a super admin can manage team roles');
    }
  }

  private assertSelfOrSuperAdmin(admin: { id?: string; role?: string } | undefined, targetAdminId: string): void {
    if (admin?.id === targetAdminId || isSuperAdmin(admin?.role)) {
      return;
    }

    throw new ForbiddenException('You can only access your own admin account');
  }

  private toPublic(admin: Admin): AdminPublicResponse {
    return {
      id: admin.id,
      name: admin.name,
      displayName: admin.displayName,
      email: admin.email,
      shortBio: admin.shortBio,
      role: admin.role,
      profilePicture: admin.profilePicture,
      isVerified: admin.isVerified,
      isActive: admin.isActive,
      createdAt: admin.createdAt,
      updatedAt: admin.updatedAt,
    };
  }
}
