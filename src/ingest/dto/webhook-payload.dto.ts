import { IsArray, ValidateNested, IsNotEmpty, IsObject, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class RawDataItemDto {
  @IsString({ message: 'Source must be a string' })
  @IsNotEmpty({ message: 'Source is required' })
  source: string;

  @IsObject({ message: 'Raw data must be an object' })
  @IsNotEmpty({ message: 'Raw data is required' })
  rawData: Record<string, any>;
}

export class WebhookPayloadDto {
  @IsArray({ message: 'rawDataBatch must be an array' })
  @ValidateNested({ each: true })
  @Type(() => RawDataItemDto)
  @IsNotEmpty({ message: 'rawDataBatch cannot be empty' })
  rawDataBatch: RawDataItemDto[];
}
