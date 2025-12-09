import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';


export type DataDocumentDocument = DataDocument & Document;

export type IData = {
    id: string,

    name: string,

    city: string,

    country?: string,

    isAvailable: boolean,

    priceForNight: number,

    priceSegment?: string
}


@Schema({ timestamps: true })
export class DataDocument {

    @Prop()
    id: string;

    @Prop()
    name: string;

    @Prop()
    city: string;

    @Prop()
    country: string;

    @Prop()
    isAvailable: boolean;

    @Prop()
    priceForNight: number;

    @Prop()
    priceSegment: string;

}


export const DataDocumentSchema = SchemaFactory.createForClass(DataDocument);
DataDocumentSchema.index({ country: 1, city: 1, priceForNight: 1 })
DataDocumentSchema.index({ isAvailable: 1, country: 1, city: 1 });
DataDocumentSchema.index({ priceSegment: 1, priceForNight: 1 });
DataDocumentSchema.index({ name: 'text' })