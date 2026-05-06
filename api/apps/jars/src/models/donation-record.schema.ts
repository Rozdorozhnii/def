import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

import { AbstractDocument } from '@app/common';

@Schema({ versionKey: false })
export class DonationRecordDocument extends AbstractDocument {
  @Prop({ type: Types.ObjectId, required: true })
  jarId: Types.ObjectId;

  @Prop({ required: true })
  amount: number; // UAH delta

  @Prop({ default: () => new Date() })
  recordedAt: Date;
}

export const DonationRecordSchema = SchemaFactory.createForClass(
  DonationRecordDocument,
);
