import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';


export type IngestDocumentDocument = IngestDocument & Document;


@Schema({ timestamps: true })
export class IngestDocument {
    @Prop({ required: true , unique:false })
    source: string;

    @Prop({ type: Object })
    rawData: Record<string, any>;
}


export const IngestDocumentSchema = SchemaFactory.createForClass(IngestDocument);

