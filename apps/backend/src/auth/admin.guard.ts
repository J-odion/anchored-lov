import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    const authHeader = request.headers['authorization'];
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const payload = this.authService.verifyToken(token);
      if (payload) {
        request.adminUser = {
          id: payload.sub,
          email: payload.email,
          name: payload.name,
          role: payload.role,
        };
        return true;
      }
      throw new UnauthorizedException('Invalid or expired session token');
    }

    const apiKey = request.headers['x-api-key'];
    if (typeof apiKey === 'string' && this.authService.verifyApiKey(apiKey)) {
      request.adminUser = {
        id: 'api-key',
        email: 'api-key',
        name: 'API Client',
        role: 'admin',
      };
      return true;
    }

    throw new UnauthorizedException('Admin authentication required');
  }
}
