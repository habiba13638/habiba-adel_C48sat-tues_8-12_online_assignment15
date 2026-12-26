import HttpError from "./app.errors";

export class BadRequestException extends HttpError {
  constructor(message?: string, data?: object | null, code?: string) {
    super(message, 400, code, data);
  }
}

export class ConflictException extends HttpError {
  constructor(message?: string, data?: object | null, code?: string) {
    super(message, 409, code, data);
  }
}

export class NotFoundException extends HttpError {
  constructor(message?: string, data?: object | null, code?: string) {
    super(message, 404, code, data);
  }
}

export class UnauthorizedException extends HttpError {
  constructor(message?: string, data?: object | null, code?: string) {
    super(message, 401, code, data);
  }
}

export class TooManyRequestsException extends HttpError {
  constructor(message?: string, data?: object | null, code?: string) {
    super(message, 429, code, data);
  }
}