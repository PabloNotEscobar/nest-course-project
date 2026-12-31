import {Injectable, Logger} from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);
    private transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'localhost',
        port: Number(process.env.SMTP_PORT || 1025),
        secure: false,
        auth: process.env.SMTP_USER ? {user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD} : undefined
    });

    async sendResetCode(to: string, code: string) {
        await this.transporter.sendMail({
            from: process.env.MAIL_FROM || 'no-reply@course.local',
            to,
            subject: 'Password recovery',
            text: `Your password reset code: ${code}. It expires in 10 minutes.`
        });
        this.logger.log('Password recovery email sent');
    }
}
