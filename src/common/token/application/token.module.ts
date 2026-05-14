import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { AbstractTokenService } from '@/common/token/application/core/abstract-token.service';
import { TokenCacheOutboundPortService } from '@/common/token/application/ports/outbound/token-cache-outbound-port.service';
import { TokenService } from '@/common/token/application/services/token.service';
import { TokenCacheRedisOutboundAdapterService } from '@/common/token/infrastructure/persistence/in-memory/redis/token-cache-redis-outbound-adapter.service';
import { TOKEN_REDIS_CLIENT } from '@/common/token/token.constants';

const readFirst = (configService: ConfigService, keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = configService.get<string | number>(key);
    if (value !== undefined && value !== null && value !== '') {
      return String(value);
    }
  }

  return undefined;
};

const readNumber = (configService: ConfigService, keys: string[], fallback: number): number => {
  const value = readFirst(configService, keys);
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
};

@Global()
@Module({
  providers: [
    {
      provide: TOKEN_REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): Redis => {
        const redisUrl = readFirst(configService, ['REDIS_URL', 'redisUrl']);

        if (redisUrl) {
          return new Redis(redisUrl, { lazyConnect: true });
        }

        return new Redis({
          host: readFirst(configService, ['REDIS_HOST', 'redisHost']) || '127.0.0.1',
          port: readNumber(configService, ['REDIS_PORT', 'redisPort'], 6379),
          password: readFirst(configService, ['REDIS_PASSWORD', 'redisPassword']),
          db: readNumber(configService, ['REDIS_DB', 'redisDb'], 0),
          lazyConnect: true,
        });
      },
    },
    {
      provide: TokenCacheOutboundPortService,
      useClass: TokenCacheRedisOutboundAdapterService,
    },
    {
      provide: AbstractTokenService,
      useClass: TokenService,
    },
  ],
  exports: [AbstractTokenService],
})
export class TokenModule {}
