import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CacheService, LoggerService, CryptoUtils } from '@research-swarm/core';
import { v4 as uuidv4 } from 'uuid';

interface User {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly cacheService: CacheService,
    private readonly loggerService: LoggerService,
  ) {}

  async login(loginDto: { username: string; password: string }) {
    const user = await this.validateUser(loginDto.username, loginDto.password);
    
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, username: user.username };
    const accessToken = this.jwtService.sign(payload);

    await this.cacheService.set(`session:${user.id}`, { ...user, lastLogin: new Date() }, 86400);

    this.loggerService.log(`User ${user.username} logged in`);

    return {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    };
  }

  async register(registerDto: { username: string; password: string; email: string }) {
    const existingUser = await this.cacheService.get(`user:${registerDto.username}`);
    
    if (existingUser) {
      throw new BadRequestException('Username already exists');
    }

    const hashedPassword = CryptoUtils.hash(registerDto.password);
    const userId = uuidv4();

    const user: User = {
      id: userId,
      username: registerDto.username,
      email: registerDto.email,
      createdAt: new Date(),
    };

    await this.cacheService.set(`user:${registerDto.username}`, {
      ...user,
      password: hashedPassword,
    }, 0);

    this.loggerService.log(`New user registered: ${registerDto.username}`);

    const payload = { sub: user.id, username: user.username };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    };
  }

  async refreshToken(user: any) {
    const payload = { sub: user.id, username: user.username };
    const accessToken = this.jwtService.sign(payload);

    return { accessToken };
  }

  private async validateUser(username: string, password: string): Promise<User | null> {
    const userData = await this.cacheService.get<any>(`user:${username}`);
    
    if (!userData) {
      return null;
    }

    const isPasswordValid = CryptoUtils.compareHash(password, userData.password);
    
    if (!isPasswordValid) {
      return null;
    }

    const { password: _, ...user } = userData;
    return user;
  }
}