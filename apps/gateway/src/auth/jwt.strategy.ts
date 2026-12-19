import { Inject, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import type { AuthTokenClaims } from '@shelf-story/contracts';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { GATEWAY_CONFIG, type GatewayConfig } from '../config.js';

export interface RequestUser {
  userId: string;
  groupId: string;
  role: AuthTokenClaims['role'];
}

/**
 * Reads `Authorization: Bearer <token>`, checks the signature with the secret
 * shared with the auth service, and puts the claims on the request.
 * A Google strategy can sit beside this one later.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject(GATEWAY_CONFIG) config: GatewayConfig) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.jwtSecret,
      ignoreExpiration: false,
    });
  }

  validate(claims: AuthTokenClaims): RequestUser {
    return { userId: claims.sub, groupId: claims.groupId, role: claims.role };
  }
}
