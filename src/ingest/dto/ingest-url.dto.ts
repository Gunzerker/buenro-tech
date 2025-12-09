import { IsNotEmpty } from 'class-validator';

export class IngestUrlDto {
  @IsNotEmpty({ message: 'URL is required' })
  url: string;
}
