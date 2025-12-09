import { Module } from '@nestjs/common';
import { DbModule } from './common/db.module';
import { IngestModule } from './ingest/ingest.module';

@Module({
  imports: [DbModule, IngestModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
