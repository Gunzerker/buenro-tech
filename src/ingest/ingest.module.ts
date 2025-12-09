import { Module } from '@nestjs/common';
import { IngestService } from './ingest.service';
import { IngestController } from './ingest.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { IngestDocument, IngestDocumentSchema } from 'src/models/ingest.schema';
import { DataDocument, DataDocumentSchema } from 'src/models/data.schema';
import { Queue } from 'bullmq';

const connection = {
  host: 'localhost',
  port: 6379,
};

export const IngestQueueProvider = {
  provide: 'INGEST_QUEUE',
  useFactory: () => {
    return new Queue('ingest', { connection });
  },
};

@Module({
  imports: [MongooseModule.forFeature([{ name: IngestDocument.name, schema: IngestDocumentSchema } , { name: DataDocument.name, schema: DataDocumentSchema }])],
  controllers: [IngestController],
  providers: [IngestService,IngestQueueProvider],
  exports:[IngestQueueProvider]
})
export class IngestModule {}
