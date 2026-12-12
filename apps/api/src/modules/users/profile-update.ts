import { BadRequestException, UnprocessableEntityException } from '@nestjs/common';
import type { components } from '@v-inveztor/contracts';

function parseName(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0 || Array.from(value).length > 100) {
    throw new BadRequestException();
  }
  return value;
}

export function parseProfileUpdate(body: unknown): components['schemas']['UpdateUserRequest'] {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new BadRequestException();
  }
  const entries = Object.entries(body);
  if (entries.length === 0) throw new BadRequestException();

  const changes: components['schemas']['UpdateUserRequest'] = {};
  for (const [field, value] of entries) {
    switch (field) {
      case 'firstName':
        changes.firstName = parseName(value);
        break;
      case 'lastName':
        changes.lastName = parseName(value);
        break;
      case 'phoneNumber':
        if (value !== null && typeof value !== 'string') throw new BadRequestException();
        changes.phoneNumber = value;
        break;
      default:
        throw new BadRequestException();
    }
  }

  // PostgreSQL text cannot store NUL or an unpaired Unicode surrogate.
  if (
    Object.values(changes).some((value) => value !== null && /[\u0000\uD800-\uDFFF]/u.test(value))
  ) {
    throw new UnprocessableEntityException();
  }
  return changes;
}
