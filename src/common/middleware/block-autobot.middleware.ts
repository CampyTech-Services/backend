import { Injectable, NestMiddleware, ForbiddenException } from '@nestjs/common';
import { NextFunction } from 'express';

const BLOCKED_METHODS = ['PROPFIND', 'PROPPATCH', 'MKCOL', 'COPY', 'MOVE', 'LOCK', 'UNLOCK', 'SEARCH'];

@Injectable()
export class BlockWebDavMiddleware implements NestMiddleware {
  use(req: any, res: any, next: NextFunction) {
    if (BLOCKED_METHODS.includes(req.method.toUpperCase())) {
      res.status(403).end();
      return;
    }
    next();
  }
};
