import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';

import { AbstractRepository } from '@app/common';
import { NoteDocument } from './models/note.schema';

@Injectable()
export class NotesRepository extends AbstractRepository<NoteDocument> {
  protected readonly logger = new Logger(NotesRepository.name);

  constructor(@InjectModel(NoteDocument.name) noteModel: Model<NoteDocument>) {
    super(noteModel);
  }

  findSorted(
    filterQuery: FilterQuery<NoteDocument>,
    options: { skip?: number; limit?: number } = {},
  ): Promise<NoteDocument[]> {
    return this.model
      .find(filterQuery)
      .sort({ publishedAt: -1 })
      .skip(options.skip ?? 0)
      .limit(options.limit ?? 0)
      .lean<NoteDocument[]>(true);
  }

  async count(filterQuery: FilterQuery<NoteDocument>): Promise<number> {
    return this.model.countDocuments(filterQuery);
  }
}
