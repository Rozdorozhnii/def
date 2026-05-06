import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { AbstractRepository } from '@app/common';
import { DonationRecordDocument } from './models/donation-record.schema';

@Injectable()
export class DonationRecordsRepository extends AbstractRepository<DonationRecordDocument> {
  protected readonly logger = new Logger(DonationRecordsRepository.name);

  constructor(
    @InjectModel(DonationRecordDocument.name)
    model: Model<DonationRecordDocument>,
  ) {
    super(model);
  }

  async sumLast24h(): Promise<number> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const result = await this.model.aggregate<{ total: number }>([
      { $match: { recordedAt: { $gte: since } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    return result[0]?.total ?? 0;
  }
}
