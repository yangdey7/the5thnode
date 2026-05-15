declare namespace Express {
  namespace Multer {
    interface File {
      fieldname: string;
      originalname: string;
      encoding: string;
      mimetype: string;
      size: number;
      buffer: Buffer;
    }
  }

  interface Request {
    file?: Multer.File;
    files?: Multer.File[] | Record<string, Multer.File[]>;
  }
}

declare module "multer" {
  import type { Request, RequestHandler } from "express";

  interface StorageEngine {}

  interface FileFilterCallback {
    (error: Error | null, acceptFile?: boolean): void;
  }

  interface Options {
    storage?: StorageEngine;
    limits?: {
      fileSize?: number;
    };
    fileFilter?: (
      req: Request,
      file: Express.Multer.File,
      callback: FileFilterCallback,
    ) => void;
  }

  interface Multer {
    single(fieldName: string): RequestHandler;
  }

  interface MulterFactory {
    (options?: Options): Multer;
    memoryStorage(): StorageEngine;
  }

  const multer: MulterFactory;
  export default multer;
}
