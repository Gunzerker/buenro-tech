import { Controller, Get, Post, Body, Query, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { IngestService } from './ingest.service';
import { IngestUrlDto } from './dto/ingest-url.dto';
import { FetchQueryDto } from './dto/fetch-query.dto';
import { WebhookPayloadDto } from './dto/webhook-payload.dto';

@Controller('ingest')
export class IngestController {
  private readonly logger = new Logger(IngestController.name);

  constructor(private readonly ingestService: IngestService) {}

  @Get('save')
  async saveFile(@Query() queryDto: IngestUrlDto) {
    try {
      await this.ingestService.ingestJsonFromUrl(queryDto.url);
      return {
        success: true,
        message: 'Ingestion job queued successfully',
        url: queryDto.url
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to queue ingestion job',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('fetch')
  async fetchData(@Query() queryDto: FetchQueryDto) {
    try {
      const result = await this.ingestService.getAll(queryDto);
      return { success: true, ...result };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to fetch data',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('webhook')
  async receive(@Body() payload: WebhookPayloadDto) {
    try {
      if (payload.rawDataBatch.length === 0) {
        throw new HttpException(
          {
            success: false,
            message: 'Batch cannot be empty',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      await this.ingestService.handleWebhook(payload.rawDataBatch);

      return {
        success: true,
        message: 'Batch processed successfully',
        processed: payload.rawDataBatch.length
      };
    } catch (error) {
      throw new HttpException(
        {
          success: false,
          message: 'Failed to process webhook batch',
          error: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
