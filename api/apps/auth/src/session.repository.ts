import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { AbstractRepository } from '@app/common';
import { SessionDocument } from './models/session.schema';

@Injectable()
export class SessionRepository extends AbstractRepository<SessionDocument> {
  protected readonly logger = new Logger(SessionRepository.name);

  constructor(
    @InjectModel(SessionDocument.name) sessionModel: Model<SessionDocument>,
  ) {
    super(sessionModel);
  }

  async updateRefreshHash(sessionId: Types.ObjectId, hash: string) {
    await this.model.updateOne(
      { _id: sessionId },
      { $set: { refreshTokenHash: hash } },
    );
  }

  // Atomically claim an active session for rotation: marks it revoked AND records
  // the id of the session that replaces it, in a single update. Recording
  // replacedBySessionId in the same op (rather than a follow-up write) closes the
  // window where a concurrent refresh could see the session revoked but not yet
  // linked, and misclassify a legitimate concurrent refresh as token reuse.
  // Returns the pre-update doc, or null if another request already claimed it.
  async claimSessionForRotation(
    sessionId: Types.ObjectId,
    newSessionId: Types.ObjectId,
  ): Promise<SessionDocument | null> {
    return this.model
      .findOneAndUpdate(
        {
          _id: sessionId,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: { revokedAt: new Date(), replacedBySessionId: newSessionId },
        },
        {
          new: false,
        },
      )
      .exec();
  }

  async createRotatedSession(params: {
    _id: Types.ObjectId;
    userId: Types.ObjectId;
    userAgent: string;
    expiresAt: Date;
  }): Promise<SessionDocument> {
    const doc = new this.model({ ...params, refreshTokenHash: '' });
    return await doc.save();
  }

  // Loads a session by id ignoring revoked/expiry filters — used to inspect why a
  // rotation claim failed (concurrent refresh vs. genuine reuse).
  async findRawById(
    sessionId: Types.ObjectId,
  ): Promise<SessionDocument | null> {
    return this.model.findById(sessionId).lean<SessionDocument>(true);
  }

  async revokeAllByUser(userId: Types.ObjectId) {
    return this.model.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  async revokeByRefreshHash(hash: string) {
    return this.model.updateOne(
      { refreshTokenHash: hash, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  async countActiveByUser(userId: Types.ObjectId) {
    return this.model.countDocuments({
      userId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });
  }
}
