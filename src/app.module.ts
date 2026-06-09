import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './modules/auth/auth.module';
import { EventsModule } from './common/events';
import { PERSISTENCE_DRIVERS } from './common/constants';
import { BlogModule } from './modules/blog/blog.module';
import { CommentModule } from './modules/comment/comment.module';
import { TagModule } from './modules/tag/tag.module';
import { CategoryModule } from './modules/category/category.module';
import { SentryModule } from '@sentry/nestjs/setup';
import { APP_FILTER } from '@nestjs/core';
import { SentryGlobalFilter } from '@sentry/nestjs/setup';
import { LoggerModule } from './common/logger';
import { NotificationModule } from './common/notification';
import { RestModule } from './common/rest';
import { AdminModule } from './modules/admin/admin.module';
import { FinanceModule } from './modules/finance/finance.module';
import { HealthController } from './health.controller';
import { ScraperModule } from './modules/scraper/scraper.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { CourseModule } from './modules/course/course.module';
import { PaymentModule } from './modules/payment';
import { StudentPortalModule } from './modules/student-portal';
import { StudentPlatformModule } from './modules/student-platform/student-platform.module';
import { BlockWebDavMiddleware } from './common/middleware/block-autobot.middleware';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    AuthModule,
    ConfigModule.forRoot({}),
    SentryModule.forRoot(),
    EventsModule,
    BlogModule,
    CommentModule,
    TagModule,
    CategoryModule,
    LoggerModule.registerAsync({
      useFactory: () => ({
        json: false,
        appName: 'campytech-backend',
      }),
    }),
    RestModule.register({ isGlobal: true }),
    NotificationModule,
    BullModule.forRoot({
      connection: { host: process.env.REDIS_HOST, port: parseInt(process.env.REDIS_PORT) },
    }),
    AdminModule,
    FinanceModule,
    ScraperModule,
    FeedbackModule,
    CourseModule,

    StudentPlatformModule,
    StudentPortalModule,
    PaymentModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: SentryGlobalFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(BlockWebDavMiddleware).forRoutes('*');
  }
}
