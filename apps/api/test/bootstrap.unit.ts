import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { IsString } from 'class-validator';
import { createRequestValidation } from '../src/common/pipes/request-validation';
import { parseEnvironment } from '../src/config/environment';

class SampleInput {
  @IsString()
  name!: string;
}

test('validates required configuration without exposing a supplied connection string', () => {
  const config = parseEnvironment({
    DATABASE_URL: 'postgresql://user:local@127.0.0.1:5433/inveztor',
    CORS_ORIGINS: 'http://localhost:3000',
  });
  expect(config.PORT).toBe(3001);
  expect(config.CORS_ORIGINS).toEqual(['http://localhost:3000']);
  expect(() => parseEnvironment({ DATABASE_URL: 'invalid-secret', CORS_ORIGINS: '*' })).toThrow(
    /^Invalid API environment: DATABASE_URL, CORS_ORIGINS$/,
  );
});

test('rejects unknown and incorrectly typed payload properties', async () => {
  const pipe = createRequestValidation();
  const metatype = { type: 'body' as const, metatype: SampleInput };
  await expect(pipe.transform({ name: 'valid' }, metatype)).resolves.toBeInstanceOf(SampleInput);
  await expect(pipe.transform({ name: 1 }, metatype)).rejects.toBeInstanceOf(BadRequestException);
  await expect(pipe.transform({ name: 'valid', extra: true }, metatype)).rejects.toBeInstanceOf(
    BadRequestException,
  );
});
