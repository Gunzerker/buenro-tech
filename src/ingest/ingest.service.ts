import { Inject, Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { IngestDocument, IngestDocumentDocument } from '../models/ingest.schema';
import * as dotenv from 'dotenv';
import { normalizeData } from './structured_generated';
import { DataDocument, DataDocumentDocument , IData } from 'src/models/data.schema';
import { Queue } from 'bullmq';
import { FetchQueryDto } from './dto/fetch-query.dto';


dotenv.config();


@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);

  constructor(
    @InjectModel(IngestDocument.name) private docModel: Model<IngestDocumentDocument>,
    @InjectModel(DataDocument.name) private dataModel: Model<DataDocumentDocument>,
    @Inject('INGEST_QUEUE') private ingestQueue: Queue
  ) {
  }


async ingestJsonFromUrl(fileUrl: string): Promise<void> {
    try {

      const webhookUrl = process.env.WEBHOOK_BASE_URL || 'http://localhost:3000';

      await this.ingestQueue.add(
        'run',
        { fileUrl, webhook: `${webhookUrl}/ingest/webhook` },
        {
          attempts: 3,
          removeOnFail: 50,
        }
      );

      this.logger.log(`Job queued successfully for URL: ${fileUrl}`);
    } catch (error) {

      throw new HttpException(
        'Failed to queue ingestion job. Please try again later.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

async getAll(filters: FetchQueryDto = {}): Promise<{
  data: IData[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  const query: any = {};

  const {
    page = 1,
    limit = 20,
    minPrice,
    maxPrice,
    priceMin,
    priceMax,
    ...restFilters
  } = filters;

  const minPriceValue = minPrice || priceMin;
  const maxPriceValue = maxPrice || priceMax;

  if (minPriceValue !== undefined || maxPriceValue !== undefined) {
    query.priceForNight = {};
    if (minPriceValue !== undefined) {
      const min = Number(minPriceValue);
      if (!isNaN(min)) {
        query.priceForNight.$gte = min;
      }
    }
    if (maxPriceValue !== undefined) {
      const max = Number(maxPriceValue);
      if (!isNaN(max)) {
        query.priceForNight.$lte = max;
      }
    }
  }

  for (const key in restFilters) {
    let value: any = restFilters[key];

    if (value === '' || value === null || value === undefined) {
      continue;
    }

    if (key === 'isAvailable') {
      if (value === 'true') query[key] = true;
      else if (value === 'false') query[key] = false;
      continue;
    }

    if (key === 'id') {
      query[key] = value;
      continue;
    }

    if (key === 'name' || key === 'city' || key === 'country' || key === 'priceSegment') {
      query[key] = { $regex: value, $options: 'i' };
      continue;
    }

    if (key === 'priceForNight' && !query.priceForNight) {
      const numValue = Number(value);
      if (!isNaN(numValue)) {
        query[key] = numValue;
      }
      continue;
    }

    query[key] = value;
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.max(1, Number(limit));

  const skip = (pageNum - 1) * limitNum;

  try {
    const [data, total] = await Promise.all([
      this.dataModel.find(query).skip(skip).limit(limitNum).lean().exec(),
      this.dataModel.countDocuments(query),
    ]);


    return {
      data,
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    };
  } catch (error) {
    throw new HttpException(
      'Failed to fetch data from database',
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

async handleWebhook(rawDataBatch: Array<{ source: string; rawData: Record<string, any> }>): Promise<void> {
    try {
      if (!Array.isArray(rawDataBatch) || rawDataBatch.length === 0) {
        throw new HttpException(
          'Invalid batch: must be a non-empty array',
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.log(`Processing batch of ${rawDataBatch.length} records`);

      try {
        await this.docModel.insertMany(rawDataBatch, { ordered: false });
      } catch (error) {
          throw error;
        }

      const normalizedData: IData[] = [];
      rawDataBatch.forEach((element, index) => {
        try {
          const normalized = normalizeData(element.rawData);
          normalizedData.push(normalized);
        } catch (error) {
          this.logger.error(
            `Failed to normalize record at index ${index}: ${error.message}`,
            error.stack,
          );
        }
      });

      try {
        await this.dataModel.insertMany(normalizedData, { ordered: false });
      } catch (error) {
          throw error;
      }

    } catch (error) {

      this.logger.error(`Webhook processing failed: ${error.message}`, error.stack);
      throw new HttpException(
        'Failed to process webhook data',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

}
