
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    S3Client,
    PutObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { extname } from 'path';

@Injectable()
export class StorageService {
    private readonly s3: S3Client;
    private readonly publicS3: S3Client;
    private readonly bucket: string;

    constructor(private readonly config: ConfigService) {
        this.bucket = config.get<string>('S3_BUCKET') ?? 'course-files';

        const region = config.get<string>('S3_REGION') ?? 'us-east-1';

        const endpoint = config.get<string>('S3_ENDPOINT');
        const publicEndpoint =
            config.get<string>('S3_PUBLIC_ENDPOINT') ?? endpoint;

        const credentials = {
            accessKeyId:
                config.get<string>('S3_ACCESS_KEY') ?? 'rustfsadmin',
            secretAccessKey:
                config.get<string>('S3_SECRET_KEY') ?? 'rustfsadmin',
        };

        this.s3 = new S3Client({
            region,
            endpoint,
            forcePathStyle: true,
            credentials,
        });

        this.publicS3 = new S3Client({
            region,
            endpoint: publicEndpoint,
            forcePathStyle: true,
            credentials,
        });
    }

    async upload(file: Express.Multer.File): Promise<string> {
        const key = `employees/${randomUUID()}${extname(file.originalname)}`;

        await this.s3.send(
            new PutObjectCommand({
                Bucket: this.bucket,
                Key: key,
                Body: file.buffer,
                ContentType: file.mimetype,
            }),
        );

        return key;
    }

    async delete(key: string): Promise<void> {
        await this.s3.send(
            new DeleteObjectCommand({
                Bucket: this.bucket,
                Key: key,
            }),
        );
    }

    async getUrl(key: string): Promise<string> {
        return getSignedUrl(
            this.publicS3,
            new GetObjectCommand({
                Bucket: this.bucket,
                Key: key,
            }),
            { expiresIn: 3600 },
        );
    }
}
