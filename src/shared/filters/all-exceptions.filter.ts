import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from '../../../generated/prisma/client';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, error, message } = this.resolve(exception);

    const body: ErrorBody = {
      statusCode: status,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.url} -> ${status} (${error})`,
      );
    }

    response.status(status).json(body);
  }

  private resolve(exception: unknown): {
    status: number;
    error: string;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        return { status, error: exception.name, message: res };
      }
      const obj = res as { message?: string | string[]; error?: string };
      return {
        status,
        error: obj.error ?? exception.name,
        message: obj.message ?? exception.message,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.mapPrismaError(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        error: 'PrismaValidationError',
        message: 'Dados inválidos para a operação solicitada',
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'InternalServerError',
      message:
        exception instanceof Error
          ? exception.message
          : 'Erro interno inesperado',
    };
  }

  private mapPrismaError(err: Prisma.PrismaClientKnownRequestError): {
    status: number;
    error: string;
    message: string;
  } {
    switch (err.code) {
      case 'P2002': {
        const target =
          (err.meta?.target as string[] | string | undefined) ?? '';
        const fields = Array.isArray(target) ? target.join(', ') : target;
        return {
          status: HttpStatus.CONFLICT,
          error: 'UniqueConstraintViolation',
          message: fields
            ? `Valor já cadastrado para: ${fields}`
            : 'Valor único já cadastrado',
        };
      }
      case 'P2003':
        return {
          status: HttpStatus.CONFLICT,
          error: 'ForeignKeyConstraintViolation',
          message:
            'Operação viola integridade referencial (registro relacionado não encontrado ou em uso)',
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          error: 'RecordNotFound',
          message: 'Registro não encontrado',
        };
      default:
        return {
          status: HttpStatus.BAD_REQUEST,
          error: `PrismaError_${err.code}`,
          message: err.message.split('\n').pop() ?? err.message,
        };
    }
  }
}
