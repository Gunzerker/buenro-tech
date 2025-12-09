import { Module, Global } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import * as dotenv from 'dotenv';


dotenv.config();


@Global()
@Module({
    imports: [
        MongooseModule.forRoot(process.env.MONGO_URI , {
            autoIndex: true,
        }),
    ],
    exports: [MongooseModule],
})
export class DbModule { }