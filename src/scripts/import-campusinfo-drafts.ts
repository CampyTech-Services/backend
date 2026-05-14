import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';
import { CampusInfoScraperService } from '@/modules/scraper/application/services/campusinfo-scraper.service';

function readArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}

async function main() {
  const authorId = readArg('authorId') || process.env.CAMPUSINFO_IMPORT_AUTHOR_ID;
  const limit = Number(readArg('limit') || process.env.CAMPUSINFO_IMPORT_LIMIT || 10);
  const categoryId = readArg('categoryId') || process.env.CAMPUSINFO_IMPORT_CATEGORY_ID;
  const sourceUrl = readArg('sourceUrl') || process.env.CAMPUSINFO_IMPORT_SOURCE_URL;

  if (!authorId) {
    throw new Error('CAMPUSINFO_IMPORT_AUTHOR_ID or --authorId=<admin-id> is required');
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const scraper = app.get(CampusInfoScraperService);
    const result = await scraper.importDrafts({
      authorId,
      limit,
      categoryId,
      sourceUrl,
    });

    console.log(JSON.stringify(result, null, 2));
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
