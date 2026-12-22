import {Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn} from 'typeorm';
import {Department} from '../departments/department.entity';

@Entity('employees')
export class Employee {
    @PrimaryGeneratedColumn() id: number;
    @Column() firstName: string;
    @Column() lastName: string;
    @Column({unique: true}) email: string;
    @Column({nullable: true}) position: string;
    @Column({type: 'numeric', nullable: true}) salary: number;
    @Column({ type: 'varchar', nullable: true }) imageKey: string | null;
    @ManyToOne(() => Department, d => d.employees, {
        nullable: true,
        onDelete: 'SET NULL'
    }) @JoinColumn({name: 'departmentId'}) department: Department;
    @Column({nullable: true}) departmentId: number;
}
