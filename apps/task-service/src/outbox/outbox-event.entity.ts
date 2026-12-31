
import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('outbox_events')
@Index('idx_outbox_pending', [
    'published',
    'processing',
    'processingUntil',
    'nextAttemptAt',
])
export class OutboxEvent {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    eventType: string;

    @Column({ type: 'jsonb' })
    payload: object;

    @Column({ default: false })
    published: boolean;

    @Column({ default: false })
    processing: boolean;

    @Column({ type: 'timestamp', nullable: true })
    processingUntil: Date | null;

    @Column({ type: 'timestamp', nullable: true })
    nextAttemptAt: Date | null;

    @CreateDateColumn()
    createdAt: Date;
}
