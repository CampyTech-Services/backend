import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AdminController } from './presenters/controllers/admin.controller';
import { AdminService } from './application/services/admin.service';
import { AdminInboundPortService } from './application/ports/inbound/admin-inbound-port.service';
import { AdminInfrastructureModule } from './infrastructure/admin-infrastructure.module';
import { AdminAuthGuard } from '@/modules/auth/guards';
import { PrismaService } from '@/prisma/prisma.service';

@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || configService.get<string>('jwtSecret') || 'change-me',
        signOptions: {
          expiresIn: (configService.get<string>('JWT_EXPIRES_IN') || configService.get<string>('jwtExpiresIn') || '1h') as any,
        },
      }),
    }),
    AdminInfrastructureModule,
  ],
  controllers: [AdminController],
  providers: [{ provide: AdminInboundPortService, useClass: AdminService }, PrismaService, AdminAuthGuard],
  exports: [{ provide: AdminInboundPortService, useClass: AdminService }],
})
export class AdminModule {}
